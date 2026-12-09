import assert from 'node:assert/strict';
import { test } from 'node:test';
import { identificadorEntrada, identificadoresCadastro, loginValido } from '../src/autenticacao/identificadores.ts';
test('login normaliza maiúsculas, espaços e Unicode sem exigir e-mail', () => {
  assert.equal(loginValido('  Guilherme  Silva  '), 'guilherme silva'); assert.equal(loginValido('Joa\u0303o'), 'joão'); assert.deepEqual(identificadoresCadastro({}, 'Guilherme'), { login: 'guilherme', email: null });
});
test('e-mail pode ser o único identificador ou acompanhar um nome de login', () => {
  assert.deepEqual(identificadoresCadastro({ email: 'GUI@EXAMPLE.INVALID' }, 'Gui'), { login: null, email: 'gui@example.invalid' });
  assert.deepEqual(identificadoresCadastro({ login: 'Gui', email: 'GUI@EXAMPLE.INVALID' }, 'Guilherme'), { login: 'gui', email: 'gui@example.invalid' });
  assert.deepEqual(identificadorEntrada({ login: 'GUI@EXAMPLE.INVALID' }).where, { email: 'gui@example.invalid' }); assert.deepEqual(identificadorEntrada({ login: 'GUI' }).where, { login: 'gui' });
});
test('entrada ambígua, campos inválidos ou nomes com controles não são aceitos', () => {
  for (const login of [' ', 'gui\n', 'gui@', 'a'.repeat(151), '<script>', null]) assert.throws(() => loginValido(login));
  for (const c of [{}, { login: 'gui', email: 'gui@example.invalid' }, { email: 'gui' }, { login: { perfil: 'ADMINISTRADOR' } }]) assert.throws(() => identificadorEntrada(c));
});
