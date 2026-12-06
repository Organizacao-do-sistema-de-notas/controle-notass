import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { after, before, test } from 'node:test';
import { Pool } from 'pg';
import { prepararBancoDeTeste, urlDeTeste } from './helpers/banco.ts';
const url = urlDeTeste();
process.env.GEMINI_API_KEY = 'chave-ficticia-sem-acesso-externo';
const { prisma } = await import('../src/lib/prisma.ts');
const ia = await import('../src/suporte/assistente.ts');
const notas = await import('../src/conhecimento/servico.ts');
const { validarDados } = await import('../src/conhecimento/validacao.ts');
const pool = new Pool({ connectionString: url.toString() });
const tag = `Contexto fictício ${Date.now()}`;
const criar = (d: Record<string, unknown> = {}) => notas.criar(validarDados({ titulo: tag, descricao: 'Texto cadastrado fictício', ...d }), 'Operador fictício');
const contexto = (n: {id: number; revisao: number}) => ({ area: 'suporte', tela: 'anotacoes', anotacaoId: n.id, revisaoAnotacao: n.revisao });
async function perguntar(c: object, modelo: Parameters<typeof ia.enviarMensagem>[2]) { return ia.enviarMensagem((await ia.criarConversa()).id, { pedido: randomUUID(), texto: 'Como resolver este problema?', provedor: 'GEMINI', contexto: c }, modelo); }
before(async () => { await prepararBancoDeTeste(pool); });
after(async () => { await prisma.$disconnect(); await pool.end(); });

test('anotação aberta chega completa ao modelo sem contexto manual, inclusive rascunho com aviso e fonte', async () => {
  const n = await criar({ descricao: 'D'.repeat(7000) + '\nFIM DA DESCRICAO', etapas: Array.from({ length: 13 }, (_, i) => `Etapa fictícia ${i + 1}`), erro: 'E'.repeat(2500) + ' FIM ERRO', solucao: 'S'.repeat(5000) + '\nSELECT apenas_texto; FIM SOLUCAO' });
  let chamadas = 0;
  const r = await perguntar(contexto(n), async (_p, instrucao) => {
    chamadas++; const d = JSON.parse(instrucao.split('Anotações fornecidas: ')[1]);
    assert.equal(d.modo, 'ANOTACAO_ABERTA'); assert.match(d.aviso, /rascunho/); const doc = d.documentos[0];
    assert.equal(doc.descricao, n.descricao); assert.equal(doc.solucao, n.solucao); assert.equal(doc.erro, n.erro); assert.deepEqual(doc.etapas, n.etapas); assert.equal(doc.estado, 'RASCUNHO');
    assert.match(instrucao, /Não o substitua por recomendações genéricas/); return 'Segundo o rascunho cadastrado, siga as etapas da anotação.';
  });
  assert.equal(chamadas, 1); assert.deepEqual(r.mensagens.at(-1)?.fontes, [{ id: n.id, titulo: n.titulo, revisao: 1, estado: 'RASCUNHO', selecionada: true }]);
  assert.equal((await notas.obter(n.id)).estado, 'RASCUNHO'); assert.equal((await notas.historico(n.id, {})).total, 1);
});

test('a seleção e a revisão determinam a fonte; edição salva é lida na próxima pergunta', async () => {
  const a = await criar({ descricao: 'Procedimento exclusivo A' }), b = await criar({ descricao: 'Procedimento exclusivo B' });
  const editada = await notas.editar(b.id, { descricao: 'Procedimento B atualizado e completo' }, 1, 'Operador B');
  await perguntar(contexto(editada), async (_p, instrucao) => { assert.ok(instrucao.includes(editada.descricao)); assert.ok(!instrucao.includes(a.descricao)); return 'Fonte B revista no editor.'; });
  let chamou = false; const antigo = await perguntar(contexto(b), async () => { chamou = true; return 'Não executar'; });
  assert.equal(chamou, false); assert.equal(antigo.mensagens.at(-1)?.papel, 'erro'); assert.match(antigo.mensagens.at(-1)!.texto, /foi alterada/);
});

