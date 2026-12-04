import type { Prisma } from '../../generated/prisma/client.ts';
import { prisma } from '../lib/prisma.ts';
import { falhar, inteiro, objeto, texto } from './validacao.ts';

export const estadosIdeia = ['IDEIAS', 'EM_VERIFICACAO', 'EM_PROCESSO', 'CONCLUIDO', 'NAO_IMPLEMENTAVEL'] as const;
type Estado = typeof estadosIdeia[number];
const estadoValido = (v: unknown): Estado => estadosIdeia.includes(v as Estado) ? v as Estado : falhar('Coluna de ideia inválida.');
const bloquear = (tx: Prisma.TransactionClient) => tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext('controle_notas:quadro_ideias'))`;
const listar = (tx: Prisma.TransactionClient) => tx.ideiaSistema.findMany({ where: { excluidoEm: null }, orderBy: [{ ordem: 'asc' }, { id: 'asc' }] });
export const listarIdeias = () => listar(prisma);
export async function criarIdeia(entrada: Record<string, unknown>) {
  objeto(entrada, ['titulo', 'descricao', 'estado', 'autor']);
  const titulo = texto(entrada.titulo, 'Título', 200, true)!, descricao = texto(entrada.descricao, 'Descrição', 10000) || '';
  const estado = estadoValido(entrada.estado ?? 'IDEIAS'), autor = texto(entrada.autor, 'Autor', 150);
  return prisma.$transaction(async tx => {
    await bloquear(tx);
    const ultima = await tx.ideiaSistema.aggregate({ where: { estado, excluidoEm: null }, _max: { ordem: true } });
    return tx.ideiaSistema.create({ data: { titulo, descricao, estado, autor, ordem: (ultima._max.ordem ?? -1) + 1 } });
  });
}
export async function editarIdeia(id: number, entrada: Record<string, unknown>) {
  objeto(entrada, ['titulo', 'descricao', 'estado', 'autor', 'revisaoAnterior', 'antesDeId']);
  const revisao = inteiro(entrada.revisaoAnterior, 'Revisão');
  return prisma.$transaction(async tx => {
    await bloquear(tx);
    const atual = await tx.ideiaSistema.findUnique({ where: { id } });
    if (!atual || atual.excluidoEm) falhar('Ideia não encontrada.', 404);
    if (atual.revisao !== revisao) falhar('Outro computador alterou esta ideia. Atualize o quadro antes de salvar; seu rascunho foi preservado.', 409);
    const titulo = entrada.titulo === undefined ? atual.titulo : texto(entrada.titulo, 'Título', 200, true)!;
    const descricao = entrada.descricao === undefined ? atual.descricao : texto(entrada.descricao, 'Descrição', 10000) || '';
    const estado = entrada.estado === undefined ? atual.estado : estadoValido(entrada.estado);
    const autor = entrada.autor === undefined ? atual.autor : texto(entrada.autor, 'Autor', 150);
    let ordem = atual.ordem;
    if (entrada.antesDeId !== undefined || estado !== atual.estado) {
      const antesDeId = entrada.antesDeId == null ? null : inteiro(entrada.antesDeId, 'Destino');
      const coluna = await tx.ideiaSistema.findMany({ where: { estado, excluidoEm: null, id: { not: id } }, orderBy: [{ ordem: 'asc' }, { id: 'asc' }] });
      const posicao = antesDeId === null ? coluna.length : coluna.findIndex(c => c.id === antesDeId);
      if (posicao < 0) falhar('A ideia de destino mudou de coluna. Atualize o quadro.', 409);
      const ids = coluna.map(c => c.id); ids.splice(posicao, 0, id); ordem = posicao;
      for (let i = 0; i < ids.length; i++) if (ids[i] !== id) await tx.ideiaSistema.update({ where: { id: ids[i] }, data: { ordem: i } });
    }
    return tx.ideiaSistema.update({ where: { id }, data: { titulo, descricao, estado, autor, ordem, revisao: { increment: 1 } } });
  });
}
export async function excluirIdeia(id: number, entrada: Record<string, unknown>) {
  objeto(entrada, ['revisaoAnterior', 'tituloConfirmado']);
  const revisao = inteiro(entrada.revisaoAnterior, 'Revisão'), titulo = texto(entrada.tituloConfirmado, 'Título confirmado', 200, true);
  return prisma.$transaction(async tx => {
    await bloquear(tx);
    const atual = await tx.ideiaSistema.findUnique({ where: { id } });
    if (!atual) falhar('Ideia não encontrada.', 404);
    if (atual.titulo !== titulo) falhar('Confira o título atual antes de excluir.', 409);
    if (atual.excluidoEm) return { excluido: true };
    if (atual.revisao !== revisao) falhar('A ideia foi alterada. Atualize o quadro antes de excluir.', 409);
    await tx.ideiaSistema.update({ where: { id }, data: { excluidoEm: new Date(), revisao: { increment: 1 } } });
    return { excluido: true };
  });
}
