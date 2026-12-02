import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import type { Server } from 'node:http';
import { Pool } from 'pg';
import { prepararBancoDeTeste, totalMigracoes, urlDeTeste } from './helpers/banco.ts';

const url = urlDeTeste();
const { app } = await import('../src/app.ts');
const { prisma } = await import('../src/lib/prisma.ts');
const pool = new Pool({ connectionString: url.toString() });
let server: Server, base: string, clienteA: number, clienteB: number;
const tag = `Codex conhecimento fictício ${Date.now()}`;
const path = '/conhecimento/anotacoes';
async function request(rota: string, method = 'GET', body?: unknown, status = 200) {
  const resposta = await fetch(base + rota, { method, headers: body === undefined ? {} : { 'Content-Type': 'application/json' }, body: body === undefined ? undefined : JSON.stringify(body) });
  const texto = await resposta.text();
  assert.equal(resposta.status, status, `${method} ${rota}: ${texto}`);
  return texto ? JSON.parse(texto) : null;
}
const criar = (extra: Record<string, unknown> = {}) => request(path, 'POST', { titulo: `${tag} anotação`, descricao: 'Instrução fictícia para revisão.', autor: 'Autor fictício', ...extra }, 201);
const contar = () => Promise.all([prisma.anotacaoConhecimento.count(), prisma.revisaoAnotacaoConhecimento.count()]);

before(async () => {
  await prepararBancoDeTeste(pool);
  server = app.listen(0, '127.0.0.1');
  await new Promise<void>(resolve => server.once('listening', resolve));
  const endereco = server.address(); assert.ok(endereco && typeof endereco !== 'string');
  base = `http://127.0.0.1:${endereco.port}`;
  clienteA = (await request('/clientes', 'POST', { nome: `${tag} cliente A` }, 201)).id;
  clienteB = (await request('/clientes', 'POST', { nome: `${tag} cliente B` }, 201)).id;
});
after(async () => {
  if (server) await new Promise<void>((resolve, reject) => server.close(erro => erro ? reject(erro) : resolve()));
  await prisma.$disconnect(); await pool.end();
});

test('migração aditiva mantém cadastros, ficha e registros legados e cria somente as tabelas próprias', async () => {
  assert.equal((await pool.query('SELECT count(*)::int n FROM "_prisma_migrations" WHERE finished_at IS NOT NULL AND rolled_back_at IS NULL')).rows[0].n, totalMigracoes());
  assert.equal((await pool.query(`SELECT p.observacao FROM "Cliente" c JOIN "Pendencia" p ON p."clienteId"=c.id WHERE c.nome='Codex legado fictício'`)).rows[0].observacao, 'Preservar pendência fictícia anterior à migration');
  const ficha = await request(`/clientes/${clienteA}/ficha`);
  const antes = await prisma.excelCompartilhado.findMany();
  const nota = await criar({ clienteId: clienteA, etapas: ['Primeiro passo', 'Segundo passo'] });
  assert.equal(nota.clienteId, clienteA); assert.equal(nota.estado, 'RASCUNHO'); assert.equal(nota.revisao, 1);
  assert.equal(nota.textoBusca, undefined);
  assert.deepEqual(nota.etapas, ['Primeiro passo', 'Segundo passo']);
  assert.deepEqual(await request(`/clientes/${clienteA}/ficha`), ficha);
  assert.deepEqual(await prisma.excelCompartilhado.findMany(), antes);
  const historico = await request(`${path}/${nota.id}/revisoes`);
  assert.equal(historico.total, 1); assert.equal(historico.itens[0].autor, 'Autor fictício');
  assert.equal(historico.itens[0].acao, 'CRIACAO'); assert.deepEqual(historico.itens[0].conteudo.etapas, nota.etapas);
});

