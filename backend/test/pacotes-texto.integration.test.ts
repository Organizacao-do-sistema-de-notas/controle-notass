import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import type { Server } from 'node:http';
import { Pool } from 'pg';
import { prepararBancoDeTeste, urlDeTeste } from './helpers/banco.ts';

const url = urlDeTeste();
const { app } = await import('../src/app.ts');
const { prisma } = await import('../src/lib/prisma.ts');
const { planejarLote } = await import('../src/conhecimento/importacao.ts');
const { validarDados } = await import('../src/conhecimento/validacao.ts');
const pool = new Pool({ connectionString: url.toString() });
let server: Server, base: string;
const tag = `Pacote fictício ${Date.now()}`, path = '/conhecimento/anotacoes', pacotePath = '/conhecimento/pacotes-texto';
async function req(rota: string, body?: unknown, status = 200, method = body === undefined ? 'GET' : 'POST') {
  const r = await fetch(base + rota, { method, headers: body === undefined ? {} : { 'Content-Type': 'application/json' }, body: body === undefined ? undefined : JSON.stringify(body) });
  const t = await r.text(); assert.equal(r.status, status, `${method} ${rota}: ${t}`); return t ? JSON.parse(t) : null;
}
const criar = (d: object = {}) => req(path, { titulo: tag, descricao: 'Texto fictício anterior', autor: 'Autor fictício', ...d }, 201);
const item = (ref: string, destino?: object, dados: object = {}) => ({ origem: tag, referenciaOrigem: ref, dados: { titulo: `Título ${ref}`, descricao: 'Texto completo fictício', ...dados }, ...(destino ? { destino } : {}) });
const pacote = (...registros: ReturnType<typeof item>[]) => ({ versaoFormato: 2, registros });
const conferir = (p: unknown) => req(pacotePath + '/previa', p);
const corpo = (p: unknown, v: any, autor = 'Importador fictício') => ({ pacote: p, autor, confirmacao: { hashPacote: v.hashPacote, itens: v.itens.map(({ indice, acao, anotacaoId, revisao }: any) => ({ indice, acao, anotacaoId, revisao })) } });
const aplicar = (p: unknown, v: any, status = 200, autor?: string) => req(pacotePath + '/aplicar', corpo(p, v, autor), status);
const contar = () => Promise.all([prisma.anotacaoConhecimento.count(), prisma.revisaoAnotacaoConhecimento.count()]);
before(async () => { await prepararBancoDeTeste(pool); server = app.listen(0, '127.0.0.1'); await new Promise<void>(r => server.once('listening', r)); const a = server.address(); assert.ok(a && typeof a !== 'string'); base = `http://127.0.0.1:${a.port}`; });
after(async () => { if (server) await new Promise<void>(r => server.close(() => r())); await prisma.$disconnect(); await pool.end(); });

