import assert from 'node:assert/strict';
import { after, before, beforeEach, test } from 'node:test';
import type { Server } from 'node:http';
import { readFileSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import { Pool } from 'pg';
import { prepararBancoDeTeste, urlDeTeste } from './helpers/banco.ts';
const url = urlDeTeste(); process.env.AUTENTICACAO_OBRIGATORIA = 'true'; process.env.AUTENTICACAO_COOKIE_SEGURO = 'false';
const { app } = await import('../src/app.ts');
const { prisma } = await import('../src/lib/prisma.ts');
const contas = await import('../src/autenticacao/servico.ts');
const { resumir } = await import('../src/autenticacao/senhas.ts');
const pool = new Pool({ connectionString: url.toString() });
let server: Server, base: string, admin: Awaited<ReturnType<typeof contas.primeiroAdministrador>>;
const senha = 'Senha-ficticia-inicial-070', novaSenha = 'Nova-senha-ficticia-070', loginAdmin = 'administrador fictício';
async function req(path: string, method = 'GET', body?: unknown, cookie?: string, status = 200, headers: Record<string, string> = {}) {
  const r = await fetch(base + path, { method, headers: { ...(body === undefined ? {} : { 'Content-Type': 'application/json' }), ...(cookie ? { cookie } : {}), ...headers }, body: body === undefined ? undefined : JSON.stringify(body) });
  const d = await r.json(); assert.equal(r.status, status, `${method} ${path}: ${JSON.stringify(d)}`); return { r, d, cookie: r.headers.get('set-cookie')?.split(';')[0] || '' };
}
const login = async (identificador = loginAdmin, s = senha) => req('/autenticacao/login', 'POST', { login: identificador, senha: s });
async function usuario(perfil = 'SUPORTE') {
  const a = await login(), email = randomUUID() + '@example.invalid';
  const { d } = await req('/administracao/usuarios', 'POST', { nome: `Equipe fictícia ${perfil}`, email, senha, perfil }, a.cookie, 201);
  const primeiro = await login(email); const trocada = await req('/autenticacao/senha', 'POST', { senhaAtual: senha, novaSenha }, primeiro.cookie);
  return { ...d, cookie: trocada.cookie, email };
}
async function evento(id: string) {
  for (let i = 0; i < 50; i++) { const e = await prisma.eventoAuditoria.findUniqueOrThrow({ where: { id } }); if (e.estado !== 'INICIADO') return e; await new Promise(r => setTimeout(r, 10)); }
  throw Error('Auditoria não concluiu.');
}
before(async () => {
  await prepararBancoDeTeste(pool); assert.equal(await prisma.usuario.count(), 0); // Migração não cria senha padrão.
  admin = await contas.primeiroAdministrador({ nome: 'Administrador fictício', senha });
  server = app.listen(0, '127.0.0.1'); await new Promise<void>(r => server.once('listening', r)); const a = server.address(); assert.ok(a && typeof a !== 'string'); base = `http://127.0.0.1:${a.port}`;
});
beforeEach(async () => { await prisma.limiteLogin.deleteMany(); process.env.AUTENTICACAO_OBRIGATORIA = 'true'; });
after(async () => {
  if (server) await new Promise<void>((r, j) => server.close(e => e ? j(e) : r()));
  await prisma.$disconnect(); await pool.end();
});
test('saúde e configuração são públicas; rotas de negócio e administração exigem sessão', async () => {
  await req('/saude'); const c = await req('/autenticacao/config'); assert.equal(c.d.obrigatoria, true); assert.equal(c.d.cadastro, 'ADMINISTRADOR');
  for (const p of ['/clientes', '/CLIENTES/', '/CONHECIMENTO/ANOTACOES/', '/SUPORTE/IDEIAS/', '/contabilidades', '/painel?competencia=2026-11', '/pendencias', '/excel/estado', '/conhecimento/anotacoes', '/suporte/ideias', '/suporte/acessos', '/suporte/assistente/config', '/suporte/xml/config', '/administracao/usuarios', '/administracao/auditoria', '/autenticacao/me']) await req(p, 'GET', undefined, undefined, 401);
});
test('primeiro administrador só pode ser criado uma vez e nunca existe cadastro público privilegiado', async () => {
  await assert.rejects(contas.primeiroAdministrador({ nome: 'Outro', email: 'outro@example.invalid', senha }), { status: 409 });
  await req('/autenticacao/cadastro', 'POST', { nome: 'Intruso', email: 'intruso@example.invalid', senha, perfil: 'ADMINISTRADOR' }, undefined, 404);
  await req('/administracao/usuarios', 'POST', { nome: 'Intruso', email: 'intruso@example.invalid', senha, perfil: 'ADMINISTRADOR' }, undefined, 401);
});
test('cookie HttpOnly contém token opaco; banco guarda somente hash e resposta não expõe segredos', async () => {
  const a = await login(); assert.match(a.r.headers.get('set-cookie')!, /HttpOnly/); assert.match(a.r.headers.get('set-cookie')!, /SameSite=Lax/); assert.match(a.r.headers.get('set-cookie')!, /Path=\//);
  assert.ok(!JSON.stringify(a.d).includes('senhaHash')); assert.ok(!JSON.stringify(a.d).includes('token')); assert.equal(a.r.headers.get('cache-control'), 'no-store');
  const token = a.cookie.split('=')[1]; const s = await prisma.sessaoUsuario.findUniqueOrThrow({ where: { tokenHash: resumir(token) } }); assert.notEqual(s.tokenHash, token); assert.equal(s.usuarioId, admin.id);
  const me = await req('/autenticacao/me', 'GET', undefined, a.cookie); assert.equal(me.d.usuario.id, admin.id); assert.ok(!JSON.stringify(me.d).includes('senhaHash'));
});
test('cadastro por administrador normaliza e-mail, impede duplicação e exige troca da senha inicial', async () => {
  const a = await login(), email = randomUUID() + '@example.invalid'; const n = await req('/administracao/usuarios', 'POST', { nome: 'Pessoa fictícia', email: email.toUpperCase(), senha, perfil: 'SUPORTE' }, a.cookie, 201);
  assert.equal(n.d.email, email); assert.equal(n.d.trocaSenhaObrigatoria, true);
  await req('/administracao/usuarios', 'POST', { nome: 'Duplicada', email, senha, perfil: 'CONSULTA' }, a.cookie, 409);
  const b = await login(email); await req('/clientes', 'GET', undefined, b.cookie, 403); await req('/autenticacao/me', 'GET', undefined, b.cookie);
  await req('/autenticacao/senha', 'POST', { senhaAtual: 'errada', novaSenha }, b.cookie, 401);
  const t = await req('/autenticacao/senha', 'POST', { senhaAtual: senha, novaSenha }, b.cookie); assert.notEqual(t.cookie, b.cookie); await req('/clientes', 'GET', undefined, b.cookie, 401); await req('/clientes', 'GET', undefined, t.cookie);
});
test('Consulta lê dados permitidos e não escreve nem acessa XML, remotos, IA ou administração', async () => {
  const c = await usuario('CONSULTA');
  for (const p of ['/clientes', '/contabilidades', '/conhecimento/anotacoes', '/suporte/ideias', '/excel/estado']) await req(p, 'GET', undefined, c.cookie);
  for (const [p, m] of [['/clientes', 'POST'], ['/CLIENTES/', 'POST'], ['/CONHECIMENTO/ANOTACOES/', 'POST'], ['/contabilidades/1', 'PATCH'], ['/pendencias', 'POST'], ['/pendencias/1/mensagem', 'PUT'], ['/excel/estado', 'PATCH'], ['/conhecimento/anotacoes', 'POST'], ['/conhecimento/anotacoes/1', 'DELETE'], ['/suporte/ideias', 'POST'], ['/suporte/xml/baixar', 'POST'], ['/suporte/acessos', 'POST'], ['/suporte/assistente/conversas', 'POST']]) await req(p, m, {}, c.cookie, 403);
  for (const p of ['/suporte/xml/config', '/suporte/acessos', '/suporte/assistente/config', '/administracao/usuarios', '/administracao/auditoria']) await req(p, 'GET', undefined, c.cookie, 403);
});
test('Suporte opera anotações e recebe autoria da sessão mesmo que o formulário forje outro nome', async () => {
  const c = await usuario(); const n = await req('/CONHECIMENTO/ANOTACOES/', 'POST', { titulo: 'Anotação fictícia auditada', descricao: 'Texto privado de teste que não deve ser copiado para auditoria', autor: 'Nome forjado' }, c.cookie, 201);
  const h = await req(`/conhecimento/anotacoes/${n.d.id}/revisoes`, 'GET', undefined, c.cookie); assert.equal(h.d.itens[0].autor, c.nome);
  await req('/administracao/usuarios', 'GET', undefined, c.cookie, 403); await req('/suporte/assistente/config', 'GET', undefined, c.cookie); await req('/suporte/xml/config', 'GET', undefined, c.cookie);
  const e = await evento(n.r.headers.get('x-auditoria-id')!); assert.equal(e.usuarioId, c.id); assert.equal(e.usuarioNome, c.nome); assert.equal(e.estado, 'CONCLUIDO'); assert.equal(e.httpStatus, 201); assert.equal(e.alvoId, String(n.d.id)); assert.ok(!JSON.stringify(e).includes('Texto privado')); assert.ok(!JSON.stringify(e).includes('Nome forjado'));
});
test('auditoria distingue sucesso, recusa e requisição inválida sem copiar corpos, senhas ou certificados', async () => {
  const c = await usuario(); const r = await req('/conhecimento/anotacoes', 'POST', { senha: 'SEGREDO_NAO_AUDITAR', certificado: 'BASE64_NAO_AUDITAR', titulo: 'inválido' }, c.cookie, 400);
  const e = await evento(r.r.headers.get('x-auditoria-id')!); assert.equal(e.estado, 'RECUSADO'); assert.equal(e.httpStatus, 400);
  const a = await login(); const l = await req('/administracao/auditoria?recurso=ANOTACOES&limite=100', 'GET', undefined, a.cookie); assert.ok(l.d.total > 0); assert.ok(l.d.itens.some((v: any) => v.id === e.id)); assert.ok(!JSON.stringify(l.d).includes('SEGREDO_NAO_AUDITAR')); assert.ok(!JSON.stringify(l.d).includes('BASE64_NAO_AUDITAR'));
  await req('/administracao/auditoria?limite=1000', 'GET', undefined, a.cookie, 400); await req('/administracao/auditoria?de=ontem', 'GET', undefined, a.cookie, 400);
  assert.ok(await prisma.eventoAuditoria.count({ where: { acao: 'ACESSO_RECUSADO', estado: 'RECUSADO' } }) > 0);
});
test('login inválido é genérico e limite persiste no banco; novas sessões não contornam bloqueio', async () => {
  const email = randomUUID() + '@example.invalid'; for (let i = 0; i < 5; i++) { const r = await req('/autenticacao/login', 'POST', { email, senha: 'Errada-ficticia-070' }, undefined, 401); assert.equal(r.d.erro, 'Login ou senha inválidos.'); }
  await req('/autenticacao/login', 'POST', { email, senha }, undefined, 429);
  const bucket = await prisma.limiteLogin.findUniqueOrThrow({ where: { id: resumir('conta:' + email) } }); assert.equal(bucket.tentativas, 5);
  await prisma.limiteLogin.update({ where: { id: bucket.id }, data: { inicioEm: new Date(Date.now() - 16 * 60000) } }); await req('/autenticacao/login', 'POST', { email, senha }, undefined, 401);
});
test('cookie forjado, sessão expirada e logout não permitem reutilização', async () => {
  await req('/clientes', 'GET', undefined, 'controle_notas_sessao=' + 'x'.repeat(43), 401);
  const a = await login(); await prisma.sessaoUsuario.update({ where: { tokenHash: resumir(a.cookie.split('=')[1]) }, data: { expiraEm: new Date(Date.now() - 1000) } }); await req('/clientes', 'GET', undefined, a.cookie, 401);
  const b = await login(); const l = await req('/autenticacao/logout', 'POST', {}, b.cookie); assert.match(l.r.headers.get('set-cookie')!, /Expires=Thu, 01 Jan 1970/); await req('/clientes', 'GET', undefined, b.cookie, 401);
});
test('mudança de perfil e desativação revogam sessões; revisão evita sobrescrever edição concorrente', async () => {
  const c = await usuario(), a = await login(); const atual = await prisma.usuario.findUniqueOrThrow({ where: { id: c.id } });
  const u = await req(`/administracao/usuarios/${c.id}`, 'PATCH', { perfil: 'CONSULTA', revisaoAnterior: atual.revisao }, a.cookie); await req('/clientes', 'GET', undefined, c.cookie, 401);
  await req(`/administracao/usuarios/${c.id}`, 'PATCH', { ativo: false, revisaoAnterior: atual.revisao }, a.cookie, 409);
  const novo = await login(c.email, novaSenha); await req('/conhecimento/anotacoes', 'POST', {}, novo.cookie, 403);
  await req(`/administracao/usuarios/${c.id}`, 'PATCH', { ativo: false, revisaoAnterior: u.d.revisao }, a.cookie); await req('/clientes', 'GET', undefined, novo.cookie, 401); await req('/autenticacao/login', 'POST', { email: c.email, senha: novaSenha }, undefined, 401);
});
test('não se remove o último administrador ativo', async () => {
  const a = await login(); const r = await prisma.usuario.findUniqueOrThrow({ where: { id: admin.id } });
  await req(`/administracao/usuarios/${admin.id}`, 'PATCH', { ativo: false, revisaoAnterior: r.revisao }, a.cookie, 409);
  await req(`/administracao/usuarios/${admin.id}`, 'PATCH', { perfil: 'SUPORTE', revisaoAnterior: r.revisao }, a.cookie, 409);
});
test('redefinição administrativa revoga tokens e exige senha nova no próximo acesso', async () => {
  const c = await usuario(), a = await login(), u = await prisma.usuario.findUniqueOrThrow({ where: { id: c.id } });
  await req(`/administracao/usuarios/${c.id}/senha`, 'POST', { senha: 'Senha-temporaria-070', revisaoAnterior: u.revisao }, a.cookie); await req('/clientes', 'GET', undefined, c.cookie, 401);
  await req('/autenticacao/login', 'POST', { email: c.email, senha: novaSenha }, undefined, 401); const n = await login(c.email, 'Senha-temporaria-070'); assert.equal(n.d.usuario.trocaSenhaObrigatoria, true); await req('/clientes', 'GET', undefined, n.cookie, 403);
});
test('sessão vinculada a uma revisão antiga continua inválida mesmo se gravada depois da revogação', async () => {
  const c = await usuario(), atual = await prisma.usuario.findUniqueOrThrow({ where: { id: c.id } }); const token = randomUUID().replaceAll('-', '') + 'a'.repeat(11);
  await prisma.sessaoUsuario.create({ data: { tokenHash: resumir(token), usuarioId: c.id, revisaoUsuario: atual.revisao - 1, expiraEm: new Date(Date.now() + 60000) } }); await req('/clientes', 'GET', undefined, 'controle_notas_sessao=' + token, 401);
});
test('origem externa não pode fazer login ou usar cookies para alterar cadastros', async () => {
  await req('/autenticacao/login', 'POST', { login: loginAdmin, senha }, undefined, 403, { Origin: 'https://externo.example.invalid' }); const a = await login();
  await req('/clientes', 'POST', { nome: 'Não criar' }, a.cookie, 403, { Origin: 'https://externo.example.invalid' }); await req('/clientes', 'POST', { nome: 'Não criar' }, a.cookie, 403, { 'Sec-Fetch-Site': 'cross-site' });
  const ok = await req('/clientes', 'GET', undefined, a.cookie, 200, { Origin: base }); assert.equal(ok.r.headers.get('access-control-allow-origin'), base); assert.equal(ok.r.headers.get('access-control-allow-credentials'), 'true');
});
test('conversas da IA pertencem à conta; outro suporte e administrador não podem lê-las nem arquivá-las', async () => {
  const a = await usuario(), b = await usuario(), adminLogin = await login(); const c = await req('/suporte/assistente/conversas', 'POST', {}, a.cookie, 201);
  await req(`/suporte/assistente/conversas/${c.d.id}`, 'GET', undefined, a.cookie);
  for (const cookie of [b.cookie, adminLogin.cookie]) { await req(`/suporte/assistente/conversas/${c.d.id}`, 'GET', undefined, cookie, 404); await req(`/suporte/assistente/conversas/${c.d.id}`, 'DELETE', {}, cookie, 404); }
  const antiga = await prisma.conversaAssistente.create({ data: {} }); await req(`/suporte/assistente/conversas/${antiga.id}`, 'GET', undefined, a.cookie, 404);
});
test('modo de preparação mantém acesso legado explícito e não libera administração anônima', async () => {
  process.env.AUTENTICACAO_OBRIGATORIA = 'false'; await req('/clientes'); await req('/administracao/usuarios', 'GET', undefined, undefined, 401);
  const r = await req('/conhecimento/anotacoes', 'POST', { titulo: 'Legado fictício', descricao: 'Sem atribuição falsa', autor: 'Nome ainda não autenticado' }, undefined, 201); const e = await evento(r.r.headers.get('x-auditoria-id')!); assert.equal(e.usuarioId, null); assert.equal((e.detalhes as any).identidade, 'LEGADO_SEM_AUTENTICACAO');
});
test('falha ao iniciar auditoria bloqueia a escrita antes de criar registros', async () => {
  const a = await login(), antes = await prisma.anotacaoConhecimento.count(); const original = prisma.eventoAuditoria.create;
  try {
    prisma.eventoAuditoria.create = (async () => { throw Error('Falha fictícia de auditoria'); }) as typeof original;
    await req('/conhecimento/anotacoes', 'POST', { titulo: 'Não criar', descricao: 'Sem auditoria', autor: 'Forjado' }, a.cookie, 503);
    assert.equal(await prisma.anotacaoConhecimento.count(), antes);
  } finally { prisma.eventoAuditoria.create = original; }
});
test('administradores não conseguem desativar simultaneamente todas as contas administradoras', async () => {
  const outro = await usuario('ADMINISTRADOR'), a = await login();
  const [u, v] = await Promise.all([prisma.usuario.findUniqueOrThrow({ where: { id: admin.id } }), prisma.usuario.findUniqueOrThrow({ where: { id: outro.id } })]);
  const resultados = await Promise.all([u, v].map(async pessoa => {
    const r = await fetch(`${base}/administracao/usuarios/${pessoa.id}`, { method: 'PATCH', headers: { cookie: a.cookie, 'Content-Type': 'application/json' }, body: JSON.stringify({ ativo: false, revisaoAnterior: pessoa.revisao }) }); await r.arrayBuffer(); return r.status;
  }));
  assert.equal(resultados.filter(s => s === 200).length, 1); assert.ok(resultados.filter(s => [401, 403, 409].includes(s)).length === 1);
  assert.equal(await prisma.usuario.count({ where: { ativo: true, perfil: 'ADMINISTRADOR' } }), 1);
  // Restaura a conta de teste inicial usando o administrador que permaneceu ativo.
  const atual = await prisma.usuario.findUniqueOrThrow({ where: { id: admin.id } });
  if (!atual.ativo) { const restante = await login(outro.email, novaSenha); await req(`/administracao/usuarios/${admin.id}`, 'PATCH', { ativo: true, revisaoAnterior: atual.revisao }, restante.cookie); }
  const root = await login(), extra = await prisma.usuario.findUniqueOrThrow({ where: { id: outro.id } });
  if (extra.ativo) await req(`/administracao/usuarios/${outro.id}`, 'PATCH', { ativo: false, revisaoAnterior: extra.revisao }, root.cookie);
});
test('manifesto de verificação inclui as quatro tabelas de autenticação e conserva os dados legados', async () => {
  const sql = readFileSync(new URL('../../scripts/windows/validar-dados.sql', import.meta.url), 'utf8');
  const r = await pool.query(sql); const lista = Array.isArray(r) ? r : [r]; const resumo = Object.values(lista.at(-1)!.rows[0])[0] as any;
  for (const tabela of ['Usuario', 'SessaoUsuario', 'LimiteLogin', 'EventoAuditoria']) { assert.ok(resumo.tabelas[tabela]); assert.equal(resumo.tabelas[tabela].sha256.length, 64); }
  assert.equal(Object.keys(resumo.tabelas).length, 21); assert.equal(resumo.tabelas.Usuario.quantidade, await prisma.usuario.count());
  const legado = await prisma.cliente.findFirst({ where: { nome: 'Codex legado fictício' }, include: { pendencias: true } }); assert.ok(legado); assert.equal(legado.pendencias[0].observacao, 'Preservar pendência fictícia anterior à migration');
});
test('limite por IP impede criar novos contadores de conta depois do bloqueio da origem', async () => {
  await prisma.limiteLogin.create({ data: { id: resumir('origem:127.0.0.1'), tentativas: 30 } });
  const email = randomUUID() + '@example.invalid'; await req('/autenticacao/login', 'POST', { email, senha }, undefined, 429);
  assert.equal(await prisma.limiteLogin.findUnique({ where: { id: resumir('conta:' + email) } }), null);
});
test('primeiro administrador entra apenas pelo nome, sem e-mail obrigatório', async () => {
  assert.equal(admin.email, null); assert.equal(admin.login, loginAdmin);
  const a = await login('  ADMINISTRADOR FICTÍCIO  '); const me = await req('/autenticacao/me', 'GET', undefined, a.cookie); assert.equal(me.d.usuario.id, admin.id); assert.equal(me.d.usuario.email, null);
});
test('cadastro apenas com nome usa esse login e exige a troca da senha antes de qualquer outra área', async () => {
  const a = await login(), nome = 'Pessoa sem email ' + randomUUID();
  const n = await req('/administracao/usuarios', 'POST', { nome, senha, perfil: 'SUPORTE' }, a.cookie, 201);
  assert.equal(n.d.login, nome.toLocaleLowerCase('pt-BR')); assert.equal(n.d.email, null); assert.equal(n.d.trocaSenhaObrigatoria, true);
  const inicial = await login(nome); for (const p of ['/clientes', '/conhecimento/anotacoes', '/suporte/assistente/config', '/suporte/xml/config']) await req(p, 'GET', undefined, inicial.cookie, 403);
  const alterada = await req('/autenticacao/senha', 'POST', { senhaAtual: senha, novaSenha }, inicial.cookie); assert.equal(alterada.d.usuario.trocaSenhaObrigatoria, false); await req('/clientes', 'GET', undefined, alterada.cookie);
  await req('/autenticacao/login', 'POST', { login: nome, senha }, undefined, 401); const retorno = await login(nome, novaSenha); await req('/clientes', 'GET', undefined, retorno.cookie);
});
test('login específico é independente do nome exibido e não aceita duplicação por maiúsculas ou espaços', async () => {
  const a = await login(), apelido = 'operador.' + randomUUID(); const n = await req('/administracao/usuarios', 'POST', { nome: 'Nome exibido separado', login: ' ' + apelido.toUpperCase() + ' ', senha, perfil: 'SUPORTE' }, a.cookie, 201);
  assert.equal(n.d.login, apelido); assert.equal(n.d.nome, 'Nome exibido separado'); assert.equal(n.d.email, null); const b = await login(apelido); assert.equal(b.d.usuario.id, n.d.id);
  await req('/administracao/usuarios', 'POST', { nome: 'Outra pessoa', login: apelido.toUpperCase(), senha, perfil: 'CONSULTA' }, a.cookie, 409);
});
test('conta com nome de login e e-mail pode entrar pelos dois sem trocar de identidade', async () => {
  const a = await login(), apelido = 'duplo.' + randomUUID(), email = randomUUID() + '@example.invalid';
  const n = await req('/administracao/usuarios', 'POST', { nome: 'Dois identificadores', login: apelido, email, senha, perfil: 'SUPORTE' }, a.cookie, 201);
  for (const chave of [apelido, email.toUpperCase()]) { const l = await login(chave); assert.equal(l.d.usuario.id, n.d.id); assert.equal(l.d.usuario.trocaSenhaObrigatoria, true); }
  const legado = await req('/autenticacao/login', 'POST', { email, senha }); assert.equal(legado.d.usuario.id, n.d.id);
});
test('o campo login também aceita cadastrar somente um e-mail', async () => {
  const a = await login(), email = randomUUID() + '@example.invalid'; const n = await req('/administracao/usuarios', 'POST', { nome: 'Somente email', login: email.toUpperCase(), senha, perfil: 'SUPORTE' }, a.cookie, 201);
  assert.equal(n.d.login, null); assert.equal(n.d.email, email); assert.equal((await login(email)).d.usuario.id, n.d.id);
});
test('falhas alternadas entre nome e e-mail compartilham o limite da mesma conta', async () => {
  const a = await login(), apelido = 'limite.' + randomUUID(), email = randomUUID() + '@example.invalid'; const n = await req('/administracao/usuarios', 'POST', { nome: 'Limite compartilhado', login: apelido, email, senha, perfil: 'SUPORTE' }, a.cookie, 201);
  for (const chave of [apelido, email, apelido.toUpperCase(), email.toUpperCase(), apelido]) await req('/autenticacao/login', 'POST', { login: chave, senha: 'Senha-errada-ficticia' }, undefined, 401);
  for (const chave of [apelido, email]) await req('/autenticacao/login', 'POST', { login: chave, senha }, undefined, 429);
  const bucket = await prisma.limiteLogin.findUniqueOrThrow({ where: { id: resumir('usuario:' + n.d.id) } }); assert.equal(bucket.tentativas, 5);
});
test('alterar login revoga a sessão e impede apagar o único identificador restante', async () => {
  const a = await login(), inicial = 'antigo.' + randomUUID(), novo = 'novo.' + randomUUID();
  const n = await req('/administracao/usuarios', 'POST', { nome: 'Pessoa para alterar', login: inicial, senha, perfil: 'SUPORTE' }, a.cookie, 201); const b = await login(inicial); const t = await req('/autenticacao/senha', 'POST', { senhaAtual: senha, novaSenha }, b.cookie);
  const u = await prisma.usuario.findUniqueOrThrow({ where: { id: n.d.id } }); const mudada = await req(`/administracao/usuarios/${u.id}`, 'PATCH', { login: novo, revisaoAnterior: u.revisao }, a.cookie);
  await req('/clientes', 'GET', undefined, t.cookie, 401); await req('/autenticacao/login', 'POST', { login: inicial, senha: novaSenha }, undefined, 401); assert.equal((await login(novo, novaSenha)).d.usuario.id, u.id);
  await req(`/administracao/usuarios/${u.id}`, 'PATCH', { login: null, email: null, revisaoAnterior: mudada.d.revisao }, a.cookie, 400);
  assert.equal((await prisma.usuario.findUniqueOrThrow({ where: { id: u.id } })).login, novo);
});
test('conversão entre conta por e-mail e por nome preserva a conta e recusa identificadores conflitantes', async () => {
  const a = await login(), email = randomUUID() + '@example.invalid'; const n = await req('/administracao/usuarios', 'POST', { nome: 'Converter conta', email, senha, perfil: 'SUPORTE' }, a.cookie, 201);
  const apelido = 'convertido.' + randomUUID(); const r = await req(`/administracao/usuarios/${n.d.id}`, 'PATCH', { login: apelido, email: null, revisaoAnterior: n.d.revisao }, a.cookie); assert.equal(r.d.email, null); assert.equal((await login(apelido)).d.usuario.id, n.d.id);
  await req('/administracao/usuarios', 'POST', { nome: 'Conflitante', login: 'a@example.invalid', email: 'b@example.invalid', senha, perfil: 'SUPORTE' }, a.cookie, 400);
  await req('/autenticacao/login', 'POST', { login: apelido, email: 'b@example.invalid', senha }, undefined, 400);
});
test('manter conectado muda persistência do cookie sem prolongar as 12 horas da sessão', async () => {
  for (const manterConectado of [false, true]) {
    const r = await req('/autenticacao/login', 'POST', { login: loginAdmin, senha, manterConectado });
    assert.equal(/Expires=/i.test(r.r.headers.get('set-cookie')!), manterConectado);
    const s = await prisma.sessaoUsuario.findUniqueOrThrow({ where: { tokenHash: resumir(r.cookie.split('=')[1]) } }); assert.equal(s.persistente, manterConectado); assert.ok(s.expiraEm.getTime() - Date.now() <= 12 * 3600000); assert.ok(s.expiraEm.getTime() - Date.now() > 11.9 * 3600000);
  }
});
test('troca da senha inicial conserva a escolha de persistência; tipo inválido é recusado', async () => {
  const a = await login();
  for (const manterConectado of [false, true]) {
    const chave = 'lembrar.' + randomUUID(); await req('/administracao/usuarios', 'POST', { nome: 'Pessoa fictícia', login: chave, senha, perfil: 'SUPORTE' }, a.cookie, 201);
    const inicial = await req('/autenticacao/login', 'POST', { login: chave, senha, manterConectado });
    const r = await req('/autenticacao/senha', 'POST', { senhaAtual: senha, novaSenha }, inicial.cookie); assert.equal(/Expires=/i.test(r.r.headers.get('set-cookie')!), manterConectado);
  }
  await req('/autenticacao/login', 'POST', { login: loginAdmin, senha, manterConectado: 'true' }, undefined, 400);
});
