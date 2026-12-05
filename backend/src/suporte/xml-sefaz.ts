import https from 'node:https';
import { gunzipSync } from 'node:zlib';
import { XMLParser } from 'fast-xml-parser';
import { zipSync, strToU8 } from 'fflate';
import { prisma } from '../lib/prisma.ts';
import { abrirCertificado, cnpjValido, type CertificadoA1 } from './certificados.ts';
import { falhar, objeto, texto } from './validacao.ts';

export const unidadesFederativas: Record<string, string> = { RO: '11', AC: '12', AM: '13', RR: '14', PA: '15', AP: '16', TO: '17', MA: '21', PI: '22', CE: '23', RN: '24', PB: '25', PE: '26', AL: '27', SE: '28', BA: '29', MG: '31', ES: '32', RJ: '33', SP: '35', PR: '41', SC: '42', RS: '43', MS: '50', MT: '51', GO: '52', DF: '53' };
const endpoints = { '1': 'https://www1.nfe.fazenda.gov.br/NFeDistribuicaoDFe/NFeDistribuicaoDFe.asmx', '2': 'https://hom1.nfe.fazenda.gov.br/NFeDistribuicaoDFe/NFeDistribuicaoDFe.asmx' };
const namespace = 'http://www.portalfiscal.inf.br/nfe/wsdl/NFeDistribuicaoDFe';
export function chaveValida(chave: string) {
  if (!/^\d{44}$/.test(chave) || chave.slice(20, 22) !== '55' || !Object.values(unidadesFederativas).includes(chave.slice(0, 2))) return false;
  let peso = 2, soma = 0;
  for (let i = 42; i >= 0; i--) { soma += Number(chave[i]) * peso; peso = peso === 9 ? 2 : peso + 1; }
  const resto = soma % 11, dv = resto < 2 ? 0 : 11 - resto;
  return Number(chave[43]) === dv;
}
export function analisarChaves(valor: unknown) {
  const conteudo = texto(valor, 'Chaves de acesso', 20000, true)!;
  const linhas = conteudo.split(/[\r\n;,]+/).map(l => l.replace(/\s/g, '')).filter(Boolean);
  if (linhas.length > 200) falhar('Informe até 200 chaves por lista.');
  const repetidas = linhas.length - new Set(linhas).size;
  const unicas = [...new Set(linhas)];
  return { validas: unicas.filter(chaveValida), invalidas: unicas.filter(c => !chaveValida(c)), repetidas };
}
export function montarEnvelope(cnpj: string, uf: string | null | undefined, chave: string, ambiente: '1' | '2') {
  if (!cnpjValido(cnpj) || (uf != null && !unidadesFederativas[uf]) || !chaveValida(chave)) falhar('Dados da consulta fiscal inválidos.');
  // cUFAutor é opcional no distDFeInt_v1.01: não inventar a UF do interessado.
  const autorUf = uf ? `<cUFAutor>${unidadesFederativas[uf]}</cUFAutor>` : '';
  return `<?xml version="1.0" encoding="utf-8"?><soap:Envelope xmlns:soap="http://www.w3.org/2003/05/soap-envelope"><soap:Body><nfeDistDFeInteresse xmlns="${namespace}"><nfeDadosMsg><distDFeInt xmlns="http://www.portalfiscal.inf.br/nfe" versao="1.01"><tpAmb>${ambiente}</tpAmb>${autorUf}<CNPJ>${cnpj}</CNPJ><consChNFe><chNFe>${chave}</chNFe></consChNFe></distDFeInt></nfeDadosMsg></nfeDistDFeInteresse></soap:Body></soap:Envelope>`;
}
export type TransporteSefaz = (envelope: string, certificado: CertificadoA1, ambiente: '1' | '2') => Promise<string>;
export const transportarSefaz: TransporteSefaz = (envelope, certificado, ambiente) => new Promise((resolver, rejeitar) => {
  const req = https.request(endpoints[ambiente], { method: 'POST', cert: certificado.cert, key: certificado.key, minVersion: 'TLSv1.2',
    headers: { 'Content-Type': `application/soap+xml; charset=utf-8; action="${namespace}/nfeDistDFeInteresse"`, 'Content-Length': Buffer.byteLength(envelope) } }, res => {
    const partes: Buffer[] = []; let tamanho = 0;
    res.on('data', p => { tamanho += p.length; if (tamanho > 8 * 1024 * 1024) req.destroy(new Error('Resposta acima do limite')); else partes.push(p); });
    res.on('end', () => { if (res.statusCode !== 200) rejeitar(new Error('SEFAZ indisponível')); else resolver(Buffer.concat(partes).toString('utf8')); });
    res.on('error', rejeitar);
  });
  req.setTimeout(20000, () => req.destroy(new Error('Timeout SEFAZ'))); req.on('error', rejeitar); req.end(envelope);
});
const parser = () => new XMLParser({ ignoreAttributes: false, removeNSPrefix: true, parseTagValue: false, trimValues: false, processEntities: true });
function xmlSeguro(v: string): any {
  if (v.length > 8 * 1024 * 1024 || /<!DOCTYPE|<!ENTITY/i.test(v)) falhar('A SEFAZ retornou um documento XML inválido.', 502);
  try { return parser().parse(v); } catch { return falhar('A SEFAZ retornou um documento XML inválido.', 502); }
}
function encontrar(obj: any, chave: string, profundidade = 0): any {
  if (!obj || typeof obj !== 'object' || profundidade > 12) return null;
  if (Object.hasOwn(obj, chave)) return obj[chave];
  for (const valor of Object.values(obj)) { const achado = encontrar(valor, chave, profundidade + 1); if (achado) return achado; }
  return null;
}
export function lerRespostaSefaz(xml: string, chave: string) {
  let retorno = encontrar(xmlSeguro(xml), 'retDistDFeInt');
  if (!retorno) {
    const interno = encontrar(xmlSeguro(xml), 'nfeDistDFeInteresseResult');
    if (typeof interno === 'string') retorno = encontrar(xmlSeguro(interno), 'retDistDFeInt');
  }
  if (!retorno || !/^\d{3}$/.test(retorno.cStat || '')) falhar('A SEFAZ devolveu uma resposta não reconhecida.', 502);
  const cStat = String(retorno.cStat), motivo = String(retorno.xMotivo || '').slice(0, 500);
  const docs = retorno.loteDistDFeInt?.docZip;
  let resumo = false;
  for (const doc of docs ? Array.isArray(docs) ? docs : [docs] : []) {
    const schema = String(doc['@_schema'] || '');
    if (/^resNFe_/i.test(schema)) resumo = true;
    if (!/^procNFe_v[\d.]+\.xsd$/i.test(schema)) continue;
    const base64 = String(doc['#text'] || '').replace(/\s/g, '');
    if (!/^[A-Za-z0-9+/]+={0,2}$/.test(base64)) falhar('O documento retornado pela SEFAZ está inválido.', 502);
    let dados: Buffer;
    try { dados = gunzipSync(Buffer.from(base64, 'base64'), { maxOutputLength: 4 * 1024 * 1024 }); }
    catch { return falhar('Não foi possível descompactar o XML retornado pela SEFAZ.', 502); }
    const documento = xmlSeguro(dados.toString('utf8'));
    if (documento.nfeProc?.NFe?.infNFe?.['@_Id'] !== `NFe${chave}`) falhar('O XML retornado não corresponde à chave consultada.', 502);
    return { cStat, motivo, dados, resumo: false };
  }
  return { cStat, motivo, dados: null, resumo };
}
export async function limiteXml(cnpj: string) {
  if (!cnpjValido(cnpj)) falhar('CNPJ inválido.');
  const consultas = await prisma.consultaXmlSefaz.findMany({ where: { cnpj, criadoEm: { gte: new Date(Date.now() - 3600000) } }, orderBy: { criadoEm: 'asc' } });
  const bloqueios = consultas.filter(c => ['137', '656'].includes(c.cStat || ''));
  const bloqueadaAte = bloqueios.length ? new Date(bloqueios[ bloqueios.length - 1 ].criadoEm.getTime() + 3600000).toISOString() : null;
  return { utilizadas: consultas.length, disponiveis: bloqueadaAte ? 0 : Math.max(0, 20 - consultas.length), limite: 20, bloqueadaAte };
}
async function reservarConsulta(cnpj: string, chave: string) {
  return prisma.$transaction(async tx => {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`controle_notas:sefaz:${cnpj}`}))`;
    const consultas = await tx.consultaXmlSefaz.findMany({ where: { cnpj, criadoEm: { gte: new Date(Date.now() - 3600000) } } });
    if (consultas.length >= 20 || consultas.some(c => ['137', '656'].includes(c.cStat || ''))) falhar('Aguarde o intervalo de uma hora da SEFAZ antes de continuar com este CNPJ.', 429);
    return tx.consultaXmlSefaz.create({ data: { cnpj, chave } });
  });
}
export type ResultadoXml = { chave: string; status: 'BAIXADO' | 'RESUMO' | 'NAO_LOCALIZADO' | 'ERRO' | 'NAO_CONSULTADO'; mensagem: string; cStat?: string };
const filas = new Map<string, Promise<unknown>>();
async function emFila<T>(cnpj: string, acao: () => Promise<T>): Promise<T> {
  const anterior = filas.get(cnpj) || Promise.resolve();
  const atual = anterior.catch(() => {}).then(acao); filas.set(cnpj, atual);
  try { return await atual; } finally { if (filas.get(cnpj) === atual) filas.delete(cnpj); }
}
export async function baixarXmls(entrada: Record<string, unknown>, transporte: TransporteSefaz = transportarSefaz, pausa = () => new Promise<void>(r => setTimeout(r, 2000))) {
  objeto(entrada, ['certificadoId', 'pfxBase64', 'senha', 'chaves', 'uf', 'impressaoConfirmada']);
  const analise = analisarChaves(entrada.chaves);
  if (!analise.validas.length || analise.invalidas.length) falhar('Confira a lista: informe somente chaves válidas de NF-e (modelo 55), uma por linha.');
  const ufInformada = texto(entrada.uf, 'UF do interessado', 2);
  if (ufInformada && !unidadesFederativas[ufInformada]) falhar('UF do interessado inválida.');
  const ambiente = process.env.SEFAZ_AMBIENTE || '1';
  if (ambiente !== '1' && ambiente !== '2') falhar('Ambiente SEFAZ inválido no servidor.', 503);
  const certificado = await abrirCertificado(entrada);
  try {
    const uf = ufInformada || (certificado.uf && unidadesFederativas[certificado.uf] ? certificado.uf : null);
    if (entrada.impressaoConfirmada !== certificado.impressaoDigital) falhar('O certificado mudou. Identifique o CNPJ novamente antes de consultar a SEFAZ.', 409);
    return await emFila(certificado.cnpj, async () => {
      const resultados: ResultadoXml[] = [], arquivos: Record<string, Uint8Array> = {};
      let interrompido = false, bytes = 0;
      for (const chave of analise.validas) {
        if (interrompido) { resultados.push({ chave, status: 'NAO_CONSULTADO', mensagem: 'Consulta adiada pelo limite/intervalo da SEFAZ. Tente esta chave mais tarde.' }); continue; }
        let consultaId: number;
        try { consultaId = (await reservarConsulta(certificado.cnpj, chave)).id; }
        catch (erro) { if (!erro || typeof erro !== 'object' || !('status' in erro) || erro.status !== 429) throw erro; interrompido = true; resultados.push({ chave, status: 'NAO_CONSULTADO', mensagem: 'Limite de 20 consultas por hora ou intervalo de espera da SEFAZ atingido.' }); continue; }
        try {
          const resposta = lerRespostaSefaz(await transporte(montarEnvelope(certificado.cnpj, uf, chave, ambiente), certificado, ambiente), chave);
          await prisma.consultaXmlSefaz.update({ where: { id: consultaId }, data: { cStat: resposta.cStat } });
          if (['137', '656'].includes(resposta.cStat)) interrompido = true;
          if (resposta.dados && bytes + resposta.dados.length <= 32 * 1024 * 1024) {
            arquivos[`${chave}.xml`] = resposta.dados; bytes += resposta.dados.length;
            resultados.push({ chave, status: 'BAIXADO', mensagem: 'XML completo disponibilizado pela SEFAZ.', cStat: resposta.cStat });
          } else if (resposta.dados) resultados.push({ chave, status: 'ERRO', cStat: resposta.cStat, mensagem: 'O lote atingiu o limite de 32 MiB. Consulte esta chave em outro lote.' });
          else resultados.push({ chave, status: resposta.resumo ? 'RESUMO' : 'NAO_LOCALIZADO', cStat: resposta.cStat,
            mensagem: resposta.resumo ? 'A SEFAZ disponibilizou somente o resumo. O XML completo ainda não foi liberado para este certificado.' : `XML completo não disponibilizado. ${resposta.motivo}`.trim() });
        } catch {
          resultados.push({ chave, status: 'ERRO', mensagem: 'Não foi possível concluir a consulta desta chave. Confira a conexão/certificado e a disponibilidade da SEFAZ.' });
        }
        if (!interrompido && resultados.length < analise.validas.length) await pausa();
      }
      const baixados = Object.keys(arquivos).length;
      if (baixados) arquivos['relatorio.json'] = strToU8(JSON.stringify({ cnpj: certificado.cnpj, resultados }, null, 2));
      return { resultados, baixados, total: analise.validas.length, repetidas: analise.repetidas,
        arquivoBase64: baixados ? Buffer.from(zipSync(arquivos, { level: 6 })).toString('base64') : null,
        nomeArquivo: `XMLs_${certificado.cnpj}_${new Date().toISOString().replace(/[^0-9]/g, '').slice(0, 14)}.zip`, limite: await limiteXml(certificado.cnpj) };
    });
  } finally { certificado.limpar(); }
}