test('revisão exige contexto declarado; editar conteúdo revisado cria rascunho e mantém cópias anteriores', async () => {
  const nota = await criar({ tipo: 'ERRO_SOLUCAO', erro: 'Código fictício 42', solucao: 'Conferir a configuração', sistema: 'Sistema fictício', versaoSistema: '1.0', estado: 'REVISADO' });
  const alterada = await request(`${path}/${nota.id}`, 'PATCH', { revisaoAnterior: 1, autor: 'Revisor B', solucao: 'Nova solução' });
  assert.equal(alterada.estado, 'RASCUNHO'); assert.equal(alterada.revisao, 2);
  const revisada = await request(`${path}/${nota.id}`, 'PATCH', { revisaoAnterior: 2, autor: 'Revisor C', estado: 'REVISADO' });
  assert.equal(revisada.revisao, 3);
  const h = await request(`${path}/${nota.id}/revisoes?limite=2`);
  assert.equal(h.total, 3); assert.deepEqual(h.itens.map((r: {numero: number}) => r.numero), [3, 2]);
  const original = await request(`${path}/${nota.id}/revisoes?pagina=2&limite=2`);
  assert.equal(original.itens[0].conteudo.solucao, 'Conferir a configuração');
  assert.equal(original.itens[0].conteudo.estado, 'REVISADO');
  assert.equal(original.itens[0].autor, 'Autor fictício');
});

test('edição parcial limpa campos explicitamente, preserva os demais e não duplica revisão ao repetir', async () => {
  const nota = await criar({ clienteId: clienteA, sistema: 'Sistema', versaoSistema: '1.0', erro: 'Erro inicial', etapas: ['Etapa 1', 'Etapa 2'] });
  const body = { revisaoAnterior: 1, autor: 'Autor B', erro: null, etapas: [], clienteId: null, independenteVersao: true, versaoSistema: null };
  const alterada = await request(`${path}/${nota.id}`, 'PATCH', body);
  assert.equal(alterada.revisao, 2); assert.equal(alterada.clienteId, null); assert.equal(alterada.erro, null);
  assert.equal(alterada.sistema, 'Sistema'); assert.equal(alterada.titulo, nota.titulo); assert.deepEqual(alterada.etapas, []);
  assert.deepEqual(await request(`${path}/${nota.id}`, 'PATCH', body), alterada);
  assert.equal((await request(`${path}/${nota.id}/revisoes`)).total, 2);
  await request(`${path}/${nota.id}`, 'PATCH', { revisaoAnterior: 1, autor: 'Autor C', descricao: 'Texto concorrente' }, 409);
  assert.deepEqual(await request(`${path}/${nota.id}`), alterada);
});

test('duas gravações simultâneas da mesma revisão produzem um vencedor e um conflito, sem perda de histórico', async () => {
  const nota = await criar({ clienteId: clienteA });
  const respostas = await Promise.all(['Computador A', 'Computador B'].map(autor => fetch(base + `${path}/${nota.id}`, {
    method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ revisaoAnterior: 1, autor, descricao: autor }),
  })));
  assert.deepEqual(respostas.map(r => r.status).sort(), [200, 409]);
  const atual = await request(`${path}/${nota.id}`);
  const h = await request(`${path}/${nota.id}/revisoes`);
  assert.equal(atual.revisao, 2); assert.equal(h.total, 2);
  assert.equal(h.itens[0].autor, atual.descricao); assert.equal(h.itens[1].conteudo.descricao, nota.descricao);
});

test('origem e referência externas impedem duplicação e não alteram registros existentes', async () => {
  const nota = await criar({ origem: `${tag} banco origem`, referenciaOrigem: 'anotacao-42' });
  const antes = await contar();
  await request(path, 'POST', { titulo: 'Outra anotação', descricao: 'Não substituir', autor: 'Outro autor', origem: nota.origem, referenciaOrigem: nota.referenciaOrigem }, 409);
  assert.deepEqual(await contar(), antes); assert.deepEqual(await request(`${path}/${nota.id}`), nota);
  const lista = await request(`${path}?origem=${encodeURIComponent(nota.origem)}&referenciaOrigem=anotacao-42`);
  assert.equal(lista.total, 1); assert.equal(lista.itens[0].id, nota.id); assert.equal(lista.itens[0].descricao, undefined);
});

