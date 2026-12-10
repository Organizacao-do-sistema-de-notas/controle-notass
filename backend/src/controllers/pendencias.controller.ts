import type { Request, Response } from "express";

import {
  StatusPendencia,
  TipoHistoricoPendencia,
} from "../../generated/prisma/enums.ts";
import { acessarCadastro, ExclusaoClienteRecusada } from "../excel/cadastro-unico.ts";
import { usuarioAtual } from "../autenticacao/base.ts";
import { prisma } from "../lib/prisma.ts";
import { corpoValido, idValido, obterId } from "../utils/validacao-cliente.ts";
import { bloquearPendencia, relacoesPendencia } from "../services/historico-pendencia.service.ts";
import { bloquearCliente } from "../services/historico-contabilidade.service.ts";
import { gravarEstadoPendencia } from "../services/estado-pendencia.service.ts";

function competenciaValida(valor: unknown): valor is string {
  return typeof valor === "string" && /^\d{4}-(0[1-9]|1[0-2])$/.test(valor);
}

function statusValido(valor: unknown): valor is StatusPendencia {
  return typeof valor === "string" && Object.values(StatusPendencia).includes(valor as StatusPendencia);
}

function textoOpcional(valor: unknown): string | null {
  if (typeof valor !== "string") {
    return null;
  }

  const texto = valor.trim();
  return texto.length > 0 ? texto : null;
}

function autorValido(valor: unknown): boolean {
  return valor === undefined || valor === null || typeof valor === "string";
}

type EventoHistorico = {
  tipo: TipoHistoricoPendencia;
  valorAnterior: string | null;
  valorNovo: string | null;
  autor: string | null;
};

export async function listarPendencias(req: Request, res: Response): Promise<void> {
  const { competencia, status, clienteId } = req.query;

  if (competencia !== undefined && !competenciaValida(competencia)) {
    res.status(400).json({ erro: "Competência inválida. Use o formato AAAA-MM." });
    return;
  }

  if (status !== undefined && !statusValido(status)) {
    res.status(400).json({ erro: "Status de pendência inválido." });
    return;
  }

  let clienteIdNumero: number | undefined;

  if (clienteId !== undefined) {
    const id = obterId(clienteId);

    if (id === null) {
      res.status(400).json({ erro: "clienteId inválido." });
      return;
    }

    clienteIdNumero = id;
  }

  try {
    const pendencias = await prisma.pendencia.findMany({
      where: {
        competencia: competencia as string | undefined,
        status: status as StatusPendencia | undefined,
        clienteId: clienteIdNumero,
        retiradaEm: null,
        cliente: { excluidoEm: null },
      },
      include: {
        cliente: {
          include: {
            contabilidade: true,
          },
        },
      },
      orderBy: [
        {
          atualizadoEm: "desc",
        },
        {
          criadoEm: "desc",
        },
      ],
    });

    res.json(pendencias);
  } catch (erro) {
    console.error("Erro ao listar pendências:", erro);
    res.status(500).json({ erro: "Erro ao listar pendências." });
  }
}

export async function buscarPendenciaPorId(req: Request, res: Response): Promise<void> {
  const id = obterId(req.params.id);

  if (id === null) {
    res.status(400).json({ erro: "ID de pendência inválido." });
    return;
  }

  try {
    const pendencia = await prisma.pendencia.findUnique({
      where: { id, cliente: { excluidoEm: null } },
      include: relacoesPendencia,
    });

    if (!pendencia) {
      res.status(404).json({ erro: "Pendência não encontrada." });
      return;
    }

    res.json(pendencia);
  } catch (erro) {
    console.error("Erro ao buscar pendência:", erro);
    res.status(500).json({ erro: "Erro ao buscar pendência." });
  }
}

export async function listarHistoricoPendencia(req: Request, res: Response): Promise<void> {
  const id = obterId(req.params.id);

  if (id === null) {
    res.status(400).json({ erro: "ID de pendência inválido." });
    return;
  }

  try {
    const pendencia = await prisma.pendencia.findUnique({
      where: { id, cliente: { excluidoEm: null } },
      select: { id: true },
    });

    if (!pendencia) {
      res.status(404).json({ erro: "Pendência não encontrada." });
      return;
    }

    const historico = await prisma.historicoPendencia.findMany({
      where: {
        pendenciaId: id,
      },
      orderBy: [{ criadoEm: "desc" }, { id: "desc" }],
    });

    res.json(historico);
  } catch (erro) {
    console.error("Erro ao listar histórico da pendência:", erro);
    res.status(500).json({ erro: "Erro ao listar histórico da pendência." });
  }
}

