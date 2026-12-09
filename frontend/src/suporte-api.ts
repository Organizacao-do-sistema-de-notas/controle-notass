import { fetchComSessao } from "./requisicao-sessao";
import { API_URL } from './api';

export class ErroSuporteApi extends Error { constructor(public status: number, mensagem: string) { super(mensagem); } }
export async function suporteApi<T>(caminho: string, metodo = 'GET', dados?: unknown, signal?: AbortSignal): Promise<T> {
  const resposta = await fetchComSessao(`${API_URL}/suporte${caminho}`, { method: metodo, signal, cache: 'no-store',
    headers: dados === undefined ? undefined : { 'Content-Type': 'application/json' }, body: dados === undefined ? undefined : JSON.stringify(dados) });
  const corpo = await resposta.json().catch(() => null);
  if (!resposta.ok) throw new ErroSuporteApi(resposta.status, corpo?.erro || 'Não foi possível concluir a operação. Tente novamente.');
  return corpo as T;
}
export type ProvedorRemoto = 'ANYDESK' | 'RUSTDESK';
export type AcessoRemoto = { id: number; nome: string; cidade: string | null; provedor: ProvedorRemoto; idRemoto: string; clienteId: number | null;
  cliente: { id: number; nome: string } | null; interno: boolean; revisao: number; link: string; criadoEm: string; atualizadoEm: string };
export const colunasIdeias = { IDEIAS: 'Ideias', EM_VERIFICACAO: 'Em verificação', EM_PROCESSO: 'Em processo', CONCLUIDO: 'Concluído', NAO_IMPLEMENTAVEL: 'Não será possível implementar' } as const;
export type EstadoIdeia = keyof typeof colunasIdeias;
export type Ideia = { id: number; titulo: string; descricao: string; estado: EstadoIdeia; ordem: number; revisao: number; autor: string | null; criadoEm: string; atualizadoEm: string };
export type ProvedorIA = 'OPENAI' | 'GEMINI' | 'CLAUDE';
export type ContextoIA = { area: 'controle' | 'suporte'; tela: string; competencia?: string; sistema?: string; versaoSistema?: string; clienteId?: number; anotacaoId?: number; revisaoAnotacao?: number };
export type MensagemIA = { id: string; pedido: string; papel: 'usuario' | 'assistente' | 'erro'; texto: string; criadoEm: string; contexto: ContextoIA; provedor: ProvedorIA;
  fontes?: Array<{ id: number; titulo: string; revisao: number; estado?: 'RASCUNHO' | 'REVISADO'; sistema?: string | null; selecionada?: boolean }> };
export type ConversaIA = { id: string; mensagens: MensagemIA[]; revisao: number; pendente: string | null };
export type ConfigIA = { principal: ProvedorIA; provedores: Array<{ id: ProvedorIA; nome: string; modelo: string; configurado: boolean }> };
export type LimiteXml = { utilizadas: number; disponiveis: number; limite: number; bloqueadaAte: string | null };
export type IdentidadeCertificado = { cnpj: string; razaoSocial: string; uf: string | null; validoDe: string; validoAte: string; impressaoDigital: string; limite: LimiteXml };
export type ResultadoXml = { chave: string; status: string; mensagem: string; cStat?: string };
export type DownloadXml = { resultados: ResultadoXml[]; baixados: number; total: number; repetidas: number; arquivoBase64: string | null; nomeArquivo: string; limite: LimiteXml };
export const erroDa = (e: unknown) => e instanceof Error ? e.message : 'Não foi possível concluir a operação.';

export type LeituraAnotacaoIA = { anotacao: { id: number; titulo: string; revisao: number; estado: 'RASCUNHO' | 'REVISADO' } | null; carregando: boolean };
