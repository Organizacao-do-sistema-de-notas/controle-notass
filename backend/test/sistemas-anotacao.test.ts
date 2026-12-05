import assert from 'node:assert/strict';
import { test } from 'node:test';
import { sistemaEmpresa, nomesSistema } from '../src/conhecimento/sistemas.ts';
import { validarDados } from '../src/conhecimento/validacao.ts';
test('os três produtos são distintos e grafias antigas continuam identificáveis', () => {
  assert.equal(sistemaEmpresa('MasterBlue'), 'Master Blue'); assert.equal(sistemaEmpresa('master web'), 'Master Web'); assert.equal(sistemaEmpresa('Master_New'), 'MasterNew');
  assert.equal(sistemaEmpresa('PostgreSQL'), null); assert.ok(!nomesSistema('Master Web').includes('MasterNew'));
});
test('descrição é a solução nos três sistemas, com erro ou sintomas para revisar', () => {
  for (const sistema of ['Master Blue', 'Master Web', 'MasterNew']) {
    const d = validarDados({ titulo: 'Fictício', descricao: 'Procedimento conferido', erro: 'Sintoma exibido', sistema, independenteVersao: true, tipo: 'ERRO_SOLUCAO', estado: 'REVISADO' }); assert.equal(d.solucao, null);
    assert.throws(() => validarDados({ ...d, erro: null }));
  }
});
test('arquivos antigos não têm sua origem ou metadados normalizados silenciosamente', () => {
  const d = validarDados({ titulo: 'Original', descricao: 'Texto', sistema: 'MasterWeb', origem: 'arquivo:ficticio', referenciaOrigem: '1' });
  assert.equal(d.sistema, 'MasterWeb'); assert.equal(d.independenteVersao, false); assert.equal(d.estado, 'RASCUNHO');
});