test('consulta contextual separa clientes/sistemas/versões e nunca escolhe uma versão desconhecida', async () => {
  const sistema = `${tag} Sistema Contextual`;
  const gerar = (extra: Record<string, unknown>) => criar({ sistema, versaoSistema: '1.0', estado: 'REVISADO', ...extra });
  const geral = await gerar({ titulo: `${tag} geral 1` });
  const versao2 = await gerar({ titulo: `${tag} geral 2`, versaoSistema: '2.0' });
  const a = await gerar({ titulo: `${tag} específico A`, clienteId: clienteA });
  const b = await gerar({ titulo: `${tag} específico B`, clienteId: clienteB });
  const qualquer = await gerar({ titulo: `${tag} independente`, versaoSistema: null, independenteVersao: true });
  await gerar({ titulo: `${tag} rascunho`, estado: 'RASCUNHO', clienteId: clienteA });
  await gerar({ titulo: `${tag} outro produto`, sistema: 'Outro produto', clienteId: clienteA });
  await gerar({ titulo: `${tag} versão só B`, versaoSistema: '3.0', clienteId: clienteB });
  const consulta = '/conhecimento/consulta?sistema=' + encodeURIComponent(sistema);
  const ids = (r: {itens: Array<{id: number}>}) => r.itens.map(n => n.id);
  assert.deepEqual(ids(await request(consulta + '&versaoSistema=1.0')), [geral.id, qualquer.id]);
  assert.deepEqual(ids(await request(consulta + `&versaoSistema=1.0&clienteId=${clienteA}`)), [geral.id, a.id, qualquer.id]);
  assert.deepEqual(ids(await request(consulta + `&versaoSistema=1.0&clienteId=${clienteB}`)), [geral.id, b.id, qualquer.id]);
  assert.deepEqual(ids(await request(consulta + '&versaoSistema=2.0')), [versao2.id, qualquer.id]);
  const semVersao = await request(consulta + `&clienteId=${clienteA}`);
  assert.equal(semVersao.necessitaVersao, true); assert.deepEqual(semVersao.versoesDisponiveis, ['1.0', '2.0']);
  assert.deepEqual(ids(semVersao), [qualquer.id]);
  assert.deepEqual(ids(await request(consulta + '&versaoSistema=9.0')), [qualquer.id]);
  assert.deepEqual(ids(await request('/conhecimento/consulta?sistema=Inexistente&versaoSistema=1.0')), []);
});

test('busca, filtros e paginação pesquisam conteúdo, preservam ordem e tratam curingas como texto', async () => {
  const nota = await criar({ titulo: `${tag} café`, descricao: 'Revisar emissão de documento', etapas: ['Validar acesso'], tipo: 'PROCEDIMENTO', clienteId: clienteA });
  const r = await request(`${path}?busca=${encodeURIComponent('CAFE emissao ACESSO')}&clienteId=${clienteA}&tipo=PROCEDIMENTO&estado=RASCUNHO&limite=1`);
  assert.equal(r.total, 1); assert.equal(r.itens[0].id, nota.id);
  assert.equal((await request(`${path}?escopo=GERAL&busca=${encodeURIComponent(nota.titulo)}`)).total, 0);
  const percentual = await criar({ descricao: 'Conferir 100% de êxito' });
  assert.deepEqual((await request(`${path}?busca=${encodeURIComponent(tag + ' %')}`)).itens.map((n: {id: number}) => n.id), [percentual.id]);
  assert.equal((await request(`${path}?busca=${encodeURIComponent('sem_resultado_absoluto')}`)).total, 0);
  const p1 = await request(`${path}?limite=1`), p2 = await request(`${path}?limite=1&pagina=2`);
  assert.equal(p1.total, p2.total); assert.ok(p1.itens[0].id < p2.itens[0].id);
});