test('prévia não grava; lote cria duas notas e completa a terceira conservando ID, contexto e primeira revisão', async () => {
  const c = await req('/clientes', { nome: `${tag} cliente de contexto` }, 201);
  const origemAntiga = `${tag} planilha`, ref = '15';
  const antiga = await criar({ titulo: 'Procedimento parcial fictício', origem: origemAntiga, referenciaOrigem: ref, clienteId: c.id, sistema: 'Sistema fictício', versaoSistema: '7', estado: 'REVISADO' });
  const p = pacote(item('novo-a'), item('completo', { origem: origemAntiga, referenciaOrigem: ref }, { tipo: 'PROCEDIMENTO', etapas: ['Passo completo'] }), item('novo-b'));
  const antes = await contar(), v = await conferir(p); assert.deepEqual(await contar(), antes);
  assert.deepEqual(v.resumo, { criar: 2, atualizar: 1, preservar: 0, conflitos: 0 }); assert.equal(v.itens[1].anotacaoId, antiga.id);
  const resultado = await aplicar(p, v), atual = await req(`${path}/${antiga.id}`);
  assert.equal(atual.revisao, 2); assert.equal(atual.estado, 'RASCUNHO'); assert.equal(atual.clienteId, c.id); assert.equal(atual.versaoSistema, '7');
  assert.equal(atual.origem, tag); assert.deepEqual(atual.etapas, ['Passo completo']);
  const historico = await req(`${path}/${antiga.id}/revisoes`); assert.deepEqual(historico.itens[1].conteudo, antiga); assert.equal(historico.itens[0].autor, 'Importador fictício');
  assert.ok(resultado.itens.every((i: any) => i.anotacaoId)); assert.deepEqual(await contar(), [antes[0] + 2, antes[1] + 3]);
  // O importador anterior encontra a origem na primeira revisão e preserva a conclusão.
  const legado = await planejarLote(prisma, { hashArquivo: 'ficticio', registros: [{ dados: validarDados(antiga) }] });
  assert.equal(legado.anotacoes[0].acao, 'PRESERVAR'); assert.equal(legado.anotacoes[0].editadaNoDestino, true);
  const estado = await contar(); await aplicar(p, v); assert.deepEqual(await contar(), estado); // resposta perdida
  await req(`${path}/${antiga.id}`, { revisaoAnterior: 2, autor: 'Revisor fictício', descricao: 'Melhoria posterior' }, 200, 'PATCH');
  const segunda = await conferir(p); assert.equal(segunda.resumo.preservar, 3); const depois = await contar(); await aplicar(p, segunda); assert.deepEqual(await contar(), depois); assert.equal((await req(`${path}/${antiga.id}`)).descricao, 'Melhoria posterior');
});

test('normalização, importações simultâneas e repetição não duplicam notas ou revisões', async () => {
  const p = pacote(item('normalizado', undefined, { titulo: '  Espaços fictícios  ', descricao: '  Conteúdo fictício  ', sistema: '', erro: '', etapas: [' Etapa '] }));
  const v = await conferir(p), antes = await contar();
  const respostas = await Promise.all([aplicar(p, v), aplicar(p, v)]);
  assert.deepEqual(await contar(), [antes[0] + 1, antes[1] + 1]); assert.equal(respostas[0].itens[0].anotacaoId, respostas[1].itens[0].anotacaoId);
  assert.equal((await conferir(p)).resumo.preservar, 1);
});

test('revisão alterada após prévia impede todo o lote; nova prévia mantém alterações e autor', async () => {
  const nota = await criar(), p = pacote(item('concorrente', { id: nota.id }), item('nao-criar')); const v = await conferir(p);
  await req(`${path}/${nota.id}`, { autor: 'Outro computador', revisaoAnterior: 1, descricao: 'Alteração concorrente' }, 200, 'PATCH');
  const antes = await contar(); await aplicar(p, v, 409); assert.deepEqual(await contar(), antes); assert.equal((await req(`${path}/${nota.id}`)).descricao, 'Alteração concorrente');
  const nova = await conferir(p); assert.equal(nova.itens[0].revisao, 2); await aplicar(p, nova); assert.equal((await req(`${path}/${nota.id}/revisoes`)).itens[1].autor, 'Outro computador');
});

test('destino inexistente, ambíguo, repetido ou arquivado bloqueia sem criar duplicata', async () => {
  const a = await criar({ origem: `${tag} ambiguo`, referenciaOrigem: 'x' });
  await req(`${path}/${a.id}`, { autor: 'Autor', revisaoAnterior: 1, origem: `${tag} movida` }, 200, 'PATCH');
  await criar({ origem: `${tag} ambiguo`, referenciaOrigem: 'x' });
  const arquivada = await criar(); await req(`${path}/${arquivada.id}`, { autor: 'Autor', revisaoAnterior: 1, tituloConfirmado: arquivada.titulo }, 200, 'DELETE');
  for (const registros of [[item('ausente', { id: 2147483647 })], [item('ambiguo', { origem: `${tag} ambiguo`, referenciaOrigem: 'x' })], [item('arquivada', { id: arquivada.id })], [item('duplo1', { id: a.id }), item('duplo2', { id: a.id })]]) {
    const p = pacote(...registros, item(`extra-${registros[0].referenciaOrigem}`)), antes = await contar(), v = await conferir(p);
    assert.ok(v.resumo.conflitos > 0); await aplicar(p, v, 409); assert.deepEqual(await contar(), antes);
  }
});

