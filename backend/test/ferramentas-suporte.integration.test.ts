import assert from 'node:assert/strict';
import { before, after, test } from 'node:test';
import { randomUUID } from 'node:crypto';
import { mkdtempSync, readFileSync, writeFileSync, symlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { gzipSync } from 'node:zlib';
import { unzipSync, strFromU8 } from 'fflate';
import { Pool } from 'pg';
import type { Server } from 'node:http';
import { prepararBancoDeTeste, urlDeTeste } from './helpers/banco.ts';

const url = urlDeTeste();
const { app } = await import('../src/app.ts');
const { prisma } = await import('../src/lib/prisma.ts');
const ia = await import('../src/suporte/assistente.ts');
const provedores = await import('../src/suporte/provedores-ia.ts');
const certs = await import('../src/suporte/certificados.ts');
const xml = await import('../src/suporte/xml-sefaz.ts');
const pool = new Pool({ connectionString: url.toString() });
let server: Server, base: string, cliente: number, pfxBase64: string, impressaoConfirmada: string, pasta: string;
const envAnterior = { ...process.env };
const contexto = { area: 'suporte', tela: 'anotacoes' };
const tag = `Codex ferramentas fictícias ${Date.now()}`;
function dvCnpj(base: string) { let peso = 2, soma = 0; for (let i = base.length - 1; i >= 0; i--) { soma += Number(base[i]) * peso; peso = peso === 9 ? 2 : peso + 1; } const resto = soma % 11; return resto < 2 ? 0 : 11 - resto; }
const raizCnpj = String(Date.now()).slice(-12), primeiroDv = raizCnpj + dvCnpj(raizCnpj), cnpjFicticio = primeiroDv + dvCnpj(primeiroDv);
const remotoFicticio = String(Date.now());
const pedido = () => ({ pedido: randomUUID(), texto: 'Onde crio uma mensagem para o contador?', provedor: 'OPENAI', contexto });
async function req(path: string, method = 'GET', body?: unknown, status = 200, headers = {}) {
  const r = await fetch(base + '/suporte' + path, { method, headers: { ...(body === undefined ? {} : { 'Content-Type': 'application/json' }), ...headers }, body: body === undefined ? undefined : JSON.stringify(body) });
  const t = await r.text(); assert.equal(r.status, status, `${method} ${path}: ${t}`); return JSON.parse(t);
}
function chave(n = 1) {
  const prefixo = `4126120000000000019155001${String(n).padStart(9, '0')}112345678`;
  assert.equal(prefixo.length, 43);
  let soma = 0, peso = 2; for (let i = 42; i >= 0; i--) { soma += Number(prefixo[i]) * peso; peso = peso === 9 ? 2 : peso + 1; }
  const resto = soma % 11; return prefixo + (resto < 2 ? 0 : 11 - resto);
}
const documento = (c: string) => `<?xml version="1.0"?><nfeProc xmlns="http://www.portalfiscal.inf.br/nfe"><NFe><infNFe Id="NFe${c}"><det>Texto com acentuação &amp; assinatura preservada</det></infNFe></NFe></nfeProc>`;
const resposta = (cStat = '138', doc = '', schema = 'procNFe_v4.00.xsd') => `<soap:Envelope xmlns:soap="http://www.w3.org/2003/05/soap-envelope"><soap:Body><retDistDFeInt><cStat>${cStat}</cStat><xMotivo>Retorno fictício</xMotivo>${doc ? `<loteDistDFeInt><docZip schema="${schema}">${gzipSync(doc).toString('base64')}</docZip></loteDistDFeInt>` : ''}</retDistDFeInt></soap:Body></soap:Envelope>`;
before(async () => {
  await prepararBancoDeTeste(pool);
  process.env.OPENAI_API_KEY = 'chave-ficticia-openai'; process.env.GEMINI_API_KEY = 'chave-ficticia-gemini'; process.env.ANTHROPIC_API_KEY = 'chave-ficticia-claude';
  delete process.env.CERTIFICADOS_FTP_URL; delete process.env.CERTIFICADOS_DIRETORIO; process.env.CERTIFICADO_SENHA_PADRAO = 'senha-ficticia';
  server = app.listen(0, '127.0.0.1'); await new Promise<void>(r => server.once('listening', r));
  const addr = server.address(); assert.ok(addr && typeof addr !== 'string'); base = `http://127.0.0.1:${addr.port}`;
  cliente = (await prisma.cliente.create({ data: { nome: tag } })).id;
  pasta = mkdtempSync(join(tmpdir(), 'controle-notas-cert-ficticio-'));
  const run = (args: string[], input?: string) => { const r = spawnSync('openssl', args, { cwd: pasta, input, encoding: 'utf8' }); assert.equal(r.status, 0, 'OpenSSL não gerou o certificado fictício'); };
  run(['req', '-x509', '-newkey', 'rsa:2048', '-nodes', '-keyout', 'chave.pem', '-out', 'cert.pem', '-days', '2', '-subj', '/C=BR/ST=PR/O=Teste ficticio/CN=Empresa ficticia', '-addext', 'subjectAltName=otherName:2.16.76.1.3.3;UTF8:' + cnpjFicticio]);
  run(['pkcs12', '-export', '-in', 'cert.pem', '-inkey', 'chave.pem', '-out', 'cliente.pfx', '-passout', 'stdin'], 'senha-ficticia\n');
  pfxBase64 = readFileSync(join(pasta, 'cliente.pfx')).toString('base64');
  impressaoConfirmada = (await certs.identificarCertificado({ pfxBase64 })).impressaoDigital;
});
after(async () => {
  for (const k of Object.keys(process.env)) if (!(k in envAnterior)) delete process.env[k]; Object.assign(process.env, envAnterior);
  if (server) await new Promise<void>(r => server.close(() => r())); await prisma.$disconnect(); await pool.end();
});

test('acessos permitem vários dispositivos por cliente, pesquisa e vínculo manual sem criar clientes ou pendências', async () => {
  const antes = await Promise.all([prisma.cliente.count(), prisma.pendencia.count()]);
  const a = await req('/acessos', 'POST', { nome: `${tag} estação`, provedor: 'ANYDESK', idRemoto: remotoFicticio, cidade: 'São Paulo' }, 201);
  const b = await req('/acessos', 'POST', { nome: `${tag} caixa`, provedor: 'RUSTDESK', idRemoto: remotoFicticio, clienteId: cliente }, 201);
  const ligado = await req(`/acessos/${a.id}`, 'PATCH', { ...{ nome: a.nome, provedor: a.provedor, idRemoto: a.idRemoto, cidade: a.cidade }, clienteId: cliente, revisaoAnterior: 1 });
  assert.equal(ligado.revisao, 2); assert.equal(ligado.link, `anydesk:${remotoFicticio}`); assert.equal(b.link, `rustdesk://connection/new/${remotoFicticio}`);
  const lista = await req(`/acessos?clienteId=${cliente}`); assert.deepEqual(lista.map((v: any) => v.id), [a.id, b.id]);
  assert.equal((await req('/acessos?busca=sao%20paulo')).some((v: any) => v.id === a.id), true);
  await req('/acessos', 'POST', { nome: 'Duplicado', provedor: 'ANYDESK', idRemoto: remotoFicticio }, 409);
  await req(`/acessos/${a.id}`, 'PATCH', { nome: 'Concorrente', provedor: 'ANYDESK', idRemoto: a.idRemoto, revisaoAnterior: 1 }, 409);
  await req(`/acessos/${a.id}`, 'DELETE', { revisaoAnterior: 2, nomeConfirmado: 'Outro' }, 409);
  await req(`/acessos/${a.id}`, 'DELETE', { revisaoAnterior: 2, nomeConfirmado: a.nome });
  assert.ok((await prisma.acessoRemoto.findUniqueOrThrow({ where: { id: a.id } })).excluidoEm);
  assert.deepEqual(await Promise.all([prisma.cliente.count(), prisma.pendencia.count()]), antes);
});
test('acessos recusam URLs, campos indevidos e clientes excluídos', async () => {
  for (const idRemoto of ['javascript:alert(1)', '../123456', '123']) await req('/acessos', 'POST', { nome: tag, provedor: 'ANYDESK', idRemoto }, 400);
  const apagado = await prisma.cliente.create({ data: { nome: `${tag} excluído`, excluidoEm: new Date() } });
  await req('/acessos', 'POST', { nome: tag, provedor: 'ANYDESK', idRemoto: '987654321', clienteId: apagado.id }, 404);
  await req('/acessos?provedor=OUTRO', 'GET', undefined, 400);
});
test('Kanban conserva ordem e revisão ao mover em todas as colunas, inclusive vazias', async () => {
  let a = await req('/ideias', 'POST', { titulo: `${tag} A` }, 201);
  const b = await req('/ideias', 'POST', { titulo: `${tag} B` }, 201);
  a = await req(`/ideias/${a.id}`, 'PATCH', { revisaoAnterior: a.revisao, estado: 'IDEIAS', antesDeId: b.id });
  assert.ok(a.ordem < (await req('/ideias')).find((v: any) => v.id === b.id).ordem);
  for (const estado of ['EM_VERIFICACAO', 'EM_PROCESSO', 'CONCLUIDO', 'NAO_IMPLEMENTAVEL']) { a = await req(`/ideias/${a.id}`, 'PATCH', { revisaoAnterior: a.revisao, estado }); assert.equal(a.estado, estado); }
  await req(`/ideias/${a.id}`, 'PATCH', { revisaoAnterior: 1, titulo: 'Perder rascunho' }, 409);
  await req(`/ideias/${a.id}`, 'DELETE', { revisaoAnterior: a.revisao, tituloConfirmado: a.titulo });
  assert.ok((await prisma.ideiaSistema.findUniqueOrThrow({ where: { id: a.id } })).excluidoEm);
  assert.equal((await req('/ideias')).some((v: any) => v.id === a.id), false);
});
test('configuração não expõe chaves e origens alheias são recusadas antes de ler certificados', async () => {
  const cfg = await req('/assistente/config'); assert.equal(cfg.principal, 'OPENAI'); assert.equal(cfg.provedores.length, 3);
  assert.ok(!JSON.stringify(cfg).includes('chave-ficticia'));
  await req('/xml/config', 'GET', undefined, 403, { Origin: 'https://pagina-alheia.invalid' });
  await req('/xml/config', 'GET', undefined, 200, { Origin: base });
});
test('três provedores usam protocolos próprios e erros não divulgam segredos nem respostas brutas', async () => {
  const bodies: any[] = [], urls: string[] = [];
  for (const provedor of provedores.provedoresIA) {
    const fake: typeof fetch = async (u, opts) => { urls.push(String(u)); bodies.push(JSON.parse(String(opts?.body))); return Response.json(provedor === 'OPENAI' ? { output: [{ content: [{ type: 'output_text', text: 'Resposta OpenAI' }] }] } : provedor === 'GEMINI' ? { candidates: [{ content: { parts: [{ text: 'Resposta Gemini' }] } }] } : { content: [{ type: 'text', text: 'Resposta Claude' }] }); };
    assert.match(await provedores.consultarModelo(provedor, 'Instrução', [{ papel: 'usuario', texto: 'Pergunta' }], fake), /^Resposta/);
  }
  assert.equal(bodies[0].store, false); assert.equal(bodies[1].contents[0].role, 'user'); assert.equal(bodies[2].system, 'Instrução');
  assert.ok(urls[0].includes('api.openai.com')); assert.ok(urls[1].includes('generativelanguage.googleapis.com')); assert.ok(urls[2].includes('api.anthropic.com'));
  await assert.rejects(provedores.consultarModelo('OPENAI', '', [], async () => new Response('segredo-servidor', { status: 429 })), e => e instanceof Error && /limite de uso/.test(e.message) && !e.message.includes('segredo'));
});
test('conversa persiste e reutiliza pedido sem repetir custo; mudança de tela segue o histórico', async () => {
  const c = await ia.criarConversa(), p = { ...pedido(), contexto: { area: 'controle', tela: 'painel', competencia: '2026-12', sistema: 'Sistema fictício', versaoSistema: '1.0', clienteId: cliente } }; let chamadas = 0;
  const modelo = async () => { chamadas++; return 'Controle > Painel > Criar mensagem.'; };
  const primeira = await ia.enviarMensagem(c.id, p, modelo); assert.equal(primeira.mensagens.length, 2);
  assert.deepEqual(await ia.enviarMensagem(c.id, p, modelo), primeira); assert.equal(chamadas, 1);
  await assert.rejects(ia.enviarMensagem(c.id, { ...p, texto: 'Outra pergunta' }, modelo), { status: 409 });
  const segunda = await ia.enviarMensagem(c.id, { ...pedido(), contexto: { area: 'controle', tela: 'painel', competencia: '2026-12' } }, async (_prov, instrucao, historico) => {
    assert.match(instrucao, /"tela":"painel"/); assert.equal(historico.length, 3); return 'Continuamos no Painel.';
  });
  assert.equal(segunda.mensagens[1].texto, primeira.mensagens[1].texto); assert.equal((await ia.obterConversa(c.id)).mensagens.length, 4);
  await ia.arquivarConversa(c.id); await assert.rejects(ia.obterConversa(c.id), { status: 404 }); assert.equal((await prisma.conversaAssistente.findUniqueOrThrow({ where: { id: c.id } })).mensagens instanceof Array, true);
});
test('conversa rejeita concorrência, recupera interrupções e guarda falhas como erro', async () => {
  const c = await ia.criarConversa(), p = pedido(); let liberar!: () => void, iniciou!: () => void;
  const bloqueio = new Promise<void>(r => liberar = r), inicio = new Promise<void>(r => iniciou = r);
  const primeira = ia.enviarMensagem(c.id, p, async () => { iniciou(); await bloqueio; return 'Fim'; });
  await inicio;
  assert.equal((await ia.enviarMensagem(c.id, p, async () => 'Não deve chamar')).pendente, p.pedido);
  await assert.rejects(ia.enviarMensagem(c.id, pedido(), async () => 'Inválido'), { status: 409 });
  await assert.rejects(ia.arquivarConversa(c.id), { status: 409 }); liberar(); await primeira;
  const falha = await ia.enviarMensagem(c.id, pedido(), async () => { throw Error('Informação privada do transporte'); });
  assert.equal(falha.mensagens.at(-1)?.papel, 'erro'); assert.ok(!JSON.stringify(falha).includes('privada do transporte'));
  const pendente = randomUUID(); await prisma.conversaAssistente.update({ where: { id: c.id }, data: { pendente, pendenteDesde: new Date(Date.now() - 100000) } });
  assert.equal((await ia.obterConversa(c.id)).pendente, null);
});
test('IA recebe apenas conteúdo revisado compatível; contexto não aceita certificados ou senhas', async () => {
  const sistema = `${tag} sistema`;
  for (const [titulo, estado, versaoSistema] of [['Revisado compatível', 'REVISADO', '1.0'], ['Rascunho privado', 'RASCUNHO', '1.0'], ['Outra versão', 'REVISADO', '2.0']] as const) {
    const r = await fetch(base + '/conhecimento/anotacoes', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ titulo, descricao: 'Conteúdo fictício', sistema, versaoSistema, estado, autor: tag }) }); assert.equal(r.status, 201);
  }
  const c = await ia.criarConversa();
  await ia.enviarMensagem(c.id, { ...pedido(), contexto: { ...contexto, sistema, versaoSistema: '1.0' } }, async (_p, instrucao) => {
    assert.ok(instrucao.includes('Revisado compatível')); assert.ok(!instrucao.includes('Rascunho privado')); assert.ok(!instrucao.includes('Outra versão')); return 'Orientação #1';
  });
  await assert.rejects(ia.enviarMensagem(c.id, { ...pedido(), contexto: { ...contexto, senha: 'Não enviar' } }, async () => 'Inválido'), { status: 400 });
});
test('certificado A1 extrai CNPJ do SAN e só devolve dados públicos; senha padrão fica no backend', async () => {
  const c = await req('/xml/certificado', 'POST', { pfxBase64 }); assert.equal(c.cnpj, cnpjFicticio); assert.equal(c.uf, 'PR'); assert.equal(c.limite.limite, 20);
  assert.ok(c.impressaoDigital); assert.ok(!JSON.stringify(c).includes('PRIVATE KEY')); assert.ok(!JSON.stringify(c).includes('senha-ficticia')); assert.ok(!JSON.stringify(c).includes(pfxBase64));
  await req('/xml/certificado', 'POST', { pfxBase64, senha: 'errada' }, 400);
  await req('/xml/certificado', 'POST', { pfxBase64, senha: 'invalida\nquebra' }, 400);
});
test('pasta local só lista certificados válidos sem escapar por links; FTPS é configurável e privado', async () => {
  process.env.CERTIFICADOS_DIRETORIO = pasta; writeFileSync(join(pasta, 'ignorar.txt'), 'Fictício');
  const fora = mkdtempSync(join(tmpdir(), 'controle-notas-fora-ficticio-')); writeFileSync(join(fora, 'outro.pfx'), 'Fictício'); symlinkSync(join(fora, 'outro.pfx'), join(pasta, 'link.pfx'));
  const lista = await certs.listarCertificados(); assert.deepEqual(lista.arquivos.map(v => v.nome), ['cliente.pfx']);
  const id = lista.arquivos[0].id; assert.equal((await certs.identificarCertificado({ certificadoId: id })).cnpj, cnpjFicticio);
  await assert.rejects(certs.identificarCertificado({ certificadoId: '../cert.pfx' }), { status: 400 });
  delete process.env.CERTIFICADOS_DIRETORIO;
  process.env.CERTIFICADOS_FTP_URL = 'ftp://exemplo.invalid/Publica/Certificados/'; process.env.CERTIFICADOS_FTP_USUARIO = 'usuario-ficticio'; process.env.CERTIFICADOS_FTP_SENHA = 'senha-ftp-ficticia';
  const cfg = await req('/xml/config'); assert.equal(cfg.ftps, true); assert.ok(!JSON.stringify(cfg).includes('exemplo.invalid')); assert.ok(!JSON.stringify(cfg).includes('senha-ftp'));
  delete process.env.CERTIFICADOS_FTP_URL;
});
test('chaves inválidas/modelo 65 não consultam SEFAZ e envelope não inclui manifestação', async () => {
  assert.ok(xml.chaveValida(chave())); const analise = xml.analisarChaves(`${chave()}\n${chave()}\ninválida`); assert.equal(analise.repetidas, 1); assert.equal(analise.invalidas.length, 1);
  let chamadas = 0; await assert.rejects(xml.baixarXmls({ pfxBase64, chaves: '123', uf: 'PR', impressaoConfirmada }, async () => { chamadas++; return ''; }), { status: 400 }); assert.equal(chamadas, 0);
  const envelope = xml.montarEnvelope(cnpjFicticio, 'PR', chave(), '2'); assert.ok(envelope.includes('<tpAmb>2</tpAmb>')); assert.ok(envelope.includes('<consChNFe>')); assert.ok(!envelope.includes('envEvento'));
  await assert.rejects(xml.baixarXmls({ pfxBase64, chaves: chave(), uf: 'PR', impressaoConfirmada: 'outro' }, async () => { chamadas++; return ''; }), { status: 409 }); assert.equal(chamadas, 0);
});
test('SOAP descompacta procNFe preservando bytes e recusa chave trocada ou XML inseguro', () => {
  const doc = documento(chave()); assert.equal(xml.lerRespostaSefaz(resposta('138', doc), chave()).dados?.toString(), doc);
  assert.throws(() => xml.lerRespostaSefaz(resposta('138', doc), chave(2)), { status: 502 });
  assert.throws(() => xml.lerRespostaSefaz('<!DOCTYPE x [<!ENTITY teste "valor">]><retDistDFeInt/>', chave()), { status: 502 });
  assert.equal(xml.lerRespostaSefaz(resposta('138', '<resNFe/>', 'resNFe_v1.01.xsd'), chave()).resumo, true);
});
test('lote ZIP contém XML original e relatório, distingue resumo e interrompe em 137 preservando a cota', async () => {
  const lista = [chave(3), chave(4), chave(5), chave(6)]; let chamadas = 0;
  const lote = await xml.baixarXmls({ pfxBase64, impressaoConfirmada, uf: 'PR', chaves: lista.join('\n') }, async () => {
    chamadas++; return chamadas === 1 ? resposta('138', documento(lista[0])) : chamadas === 2 ? resposta('138', '<resNFe/>', 'resNFe_v1.01.xsd') : resposta('137');
  }, async () => {});
  assert.equal(chamadas, 3); assert.deepEqual(lote.resultados.map(r => r.status), ['BAIXADO', 'RESUMO', 'NAO_LOCALIZADO', 'NAO_CONSULTADO']);
  const zip = unzipSync(Buffer.from(lote.arquivoBase64!, 'base64')); assert.equal(strFromU8(zip[`${lista[0]}.xml`]), documento(lista[0])); assert.ok(zip['relatorio.json']); assert.equal(lote.limite.disponiveis, 0);
  const posteriores = await xml.baixarXmls({ pfxBase64, impressaoConfirmada, uf: 'PR', chaves: chave(7) }, async () => { throw Error('Não deve consultar enquanto bloqueado'); }); assert.equal(posteriores.resultados[0].status, 'NAO_CONSULTADO');
});
test('cUFAutor é opcional; UF conhecida permanece explícita e UF inválida é recusada', () => {
  for (const uf of [null, undefined]) { const envelope = xml.montarEnvelope(cnpjFicticio, uf, chave(), '2'); assert.ok(!envelope.includes('cUFAutor')); assert.ok(envelope.includes('<CNPJ>' + cnpjFicticio + '</CNPJ>')); assert.ok(envelope.includes('<consChNFe>')); }
  assert.ok(xml.montarEnvelope(cnpjFicticio, 'PR', chave(), '2').includes('<cUFAutor>41</cUFAutor>'));
  assert.throws(() => xml.montarEnvelope(cnpjFicticio, 'ZZ', chave(), '2'), { status: 400 });
});
test('certificado sem UF consulta sem campo manual e pode repetir após rejeição 640', async () => {
  const run = (args: string[], input?: string) => { const r = spawnSync('openssl', args, { cwd: pasta, input, encoding: 'utf8' }); assert.equal(r.status, 0, 'Não gerou certificado fictício sem UF'); };
  run(['req', '-x509', '-newkey', 'rsa:2048', '-nodes', '-keyout', 'sem-uf.key', '-out', 'sem-uf.pem', '-days', '2', '-subj', '/C=BR/O=Teste ficticio/CN=Empresa ficticia sem UF', '-addext', 'subjectAltName=otherName:2.16.76.1.3.3;UTF8:' + cnpjFicticio]);
  run(['pkcs12', '-export', '-in', 'sem-uf.pem', '-inkey', 'sem-uf.key', '-out', 'sem-uf.pfx', '-passout', 'stdin'], 'senha-ficticia\n');
  const pfx = readFileSync(join(pasta, 'sem-uf.pfx')).toString('base64'), identidade = await certs.identificarCertificado({ pfxBase64: pfx }); assert.equal(identidade.uf, null);
  // Somente o banco fictício isolado: os registros dos cenários anteriores saem da janela de uma hora.
  await prisma.consultaXmlSefaz.updateMany({ where: { cnpj: cnpjFicticio }, data: { criadoEm: new Date(Date.now() - 7200000) } });
  const entrada = { pfxBase64: pfx, impressaoConfirmada: identidade.impressaoDigital, chaves: chave(101) }; let chamadas = 0;
  const transporte = async (envelope: string) => { chamadas++; assert.ok(!envelope.includes('cUFAutor')); return chamadas === 1 ? resposta('640') : resposta('138', documento(chave(101))); };
  const rejeitada = await xml.baixarXmls(entrada, transporte, async () => {}); assert.equal(rejeitada.resultados[0].cStat, '640'); assert.equal(rejeitada.limite.disponiveis, 19);
  const repetida = await xml.baixarXmls(entrada, transporte, async () => {}); assert.equal(repetida.baixados, 1); assert.equal(repetida.limite.disponiveis, 18); assert.equal(chamadas, 2); assert.ok(repetida.arquivoBase64);
});
test('cota persistida impede a vigésima primeira consulta mesmo após reiniciar a fila em memória', async () => {
  await prisma.consultaXmlSefaz.updateMany({ where: { cnpj: cnpjFicticio }, data: { criadoEm: new Date(Date.now() - 7200000) } });
  await prisma.consultaXmlSefaz.createMany({ data: Array.from({ length: 20 }, (_, i) => ({ cnpj: cnpjFicticio, chave: chave(i + 20), cStat: '138' })) });
  let chamadas = 0; const lote = await xml.baixarXmls({ pfxBase64, impressaoConfirmada, uf: 'PR', chaves: chave(99) }, async () => { chamadas++; return resposta(); });
  assert.equal(chamadas, 0); assert.equal(lote.resultados[0].status, 'NAO_CONSULTADO'); assert.equal(lote.arquivoBase64, null);
});