test('anotação removida, ausente ou de cliente excluído não é enviada nem substituída por resposta genérica', async () => {
  const n = await criar(); await notas.arquivar(n.id, 1, n.titulo, 'Operador');
  const c = await prisma.cliente.create({ data: { nome: `${tag} excluído`, excluidoEm: new Date() } });
  const anterior = await prisma.cliente.update({ where: { id: c.id }, data: { excluidoEm: null } });
  const privada = await criar({ clienteId: anterior.id }); await prisma.cliente.update({ where: { id: c.id }, data: { excluidoEm: new Date() } });
  for (const ctx of [contexto(n), contexto({ id: 2147483647, revisao: 1 }), contexto(privada)]) {
    let chamou = false; const r = await perguntar(ctx, async () => { chamou = true; return 'Não executar'; }); assert.equal(chamou, false); assert.equal(r.mensagens.at(-1)?.papel, 'erro'); assert.match(r.mensagens.at(-1)!.texto, /não está disponível/);
  }
});

test('contexto técnico conflitante não mistura sistemas, versões ou clientes', async () => {
  const c = await prisma.cliente.create({ data: { nome: `${tag} contexto` } }), outro = await prisma.cliente.create({ data: { nome: `${tag} outro` } });
  const n = await criar({ clienteId: c.id, sistema: 'Sistema fictício', versaoSistema: '3.0' });
  for (const extra of [{ sistema: 'Outro sistema' }, { versaoSistema: '9.0' }, { clienteId: outro.id }]) {
    let chamou = false; const r = await perguntar({ ...contexto(n), ...extra }, async () => { chamou = true; return 'Não executar'; }); assert.equal(chamou, false); assert.match(r.mensagens.at(-1)!.texto, /difere da anotação/);
  }
});

test('consulta legada preserva contexto; busca automática sem assunto pede detalhes sem exigir seleção', async () => {
  const sistema = tag + ' produto';
  await criar({ sistema, versaoSistema: '1.0', descricao: 'Rascunho geral não autorizado' });
  const n = await criar({ sistema, versaoSistema: '1.0', estado: 'REVISADO', descricao: 'Orientação geral conferida' });
  await perguntar({ area: 'suporte', tela: 'anotacoes', sistema, versaoSistema: '1.0' }, async (_p, instrucao) => { assert.ok(instrucao.includes(n.descricao)); assert.ok(!instrucao.includes('Rascunho geral não autorizado')); return 'Base revisada.'; });
  await perguntar({ area: 'suporte', tela: 'anotacoes' }, async (_p, instrucao) => { assert.ok(!instrucao.includes(n.descricao)); const base = JSON.parse(instrucao.split('Anotações fornecidas: ')[1]); assert.equal(base.modo, 'SEM_ORIENTACAO_COMPATIVEL'); assert.match(base.aviso, /Peça mais detalhes/); assert.ok(!instrucao.includes('Nenhuma anotação foi selecionada')); return 'Informe o erro ou sintomas.'; });
});

test('origem Excel é decodificada uma vez; dados e primeiras revisões são preservados', async () => {
  const n = await criar({ origem: 'planilha:Problemas', referenciaOrigem: tag, descricao: 'Linha A_x000D_\nLinha B\nLiteral _x005F_x000D_' });
  await perguntar(contexto(n), async (_p, instrucao) => { const d = JSON.parse(instrucao.split('Anotações fornecidas: ')[1]); assert.equal(d.documentos[0].descricao, 'Linha A\nLinha B\nLiteral _x000D_'); return 'Leitura correta.'; });
  assert.deepEqual(await notas.obter(n.id), n);
});

test('contrato recusa referência parcial, ID inválido, conteúdo forjado e anotação fora da tela', async () => {
  for (const c of [{ area: 'suporte', tela: 'anotacoes', anotacaoId: 1 }, { area: 'suporte', tela: 'anotacoes', revisaoAnotacao: 1 }, { area: 'suporte', tela: 'anotacoes', anotacaoId: '1', revisaoAnotacao: 1 }, { area: 'suporte', tela: 'anotacoes', anotacaoId: 0, revisaoAnotacao: 1 }, { area: 'suporte', tela: 'xml', anotacaoId: 1, revisaoAnotacao: 1 }, { area: 'controle', tela: 'painel', anotacaoId: 1, revisaoAnotacao: 1 }, { area: 'suporte', tela: 'anotacoes', anotacaoTexto: 'Conteúdo forjado' }]) await assert.rejects(perguntar(c, async () => 'Não executar'), { status: 400 });
});
