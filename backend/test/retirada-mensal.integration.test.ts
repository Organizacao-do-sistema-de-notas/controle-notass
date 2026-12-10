import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import type { Server } from 'node:http';
import { Pool } from 'pg';
import { prepararBancoDeTeste, urlDeTeste } from './helpers/banco.ts';
const pool = new Pool({ connectionString: urlDeTeste().toString() });
const { app } = await import('../src/app.ts');
const { prisma } = await import('../src/lib/prisma.ts');
let server: Server, base: string;
const tag = `Retirada fictícia ${Date.now()}`;
async function req(path: string, method = 'GET', data?: unknown, status = 200) {
  const r = await fetch(base + path, { method, headers: { 'Content-Type': 'application/json' }, body: data === undefined ? undefined : JSON.stringify(data) });
  const texto = await r.text(); assert.equal(r.status, status, texto); return JSON.parse(texto);
}
const criar = (s: string) => req('/clientes', 'POST', { nome: `${tag} ${s}` }, 201);
const incluir = (c: { id: number }, competencia: string) => req('/pendencias', 'POST', { clienteId: c.id, competencia }, 201);
const retirar = (c: { id: number; nome: string }, competencia: string, status = 200) => req('/pendencias/mes', 'DELETE', { clienteId: c.id, competencia, nomeConfirmado: c.nome, autor: 'Teste fictício' }, status);
const chave = (r: any, id: number) => Object.keys(r.estado.vinculosClientes).find(k => r.estado.vinculosClientes[k] === id)!;
before(async () => {
  await prepararBancoDeTeste(pool); server = app.listen(0, '127.0.0.1'); await new Promise<void>(r => server.once('listening', r));
  const a = server.address(); assert.ok(a && typeof a !== 'string'); base = `http://127.0.0.1:${a.port}`;
});
after(async () => { if (server) await new Promise<void>(r => server.close(() => r())); await prisma.$disconnect(); await pool.end(); });

test('retirada afeta só o mês, preserva cadastro completo, vínculos, dados mensais e outro mês', async () => {
  const c = await criar('com histórico');
  const firma = await req('/contabilidades', 'POST', { nome: `${tag} contabilidade` }, 201);
  await req(`/clientes/${c.id}/ficha`, 'PATCH', { contabilidadeId: firma.id, nomesAlternativos: ['Apelido fictício'], informacoesAdicionais: 'Informação preservada', observacoesPermanentes: 'Nota permanente', modeloMensagem: 'Modelo preservado' });
  await req(`/clientes/${c.id}/procedimentos`, 'POST', { titulo: 'Passo fictício', descricao: 'Preservar' }, 201);
  const p = await incluir(c, '2092-01'), outro = await incluir(c, '2092-02');
  await req(`/pendencias/${p.id}`, 'PATCH', { status: 'CONCLUIDO', responsavel: 'Fictício', observacao: 'Orientação mensal' });
  await req(`/pendencias/${p.id}/mensagem`, 'PUT', { mensagem: 'Mensagem preservada' });
  const excelAntes = await req('/excel/estado'), k = chave(excelAntes, c.id);
  const dadosAntes = await prisma.pendencia.findUniqueOrThrow({ where: { id: p.id }, include: { historico: { orderBy: { id: 'asc' } } } });
  const cadastroAntes = await req(`/clientes/${c.id}/ficha`), outroAntes = await req(`/pendencias/${outro.id}`);
  const r = await retirar(c, '2092-01');
  assert.equal(r.retirado, true); assert.equal(r.competencia, '2092-01');
  assert.equal(r.estado.vinculosClientes[k], c.id);
  assert.deepEqual(r.estado.registros, excelAntes.estado.registros);
  assert.ok(r.estado.retiradosPorCompetencia['2092-01'].includes(k));
  assert.ok(!r.estado.clientesPorCompetencia['2092-01']?.includes(k));
  assert.equal((await req(`/painel?competencia=2092-01`)).pendencias.some((p: any) => p.cliente.id === c.id), false);
  assert.equal((await req(`/painel?competencia=2092-02`)).pendencias.some((p: any) => p.cliente.id === c.id), true);
  assert.deepEqual(await req(`/clientes/${c.id}/ficha`), cadastroAntes);
  assert.deepEqual(await req(`/pendencias/${outro.id}`), outroAntes);
  assert.ok((await req('/clientes')).some((x: any) => x.id === c.id));
  assert.equal((await req(`/pendencias?competencia=2092-01&clienteId=${c.id}`)).length, 0);
  const depois = await prisma.pendencia.findUniqueOrThrow({ where: { id: p.id }, include: { historico: { orderBy: { id: 'asc' } } } });
  assert.ok(depois.retiradaEm); assert.equal(depois.historico.at(-1)?.tipo, 'RETIRADA');
  assert.deepEqual({ ...depois, retiradaEm: null, atualizadoEm: dadosAntes.atualizadoEm, historico: depois.historico.slice(0, -1) }, dadosAntes);
  const repetido = await retirar(c, '2092-01'); assert.equal(repetido.revisao, r.revisao);
  for (let i = 0; i < 2; i++) assert.ok((await req('/excel/estado')).estado.retiradosPorCompetencia['2092-01'].includes(k));
  const reincluido = await incluir(c, '2092-01');
  assert.equal(reincluido.id, p.id); assert.equal(reincluido.status, 'CONCLUIDO'); assert.equal(reincluido.mensagemContador, 'Mensagem preservada');
  assert.equal(reincluido.retiradaEm, null); assert.equal(reincluido.historico[0].tipo, 'REINCLUSAO');
  assert.equal((await req(`/painel?competencia=2092-01`)).pendencias.some((p: any) => p.id === reincluido.id), true);
  await req('/pendencias', 'POST', { clienteId: c.id, competencia: '2092-01' }, 409);
});

