import { fetchComSessao } from "./requisicao-sessao";
import { API_URL } from "./api";

export const tiposAnotacao = {
  ANOTACAO: "Anotação", PROCEDIMENTO: "Procedimento", ERRO_SOLUCAO: "Erro e solução",
  INSTALACAO: "Instalação", DUVIDA: "Dúvida",
} as const;
export type ResumoAnotacao = {
  id: number; titulo: string; tipo: keyof typeof tiposAnotacao; estado: "RASCUNHO" | "REVISADO";
  clienteId: number | null; sistema: string | null; versaoSistema: string | null;
  independenteVersao: boolean; revisao: number; origem: string | null;
  referenciaOrigem: string | null; arquivadaEm: string | null; criadoEm: string; atualizadoEm: string;
};
export type Anotacao = ResumoAnotacao & { descricao: string; etapas: string[]; erro: string | null; solucao: string | null };
export type CatalogoAnotacoes = { itens: ResumoAnotacao[]; total: number; pagina: number; limite: number };

async function ler<T>(caminho: string, signal: AbortSignal): Promise<T> {
  const resposta = await fetchComSessao(`${API_URL}/conhecimento${caminho}`, { signal, cache: "no-store" });
  if (!resposta.ok) {
    const corpo = await resposta.json().catch(() => null) as { erro?: string } | null;
    throw Error(corpo?.erro || "Não foi possível consultar as anotações. Tente novamente.");
  }
  return resposta.json() as Promise<T>;
}
export function listarAnotacoes(filtros: { busca: string; tipo: string; estado: string; pagina: number }, signal: AbortSignal) {
  const parametros = new URLSearchParams({ pagina: String(filtros.pagina), limite: "12" });
  for (const campo of ["busca", "tipo", "estado"] as const) if (filtros[campo].trim()) parametros.set(campo, filtros[campo].trim());
  return ler<CatalogoAnotacoes>(`/anotacoes?${parametros}`, signal);
}
export const obterAnotacao = (id: number, signal: AbortSignal) => ler<Anotacao>(`/anotacoes/${id}`, signal);

export class ErroConhecimentoApi extends Error { constructor(public status: number, mensagem: string) { super(mensagem); } }
export type DadosAnotacao = Pick<Anotacao, 'titulo' | 'descricao' | 'tipo' | 'clienteId' | 'etapas' | 'erro' | 'solucao' | 'sistema' | 'versaoSistema' | 'independenteVersao' | 'estado' | 'origem' | 'referenciaOrigem'>;
export type RevisaoAnotacao = { numero: number; acao: string; autor: string; criadoEm: string; conteudo: Anotacao };
export type HistoricoAnotacao = { itens: RevisaoAnotacao[]; total: number; pagina: number; limite: number };
export type RegistroTexto = { origem: string; referenciaOrigem: string; dados: Partial<Pick<DadosAnotacao, 'titulo' | 'descricao' | 'tipo' | 'etapas' | 'erro' | 'solucao' | 'sistema'>>; destino?: { id: number } | { origem: string; referenciaOrigem: string } };
export type PacoteTextos = { versaoFormato: 2; registros: RegistroTexto[] };
export type ItemPacote = { indice: number; acao: 'CRIAR' | 'ATUALIZAR' | 'PRESERVAR' | 'CONFLITO'; anotacaoId: number | null; revisao: number | null; titulo: string; tituloAnterior: string | null; dados: DadosAnotacao | null; motivo: string | null };
export type PreviaTextos = { hashPacote: string; itens: ItemPacote[]; resumo: { criar: number; atualizar: number; preservar: number; conflitos: number } };
export async function requisicaoConhecimento<T>(caminho: string, metodo = 'GET', dados?: unknown, signal?: AbortSignal): Promise<T> {
  const resposta = await fetchComSessao(`${API_URL}/conhecimento${caminho}`, { method: metodo, signal, cache: 'no-store', headers: dados === undefined ? undefined : { 'Content-Type': 'application/json' }, body: dados === undefined ? undefined : JSON.stringify(dados) });
  const corpo = await resposta.json().catch(() => null);
  if (!resposta.ok) throw new ErroConhecimentoApi(resposta.status, corpo?.erro || 'Não foi possível concluir a operação com as anotações.');
  return corpo as T;
}
export const salvarAnotacao = (nota: Anotacao | null, dados: Partial<DadosAnotacao>, autor: string) => requisicaoConhecimento<Anotacao>(nota ? `/anotacoes/${nota.id}` : '/anotacoes', nota ? 'PATCH' : 'POST', { ...dados, autor, ...(nota ? { revisaoAnterior: nota.revisao } : {}) });
export const historicoAnotacao = (id: number, pagina: number, signal: AbortSignal) => requisicaoConhecimento<HistoricoAnotacao>(`/anotacoes/${id}/revisoes?pagina=${pagina}&limite=10`, 'GET', undefined, signal);
export const previaTextos = (pacote: PacoteTextos) => requisicaoConhecimento<PreviaTextos>('/pacotes-texto/previa', 'POST', pacote);
export const aplicarTextos = (pacote: PacoteTextos, previa: PreviaTextos, autor: string) => requisicaoConhecimento<PreviaTextos>('/pacotes-texto/aplicar', 'POST', { pacote, autor, confirmacao: { hashPacote: previa.hashPacote, itens: previa.itens.map(({ indice, acao, anotacaoId, revisao }) => ({ indice, acao, anotacaoId, revisao })) } });
