import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { randomUUID } from 'node:crypto';
import { Pool } from 'pg';
import { prepararBancoDeTeste, urlDeTeste } from './helpers/banco.ts';
const url = urlDeTeste();
const { prisma } = await import('../src/lib/prisma.ts');
const { fontesAnotacoes } = await import('../src/suporte/fontes-anotacoes.ts');
const { criar, editar, arquivar } = await import('../src/conhecimento/servico.ts');
const { validarDados } = await import('../src/conhecimento/validacao.ts');
const { relevancia } = await import('../src/suporte/busca-anotacoes.ts');
const pool = new Pool({ connectionString: url.toString() });
async function escopo() { const cliente = await prisma.cliente.create({ data: { nome: 'Cliente fictício busca ' + randomUUID() } }); return { area: 'suporte' as const, tela: 'anotacoes', sistema: 'Master Blue', clienteId: cliente.id }; }
const nota = (ctx: {sistema: string; clienteId: number}, d: object = {}) => criar(validarDados({ titulo: 'Duplicidade de documento fiscal', descricao: 'Procedimento fictício de duplicidade', tipo: 'ERRO_SOLUCAO', erro: 'Rejeição de duplicidade', sistema: ctx.sistema, clienteId: ctx.clienteId, independenteVersao: true, ...d }), 'Autor fictício');
const ler = async (ctx: Parameters<typeof fontesAnotacoes>[0], q = 'Como resolver duplicidade de NF-e?') => { const r = await fontesAnotacoes(ctx, q); return { ...r, dados: JSON.parse(r.base) }; };
before(async () => { await prepararBancoDeTeste(pool); });
after(async () => { await prisma.$disconnect(); await pool.end(); });

test('revisada relevante tem prioridade; corpo de rascunho concorrente não é enviado', async () => {
  const ctx = await escopo(), revisada = await nota(ctx, { estado: 'REVISADO', descricao: 'Resposta conferida e válida sobre duplicidade' }), rascunho = await nota(ctx, { descricao: 'Sugestão antiga não confirmada' });
  const r = await ler(ctx); assert.equal(r.dados.modo, 'REVISADAS_PRIORITARIAS'); assert.deepEqual(r.fontes.map(f => f.id), [revisada.id]); assert.ok(!r.base.includes(rascunho.descricao)); assert.equal((await prisma.anotacaoConhecimento.findUniqueOrThrow({ where: { id: rascunho.id } })).estado, 'RASCUNHO');
  const aberta = await ler({ ...ctx, anotacaoId: rascunho.id, revisaoAnotacao: 1 }); assert.deepEqual(aberta.fontes.map(f => f.id), [revisada.id]); assert.equal(aberta.dados.referenciaAberta.id, rascunho.id);
});
test('revisada de outro assunto não bloqueia rascunho relevante; sugestão tem aviso explícito', async () => {
  const ctx = await escopo(); await nota(ctx, { titulo: 'Configurar impressora', erro: 'Impressora offline', descricao: 'Conferir impressão de notas', estado: 'REVISADO' }); const n = await nota(ctx, { descricao: 'Hipótese específica de duplicidade a verificar' });
  const r = await ler(ctx); assert.equal(r.dados.modo, 'RASCUNHO_SUGERIDO'); assert.deepEqual(r.fontes.map(f => f.id), [n.id]); assert.equal(r.fontes[0].estado, 'RASCUNHO'); assert.match(r.dados.aviso, /sugestão ou hipótese a verificar/);
});
test('produto, versão e cliente não se misturam, inclusive grafia antiga MasterWeb', async () => {
  const ctx = await escopo(), web = { ...ctx, sistema: 'Master Web' }, n = await nota(web, { sistema: 'MasterWeb' });
  await nota({ ...ctx, sistema: 'MasterNew' }, { estado: 'REVISADO' }); await nota(web, { estado: 'REVISADO', versaoSistema: 'outra', independenteVersao: false }); await nota({ ...web, clienteId: (await escopo()).clienteId }, { estado: 'REVISADO' });
  const r = await ler(web); assert.deepEqual(r.fontes.map(f => f.id), [n.id]); assert.equal(r.dados.modo, 'RASCUNHO_SUGERIDO');
});
test('revisar um rascunho muda a prioridade imediatamente sem cache ou duplicação', async () => {
  const ctx = await escopo(), n = await nota(ctx); assert.equal((await ler(ctx)).dados.modo, 'RASCUNHO_SUGERIDO');
  await editar(n.id, { estado: 'REVISADO' }, 1, 'Revisor fictício'); const r = await ler(ctx); assert.equal(r.dados.modo, 'REVISADAS_PRIORITARIAS'); assert.equal(r.fontes[0].revisao, 2);
});
test('arquivada não entra na busca; ausência de assunto compatível não produz fonte inventada', async () => {
  const ctx = await escopo(), n = await nota(ctx, { estado: 'REVISADO' }); await arquivar(n.id, 1, n.titulo, 'Autor');
  const r = await ler(ctx); assert.equal(r.dados.modo, 'SEM_ORIENTACAO_COMPATIVEL'); assert.deepEqual(r.fontes, []); assert.match(r.dados.aviso, /não invente/);
});
test('busca considera sintomas e encontra texto relevante além dos primeiros cinco IDs', async () => {
  const ctx = await escopo(); for (let i = 0; i < 7; i++) await nota(ctx, { titulo: `Impressora ${i}`, erro: 'Sem conexão', descricao: 'Reiniciar impressora', estado: 'REVISADO' });
  const n = await nota(ctx, { titulo: 'Sintoma no cadastro', descricao: 'Procedimento específico para tela congelada', erro: 'A tela congela ao sincronizar', estado: 'REVISADO' });
  const r = await ler(ctx, 'A tela congela ao sincronizar'); assert.deepEqual(r.fontes.map(f => f.id), [n.id]); assert.equal(r.dados.documentos[0].descricao, n.descricao);
});
test('pergunta pode indicar o produto; pergunta de outro produto é recusada', async () => {
  const ctx = { ...await escopo(), sistema: 'MasterNew' }, n = await nota(ctx); const { sistema: _s, ...semSistema } = ctx;
  assert.equal((await ler(semSistema, 'Como resolver duplicidade no MasterNew?')).fontes[0].id, n.id);
  await assert.rejects(ler({ ...ctx, sistema: 'Master Blue' }, 'Duplicidade no MasterNew'), { status: 409 });
});
test('pergunta curta usa o assunto da anotação aberta; não escolhe revisada só por palavra fiscal genérica', async () => {
  const ctx = await escopo(), n = await nota(ctx); for (const q of ['E agora?', 'Resuma a anotação aberta', 'O que diz esta anotação?']) { const r = await ler({ ...ctx, anotacaoId: n.id, revisaoAnotacao: 1 }, q); assert.equal(r.fontes[0].id, n.id); }
  assert.equal(relevancia({ titulo: 'Emissão de notas', erro: 'Rejeição', descricao: 'Consulte a nota', etapas: [], solucao: null }, ['duplicidade', 'nota', 'rejeicao']), 0);
});

test('mudança entre a leitura inicial e a consulta não reintroduz anotação obsoleta', async () => {
  const { buscarOrientacoes } = await import('../src/suporte/busca-anotacoes.ts');
  const ctx = await escopo(), n = await nota(ctx), antiga = await prisma.anotacaoConhecimento.findUniqueOrThrow({ where: { id: n.id } });
  await editar(n.id, { descricao: 'Texto alterado em outro computador' }, 1, 'Outro operador');
  await assert.rejects(buscarOrientacoes(ctx, 'duplicidade', antiga), { status: 409 });
});
