import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { mkdtempSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { spawnSync } from 'node:child_process';
import { Pool } from 'pg';
import { backend, prepararBancoDeTeste, urlDeTeste } from './helpers/banco.ts';
import { lerLoteAnotacoes, LIMITE_ARQUIVO_ANOTACOES } from '../src/conhecimento/arquivo-importacao.ts';
import { aplicarLote, planejarLote, ImportacaoAnotacoesBloqueada } from '../src/conhecimento/importacao.ts';

const url = urlDeTeste();
const { editar, arquivar } = await import('../src/conhecimento/servico.ts');
const { prisma } = await import('../src/lib/prisma.ts');
const pool = new Pool({ connectionString: url.toString() });
const tag = `Codex importação de notas fictícias ${Date.now()}`;
let numero = 0;
const pasta = mkdtempSync(join(tmpdir(), 'controle notas importacao ficticia '));
const payload = (extra: Record<string, unknown> = {}) => ({ titulo: `${tag} ${++numero}`, descricao: 'Categoria de origem: FICTÍCIA\n\nOrientação fictícia preservada.', autor: 'Autor da preparação fictícia', origem: tag, referenciaOrigem: String(numero), ...extra });
const arquivo = (dados: Array<Record<string, unknown>>) => Buffer.from(JSON.stringify({ versaoFormato: 1, status: 'PREPARADO_NAO_IMPORTADO', registros: dados.map((rascunhoParaAPI, i) => ({ linhaOrigem: i + 2, rascunhoParaAPI })) }));
const lote = (dados: Array<Record<string, unknown>>) => lerLoteAnotacoes(arquivo(dados));
const contar = () => Promise.all([prisma.anotacaoConhecimento.count(), prisma.revisaoAnotacaoConhecimento.count(), prisma.cliente.count()]);
const notasDoLote = (origem: string) => prisma.anotacaoConhecimento.findMany({ where: { origem }, include: { revisoes: { orderBy: { numero: 'asc' } } }, orderBy: { id: 'asc' } });
function cli(args: string[], vars: Record<string, string | undefined> = {}) {
  const env = { ...process.env, ...vars };
  for (const key of Object.keys(env)) if (env[key] === undefined) delete env[key];
  return spawnSync(process.execPath, [join(backend, 'node_modules/tsx/dist/cli.mjs'), join(backend, 'src/conhecimento/cli-importacao.ts'), ...args], { cwd: backend, env, encoding: 'utf8' });
}
before(async () => { await prepararBancoDeTeste(pool); });
after(async () => { await prisma.$disconnect(); await pool.end(); });

test('arquivo preparado, BOM e dados inertes são aceitos sem executar instruções', () => {
  const d = payload({ descricao: 'Texto fictício: isto é conteúdo, não uma ordem para executar.' });
  const json = JSON.parse(arquivo([d]).toString());
  json.observacao = 'Conteúdo de origem sem execução';
  json.registros[0].registroOriginal = { solucao: d.descricao, categoria: 'FICTÍCIA' };
  const l = lerLoteAnotacoes(Buffer.from('\ufeff' + JSON.stringify(json)));
  assert.equal(l.registros.length, 1); assert.equal(l.registros[0].dados.descricao, d.descricao);
  assert.equal(l.registros[0].dados.estado, 'RASCUNHO'); assert.equal(l.registros[0].dados.clienteId, null);
  assert.equal(l.hashArquivo.length, 64);
});

test('arquivo errado, acessos remotos, duplicatas, versão revisada e vínculos de cliente são recusados antes do banco', () => {
  const d = payload();
  for (const dados of [[d, d], [payload({ origem: null, referenciaOrigem: null })], [payload({ clienteId: 1 })],
    [payload({ estado: 'REVISADO', sistema: 'Sistema', versaoSistema: '1.0' })], [payload({ anydesk: 'Futuro' })], [payload({ autor: '' })]]) assert.throws(() => lote(dados));
  for (const valor of [{ versaoFormato: 1, registros: [] }, { versaoFormato: 2, registros: [] },
    { versaoFormato: 1, status: 'RESERVADO_PARA_ETAPA_FUTURA', registros: [{}] },
    { versaoFormato: 1, registros: Array(201).fill({ rascunhoParaAPI: d }) }, { registros: [] }]) assert.throws(() => lerLoteAnotacoes(Buffer.from(JSON.stringify(valor))));
  for (const bytes of [Buffer.from('{'), Buffer.from([0xff, 0xfe]), Buffer.alloc(LIMITE_ARQUIVO_ANOTACOES + 1), Buffer.alloc(0)]) assert.throws(() => lerLoteAnotacoes(bytes));
});

test('simulação é somente leitura e aplicação cria rascunhos com autor e primeira revisão, sem mexer em clientes/Excel', async () => {
  const origem = `${tag} básico`;
  const l = lote([payload({ origem }), payload({ origem, etapas: ['Passo A', 'Passo B'] })]);
  const antes = await contar(), excel = await prisma.excelCompartilhado.findMany();
  const plano = await planejarLote(prisma, l);
  assert.equal(plano.resumo.criar, 2); assert.equal(plano.resumo.conflitos, 0);
  assert.deepEqual(await contar(), antes);
  const aplicado = await aplicarLote(prisma, l, 'Operador fictício da importação');
  assert.ok(aplicado.anotacoes.every(a => a.anotacaoId));
  const notas = await notasDoLote(origem);
  assert.equal(notas.length, 2);
  for (const n of notas) {
    assert.equal(n.estado, 'RASCUNHO'); assert.equal(n.clienteId, null); assert.equal(n.sistema, null);
    assert.equal(n.revisoes.length, 1); assert.equal(n.revisoes[0].autor, 'Operador fictício da importação');
    assert.equal(n.revisoes[0].conteudo && (n.revisoes[0].conteudo as {descricao: string}).descricao, n.descricao);
  }
  assert.deepEqual(await contar(), [antes[0] + 2, antes[1] + 2, antes[2]]);
  assert.deepEqual(await prisma.excelCompartilhado.findMany(), excel);
});

test('repetir o arquivo preserva edições manuais e notas arquivadas sem criar eventos ou reativar conteúdo', async () => {
  const origem = `${tag} repetição`, l = lote([payload({ origem }), payload({ origem })]);
  await aplicarLote(prisma, l, 'Importador');
  const notas = await notasDoLote(origem);
  await editar(notas[0].id, { descricao: 'Texto alterado manualmente', titulo: 'Título manual' }, 1, 'Pessoa fictícia');
  await arquivar(notas[1].id, 1, notas[1].titulo, 'Pessoa fictícia');
  const antes = await notasDoLote(origem), contagens = await contar();
  const plano = await aplicarLote(prisma, l, 'Outro importador');
  assert.equal(plano.resumo.criar, 0); assert.equal(plano.resumo.preservar, 2);
  assert.equal(plano.resumo.editadasNoDestino, 1); assert.equal(plano.resumo.arquivadasPreservadas, 1);
  assert.deepEqual(await contar(), contagens); assert.deepEqual(await notasDoLote(origem), antes);
});

test('mudança manual dos metadados de origem não permite duplicar a anotação na reimportação', async () => {
  const origem = `${tag} metadados`, l = lote([payload({ origem })]);
  const criado = await aplicarLote(prisma, l, 'Importador');
  await editar(criado.anotacoes[0].anotacaoId!, { origem: null, referenciaOrigem: null }, 1, 'Pessoa fictícia');
  const antes = await contar();
  const plano = await aplicarLote(prisma, l, 'Importador');
  assert.equal(plano.resumo.preservar, 1); assert.equal(plano.resumo.editadasNoDestino, 1);
  assert.deepEqual(await contar(), antes);
});

test('origem alterada no arquivo bloqueia o lote inteiro, inclusive os registros ainda novos', async () => {
  const d = payload({ origem: `${tag} conflito` });
  await aplicarLote(prisma, lote([d]), 'Importador');
  const antes = await contar();
  const alterado = lote([payload(), { ...d, descricao: 'Outra solução na origem' }]);
  const plano = await planejarLote(prisma, alterado);
  assert.equal(plano.resumo.criar, 1); assert.equal(plano.resumo.conflitos, 1);
  await assert.rejects(aplicarLote(prisma, alterado, 'Importador'), ImportacaoAnotacoesBloqueada);
  assert.deepEqual(await contar(), antes);
});

test('origem ambígua no histórico ou ausência da primeira revisão exigem revisão humana', async () => {
  const origem = `${tag} ambígua`, d = payload({ origem }), l = lote([d]);
  const primeiro = await aplicarLote(prisma, l, 'Importador');
  await editar(primeiro.anotacoes[0].anotacaoId!, { origem: null, referenciaOrigem: null }, 1, 'Pessoa fictícia');
  // Construct a separate synthetic record reusing a manually cleared source key.
  const nota = l.registros[0].dados;
  await prisma.anotacaoConhecimento.create({ data: { ...nota, textoBusca: 'ficticio sem revisao' } });
  assert.equal((await planejarLote(prisma, l)).resumo.conflitos, 1);
  await assert.rejects(aplicarLote(prisma, l, 'Importador'), ImportacaoAnotacoesBloqueada);
  const semHistorico = payload({ origem: `${tag} sem histórico` }), lh = lote([semHistorico]);
  await prisma.anotacaoConhecimento.create({ data: { ...lh.registros[0].dados, textoBusca: 'ficticio sem revisao' } });
  assert.equal((await planejarLote(prisma, lh)).resumo.conflitos, 1);
});

test('duas importações simultâneas criam apenas uma cópia do lote', async () => {
  const l = lote([payload({ origem: `${tag} simultâneo` }), payload({ origem: `${tag} simultâneo` })]);
  const antes = await contar();
  const resultados = await Promise.all([aplicarLote(prisma, l, 'Computador A'), aplicarLote(prisma, l, 'Computador B')]);
  assert.deepEqual(resultados.map(p => p.resumo.criar).sort(), [0, 2]);
  assert.deepEqual(await contar(), [antes[0] + 2, antes[1] + 2, antes[2]]);
});

test('falha na segunda anotação desfaz todas as criações e revisões do lote', async () => {
  const a = payload({ origem: `${tag} rollback` }), b = payload({ origem: `${tag} rollback` }), l = lote([a, b]);
  const nome = 'codex_import_notas_' + Date.now();
  await pool.query(`CREATE FUNCTION ${nome}() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN IF NEW.conteudo->>'referenciaOrigem'='${b.referenciaOrigem}' AND NEW.conteudo->>'origem'='${b.origem}' THEN RAISE EXCEPTION 'falha ficticia'; END IF; RETURN NEW; END $$`);
  await pool.query(`CREATE TRIGGER ${nome} BEFORE INSERT ON "RevisaoAnotacaoConhecimento" FOR EACH ROW EXECUTE FUNCTION ${nome}()`);
  const antes = await contar();
  try {
    await assert.rejects(aplicarLote(prisma, l, 'Importador'));
    assert.deepEqual(await contar(), antes);
  } finally {
    await pool.query(`DROP TRIGGER ${nome} ON "RevisaoAnotacaoConhecimento"`);
    await pool.query(`DROP FUNCTION ${nome}()`);
  }
});

test('CLI mostra ajuda sem configuração e recusa entradas/destinos inválidos sem expor conteúdo', () => {
  assert.equal(cli(['--ajuda'], { DATABASE_URL: undefined }).status, 0);
  const invalido = join(pasta, 'json invalido.json'), segredo = 'MARCADOR_FICTICIO_NAO_EXIBIR';
  writeFileSync(invalido, '{' + segredo);
  const r = cli(['--arquivo', invalido], { DATABASE_URL: undefined });
  assert.equal(r.status, 1); assert.ok(!(r.stdout + r.stderr).includes(segredo));
  const entrada = join(pasta, 'arquivo valido.json'); writeFileSync(entrada, arquivo([payload()]));
  const faltandoAutor = cli(['--arquivo', entrada, '--aplicar']);
  assert.equal(faltandoAutor.status, 1); assert.match(faltandoAutor.stderr, /Autor/);
  const remoto = cli(['--arquivo', entrada], { DATABASE_URL: 'postgresql://user:senha_ficticia@production.invalid:5432/conferecopias' });
  assert.equal(remoto.status, 1); assert.match(remoto.stderr, /Destino recusado/); assert.ok(!(remoto.stdout + remoto.stderr).includes('senha_ficticia'));
});

test('CLI aplica com nome de operador, gera relatório privado, não vaza textos e recusa sobrescrita', async () => {
  const entrada = join(pasta, 'anotacoes com espacos.json'), relatorio = join(pasta, 'previa privada.json');
  const marcador = 'CONTEUDO_FICTICIO_APENAS_NO_ARQUIVO';
  const d = payload({ origem: `${tag} CLI`, descricao: marcador }); writeFileSync(entrada, arquivo([d]));
  const antes = await contar();
  const sim = cli(['--arquivo', entrada, '--relatorio', relatorio]);
  assert.equal(sim.status, 0, sim.stderr); assert.equal(JSON.parse(sim.stdout).modo, 'SIMULACAO');
  assert.deepEqual(await contar(), antes); assert.equal(statSync(relatorio).mode & 0o777, 0o600);
  assert.ok(!(sim.stdout + sim.stderr + readFileSync(relatorio,'utf8')).includes(marcador));
  const aplicada = cli(['--arquivo', entrada, '--aplicar', '--autor', 'Operador fictício com espaço']);
  assert.equal(aplicada.status, 0, aplicada.stderr); assert.equal(JSON.parse(aplicada.stdout).modo, 'APLICADO');
  const notas = await notasDoLote(d.origem as string);
  assert.equal(notas[0].revisoes[0].autor, 'Operador fictício com espaço');
  assert.equal(notas[0].descricao, marcador);
  const bytes = readFileSync(entrada), sobrescrever = cli(['--arquivo', entrada, '--relatorio', entrada]);
  assert.equal(sobrescrever.status, 1); assert.deepEqual(readFileSync(entrada), bytes);
  assert.equal(cli(['--arquivo', entrada, '--relatorio', relatorio]).status, 1);
});
