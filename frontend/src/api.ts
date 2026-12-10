import type {
  Cliente,
  Contabilidade,
  HistoricoPendencia,
  MensagemContadorResponse,
  PainelMensal,
  StatusPendencia,
  FichaCliente,
  FrequenciaAcesso,
  ProcedimentoCliente,
} from "./types";
import type { RespostaExcel } from "./excel-compartilhado";

import { API_URL, fetchComSessao } from "./requisicao-sessao";
export { API_URL };

async function requisicao<T>(caminho: string, opcoes?: RequestInit): Promise<T> {
  const headers = new Headers(opcoes?.headers);

  if (opcoes?.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  const resposta = await fetchComSessao(`${API_URL}${caminho}`, {
    ...opcoes,
    cache: "no-store",
    headers,
  });

  if (!resposta.ok) {
    let mensagem = "Não foi possível concluir a solicitação.";

    try {
      const corpo = (await resposta.json()) as { erro?: string };
      mensagem = corpo.erro || mensagem;
    } catch {
      // Mantém a mensagem padrão quando a resposta não é JSON.
    }

    throw new Error(mensagem);
  }

  return resposta.json() as Promise<T>;
}

export function listarCompetencias(): Promise<string[]> {
  return requisicao<string[]>("/painel/competencias");
}

export function obterPainel(competencia: string): Promise<PainelMensal> {
  return requisicao<PainelMensal>(`/painel?competencia=${encodeURIComponent(competencia)}`);
}

export function listarClientes(): Promise<Cliente[]> {
  return requisicao<Cliente[]>("/clientes");
}

export function criarCliente(nome: string, contabilidadeId: number | null): Promise<Cliente> {
  return requisicao<Cliente>("/clientes", {
    method: "POST",
    body: JSON.stringify({ nome, contabilidadeId }),
  });
}

export function atualizarCliente(
  id: number,
  dados: Partial<Pick<Cliente, "nome" | "ativo" | "contabilidadeId">> & { autor?: string },
): Promise<Cliente> {
  return requisicao<Cliente>(`/clientes/${id}`, {
    method: "PATCH",
    body: JSON.stringify(dados),
  });
}

export function retirarClienteDoMes(clienteId: number, competencia: string, nomeConfirmado: string): Promise<RespostaExcel> {
  return requisicao('/pendencias/mes', {
    method: 'DELETE', body: JSON.stringify({ clienteId, competencia, nomeConfirmado }),
  });
}

export function excluirCliente(id: number, nomeConfirmado: string): Promise<RespostaExcel & { id: number; excluido: true }> {
  return requisicao(`/clientes/${id}`, {
    method: "DELETE",
    body: JSON.stringify({ nomeConfirmado }),
  });
}

export function listarContabilidades(): Promise<Contabilidade[]> {
  return requisicao<Contabilidade[]>("/contabilidades");
}

export function criarContabilidade(nome: string): Promise<Contabilidade> {
  return requisicao<Contabilidade>("/contabilidades", {
    method: "POST",
    body: JSON.stringify({ nome }),
  });
}

export function atualizarContabilidade(id: number, nome: string): Promise<Contabilidade> {
  return requisicao<Contabilidade>(`/contabilidades/${id}`, {
    method: "PATCH",
    body: JSON.stringify({ nome }),
  });
}

export function criarPendencia(dados: {
  clienteId: number;
  competencia: string;
  status: StatusPendencia;
  responsavel?: string;
  observacao?: string;
  autor?: string;
}): Promise<unknown> {
  return requisicao("/pendencias", {
    method: "POST",
    body: JSON.stringify(dados),
  });
}

export function listarHistoricoPendencia(id: number): Promise<HistoricoPendencia[]> {
  return requisicao<HistoricoPendencia[]>(`/pendencias/${id}/historico`);
}

export function obterMensagemContador(id: number): Promise<MensagemContadorResponse> {
  return requisicao<MensagemContadorResponse>(`/pendencias/${id}/mensagem`);
}

export function salvarMensagemContador(
  id: number,
  mensagem: string,
  autor?: string,
): Promise<MensagemContadorResponse> {
  return requisicao<MensagemContadorResponse>(`/pendencias/${id}/mensagem`, {
    method: "PUT",
    body: JSON.stringify({ mensagem, autor }),
  });
}

export function atualizarStatusPendencia(
  id: number,
  status: StatusPendencia,
  autor?: string,
): Promise<unknown> {
  return requisicao(`/pendencias/${id}`, {
    method: "PATCH",
    body: JSON.stringify({ status, autor }),
  });
}

export function obterFichaCliente(id: number): Promise<FichaCliente> {
  return requisicao<FichaCliente>(`/clientes/${id}/ficha`);
}

export function atualizarFichaCliente(id: number, dados: {
  frequenciaAcesso?: FrequenciaAcesso;
  observacoesPermanentes?: string | null;
  informacoesAdicionais?: string | null;
  valoresAnteriores?: { informacoesAdicionais?: string; nomesAlternativos?: string[] };
  modeloMensagem?: string | null;
  nomesAlternativos?: string[];
  contabilidadeId?: number | null;
  autor?: string;
}): Promise<FichaCliente> {
  return requisicao<FichaCliente>(`/clientes/${id}/ficha`, {
    method: "PATCH",
    body: JSON.stringify(dados),
  });
}

export function atualizarContabilidadeCliente(
  id: number, contabilidadeId: number | null, autor?: string,
): Promise<Cliente> {
  return requisicao<Cliente>(`/clientes/${id}`, {
    method: "PATCH",
    body: JSON.stringify({ contabilidadeId, autor }),
  });
}

export function criarProcedimentoCliente(
  clienteId: number, titulo: string, descricao: string,
): Promise<ProcedimentoCliente> {
  return requisicao<ProcedimentoCliente>(`/clientes/${clienteId}/procedimentos`, {
    method: "POST",
    body: JSON.stringify({ titulo, descricao }),
  });
}

export function atualizarProcedimentoCliente(
  clienteId: number, procedimentoId: number,
  dados: { titulo?: string; descricao?: string; ativo?: boolean },
): Promise<ProcedimentoCliente> {
  return requisicao<ProcedimentoCliente>(`/clientes/${clienteId}/procedimentos/${procedimentoId}`, {
    method: "PATCH",
    body: JSON.stringify(dados),
  });
}
