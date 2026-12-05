import { createHash } from 'node:crypto';
import { isDeepStrictEqual } from 'node:util';
import type { Prisma } from '../../generated/prisma/client.ts';
import { prisma } from '../lib/prisma.ts';
import { bloquearCliente } from '../services/historico-contabilidade.service.ts';
import { criarNaTransacao, dadosDa } from './persistencia.ts';
import { editarNaTransacao } from './servico.ts';
import { autor as validarAutor, ErroAnotacao, objeto, revisao, texto, validarDados, type DadosAnotacao } from './validacao.ts';

type Identidade = { origem: string; referenciaOrigem: string };
type Destino = Identidade | { id: number };
type Registro = Identidade & { dados: Record<string, unknown>; destino?: Destino };
type Pacote = { versaoFormato: 2; registros: Registro[] };
type Item = Identidade & { indice: number; acao: 'CRIAR' | 'ATUALIZAR' | 'PRESERVAR' | 'CONFLITO'; anotacaoId: number | null; revisao: number | null; tituloAnterior: string | null; titulo: string; dados: DadosAnotacao | null; motivo: string | null };
const falhar = (m: string, status = 400): never => { throw new ErroAnotacao(status, m); };
const identidade = (v: Record<string, unknown>): Identidade => ({ origem: texto(v.origem, 'Origem', 150, true)!, referenciaOrigem: texto(v.referenciaOrigem, 'Referência', 200, true)! });
const camposTexto = ['tipo', 'titulo', 'descricao', 'etapas', 'erro', 'solucao', 'sistema'] as const;
function lerPacote(valor: unknown): Pacote {
  const p = objeto(valor, ['versaoFormato', 'registros']);
  if (p.versaoFormato !== 2 || !Array.isArray(p.registros) || !p.registros.length || p.registros.length > 20) falhar('Informe um pacote versão 2 com 1 a 20 textos.');
  const chaves = new Set<string>();
  const registros = (p.registros as unknown[]).map(v => {
    const r = objeto(v, ['origem', 'referenciaOrigem', 'dados', 'destino']), fonte = identidade(r), d = objeto(r.dados, camposTexto);
    // Textos importados nunca são promovidos automaticamente a revisados.
    const normalizados = validarDados({ ...d, ...fonte, estado: 'RASCUNHO' });
    const dados: Record<string, unknown> = Object.fromEntries(camposTexto.filter(c => Object.hasOwn(d, c)).map(c => [c, normalizados[c]]));
    const chave = JSON.stringify(fonte);
    if (chaves.has(chave)) falhar('Há origem/referência repetida no pacote.'); chaves.add(chave);
    let destino: Destino | undefined;
    if (r.destino !== undefined) {
      const a = objeto(r.destino, ['id', 'origem', 'referenciaOrigem']);
      if (a.id !== undefined) {
        if (a.origem !== undefined || a.referenciaOrigem !== undefined) falhar('Escolha o destino por ID ou por origem/referência.');
        destino = { id: revisao(a.id) };
      } else destino = identidade(a);
    }
    return { ...fonte, dados, ...(destino ? { destino } : {}) };
  });
  return { versaoFormato: 2, registros };
}
const hash = (p: Pacote) => createHash('sha256').update(JSON.stringify(p)).digest('hex');
const origemWhere = (i: Identidade): Prisma.AnotacaoConhecimentoWhereInput => ({ OR: [{ origem: i.origem, referenciaOrigem: i.referenciaOrigem }, { revisoes: { some: { AND: [
  { conteudo: { path: ['origem'], equals: i.origem } }, { conteudo: { path: ['referenciaOrigem'], equals: i.referenciaOrigem } },
] } } }] });
async function porOrigem(tx: Prisma.TransactionClient, i: Identidade) {
  return tx.anotacaoConhecimento.findMany({ where: origemWhere(i), take: 2, include: { revisoes: { where: { AND: [
    { conteudo: { path: ['origem'], equals: i.origem } }, { conteudo: { path: ['referenciaOrigem'], equals: i.referenciaOrigem } },
  ] }, select: { conteudo: true } } } });
}
async function plano(tx: Prisma.TransactionClient, p: Pacote) {
  const itens: Item[] = [], destinos = new Set<number>();
  for (const [indice, r] of p.registros.entries()) {
    const comum = { indice, origem: r.origem, referenciaOrigem: r.referenciaOrigem, titulo: String(r.dados.titulo), anotacaoId: null, revisao: null, tituloAnterior: null, dados: null };
    const conflitos = (motivo: string, nota?: { id: number; revisao: number; titulo: string }): Item => ({ ...comum, ...(nota ? { anotacaoId: nota.id, revisao: nota.revisao, tituloAnterior: nota.titulo } : {}), acao: 'CONFLITO', motivo });
    const fonte = await porOrigem(tx, r);
    if (fonte.length > 1) { itens.push(conflitos('Mais de uma anotação corresponde à origem no cadastro/histórico.')); continue; }
    if (fonte.length) {
      const nota = fonte[0], atual = dadosDa(nota);
      const iguais = (base: Record<string, unknown>) => Object.entries({ ...r.dados, origem: r.origem, referenciaOrigem: r.referenciaOrigem }).every(([c, v]) => isDeepStrictEqual(base[c], v));
      const importada = iguais(atual) || nota.revisoes.some(v => v.conteudo && typeof v.conteudo === 'object' && !Array.isArray(v.conteudo) && iguais(v.conteudo as Record<string, unknown>));
      if (!importada) { itens.push(conflitos('O conteúdo desta origem mudou. Edite a anotação existente; o pacote não irá sobrescrevê-la.', nota)); continue; }
      if (destinos.has(nota.id)) { itens.push(conflitos('Dois textos apontam para a mesma anotação.', nota)); continue; }
      destinos.add(nota.id);
      itens.push({ ...comum, acao: 'PRESERVAR', anotacaoId: nota.id, revisao: nota.revisao, tituloAnterior: nota.titulo, dados: atual, motivo: nota.arquivadaEm ? 'Já importada e arquivada; permanece arquivada.' : 'Já importada; edições posteriores permanecem preservadas.' });
      continue;
    }
    let alvo;
    if (r.destino) {
      const candidatos = 'id' in r.destino ? await tx.anotacaoConhecimento.findMany({ where: { id: r.destino.id } }) : await porOrigem(tx, r.destino);
      if (candidatos.length !== 1) { itens.push(conflitos(candidatos.length ? 'Destino ambíguo: confira o cadastro e o histórico.' : 'A anotação a atualizar não foi encontrada. Nada será duplicado.')); continue; }
      alvo = candidatos[0];
      if (alvo.arquivadaEm) { itens.push(conflitos('A anotação de destino está arquivada.', alvo)); continue; }
      if (destinos.has(alvo.id)) { itens.push(conflitos('Dois textos apontam para a mesma anotação.', alvo)); continue; }
      destinos.add(alvo.id);
    }
    const dados = validarDados({ ...r.dados, origem: r.origem, referenciaOrigem: r.referenciaOrigem, estado: 'RASCUNHO' }, alvo ? dadosDa(alvo) : undefined);
    if (dados.clienteId !== null && !await tx.cliente.findUnique({ where: { id: dados.clienteId, excluidoEm: null } })) {
      itens.push(conflitos('O cliente de contexto foi excluído. Confira a anotação antes de atualizar.', alvo)); continue;
    }
    itens.push({ ...comum, acao: alvo ? 'ATUALIZAR' : 'CRIAR', anotacaoId: alvo?.id ?? null, revisao: alvo?.revisao ?? null, tituloAnterior: alvo?.titulo ?? null, dados, motivo: null });
  }
  return { hashPacote: hash(p), itens, resumo: { criar: itens.filter(i => i.acao === 'CRIAR').length, atualizar: itens.filter(i => i.acao === 'ATUALIZAR').length, preservar: itens.filter(i => i.acao === 'PRESERVAR').length, conflitos: itens.filter(i => i.acao === 'CONFLITO').length } };
}
const confirmacao = (itens: Item[]) => itens.map(({ indice, acao, anotacaoId, revisao }) => ({ indice, acao, anotacaoId, revisao }));
export async function previaPacote(valor: unknown) {
  const p = lerPacote(valor);
  return prisma.$transaction(tx => plano(tx, p), { isolationLevel: 'RepeatableRead' });
}
export async function aplicarPacote(valor: unknown) {
  const c = objeto(valor, ['pacote', 'autor', 'confirmacao']), p = lerPacote(c.pacote), quem = validarAutor(c.autor);
  const aceite = objeto(c.confirmacao, ['hashPacote', 'itens']);
  if (aceite.hashPacote !== hash(p) || !Array.isArray(aceite.itens)) falhar('O pacote mudou depois da prévia. Confira uma nova prévia.', 409);
  return prisma.$transaction(async tx => {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext('controle_notas:pacotes_textos'))`;
    const antes = await plano(tx, p), ids = [...new Set(antes.itens.map(i => i.anotacaoId).filter((i): i is number => i !== null))].sort((a, b) => a - b);
    const notas = await tx.anotacaoConhecimento.findMany({ where: { id: { in: ids } }, select: { clienteId: true } });
    for (const cliente of [...new Set(notas.map(n => n.clienteId).filter((i): i is number => i !== null))].sort((a, b) => a - b)) await bloquearCliente(tx, cliente, true);
    for (const id of ids) await tx.$queryRaw`SELECT id FROM "AnotacaoConhecimento" WHERE id=${id} FOR UPDATE`;
    const atual = await plano(tx, p);
    if (!atual.resumo.conflitos && atual.itens.every(i => i.acao === 'PRESERVAR')) return atual;
    if (atual.resumo.conflitos || !isDeepStrictEqual(aceite.itens, confirmacao(atual.itens))) falhar('A prévia mudou ou tem conflitos. Confira novamente; nenhuma anotação do lote foi gravada.', 409);
    for (const item of atual.itens) {
      if (item.acao === 'PRESERVAR') continue;
      const nota = item.acao === 'CRIAR' ? await criarNaTransacao(tx, item.dados!, quem) : await editarNaTransacao(tx, item.anotacaoId!, item.dados!, item.revisao!, quem);
      item.anotacaoId = nota.id; item.revisao = nota.revisao;
    }
    return atual;
  }, { timeout: 30000 });
}
