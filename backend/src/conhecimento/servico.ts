import { isDeepStrictEqual } from 'node:util';
import type { AnotacaoConhecimento, Prisma } from '../../generated/prisma/client.ts';
import { prisma } from '../lib/prisma.ts';
import { bloquearCliente } from '../services/historico-contabilidade.service.ts';
import { idValido } from '../utils/validacao-cliente.ts';
import { campos, ErroAnotacao, estados, inteiroQuery, normalizar, objeto, paginacao, texto, tipos, validarDados } from './validacao.ts';
import type { DadosAnotacao } from './validacao.ts';

const dadosDa = (nota: AnotacaoConhecimento): DadosAnotacao => Object.fromEntries(campos.map(campo => [campo, nota[campo]])) as DadosAnotacao;
const dto = ({ textoBusca: _busca, ...nota }: AnotacaoConhecimento) => nota;
const indice = (dados: DadosAnotacao) => normalizar([dados.titulo, dados.descricao, ...dados.etapas, dados.erro ?? '', dados.solucao ?? '', dados.sistema ?? '', dados.versaoSistema ?? ''].join(' '));
const visivel = { OR: [{ clienteId: null }, { cliente: { excluidoEm: null } }] } satisfies Prisma.AnotacaoConhecimentoWhereInput;
const metadados = { id: true, titulo: true, tipo: true, clienteId: true, sistema: true, versaoSistema: true,
  independenteVersao: true, estado: true, revisao: true, origem: true, referenciaOrigem: true,
  arquivadaEm: true, criadoEm: true, atualizadoEm: true } as const;

