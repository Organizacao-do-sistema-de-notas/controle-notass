import assert from 'node:assert/strict';
import { test } from 'node:test';
import { gerarHash, conferirSenha, validarSenha } from '../src/autenticacao/senhas.ts';
import { autenticacaoObrigatoria, cookieSeguro, permissoesDo } from '../src/autenticacao/base.ts';
test('scrypt usa sal aleatório e confere senha sem guardar texto puro', async () => {
  const senha = 'Senha fictícia para teste 070'; const [a, b] = await Promise.all([gerarHash(senha), gerarHash(senha)]);
  assert.notEqual(a, b); assert.ok(!a.includes(senha)); assert.match(a, /^scrypt\$32768\$8\$3\$/); assert.equal(await conferirSenha(senha, a), true); assert.equal(await conferirSenha('outra senha fictícia', a), false); assert.equal(await conferirSenha(senha), false);
});
test('senhas e hashes fora do contrato são recusados', async () => {
  for (const v of ['', 'curta', 'x'.repeat(129), null, 'teste\0password']) assert.throws(() => validarSenha(v));
  assert.equal(await conferirSenha('teste', 'scrypt$999999999$8$3$hash'), false); assert.equal(await conferirSenha('x'.repeat(129)), false);
});
test('perfis separam administração, operação e consulta', () => {
  assert.ok(permissoesDo('ADMINISTRADOR').includes('AUDITORIA_LER')); assert.ok(!permissoesDo('SUPORTE').includes('USUARIOS_GERENCIAR')); assert.ok(permissoesDo('SUPORTE').includes('XML_BAIXAR'));
  assert.deepEqual(permissoesDo('CONSULTA'), ['CADASTROS_LER', 'CONTROLE_LER', 'ANOTACOES_LER', 'IDEIAS_LER']);
});
test('configuração não transforma erro de digitação em autenticação desativada', () => {
  const a = process.env.AUTENTICACAO_OBRIGATORIA, c = process.env.AUTENTICACAO_COOKIE_SEGURO;
  try { process.env.AUTENTICACAO_OBRIGATORIA = 'sim'; assert.throws(autenticacaoObrigatoria); process.env.AUTENTICACAO_COOKIE_SEGURO = 'falsee'; assert.throws(cookieSeguro); }
  finally { if (a === undefined) delete process.env.AUTENTICACAO_OBRIGATORIA; else process.env.AUTENTICACAO_OBRIGATORIA = a; if (c === undefined) delete process.env.AUTENTICACAO_COOKIE_SEGURO; else process.env.AUTENTICACAO_COOKIE_SEGURO = c; }
});