test('retirada de linha mensal automática não exclui cadastro e reinclusão no Excel remove a marca do mês', async () => {
  const c = await criar('mensal'); await req(`/clientes/${c.id}/ficha`, 'PATCH', { frequenciaAcesso: 'MENSAL' });
  const r = await retirar(c, '2092-03'), k = chave(r, c.id);
  assert.ok(r.estado.clientesExtras.includes(k)); assert.ok(r.estado.retiradosPorCompetencia['2092-03'].includes(k));
  assert.equal(r.estado.retiradosPorCompetencia['2092-04']?.includes(k) ?? false, false);
  assert.equal((await req(`/clientes/${c.id}/ficha`)).frequenciaAcesso, 'MENSAL');
  const re = await req('/excel/estado', 'PATCH', { alteracoes: [{ tipo: 'incluirClienteMes', clienteId: c.id, competencia: '2092-03' }] });
  assert.ok(re.estado.clientesPorCompetencia['2092-03'].includes(k)); assert.ok(!re.estado.retiradosPorCompetencia['2092-03']?.includes(k));
});

test('edições atrasadas de status, mensagem e Excel não reativam um registro retirado', async () => {
  const c = await criar('atrasado'), p = await incluir(c, '2092-04'); const r = await retirar(c, '2092-04'), k = chave(r, c.id);
  await req(`/pendencias/${p.id}`, 'PATCH', { status: 'CONCLUIDO' }, 409);
  await req(`/pendencias/${p.id}/mensagem`, 'PUT', { mensagem: 'Alteração atrasada' }, 409);
  for (const [campo, valor, anterior] of [['status', 'OK', 'PENDENTE'], ['observacao', 'Rascunho atrasado', '']]) {
    await req('/excel/estado', 'PATCH', { alteracoes: [{ tipo: 'definir', caminho: ['registro', '2092-04', k, campo], valor, anterior }] }, 409);
  }
  const atual = await prisma.pendencia.findUniqueOrThrow({ where: { id: p.id } });
  assert.ok(atual.retiradaEm); assert.equal(atual.status, 'PENDENTE'); assert.equal(atual.mensagemContador, null); assert.equal(atual.observacao, null);
});

