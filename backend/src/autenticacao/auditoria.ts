import type { Prisma } from '../../generated/prisma/client.ts';
import { prisma } from '../lib/prisma.ts';
import { usuarioAtual, exigir, objeto, inteiro } from './base.ts';
export async function registrarSeguranca(tx: Prisma.TransactionClient, acao: string, alvoId: number | null, detalhes: Prisma.InputJsonObject = {}, identidade = usuarioAtual()) {
  return tx.eventoAuditoria.create({ data: { usuarioId: identidade?.id, usuarioNome: identidade?.nome, acao, recurso: 'USUARIOS', alvoId: alvoId === null ? null : String(alvoId), estado: ['LOGIN_RECUSADO', 'LOGIN_LIMITADO'].includes(acao) ? 'RECUSADO' : 'CONCLUIDO', concluidoEm: new Date(), detalhes } });
}
export async function listarAuditoria(entrada: unknown) {
  const q = objeto(entrada, ['usuarioId', 'recurso', 'estado', 'de', 'ate', 'pagina', 'limite']);
  const numero = (v: unknown, padrao: number) => v === undefined ? padrao : typeof v === 'string' && /^\d+$/.test(v) ? inteiro(Number(v)) : inteiro(v);
  const pagina = numero(q.pagina, 1), limite = numero(q.limite, 30);
  exigir(pagina <= 10000 && limite <= 100, 'Página ou limite inválido.');
  const where: Prisma.EventoAuditoriaWhereInput = {};
  if (q.usuarioId !== undefined) where.usuarioId = numero(q.usuarioId, 1);
  if (q.recurso !== undefined) { exigir(typeof q.recurso === 'string' && /^[A-Z_]{1,80}$/.test(q.recurso), 'Recurso inválido.'); where.recurso = q.recurso; }
  if (q.estado !== undefined) { exigir(['INICIADO', 'CONCLUIDO', 'RECUSADO', 'FALHA'].includes(q.estado as string), 'Estado inválido.'); where.estado = q.estado as 'INICIADO'; }
  if (q.de !== undefined || q.ate !== undefined) {
    const data = (v: unknown) => { exigir(typeof v === 'string' && /^\d{4}-\d{2}-\d{2}T/.test(v) && /(?:Z|[+-]\d{2}:\d{2})$/.test(v) && Number.isFinite(Date.parse(v)), 'Informe uma data ISO com fuso horário.'); return new Date(v); };
    const de = q.de === undefined ? undefined : data(q.de), ate = q.ate === undefined ? undefined : data(q.ate);
    exigir(!de || !ate || de <= ate, 'Intervalo de datas inválido.'); where.criadoEm = { gte: de, lte: ate };
  }
  const [total, itens] = await prisma.$transaction([prisma.eventoAuditoria.count({ where }), prisma.eventoAuditoria.findMany({ where, orderBy: [{ criadoEm: 'desc' }, { id: 'desc' }], skip: (pagina - 1) * limite, take: limite })]);
  return { total, pagina, limite, itens };
}
