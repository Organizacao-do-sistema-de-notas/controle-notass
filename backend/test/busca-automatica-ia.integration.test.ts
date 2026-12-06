import assert from 'node:assert/strict';
import { after, afterEach, before, test } from 'node:test';
import { randomUUID } from 'node:crypto';
import { Pool } from 'pg';
import { prepararBancoDeTeste, urlDeTeste } from './helpers/banco.ts';
const url = urlDeTeste();
process.env.GEMINI_API_KEY = 'chave-ficticia-sem-acesso-externo';
const { prisma } = await import('../src/lib/prisma.ts');
const { fontesAnotacoes } = await import('../src/suporte/fontes-anotacoes.ts');
const ia = await import('../src/suporte/assistente.ts');
const notas = await import('../src/conhecimento/servico.ts');
const { validarDados } = await import('../src/conhecimento/validacao.ts');
const pool = new Pool({ connectionString: url.toString() });
const ids: number[] = [];
const painel = { area: 'controle' as const, tela: 'painel' };
const pergunta = 'deu um erro no sistema, escrito "duplicidade de NF-e" oque posso fazer para consertar?';
async function criar(d: object = {}) {
  const n = await notas.criar(validarDados({ titulo: 'REJEIÇÃO DE DUPLICIDADE DE NF-E (MODELO 55)', descricao: 'Procedimento fictício: conferir o protocolo já autorizado.\nPreservar a sequência cadastrada.', ...d }), 'Operador fictício');
  ids.push(n.id); return n;
}
async function buscar(ctx: Parameters<typeof fontesAnotacoes>[0] = painel, q = pergunta) { const r = await fontesAnotacoes(ctx, q); return { ...r, base: JSON.parse(r.base) }; }
before(async () => { await prepararBancoDeTeste(pool); });
afterEach(async () => { await prisma.anotacaoConhecimento.updateMany({ where: { id: { in: ids.splice(0) } }, data: { arquivadaEm: new Date() } }); });
after(async () => { await prisma.$disconnect(); await pool.end(); });