test('exclusão exige título e revisão atuais, arquiva sem apagar e não duplica ao repetir', async () => {
  const nota = await criar({ titulo: `${tag} nota para arquivar` });
  await request(`${path}/${nota.id}`, 'DELETE', { autor: 'Autor', revisaoAnterior: 1, tituloConfirmado: 'Outro título' }, 409);
  const alterada = await request(`${path}/${nota.id}`, 'PATCH', { autor: 'Autor', revisaoAnterior: 1, descricao: 'Descrição nova' });
  await request(`${path}/${nota.id}`, 'DELETE', { autor: 'Autor', revisaoAnterior: 1, tituloConfirmado: nota.titulo }, 409);
  const body = { autor: 'Autor', revisaoAnterior: alterada.revisao, tituloConfirmado: nota.titulo };
  const excluida = await request(`${path}/${nota.id}`, 'DELETE', body);
  assert.ok(excluida.arquivadaEm); assert.equal(excluida.revisao, 3);
  assert.deepEqual(await request(`${path}/${nota.id}`, 'DELETE', body), excluida);
  assert.deepEqual(await request(`${path}/${nota.id}`), excluida);
  const h = await request(`${path}/${nota.id}/revisoes`);
  assert.equal(h.total, 3); assert.equal(h.itens[0].acao, 'ARQUIVAMENTO'); assert.equal(h.itens[2].conteudo.descricao, nota.descricao);
  const filtro = `busca=${encodeURIComponent(nota.titulo)}`;
  assert.equal((await request(`${path}?${filtro}`)).total, 0);
  assert.deepEqual((await request(`${path}?${filtro}&incluirArquivadas=true`)).itens.map((n: {id: number}) => n.id), [nota.id]);
  await request(`${path}/${nota.id}`, 'PATCH', { autor: 'Autor', revisaoAnterior: 3, descricao: 'Não aplicar' }, 409);
});

test('clientes excluídos e IDs inexistentes não recebem novas notas; os registros anteriores permanecem', async () => {
  const nome = `${tag} cliente a excluir`;
  const c = await request('/clientes', 'POST', { nome }, 201);
  const nota = await criar({ clienteId: c.id });
  await request(`/clientes/${c.id}`, 'DELETE', { nomeConfirmado: nome });
  await request(path, 'POST', { titulo: 'Não criar', descricao: 'Não criar', autor: 'Autor', clienteId: c.id }, 404);
  await request(path, 'POST', { titulo: 'Não criar', descricao: 'Não criar', autor: 'Autor', clienteId: 2147483647 }, 404);
  assert.deepEqual(await request(`${path}/${nota.id}`), nota);
  assert.equal((await request(`${path}?clienteId=${c.id}`)).total, 0);
  assert.equal((await request(`${path}/${nota.id}/revisoes`)).total, 1);
  await request(`/conhecimento/consulta?sistema=Sistema&clienteId=${c.id}`, 'GET', undefined, 404);
});

