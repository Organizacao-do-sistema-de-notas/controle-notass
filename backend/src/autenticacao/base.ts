import { AsyncLocalStorage } from 'node:async_hooks';
import type { PerfilUsuario } from '../../generated/prisma/client.ts';
export class ErroAutenticacao extends Error {
  constructor(public status: number, mensagem: string) { super(mensagem); }
}
export function exigir(condicao: unknown, mensagem: string, status = 400): asserts condicao {
  if (!condicao) throw new ErroAutenticacao(status, mensagem);
}
export function objeto(v: unknown, campos: string[]): Record<string, unknown> {
  exigir(v && typeof v === 'object' && !Array.isArray(v) && Object.keys(v).every(k => campos.includes(k)), 'Campos inválidos na solicitação.');
  return v as Record<string, unknown>;
}
export function texto(v: unknown, nome: string, max: number): string {
  exigir(typeof v === 'string' && v.trim() && v.length <= max && !/[\u0000-\u001f]/.test(v), `${nome} inválido.`); return v.trim();
}
export function emailValido(v: unknown): string {
  const e = texto(v, 'E-mail', 254).toLowerCase(); exigir(/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e), 'E-mail inválido.'); return e;
}
export function inteiro(v: unknown, nome = 'ID'): number {
  exigir(typeof v === 'number' && Number.isSafeInteger(v) && v > 0 && v <= 2147483647, `${nome} inválido.`); return v;
}
export const perfis: PerfilUsuario[] = ['ADMINISTRADOR', 'SUPORTE', 'CONSULTA'];
export const permissoes = ['CADASTROS_LER', 'CADASTROS_EDITAR', 'CONTROLE_LER', 'CONTROLE_EDITAR', 'ANOTACOES_LER', 'ANOTACOES_EDITAR', 'ANOTACOES_REVISAR', 'ACESSOS_LER', 'ACESSOS_EDITAR', 'XML_BAIXAR', 'IA_USAR', 'IDEIAS_LER', 'IDEIAS_EDITAR', 'USUARIOS_GERENCIAR', 'AUDITORIA_LER'] as const;
export type Permissao = typeof permissoes[number];
export function permissoesDo(perfil: PerfilUsuario): readonly Permissao[] {
  return perfil === 'ADMINISTRADOR' ? permissoes : perfil === 'SUPORTE' ? permissoes.filter(p => !['USUARIOS_GERENCIAR', 'AUDITORIA_LER'].includes(p)) : ['CADASTROS_LER', 'CONTROLE_LER', 'ANOTACOES_LER', 'IDEIAS_LER'];
}
export type Identidade = { id: number; nome: string; login: string | null; email: string | null; perfil: PerfilUsuario; trocaSenhaObrigatoria: boolean; sessaoId: string };
export const contextoAutenticado = new AsyncLocalStorage<Identidade | null>();
export const usuarioAtual = () => contextoAutenticado.getStore() || null;
export function autenticacaoObrigatoria(): boolean {
  const v = process.env.AUTENTICACAO_OBRIGATORIA || 'false'; exigir(['true', 'false'].includes(v), 'AUTENTICACAO_OBRIGATORIA deve ser true ou false.', 500); return v === 'true';
}
export const cookieNome = 'controle_notas_sessao';
export function cookieSeguro(): boolean {
  const v = process.env.AUTENTICACAO_COOKIE_SEGURO || 'true'; exigir(['true', 'false'].includes(v), 'AUTENTICACAO_COOKIE_SEGURO deve ser true ou false.', 500); return v === 'true';
}
