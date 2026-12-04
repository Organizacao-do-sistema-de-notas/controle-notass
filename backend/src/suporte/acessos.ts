import type { Prisma } from '../../generated/prisma/client.ts';
import { prisma } from '../lib/prisma.ts';
import { falhar, inteiro, normalizar, objeto, texto } from './validacao.ts';

const clienteResumo = { select: { id: true, nome: true, excluidoEm: true } } as const;
const visivel = { excluidoEm: null, OR: [{ clienteId: null }, { cliente: { excluidoEm: null } }] } satisfies Prisma.AcessoRemotoWhereInput;
export function validarAcesso(entrada: Record<string, unknown>) {
  const nome = texto(entrada.nome, 'Nome do acesso', 200, true)!;
  const cidade = texto(entrada.cidade, 'Cidade', 150);
  if (!['ANYDESK', 'RUSTDESK'].includes(entrada.provedor as string)) falhar('Selecione AnyDesk ou RustDesk.');
  const idRemoto = texto(entrada.idRemoto, 'ID remoto', 32, true)!.replace(/[\s-]/g, '');
  if (!/^\d{6,16}$/.test(idRemoto)) falhar('Informe o ID remoto com 6 a 16 dígitos.');
  const clienteId = entrada.clienteId == null ? null : inteiro(entrada.clienteId, 'Cliente');
  if (entrada.interno !== undefined && typeof entrada.interno !== 'boolean') falhar('A indicação de acesso interno é inválida.');
  return { nome, cidade, idRemoto, clienteId, provedor: entrada.provedor as 'ANYDESK' | 'RUSTDESK', interno: entrada.interno === true };
}
export function linkAcesso(provedor: 'ANYDESK' | 'RUSTDESK', id: string) {
  if (!/^\d{6,16}$/.test(id)) return null;
  return provedor === 'ANYDESK' ? `anydesk:${id}` : `rustdesk://connection/new/${id}`;
}
const dto = <T extends { provedor: 'ANYDESK' | 'RUSTDESK'; idRemoto: string }>(r: T) => ({ ...r, link: linkAcesso(r.provedor, r.idRemoto) });
async function bloquearClientes(tx: Prisma.TransactionClient, ids: Array<number | null>) {
  for (const id of [...new Set(ids.filter((id): id is number => id !== null))].sort((a, b) => a - b)) await tx.$queryRaw`SELECT id FROM "Cliente" WHERE id=${id} FOR UPDATE`;
}
async function conferirCliente(tx: Prisma.TransactionClient, id: number | null) {
  if (id !== null && !await tx.cliente.findFirst({ where: { id, excluidoEm: null } })) falhar('Cliente não encontrado.', 404);
}
export async function listarAcessos(query: Record<string, unknown>) {
  objeto(query, ['busca', 'clienteId', 'provedor', 'interno', 'semVinculo']);
  const where: Prisma.AcessoRemotoWhereInput = { AND: [visivel] };
  if (query.clienteId !== undefined) where.clienteId = inteiro(Number(query.clienteId), 'Cliente');
  if (query.provedor !== undefined) {
    if (!['ANYDESK', 'RUSTDESK'].includes(query.provedor as string)) falhar('Provedor inválido.');
    where.provedor = query.provedor as 'ANYDESK' | 'RUSTDESK';
  }
  if (query.interno !== undefined) {
    if (!['true', 'false'].includes(query.interno as string)) falhar('Filtro de acesso interno inválido.');
    where.interno = query.interno === 'true';
  }
  if (query.semVinculo === 'true') where.clienteId = null;
  else if (query.semVinculo !== undefined && query.semVinculo !== 'false') falhar('Filtro de vínculo inválido.');
  const busca = normalizar(texto(query.busca, 'Busca', 200) || '').split(/\s+/).filter(Boolean);
  const acessos = await prisma.acessoRemoto.findMany({ where, include: { cliente: clienteResumo }, orderBy: { id: 'asc' }, take: 5000 });
  return acessos.filter(r => busca.every(t => normalizar([r.nome, r.cidade || '', r.idRemoto, r.cliente?.nome || ''].join(' ')).includes(t))).map(dto);
}
export async function criarAcesso(entrada: Record<string, unknown>) {
  objeto(entrada, ['nome', 'cidade', 'provedor', 'idRemoto', 'clienteId', 'interno']);
  const dados = validarAcesso(entrada);
  return prisma.$transaction(async tx => {
    await bloquearClientes(tx, [dados.clienteId]); await conferirCliente(tx, dados.clienteId);
    return dto(await tx.acessoRemoto.create({ data: dados, include: { cliente: clienteResumo } }));
  });
}
export async function editarAcesso(id: number, entrada: Record<string, unknown>) {
  objeto(entrada, ['nome', 'cidade', 'provedor', 'idRemoto', 'clienteId', 'interno', 'revisaoAnterior']);
  const revisao = inteiro(entrada.revisaoAnterior, 'Revisão');
  const dados = validarAcesso(entrada);
  return prisma.$transaction(async tx => {
    const previo = await tx.acessoRemoto.findUnique({ where: { id } });
    if (!previo || previo.excluidoEm) falhar('Acesso não encontrado.', 404);
    await bloquearClientes(tx, [previo.clienteId, dados.clienteId]);
    await tx.$queryRaw`SELECT id FROM "AcessoRemoto" WHERE id=${id} FOR UPDATE`;
    const atual = await tx.acessoRemoto.findUnique({ where: { id } });
    if (!atual || atual.excluidoEm) falhar('Acesso não encontrado.', 404);
    if (atual.revisao !== revisao) falhar('Outro computador alterou este acesso. Atualize a lista antes de salvar; seu rascunho foi preservado.', 409);
    await conferirCliente(tx, dados.clienteId);
    return dto(await tx.acessoRemoto.update({ where: { id }, data: { ...dados, revisao: { increment: 1 } }, include: { cliente: clienteResumo } }));
  });
}
export async function excluirAcesso(id: number, entrada: Record<string, unknown>) {
  objeto(entrada, ['revisaoAnterior', 'nomeConfirmado']);
  const revisao = inteiro(entrada.revisaoAnterior, 'Revisão'), nome = texto(entrada.nomeConfirmado, 'Nome confirmado', 200, true);
  return prisma.$transaction(async tx => {
    await tx.$queryRaw`SELECT id FROM "AcessoRemoto" WHERE id=${id} FOR UPDATE`;
    const atual = await tx.acessoRemoto.findUnique({ where: { id } });
    if (!atual) falhar('Acesso não encontrado.', 404);
    if (atual.nome !== nome) falhar('Confira o nome atual do acesso antes de excluir.', 409);
    if (atual.excluidoEm) return { excluido: true };
    if (atual.revisao !== revisao) falhar('Este acesso foi alterado. Atualize a lista antes de excluir.', 409);
    await tx.acessoRemoto.update({ where: { id }, data: { excluidoEm: new Date(), revisao: { increment: 1 } } });
    return { excluido: true };
  });
}