test('conteúdo de origem divergente é conflito; anotações importadas excluídas permanecem arquivadas', async () => {
  const p = pacote(item('arquivar-importada')), v = await conferir(p), r = await aplicar(p, v), id = r.itens[0].anotacaoId;
  const n = await req(`${path}/${id}`); await req(`${path}/${id}`, { autor: 'Autor', revisaoAnterior: 1, tituloConfirmado: n.titulo }, 200, 'DELETE');
  const antes = await contar(), repetir = await conferir(p); assert.equal(repetir.itens[0].acao, 'PRESERVAR'); await aplicar(p, repetir); assert.deepEqual(await contar(), antes); assert.ok((await req(`${path}/${id}`)).arquivadaEm);
  const diferente = pacote(item('arquivar-importada', undefined, { descricao: 'Outro conteúdo da mesma origem' })); const conflito = await conferir(diferente); assert.equal(conflito.resumo.conflitos, 1); await aplicar(diferente, conflito, 409); assert.deepEqual(await contar(), antes);
});

test('pacote estrito recusa promoção, cliente, metadados e tamanho inválidos antes de gravar', async () => {
  const p = pacote(item('validacao')), antes = await contar();
  for (const dados of [{ estado: 'REVISADO' }, { clienteId: 1 }, { origem: 'injetada' }, { autor: 'injetado' }, { descricao: 'x'.repeat(50001) }, { titulo: '' }, { descricao: 'a\0b' }]) await req(pacotePath + '/previa', pacote(item('validacao', undefined, dados)), 400);
  for (const ruim of [{ ...p, versaoFormato: 1 }, { ...p, registros: [] }, { ...p, registros: Array(21).fill(item('repetida')) }, pacote(item('dup'), item('dup')), { ...p, extra: true }, pacote(item('destino', { id: 1, origem: 'a', referenciaOrigem: 'b' }))]) await req(pacotePath + '/previa', ruim, 400);
  const v = await conferir(p); await req(pacotePath + '/aplicar', { ...corpo(p, v), autor: '' }, 400); await aplicar(pacote(item('outro')), v, 409);
  await req(pacotePath + '/previa', pacote(item('grande', undefined, { descricao: 'a'.repeat(600000) })), 413);
  assert.deepEqual(await contar(), antes);
});

test('falha de histórico desfaz criações e atualização no lote inteiro', async () => {
  const n = await criar(), p = pacote(item('rollback-novo'), item('rollback-atualizar', { id: n.id })), v = await conferir(p), autor = 'Falha pacote fictício';
  const nome = 'codex_pacote_falha_' + Date.now();
  await pool.query(`CREATE FUNCTION ${nome}() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN IF NEW.autor='${autor}' AND NEW.acao='EDICAO' THEN RAISE EXCEPTION 'falha ficticia de revisao'; END IF; RETURN NEW; END $$`);
  await pool.query(`CREATE TRIGGER ${nome} BEFORE INSERT ON "RevisaoAnotacaoConhecimento" FOR EACH ROW EXECUTE FUNCTION ${nome}()`);
  try { const antes = await contar(); await aplicar(p, v, 500, autor); assert.deepEqual(await contar(), antes); assert.deepEqual(await req(`${path}/${n.id}`), n); }
  finally { await pool.query(`DROP TRIGGER ${nome} ON "RevisaoAnotacaoConhecimento"`); await pool.query(`DROP FUNCTION ${nome}()`); }
});