async function registrar(tx: Prisma.TransactionClient, nota: AnotacaoConhecimento, acao: 'CRIACAO' | 'EDICAO' | 'ARQUIVAMENTO', autor: string) {
  const conteudo = JSON.parse(JSON.stringify(dto(nota))) as Prisma.InputJsonValue;
  await tx.revisaoAnotacaoConhecimento.create({ data: { anotacaoId: nota.id, numero: nota.revisao, acao, autor, conteudo, criadoEm: new Date() } });
}
async function clienteValido(tx: Prisma.TransactionClient, id: number | null) {
  if (id !== null && !await tx.cliente.findUnique({ where: { id, excluidoEm: null } })) throw new ErroAnotacao(404, 'Cliente não encontrado.');
}
async function bloquearNota(tx: Prisma.TransactionClient, id: number, novoCliente?: number | null) {
  const previa = await tx.anotacaoConhecimento.findUnique({ where: { id } });
  if (!previa) throw new ErroAnotacao(404, 'Anotação não encontrada.');
  // Same client-first lock order as the existing invoice/client operations.
  const ids = [...new Set([previa.clienteId, novoCliente].filter((valor): valor is number => typeof valor === 'number'))].sort((a, b) => a - b);
  for (const clienteId of ids) await bloquearCliente(tx, clienteId, true);
  await tx.$queryRaw`SELECT "id" FROM "AnotacaoConhecimento" WHERE "id" = ${id} FOR UPDATE`;
  const atual = await tx.anotacaoConhecimento.findUnique({ where: { id } });
  if (!atual) throw new ErroAnotacao(404, 'Anotação não encontrada.');
  return atual;
}
export async function criar(dados: DadosAnotacao, autor: string) {
  return prisma.$transaction(async tx => {
    if (dados.clienteId !== null) await bloquearCliente(tx, dados.clienteId);
    await clienteValido(tx, dados.clienteId);
    const nota = await tx.anotacaoConhecimento.create({ data: { ...dados, textoBusca: indice(dados) } });
    await registrar(tx, nota, 'CRIACAO', autor);
    return dto(nota);
  });
}
export async function obter(id: number) {
  const nota = await prisma.anotacaoConhecimento.findUnique({ where: { id } });
  if (!nota) throw new ErroAnotacao(404, 'Anotação não encontrada.');
  return dto(nota);
}
export async function editar(id: number, corpo: Record<string, unknown>, revisaoAnterior: number, autor: string) {
  if (!campos.some(campo => Object.hasOwn(corpo, campo))) throw new ErroAnotacao(400, 'Informe ao menos um campo da anotação.');
  if (Object.hasOwn(corpo, 'clienteId') && corpo.clienteId !== null && !idValido(corpo.clienteId)) throw new ErroAnotacao(400, 'clienteId inválido.');
  return prisma.$transaction(async tx => {
    const atual = await bloquearNota(tx, id, corpo.clienteId as number | null | undefined);
    if (atual.arquivadaEm) throw new ErroAnotacao(409, 'Esta anotação está arquivada. Seu conteúdo permanece no histórico.');
    const antes = dadosDa(atual);
    const entrada = { ...corpo };
    const revisadoSemDeclaracao = atual.estado === 'REVISADO' && !Object.hasOwn(corpo, 'estado');
    if (revisadoSemDeclaracao) entrada.estado = 'RASCUNHO';
    const dados = validarDados(entrada, antes);
    if (revisadoSemDeclaracao && campos.filter(campo => campo !== 'estado').every(campo => isDeepStrictEqual(dados[campo], antes[campo]))) dados.estado = atual.estado;
    // A retry of an already applied edit does not add a duplicate revision.
    if (isDeepStrictEqual(dados, antes)) return dto(atual);
    if (atual.revisao !== revisaoAnterior) throw new ErroAnotacao(409, 'Outro computador alterou esta anotação. Recarregue a revisão atual antes de salvar; seu rascunho não foi aplicado.');
    await clienteValido(tx, dados.clienteId);
    const nota = await tx.anotacaoConhecimento.update({ where: { id }, data: { ...dados, textoBusca: indice(dados), revisao: { increment: 1 } } });
    await registrar(tx, nota, 'EDICAO', autor);
    return dto(nota);
  });
}
export async function arquivar(id: number, revisaoAnterior: number, tituloConfirmado: string, autor: string) {
  return prisma.$transaction(async tx => {
    const atual = await bloquearNota(tx, id);
    if (tituloConfirmado !== atual.titulo) throw new ErroAnotacao(409, 'Confirme o título atual da anotação antes de excluir.');
    if (atual.arquivadaEm) return dto(atual);
    if (atual.revisao !== revisaoAnterior) throw new ErroAnotacao(409, 'A anotação foi alterada. Confira a revisão atual antes de excluir.');
    const nota = await tx.anotacaoConhecimento.update({ where: { id }, data: { arquivadaEm: new Date(), revisao: { increment: 1 } } });
    await registrar(tx, nota, 'ARQUIVAMENTO', autor);
    return dto(nota);
  });
}
export async function historico(id: number, query: Record<string, unknown>) {
  objeto(query, ['pagina', 'limite']);
  const { pagina, limite, skip } = paginacao(query);
  return prisma.$transaction(async tx => {
    if (!await tx.anotacaoConhecimento.findUnique({ where: { id } })) throw new ErroAnotacao(404, 'Anotação não encontrada.');
    const where = { anotacaoId: id };
    const itens = await tx.revisaoAnotacaoConhecimento.findMany({ where, orderBy: { numero: 'desc' }, skip, take: limite });
    return { itens, total: await tx.revisaoAnotacaoConhecimento.count({ where }), pagina, limite };
  }, { isolationLevel: 'RepeatableRead' });
}
export async function listar(query: Record<string, unknown>) {
  objeto(query, ['busca', 'tipo', 'estado', 'clienteId', 'escopo', 'sistema', 'versaoSistema', 'origem', 'referenciaOrigem', 'incluirArquivadas', 'pagina', 'limite']);
  const { pagina, limite, skip } = paginacao(query);
  const where: Prisma.AnotacaoConhecimentoWhereInput = { AND: [visivel] };
  if (query.incluirArquivadas !== undefined && !['true', 'false'].includes(query.incluirArquivadas as string)) throw new ErroAnotacao(400, 'incluirArquivadas deve ser true ou false.');
  if (query.incluirArquivadas !== 'true') where.arquivadaEm = null;
  if (query.clienteId !== undefined) where.clienteId = inteiroQuery(query.clienteId, 'Cliente');
  if (query.escopo !== undefined) {
    if (!['GERAL', 'CLIENTE', 'TODOS'].includes(query.escopo as string)) throw new ErroAnotacao(400, 'Escopo inválido.');
    if (query.escopo === 'GERAL') {
      if (query.clienteId !== undefined) throw new ErroAnotacao(400, 'Escopo geral não aceita clienteId.');
      where.clienteId = null;
    } else if (query.escopo === 'CLIENTE' && query.clienteId === undefined) where.clienteId = { not: null };
  }
  if (query.tipo !== undefined) {
    if (!tipos.includes(query.tipo as DadosAnotacao['tipo'])) throw new ErroAnotacao(400, 'Tipo inválido.');
    where.tipo = query.tipo as DadosAnotacao['tipo'];
  }
  if (query.estado !== undefined) {
    if (!estados.includes(query.estado as DadosAnotacao['estado'])) throw new ErroAnotacao(400, 'Estado inválido.');
    where.estado = query.estado as DadosAnotacao['estado'];
  }
  for (const campo of ['sistema', 'versaoSistema', 'origem', 'referenciaOrigem'] as const) {
    if (query[campo] !== undefined) where[campo] = texto(query[campo], campo, campo === 'referenciaOrigem' ? 200 : campo === 'origem' ? 150 : 100, true)!;
  }
  if (query.busca !== undefined) {
    const termos = normalizar(texto(query.busca, 'Busca', 200) ?? '').split(' ').filter(Boolean);
    (where.AND as Prisma.AnotacaoConhecimentoWhereInput[]).push(...termos.map(termo => ({ textoBusca: { contains: termo.replace(/[\\%_]/g, '\\$&') } })));
  }
  return prisma.$transaction(async tx => ({ itens: await tx.anotacaoConhecimento.findMany({ where, select: metadados, orderBy: { id: 'asc' }, skip, take: limite }),
    total: await tx.anotacaoConhecimento.count({ where }), pagina, limite }), { isolationLevel: 'RepeatableRead' });
}
export async function consultar(query: Record<string, unknown>) {
  objeto(query, ['sistema', 'versaoSistema', 'clienteId', 'pagina', 'limite']);
  const sistema = texto(query.sistema, 'Sistema', 100, true)!;
  const versaoSistema = texto(query.versaoSistema, 'Versão do sistema', 100);
  const clienteId = query.clienteId === undefined ? null : inteiroQuery(query.clienteId, 'Cliente');
  const { pagina, limite, skip } = paginacao(query);
  return prisma.$transaction(async tx => {
    await clienteValido(tx, clienteId);
    const base: Prisma.AnotacaoConhecimentoWhereInput = { estado: 'REVISADO', arquivadaEm: null,
      sistema: { equals: sistema, mode: 'insensitive' }, OR: [{ clienteId: null }, ...(clienteId === null ? [] : [{ clienteId }])] };
    const versoes = await tx.anotacaoConhecimento.findMany({ where: { AND: [base, { versaoSistema: { not: null } }] }, distinct: ['versaoSistema'], select: { versaoSistema: true }, orderBy: { versaoSistema: 'asc' } });
    const where: Prisma.AnotacaoConhecimentoWhereInput = { AND: [base, versaoSistema ? { OR: [{ versaoSistema }, { independenteVersao: true }] } : { independenteVersao: true }] };
    const itens = await tx.anotacaoConhecimento.findMany({ where, orderBy: { id: 'asc' }, skip, take: limite });
    const necessitaVersao = !versaoSistema && versoes.length > 0;
    return { sistema, versaoSistema, clienteId, necessitaVersao, versoesDisponiveis: versoes.map(item => item.versaoSistema),
      mensagem: necessitaVersao ? 'Informe a versão do sistema para consultar as instruções específicas. As anotações retornadas são independentes de versão.' : null,
      itens: itens.map(dto), total: await tx.anotacaoConhecimento.count({ where }), pagina, limite };
  }, { isolationLevel: 'RepeatableRead' });
}
