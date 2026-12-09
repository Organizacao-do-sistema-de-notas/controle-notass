import { randomBytes, scrypt, timingSafeEqual, createHash } from 'node:crypto';
import { exigir } from './base.ts';
export const resumir = (v: string) => createHash('sha256').update(v).digest('hex');
export function validarSenha(v: unknown): string {
  exigir(typeof v === 'string' && v.length >= 12 && v.length <= 128 && !v.includes('\0'), 'A senha deve ter de 12 a 128 caracteres.'); return v;
}
const derivar = (senha: string, sal: string) => new Promise<Buffer>((resolve, reject) => scrypt(senha, sal, 64, { N: 32768, r: 8, p: 3, maxmem: 64 * 1024 * 1024 }, (e, hash) => e ? reject(e) : resolve(hash)));
export async function gerarHash(senha: string): Promise<string> {
  validarSenha(senha); const sal = randomBytes(16).toString('hex'), hash = await derivar(senha, sal);
  return `scrypt$32768$8$3$${sal}$${hash.toString('hex')}`;
}
export async function conferirSenha(senha: unknown, armazenado?: string): Promise<boolean> {
  if (typeof senha !== 'string' || senha.length > 128) return false;
  const [formato, n, r, p, sal, valor] = (armazenado || `scrypt$32768$8$3$${'0'.repeat(32)}$${'0'.repeat(128)}`).split('$');
  if (formato !== 'scrypt' || n !== '32768' || r !== '8' || p !== '3' || !/^[a-f0-9]{32}$/.test(sal || '') || !/^[a-f0-9]{128}$/.test(valor || '')) return false;
  return timingSafeEqual(await derivar(senha, sal), Buffer.from(valor, 'hex'));
}