export async function criarPendencia(req: Request, res: Response): Promise<void> {
  if (!corpoValido(req.body)) {
    res.status(400).json({ erro: "Dados inválidos." }); return;
  }
  const { clienteId, competencia, status, responsavel, observacao, autor } = req.body;

  if (!idValido(clienteId)) {
    res.status(400).json({ erro: "clienteId é obrigatório e deve ser um número inteiro positivo." });
    return;
  }

  if (!competenciaValida(competencia)) {
    res.status(400).json({ erro: "Competência inválida. Use o formato AAAA-MM." });
    return;
  }

  if (status !== undefined && !statusValido(status)) {
    res.status(400).json({ erro: "Status de pendência inválido." });
    return;
  }

  if (responsavel !== undefined && responsavel !== null && typeof responsavel !== "string") {
    res.status(400).json({ erro: "Responsável inválido." });
    return;
  }

  if (observacao !== undefined && observacao !== null && typeof observacao !== "string") {
    res.status(400).json({ erro: "Observação inválida." });
    return;
  }

  if (!autorValido(autor)) {
    res.status(400).json({ erro: "Autor inválido." });
    return;
  }

  try {
    const cliente = await prisma.cliente.findUnique({
      where: { id: clienteId, excluidoEm: null },
    });

    if (!cliente) {
      res.status(404).json({ erro: "Cliente não encontrado." });
      return;
    }

    const existente = await prisma.pendencia.findUnique({
      where: {
        clienteId_competencia: {
          clienteId,
          competencia,
        },
      },
    });

    if (existente?.retiradaEm) {
      await acessarCadastro({ alteracoes: [{ tipo: 'incluirClienteMes', clienteId, competencia }] });
      res.status(201).json(await prisma.pendencia.findUniqueOrThrow({ where: { id: existente.id }, include: relacoesPendencia }));
      return;
    }
    if (existente) {
      res.status(409).json({
        erro: "Já existe uma pendência para este cliente nesta competência.",
        pendenciaId: existente.id,
      });
      return;
    }

    const statusInicial = status ?? StatusPendencia.PENDENTE;
    const responsavelInicial = textoOpcional(responsavel);
    const observacaoInicial = textoOpcional(observacao);
    const autorHistorico = textoOpcional(autor);

    const eventosHistorico: EventoHistorico[] = [
      {
        tipo: TipoHistoricoPendencia.CRIACAO,
        valorAnterior: null,
        valorNovo: statusInicial,
        autor: autorHistorico,
      },
    ];

    if (responsavelInicial !== null) {
      eventosHistorico.push({
        tipo: TipoHistoricoPendencia.RESPONSAVEL,
        valorAnterior: null,
        valorNovo: responsavelInicial,
        autor: autorHistorico,
      });
    }

    if (observacaoInicial !== null) {
      eventosHistorico.push({
        tipo: TipoHistoricoPendencia.OBSERVACAO,
        valorAnterior: null,
        valorNovo: observacaoInicial,
        autor: autorHistorico,
      });
    }

    const pendencia = await prisma.$transaction(async tx => {
      if (!await bloquearCliente(tx, clienteId)) return null;
      return tx.pendencia.create({
        data: {
          clienteId,
          competencia,
          status: statusInicial,
          responsavel: responsavelInicial,
          observacao: observacaoInicial,
          concluidoEm: statusInicial === StatusPendencia.CONCLUIDO ? new Date() : null,
          historico: {
            create: eventosHistorico,
          },
        },
        include: relacoesPendencia,
      });
    });

    if (!pendencia) { res.status(404).json({ erro: "Cliente não encontrado." }); return; }
    res.status(201).json(pendencia);
  } catch (erro) {
    // The unique database constraint also handles requests that passed the
    // pre-check at the same time. Return the existing conflict response.
    if (erro && typeof erro === "object" && "code" in erro && erro.code === "P2002") {
      const existente = await prisma.pendencia.findUnique({ where: { clienteId_competencia: { clienteId, competencia } } });
      if (existente) {
        res.status(409).json({ erro: "Já existe uma pendência para este cliente nesta competência.", pendenciaId: existente.id });
        return;
      }
    }
    console.error("Erro ao criar pendência:", erro);
    res.status(500).json({ erro: "Erro ao criar pendência." });
  }
}

