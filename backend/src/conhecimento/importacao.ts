import { isDeepStrictEqual } from 'node:util';
import type { Prisma, PrismaClient } from '../../generated/prisma/client.ts';
import { validarDestinoLocal } from '../importacao/importar-confere.ts';
import { criarNaTransacao, dadosDa } from './persistencia.ts';
import { autor as validarAutor, campos } from './validacao.ts';
import type { LoteAnotacoes } from './arquivo-importacao.ts';

export type AcaoImportacao = { origem: string; referenciaOrigem: string; linha?: number; acao: 'CRIAR' | 'PRESERVAR' | 'CONFLITO'; anotacaoId?: number; editadaNoDestino?: boolean; arquivada?: boolean; motivo?: string };
export type PlanoAnotacoes = {
  hashArquivo: string;
  resumo: { total: number; criar: number; preservar: number; editadasNoDestino: number; arquivadasPreservadas: number; conflitos: number };
  anotacoes: AcaoImportacao[];
};
export class ImportacaoAnotacoesBloqueada extends Error {
  constructor(public plano: PlanoAnotacoes) { super('A importação tem divergências. Nenhuma anotação do lote foi gravada.'); }
}
async function montarPlano(tx: Prisma.TransactionClient, lote: LoteAnotacoes): Promise<PlanoAnotacoes> {
  const anotacoes: AcaoImportacao[] = [];
  for (const r of lote.registros) {
    const comum = { origem: r.dados.origem!, referenciaOrigem: r.dados.referenciaOrigem!, linha: r.linha };
    // Source identity remains discoverable after a manual metadata edit.
    const existentes = await tx.anotacaoConhecimento.findMany({
      where: { OR: [
        { origem: r.dados.origem, referenciaOrigem: r.dados.referenciaOrigem },
        { revisoes: { some: { AND: [
          { conteudo: { path: ['origem'], equals: r.dados.origem! } },
          { conteudo: { path: ['referenciaOrigem'], equals: r.dados.referenciaOrigem! } },
        ] } } },
      ] },
      include: { revisoes: { where: { numero: 1 }, select: { conteudo: true } } },
    });
    if (!existentes.length) { anotacoes.push({ ...comum, acao: 'CRIAR' }); continue; }
    if (existentes.length > 1) {
      anotacoes.push({ ...comum, acao: 'CONFLITO', motivo: 'Mais de uma anotação possui esta origem no cadastro ou histórico. Confira os registros antes de importar.' }); continue;
    }
    const anterior = existentes[0];
    const snapshot = anterior.revisoes[0]?.conteudo;
    const original = snapshot && typeof snapshot === 'object' && !Array.isArray(snapshot)
      ? Object.fromEntries(campos.map(campo => [campo, snapshot[campo]])) : null;
    if (!isDeepStrictEqual(original, r.dados)) {
      anotacoes.push({ ...comum, acao: 'CONFLITO', anotacaoId: anterior.id,
        motivo: original ? 'O conteúdo da origem difere da primeira revisão registrada. Confira o histórico antes de importar.' : 'A primeira revisão não está disponível para conferir a origem.' }); continue;
    }
    anotacoes.push({ ...comum, acao: 'PRESERVAR', anotacaoId: anterior.id, arquivada: anterior.arquivadaEm !== null,
      editadaNoDestino: !isDeepStrictEqual(dadosDa(anterior), r.dados) });
  }
  return { hashArquivo: lote.hashArquivo, anotacoes, resumo: { total: anotacoes.length,
    criar: anotacoes.filter(a => a.acao === 'CRIAR').length, preservar: anotacoes.filter(a => a.acao === 'PRESERVAR').length,
    editadasNoDestino: anotacoes.filter(a => a.acao === 'PRESERVAR' && a.editadaNoDestino).length,
    arquivadasPreservadas: anotacoes.filter(a => a.acao === 'PRESERVAR' && a.arquivada).length,
    conflitos: anotacoes.filter(a => a.acao === 'CONFLITO').length } };
}
export async function planejarLote(prisma: PrismaClient, lote: LoteAnotacoes): Promise<PlanoAnotacoes> {
  validarDestinoLocal(process.env.DATABASE_URL);
  return prisma.$transaction(async tx => {
    await tx.$executeRaw`SET TRANSACTION READ ONLY`;
    return montarPlano(tx, lote);
  }, { isolationLevel: 'RepeatableRead', timeout: 120000 });
}
export async function aplicarLote(prisma: PrismaClient, lote: LoteAnotacoes, autor: string): Promise<PlanoAnotacoes> {
  validarDestinoLocal(process.env.DATABASE_URL);
  const quem = validarAutor(autor);
  return prisma.$transaction(async tx => {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext('controle_notas:importacao_anotacoes'))`;
    const plano = await montarPlano(tx, lote);
    if (plano.resumo.conflitos) throw new ImportacaoAnotacoesBloqueada(plano);
    for (let i = 0; i < lote.registros.length; i++) {
      if (plano.anotacoes[i].acao !== 'CRIAR') continue;
      const nota = await criarNaTransacao(tx, lote.registros[i].dados, quem);
      plano.anotacoes[i].anotacaoId = nota.id;
    }
    return plano;
  }, { timeout: 120000 });
}
