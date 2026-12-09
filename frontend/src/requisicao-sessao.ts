export const API_URL = (import.meta.env.VITE_API_URL || '/api').replace(/\/$/, '');
export const eventoSessaoEncerrada = 'master-suporte:sessao-encerrada';
let geracao = 0;
export const renovarGeracaoSessao = () => { geracao++; };
export async function fetchComSessao(input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
  const atual = geracao;
  const resposta = await fetch(input, { ...init, credentials: 'include' });
  if (resposta.status === 401 && atual === geracao) window.dispatchEvent(new Event(eventoSessaoEncerrada));
  return resposta;
}
