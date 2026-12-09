import { API_URL } from './requisicao-sessao';
export type UsuarioSessao = { id: number; nome: string; login: string | null; email: string | null; perfil: 'ADMINISTRADOR' | 'SUPORTE' | 'CONSULTA'; trocaSenhaObrigatoria: boolean; revisao: number; permissoes: string[] };
export type ConfigAutenticacao = { obrigatoria: boolean; cadastro: 'ADMINISTRADOR'; cookieSeguro: boolean };
export class ErroAutenticacaoApi extends Error { constructor(public status: number, mensagem: string) { super(mensagem); } }
export async function autenticacaoApi<T>(caminho: string, dados?: unknown, signal?: AbortSignal): Promise<T> {
  const r = await fetch(`${API_URL}/autenticacao${caminho}`, { method: dados === undefined ? 'GET' : 'POST', credentials: 'include', cache: 'no-store', signal,
    headers: dados === undefined ? undefined : { 'Content-Type': 'application/json' }, body: dados === undefined ? undefined : JSON.stringify(dados) });
  const c = await r.json().catch(() => null);
  if (!r.ok) throw new ErroAutenticacaoApi(r.status, c?.erro || 'Não foi possível concluir. Tente novamente.');
  return c as T;
}
