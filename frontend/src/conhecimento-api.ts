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
  const resposta = await fetch(`${API_URL}/conhecimento${caminho}`, { signal, cache: "no-store" });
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