test('pergunta real no Controle encontra rascunho antigo sem sistema e envia procedimento completo ao Gemini', async () => {
  const n = await criar({ origem: 'planilha:Problemas', referenciaOrigem: randomUUID(), descricao: 'PRIMEIRO CONFERIR O PROTOCOLO_x000D_\n' + 'Detalhe fictício. '.repeat(500) + '\nÚLTIMA ETAPA CADASTRADA' });
  const conversa = await ia.criarConversa(); let chamadas = 0;
  const r = await ia.enviarMensagem(conversa.id, { pedido: randomUUID(), texto: pergunta, contexto: painel, provedor: 'GEMINI' }, async (_p, instrucao, historico) => {
    chamadas++; const base = JSON.parse(instrucao.split('Anotações fornecidas: ')[1]);
    assert.equal(base.modo, 'RASCUNHO_SUGERIDO'); assert.equal(base.escopo, 'TODOS_OS_SISTEMAS'); assert.equal(base.referenciaAberta, null);
    assert.equal(base.documentos[0].id, n.id); assert.equal(base.documentos[0].sistema, null);
    assert.equal(base.documentos[0].descricao, n.descricao.replace('_x000D_\n', '\n'));
    assert.match(base.aviso, /sugestão ou hipótese a verificar/); assert.match(base.aplicabilidade, /não depende de abrir uma anotação/);
    assert.ok(!instrucao.includes('Nenhuma anotação foi selecionada')); assert.match(instrucao, /seletor de sistema é apenas um filtro opcional/);
    assert.equal(historico.at(-1)?.texto, pergunta); return 'Segundo o rascunho, confira o protocolo; sugestão a verificar.';
  });
  assert.equal(chamadas, 1); assert.equal(r.mensagens.at(-1)?.papel, 'assistente');
  assert.deepEqual(r.mensagens.at(-1)?.fontes, [{ id: n.id, titulo: n.titulo, revisao: 1, estado: 'RASCUNHO', sistema: null }]);
  assert.equal((await notas.obter(n.id)).estado, 'RASCUNHO');
});
test('sem filtro encontra produto cadastrado e prioriza revisada pertinente; edição salva entra na próxima busca', async () => {
  const n = await criar({ sistema: 'Master Blue', independenteVersao: true, estado: 'REVISADO' }); const rascunho = await criar();
  assert.deepEqual((await buscar()).fontes.map(f => f.id), [n.id]);
  await notas.editar(n.id, { descricao: 'Procedimento de duplicidade atualizado na hora', estado: 'REVISADO' }, 1, 'Revisor fictício');
  const r = await buscar(); assert.equal(r.base.documentos[0].descricao, 'Procedimento de duplicidade atualizado na hora'); assert.equal(r.fontes[0].revisao, 2); assert.equal(r.fontes[0].sistema, 'Master Blue'); assert.ok(!r.fontes.some(f => f.id === rascunho.id));
});
test('revisada sem relação não impede encontrar rascunho pelo erro ou sintomas', async () => {
  await criar({ titulo: 'Impressora offline', descricao: 'Reconectar a impressora para imprimir notas', sistema: 'MasterNew', independenteVersao: true, estado: 'REVISADO' });
  const n = await criar({ titulo: 'Falha ao emitir documento', erro: 'Duplicidade de NF-e' });
  const r = await buscar({ area: 'suporte', tela: 'xml' }); assert.deepEqual(r.fontes.map(f => f.id), [n.id]); assert.equal(r.base.modo, 'RASCUNHO_SUGERIDO');
});
test('filtro ou produto na pergunta limita produtos sem excluir nota antiga não classificada', async () => {
  const blue = await criar({ sistema: 'Master Blue' }), web = await criar({ sistema: 'MasterWeb' }), antiga = await criar();
  for (const r of [await buscar({ ...painel, sistema: 'Master Blue' }), await buscar(painel, 'Como resolver duplicidade de NF-e no Master Blue?')]) {
    assert.deepEqual(new Set(r.fontes.map(f => f.id)), new Set([blue.id, antiga.id])); assert.ok(!r.fontes.some(f => f.id === web.id)); assert.equal(r.base.sistema, 'Master Blue'); assert.match(r.base.aplicabilidade, /Não atribua sistema a uma nota sem classificação/);
  }
});
test('busca geral identifica fontes de produtos diferentes sem pressupor aplicação universal', async () => {
  const a = await criar({ sistema: 'Master Blue', estado: 'REVISADO', independenteVersao: true }), b = await criar({ sistema: 'MasterNew', estado: 'REVISADO', independenteVersao: true });
  const r = await buscar(); assert.deepEqual(new Set(r.fontes.map(f => f.id)), new Set([a.id, b.id])); assert.deepEqual(new Set(r.fontes.map(f => f.sistema)), new Set(['Master Blue', 'MasterNew'])); assert.match(r.base.aplicabilidade, /procedimentos diferentes por produto/);
});
test('busca automática não inclui arquivos, versões incompatíveis nem conteúdo de outros clientes', async () => {
  const c = await prisma.cliente.create({ data: { nome: 'Cliente fictício automático ' + randomUUID() } });
  await criar({ clienteId: c.id }); await criar({ sistema: 'Master Blue', versaoSistema: '9.0', independenteVersao: false });
  const arquivada = await criar(); await notas.arquivar(arquivada.id, 1, arquivada.titulo, 'Operador');
  assert.deepEqual((await buscar()).fontes, []);
  const privada = await criar({ clienteId: c.id }); assert.ok((await buscar({ ...painel, clienteId: c.id })).fontes.some(f => f.id === privada.id));
  await prisma.cliente.update({ where: { id: c.id }, data: { excluidoEm: new Date() } }); assert.deepEqual((await buscar()).fontes, []);
});
test('assunto inexistente retorna ausência de orientação, sem exigir abrir ou selecionar uma anotação', async () => {
  await criar(); const r = await buscar(painel, 'Erro sintético zyxwvut987'); assert.deepEqual(r.fontes, []); assert.equal(r.base.modo, 'SEM_ORIENTACAO_COMPATIVEL'); assert.match(r.base.aviso, /Peça mais detalhes/); assert.ok(!JSON.stringify(r).includes('Nenhuma anotação foi selecionada'));
});