test('campos desconhecidos, limites, tipos incorretos e revisão ausente são recusados sem gravação parcial', async () => {
  const antes = await contar();
  const base = { titulo: 'Anotação válida', descricao: 'Conteúdo', autor: 'Autor' };
  for (const extra of [{ titulo: '' }, { titulo: 'x'.repeat(201) }, { descricao: null }, { descricao: 'x'.repeat(50001) },
    { autor: '' }, { autor: 'x'.repeat(151) }, { tipo: 'INVALIDO' }, { estado: 'APROVADO' }, { clienteId: -1 }, { clienteId: '1' }, { clienteId: 2147483648 },
    { etapas: null }, { etapas: 'Etapas' }, { etapas: [{}] }, { etapas: Array(101).fill('Etapa') }, { etapas: [''] }, { etapas: ['x'.repeat(2001)] },
    { erro: false }, { solucao: 42 }, { independenteVersao: 'true' }, { sistema: 'x'.repeat(101) }, { descricao: 'a\0b' },
    { estado: 'REVISADO' }, { estado: 'REVISADO', sistema: 'Sistema' }, { versaoSistema: '1', independenteVersao: true },
    { estado: 'REVISADO', sistema: 'Sistema', independenteVersao: true, tipo: 'ERRO_SOLUCAO' }, { origem: 'Banco sem referência' }, { referenciaOrigem: 'Sem banco' },
    { revisao: 1 }, { id: 1 }, { anydesk: 'Futuro' }]) await request(path, 'POST', { ...base, ...extra }, 400);
  for (const body of [undefined, [], null, 42]) await request(path, 'POST', body, 400);
  assert.deepEqual(await contar(), antes);
  const nota = await criar();
  for (const body of [{ autor: 'Autor', descricao: 'Não aplicar' }, { revisaoAnterior: 0, autor: 'Autor', descricao: 'Não aplicar' }, { revisaoAnterior: 1, autor: 'Autor' },
    { revisaoAnterior: 1, autor: 'Autor', atualizadoEm: 'forjado' }]) await request(`${path}/${nota.id}`, 'PATCH', body, 400);
  await request(`${path}/${nota.id}`, 'DELETE', { autor: 'Autor', revisaoAnterior: 1 }, 400);
  assert.deepEqual(await request(`${path}/${nota.id}`), nota);
});

test('parâmetros inválidos, JSON malformado e excesso de corpo têm respostas controladas', async () => {
  for (const q of ['pagina=0', 'pagina=1.5', 'limite=101', 'clienteId=0', 'tipo=INVALIDO', 'estado=INVALIDO', 'escopo=INVALIDO', 'escopo=GERAL&clienteId=1', 'incluirArquivadas=sim', 'busca[a]=objeto', 'ignorado=x']) await request(`${path}?${q}`, 'GET', undefined, 400);
  for (const id of ['0', '-1', 'abc', '1.1', '2147483648']) await request(`${path}/${id}`, 'GET', undefined, 400);
  await request(`${path}/2147483647`, 'GET', undefined, 404);
  await request(`${path}/2147483647/revisoes`, 'GET', undefined, 404);
  await request('/conhecimento/consulta', 'GET', undefined, 400);
  const malformado = await fetch(base + path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{' });
  assert.equal(malformado.status, 400); assert.match((await malformado.json()).erro, /JSON inválido/);
  await request(path, 'POST', { titulo: 'Grande', descricao: 'x'.repeat(600000), autor: 'Autor' }, 413);
  await request(path);
});

test('falha ao registrar revisão desfaz criação e edição na mesma transação', async () => {
  const nota = await criar();
  const nome = 'codex_revisao_falha_' + Date.now();
  const autor = `Falha fictícia ${Date.now()}`;
  await pool.query(`CREATE FUNCTION ${nome}() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN IF NEW.autor='${autor}' THEN RAISE EXCEPTION 'falha ficticia de revisao'; END IF; RETURN NEW; END $$`);
  await pool.query(`CREATE TRIGGER ${nome} BEFORE INSERT ON "RevisaoAnotacaoConhecimento" FOR EACH ROW EXECUTE FUNCTION ${nome}()`);
  const antes = await contar();
  try {
    await request(path, 'POST', { titulo: 'Não criar parcialmente', descricao: 'Teste atômico', autor }, 500);
    await request(`${path}/${nota.id}`, 'PATCH', { autor, revisaoAnterior: 1, descricao: 'Não editar parcialmente' }, 500);
    assert.deepEqual(await contar(), antes); assert.deepEqual(await request(`${path}/${nota.id}`), nota);
  } finally {
    await pool.query(`DROP TRIGGER ${nome} ON "RevisaoAnotacaoConhecimento"`);
    await pool.query(`DROP FUNCTION ${nome}()`);
  }
});