test('retirada valida mês, ID e confirmação sem afetar homônimos nem clientes fora do mês', async () => {
  const c = await criar('validação'), homonimo = await req('/clientes', 'POST', { nome: c.nome }, 201); await incluir(c, '2092-05'); await incluir(homonimo, '2092-05');
  for (const data of [null, {}, { clienteId: 0, competencia: '2092-05', nomeConfirmado: c.nome }, { clienteId: c.id, competencia: '2092-13', nomeConfirmado: c.nome }, { clienteId: c.id, competencia: '2092-05', nomeConfirmado: c.nome, extra: true }]) await req('/pendencias/mes', 'DELETE', data, 400);
  await retirar(c, '2092-06', 404); await retirar({ ...c, nome: 'Nome desatualizado' }, '2092-05', 409);
  await retirar({ id: 2147483647, nome: 'Inexistente' }, '2092-05', 404);
  await Promise.all([retirar(c, '2092-05'), retirar(c, '2092-05')]);
  assert.equal((await req(`/painel?competencia=2092-05`)).pendencias.some((p: any) => p.cliente.id === homonimo.id), true);
  const p = await prisma.pendencia.findUniqueOrThrow({ where: { clienteId_competencia: { clienteId: c.id, competencia: '2092-05' } }, include: { historico: true } });
  assert.equal(p.historico.filter(e => e.tipo === 'RETIRADA').length, 1); assert.equal((await req(`/clientes/${c.id}`)).excluidoEm, null);
});

test('retirada exige permissão do controle e registra usuário, cliente e mês na auditoria e histórico', async () => {
  const c = await criar('permissão'); const p = await incluir(c, '2092-07');
  const { randomBytes } = await import('node:crypto'); const { resumir } = await import('../src/autenticacao/senhas.ts');
  const cookies = new Map<string, string>(), usuarios = new Map<string, number>();
  for (const perfil of ['SUPORTE', 'CONSULTA'] as const) {
    const token = randomBytes(32).toString('base64url');
    const u = await prisma.usuario.create({ data: { nome: `Pessoa fictícia ${perfil}`, login: `${tag.toLowerCase()} ${perfil.toLowerCase()}`, senhaHash: 'Fixture inacessível por senha', perfil, trocaSenhaObrigatoria: false, sessoes: { create: { tokenHash: resumir(token), revisaoUsuario: 1, expiraEm: new Date(Date.now() + 60000) } } } });
    cookies.set(perfil, `controle_notas_sessao=${token}`); usuarios.set(perfil, u.id);
  }
  const original = process.env.AUTENTICACAO_OBRIGATORIA; process.env.AUTENTICACAO_OBRIGATORIA = 'true';
  try {
    const body = JSON.stringify({ clienteId: c.id, competencia: '2092-07', nomeConfirmado: c.nome, autor: 'Autoria enviada indevidamente' });
    const enviar = (cookie?: string) => fetch(base + '/pendencias/mes', { method: 'DELETE', headers: { 'Content-Type': 'application/json', ...(cookie ? { cookie } : {}) }, body });
    assert.equal((await enviar()).status, 401); assert.equal((await enviar(cookies.get('CONSULTA'))).status, 403);
    assert.equal((await prisma.pendencia.findUniqueOrThrow({ where: { id: p.id } })).retiradaEm, null);
    const r = await enviar(cookies.get('SUPORTE')); assert.equal(r.status, 200); await r.json();
    const eventoId = r.headers.get('X-Auditoria-Id'); assert.ok(eventoId);
    let evento;
    for (let i = 0; i < 50; i++) {
      evento = await prisma.eventoAuditoria.findUniqueOrThrow({ where: { id: eventoId } });
      if (evento.estado !== 'INICIADO') break;
      await new Promise(r => setTimeout(r, 10));
    }
    assert.equal(evento?.usuarioId, usuarios.get('SUPORTE')); assert.equal(evento?.recurso, 'CONTROLE'); assert.equal(evento?.estado, 'CONCLUIDO');
    assert.equal(evento?.alvoId, String(c.id)); assert.equal(evento?.rota, '/pendencias/mes');
    const h = await prisma.historicoPendencia.findFirstOrThrow({ where: { pendenciaId: p.id, tipo: 'RETIRADA' } });
    assert.equal(h.autor, 'Pessoa fictícia SUPORTE'); assert.equal(h.valorAnterior, '2092-07');
  } finally { process.env.AUTENTICACAO_OBRIGATORIA = original; }
});
