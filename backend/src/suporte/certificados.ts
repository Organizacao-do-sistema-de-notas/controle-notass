import { spawn } from 'node:child_process';
import { createHash, createPrivateKey, X509Certificate } from 'node:crypto';
import { Writable } from 'node:stream';
import { readdir, readFile, realpath, stat } from 'node:fs/promises';
import { basename, dirname, resolve } from 'node:path';
import { Client } from 'basic-ftp';
import { falhar, objeto, texto } from './validacao.ts';

const MAX_PFX = 2 * 1024 * 1024;
const nomeValido = (v: string) => /^[^/\\\0]{1,240}\.(pfx|p12)$/i.test(v) && v !== '.' && v !== '..';
const codigo = (nome: string) => createHash('sha256').update(nome).digest('hex');
function configFtp() {
  const valor = process.env.CERTIFICADOS_FTP_URL?.trim();
  if (!valor) return null;
  let url: URL;
  try { url = new URL(valor); } catch { return falhar('O endereço FTP configurado no servidor é inválido.', 503); }
  if (!['ftp:', 'ftps:'].includes(url.protocol) || url.username || url.password || url.search || url.hash) falhar('Configure o FTP sem credenciais no endereço; use as variáveis privadas de usuário e senha.', 503);
  const usuario = process.env.CERTIFICADOS_FTP_USUARIO, senha = process.env.CERTIFICADOS_FTP_SENHA;
  if (!usuario || !senha) falhar('Configure o usuário e a senha do FTP no servidor.', 503);
  const modo = process.env.CERTIFICADOS_FTP_TLS || 'explicit';
  if (!['explicit', 'implicit', 'off'].includes(modo)) falhar('Configuração de FTPS inválida.', 503);
  return { host: url.hostname, port: Number(url.port || (modo === 'implicit' ? 990 : 21)), user: usuario, password: senha,
    secure: modo === 'off' ? false : modo === 'implicit' ? 'implicit' as const : true, pasta: decodeURIComponent(url.pathname || '/'), tls: modo !== 'off' };
}
export function configuracaoCertificados() {
  return { fonte: process.env.CERTIFICADOS_FTP_URL ? 'ftp' : process.env.CERTIFICADOS_DIRETORIO ? 'pasta' : 'arquivo',
    configurado: Boolean(process.env.CERTIFICADOS_FTP_URL ? process.env.CERTIFICADOS_FTP_USUARIO && process.env.CERTIFICADOS_FTP_SENHA : process.env.CERTIFICADOS_DIRETORIO),
    senhaPadraoConfigurada: Boolean(process.env.CERTIFICADO_SENHA_PADRAO), ftps: process.env.CERTIFICADOS_FTP_TLS !== 'off' };
}
async function ftp<T>(acao: (cliente: Client, tls: boolean) => Promise<T>): Promise<T> {
  const cfg = configFtp();
  if (!cfg) falhar('O FTP dos certificados ainda não foi configurado.', 503);
  const cliente = new Client(15000); cliente.ftp.verbose = false;
  try { await cliente.access(cfg); await cliente.cd(cfg.pasta); return await acao(cliente, cfg.tls); }
  catch (e) {
    if (e && typeof e === 'object' && 'status' in e) throw e;
    return falhar('Não foi possível ler os certificados no FTP. Confira conexão, credenciais, pasta e configuração de FTPS no servidor.', 502);
  } finally { cliente.close(); }
}
export async function listarCertificados() {
  const cfg = configuracaoCertificados();
  if (cfg.fonte === 'ftp') return ftp(async (c, tls) => ({ arquivos: (await c.list()).filter(f => f.isFile && nomeValido(f.name) && f.size <= MAX_PFX).map(f => ({ id: codigo(f.name), nome: f.name, tamanho: f.size })), fonte: 'ftp', ftps: tls }));
  if (cfg.fonte === 'pasta') {
    const raiz = await realpath(process.env.CERTIFICADOS_DIRETORIO!);
    const arquivos = [];
    for (const nome of await readdir(raiz)) if (nomeValido(nome)) {
      const caminho = await realpath(resolve(raiz, nome));
      if (dirname(caminho) !== raiz) continue;
      const info = await stat(caminho); if (info.isFile() && info.size <= MAX_PFX) arquivos.push({ id: codigo(nome), nome, tamanho: info.size });
    }
    return { arquivos, fonte: 'pasta', ftps: true };
  }
  return { arquivos: [], fonte: 'arquivo', ftps: true };
}
async function obterPfx(entrada: Record<string, unknown>) {
  if (entrada.certificadoId && entrada.pfxBase64) falhar('Escolha um certificado do servidor ou um arquivo local.');
  if (entrada.certificadoId) {
    const id = texto(entrada.certificadoId, 'Certificado', 64, true)!;
    if (!/^[a-f0-9]{64}$/.test(id)) falhar('Certificado inválido.');
    if (process.env.CERTIFICADOS_FTP_URL) return ftp(async c => {
      const arquivo = (await c.list()).find(f => f.isFile && nomeValido(f.name) && codigo(f.name) === id && f.size <= MAX_PFX);
      if (!arquivo) falhar('Certificado não encontrado na pasta configurada.', 404);
      const partes: Buffer[] = []; let tamanho = 0;
      const destino = new Writable({ write(parte, _enc, callback) { tamanho += parte.length; if (tamanho > MAX_PFX) callback(new Error('Arquivo acima do limite')); else { partes.push(Buffer.from(parte)); callback(); } } });
      await c.downloadTo(destino, arquivo.name); return Buffer.concat(partes);
    });
    if (!process.env.CERTIFICADOS_DIRETORIO) falhar('A pasta dos certificados ainda não foi configurada.', 503);
    const raiz = await realpath(process.env.CERTIFICADOS_DIRETORIO);
    const nome = (await readdir(raiz)).find(n => nomeValido(n) && codigo(n) === id);
    if (!nome) falhar('Certificado não encontrado.', 404);
    const caminho = await realpath(resolve(raiz, nome));
    if (dirname(caminho) !== raiz || !nomeValido(basename(caminho)) || (await stat(caminho)).size > MAX_PFX) falhar('Certificado inválido.');
    const bytes = await readFile(caminho); if (bytes.length > MAX_PFX) { bytes.fill(0); falhar('Certificado acima do limite de 2 MiB.'); } return bytes;
  }
  const base64 = texto(entrada.pfxBase64, 'Arquivo do certificado', Math.ceil(MAX_PFX * 4 / 3) + 8, true)!;
  if (!/^[A-Za-z0-9+/]+={0,2}$/.test(base64) || base64.length % 4) falhar('Arquivo do certificado inválido.');
  const bytes = Buffer.from(base64, 'base64');
  if (!bytes.length || bytes.length > MAX_PFX || bytes.toString('base64') !== base64) falhar('Selecione um certificado A1 .pfx/.p12 de até 2 MiB.');
  return bytes;
}
function extrairPfx(pfx: Buffer, senha: string, legado = false): Promise<Buffer> {
  return new Promise((resolver, rejeitar) => {
    const processo = spawn('openssl', ['pkcs12', ...(legado ? ['-legacy'] : []), '-nodes', '-passin', 'fd:3'], { stdio: ['pipe', 'pipe', 'pipe', 'pipe'] });
    const partes: Buffer[] = []; let tamanho = 0, encerrado = false;
    const terminar = (erro?: Error) => { if (encerrado) return; encerrado = true; clearTimeout(limite); if (erro) rejeitar(erro); else resolver(Buffer.concat(partes)); };
    const limite = setTimeout(() => { processo.kill('SIGKILL'); terminar(new Error('Timeout')); }, 10000);
    processo.on('error', e => terminar(e)); processo.stdout.on('data', p => { tamanho += p.length; if (tamanho > 2 * MAX_PFX) { processo.kill('SIGKILL'); terminar(new Error('Saída acima do limite')); } else partes.push(p); });
    processo.stderr.resume(); processo.on('close', code => terminar(code === 0 ? undefined : new Error('Certificado inválido')));
    processo.stdin.on('error', () => {}); processo.stdin.end(pfx);
    const canal = processo.stdio[3] as NodeJS.WritableStream; canal.on('error', () => {}); canal.end(senha + '\n');
  });
}
type Der = { tag: number; valor: Buffer; filhos: Der[] };
function lerDer(bytes: Buffer, profundidade = 0): Der[] {
  if (profundidade > 20) throw Error('ASN.1 inválido');
  const itens: Der[] = []; let i = 0;
  while (i < bytes.length) {
    const tag = bytes[i++]; let tamanho = bytes[i++];
    if (tamanho & 0x80) { const n = tamanho & 0x7f; if (!n || n > 4 || i + n > bytes.length) throw Error('ASN.1 inválido'); tamanho = 0; for (let j = 0; j < n; j++) tamanho = tamanho * 256 + bytes[i++]; }
    if (!Number.isSafeInteger(tamanho) || i + tamanho > bytes.length) throw Error('ASN.1 inválido');
    const valor = bytes.subarray(i, i + tamanho); i += tamanho;
    itens.push({ tag, valor, filhos: tag & 0x20 ? lerDer(valor, profundidade + 1) : [] });
  }
  return itens;
}
function cnpjDer(cert: X509Certificate): string | null {
  const raiz = lerDer(cert.raw);
  const buscar = (nos: Der[]): string | null => {
    for (const n of nos) {
      if (n.filhos[0]?.tag === 6 && n.filhos[0].valor.toString('hex') === '604c010303') {
        const valores = (no: Der): string[] => no.filhos.length ? no.filhos.flatMap(valores) : [no.valor.toString('utf8')];
        const valor = n.filhos.slice(1).flatMap(valores).find(v => /^\d{14}$/.test(v)); if (valor) return valor;
      }
      const interno = buscar(n.filhos); if (interno) return interno;
      // subjectAltName is an OCTET STRING wrapping another DER tree.
      if (n.filhos[0]?.tag === 6 && n.filhos[0].valor.toString('hex') === '551d11') {
        const octeto = n.filhos.find(f => f.tag === 4); if (octeto) { const valor = buscar(lerDer(octeto.valor)); if (valor) return valor; }
      }
    }
    return null;
  };
  return buscar(raiz);
}
export function cnpjValido(v: string) {
  if (!/^\d{14}$/.test(v) || /^(\d)\1{13}$/.test(v)) return false;
  const digito = (parte: string) => { let peso = 2, soma = 0; for (let i = parte.length - 1; i >= 0; i--) { soma += Number(parte[i]) * peso; peso = peso === 9 ? 2 : peso + 1; } const resto = soma % 11; return resto < 2 ? 0 : 11 - resto; };
  return digito(v.slice(0, 12)) === Number(v[12]) && digito(v.slice(0, 13)) === Number(v[13]);
}
export type CertificadoA1 = { cnpj: string; razaoSocial: string; uf: string | null; validoDe: string; validoAte: string; impressaoDigital: string; cert: Buffer; key: Buffer; limpar: () => void };
export async function abrirCertificado(entrada: Record<string, unknown>): Promise<CertificadoA1> {
  const senha = entrada.senha === undefined || entrada.senha === '' ? process.env.CERTIFICADO_SENHA_PADRAO : entrada.senha;
  if (typeof senha !== 'string' || !senha || senha.length > 256 || /[\r\n\0]/.test(senha)) falhar('Informe a senha do certificado ou configure a senha padrão no servidor.');
  const pfx = await obterPfx(entrada); let pem: Buffer | undefined;
  try {
    try { pem = await extrairPfx(pfx, senha); } catch { pem = await extrairPfx(pfx, senha, true); }
    const bruto = pem.toString('utf8'), certificados = bruto.match(/-----BEGIN CERTIFICATE-----[\s\S]*?-----END CERTIFICATE-----/g) || [];
    const chave = bruto.match(/-----BEGIN (?:RSA |EC )?PRIVATE KEY-----[\s\S]*?-----END (?:RSA |EC )?PRIVATE KEY-----/)?.[0];
    if (!chave || !certificados.length) falhar('O arquivo precisa conter o certificado e sua chave privada A1.');
    const priv = createPrivateKey(chave), cert = certificados.map(c => new X509Certificate(c)).find(c => c.checkPrivateKey(priv));
    if (!cert) falhar('A chave privada não corresponde ao certificado.');
    const cn = cert.subject.match(/(?:^|\n)CN=([^\n]+)/)?.[1] || '';
    const cnpj = cnpjDer(cert) || cn.match(/:(\d{14})$/)?.[1] || '';
    if (!cnpjValido(cnpj)) falhar('Não foi encontrado um CNPJ numérico válido no certificado. Selecione um e-CNPJ A1.');
    const de = new Date(cert.validFrom), ate = new Date(cert.validTo);
    if (Date.now() < de.getTime() || Date.now() > ate.getTime()) falhar('O certificado está fora do período de validade.');
    const certBuf = Buffer.from([cert.toString(), ...certificados.filter(c => new X509Certificate(c).fingerprint256 !== cert.fingerprint256)].join('\n')), key = Buffer.from(chave);
    return { cnpj, razaoSocial: cn.replace(/:\d{14}$/, ''), uf: cert.subject.match(/(?:^|\n)ST=([A-Z]{2})(?:\n|$)/)?.[1] || null,
      validoDe: de.toISOString(), validoAte: ate.toISOString(), impressaoDigital: cert.fingerprint256, cert: certBuf, key, limpar() { key.fill(0); certBuf.fill(0); } };
  } catch (e) {
    if (e && typeof e === 'object' && 'status' in e) throw e;
    return falhar('Não foi possível abrir o certificado. Confira o arquivo A1 e sua senha.');
  } finally { pfx.fill(0); pem?.fill(0); }
}
export async function identificarCertificado(entrada: Record<string, unknown>) {
  objeto(entrada, ['certificadoId', 'pfxBase64', 'senha']);
  const c = await abrirCertificado(entrada);
  try { return { cnpj: c.cnpj, razaoSocial: c.razaoSocial, uf: c.uf, validoDe: c.validoDe, validoAte: c.validoAte, impressaoDigital: c.impressaoDigital }; }
  finally { c.limpar(); }
}