export async function atualizarPendencia(req: Request, res: Response): Promise<void> {
  const id = obterId(req.params.id);

  if (id === null) {
    res.status(400).json({ erro: "ID de pendência inválido." });
    return;
  }

  if (!corpoValido(req.body)) {
    res.status(400).json({ erro: "Dados inválidos." }); return;
  }
  const { status, responsavel, observacao, autor } = req.body;

  if (status !== undefined && !statusValido(status)) {
    res.status(400).json({ erro: "Status de pendência inválido." });
    return;
  }

  if (responsavel !== undefined && responsavel !== null && typeof responsavel !== "string") {
    res.status(400).json({ erro: "Responsável inválido." });
    return;
  }

  if (observacao !== undefined && observacao !== null && typeof observacao !== "string") {
    res.status(400).json({ erro: "Observação inválida." });
    return;
  }

  if (!autorValido(autor)) {
    res.status(400).json({ erro: "Autor inválido." });
    return;
  }

  if (status === undefined && responsavel === undefined && observacao === undefined) {
    res.status(400).json({ erro: "Nenhum campo foi informado para atualização." });
    return;
  }

  try {
    const pendencia = await prisma.$transaction(async (tx) => {
      const existente = await bloquearPendencia(tx, id);
      if (!existente) return null;
      if (existente.retiradaEm) throw new ExclusaoClienteRecusada(409, 'Cliente retirado deste mês. Atualize a tela antes de editar.');
      const responsavelNovo = responsavel !== undefined ? textoOpcional(responsavel) : existente.responsavel;
      const observacaoNova = observacao !== undefined ? textoOpcional(observacao) : existente.observacao;
      const autorHistorico = textoOpcional(autor);
      const eventosHistorico: EventoHistorico[] = [];
      if (responsavel !== undefined && responsavelNovo !== existente.responsavel) {
        eventosHistorico.push({ tipo: TipoHistoricoPendencia.RESPONSAVEL, valorAnterior: existente.responsavel, valorNovo: responsavelNovo, autor: autorHistorico });
      }
      if (observacao !== undefined && observacaoNova !== existente.observacao) {
        eventosHistorico.push({ tipo: TipoHistoricoPendencia.OBSERVACAO, valorAnterior: existente.observacao, valorNovo: observacaoNova, autor: autorHistorico });
      }
      const instante = new Date(); // After the row lock, not transaction start.
      if (status !== undefined) await gravarEstadoPendencia(tx, existente, status, autorHistorico, instante);
      if (eventosHistorico.length > 0) {
        await tx.pendencia.update({
          where: { id },
          data: {
            responsavel: responsavel !== undefined ? responsavelNovo : undefined,
            observacao: observacao !== undefined ? observacaoNova : undefined,
          },
        });
        for (const evento of eventosHistorico) {
          await tx.historicoPendencia.create({ data: { pendenciaId: id, ...evento, criadoEm: instante } });
        }
      }
      return tx.pendencia.findUnique({ where: { id }, include: relacoesPendencia });
    });

    if (!pendencia) { res.status(404).json({ erro: "Pendência não encontrada." }); return; }
    res.json(pendencia);
  } catch (erro) {
    if (erro instanceof ExclusaoClienteRecusada) { res.status(erro.status).json({ erro: erro.message }); return; }
    console.error("Erro ao atualizar pendência:", erro);
    res.status(500).json({ erro: "Erro ao atualizar pendência." });
  }
}

// Retira somente a participação mensal. Nunca altera Cliente.excluidoEm.
export async function retirarClienteDoMes(req: Request, res: Response): Promise<void> {
  if (!corpoValido(req.body) || Object.keys(req.body).some(c => !['clienteId', 'competencia', 'nomeConfirmado', 'autor'].includes(c))) {
    res.status(400).json({ erro: 'Dados inválidos.' }); return;
  }
  const { clienteId, competencia, nomeConfirmado, autor } = req.body;
  if (!idValido(clienteId) || !competenciaValida(competencia) || typeof nomeConfirmado !== 'string' || !nomeConfirmado.trim() || nomeConfirmado.length > 200 || !autorValido(autor)) {
    res.status(400).json({ erro: 'Informe cliente, competência e nome confirmado válidos.' }); return;
  }
  try {
    const resposta = await acessarCadastro({ retirarDoMes: { clienteId, competencia, nomeConfirmado, autor: usuarioAtual()?.nome ?? textoOpcional(autor) } });
    res.json({ ...resposta, id: clienteId, clienteId, competencia, retirado: true });
  } catch (erro) {
    if (erro instanceof ExclusaoClienteRecusada) { res.status(erro.status).json({ erro: erro.message }); return; }
    console.error('Erro ao retirar cliente do mês:', erro);
    res.status(500).json({ erro: 'Não foi possível retirar o cliente deste mês.' });
  }
}
