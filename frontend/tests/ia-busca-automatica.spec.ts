import { test, expect } from '@playwright/test';
const api = 'http://127.0.0.1:3010', id = '12345678-6543-4321-8123-123456789abc';
for (const width of [1440, 390]) test(`pergunta no Controle usa busca automática sem abrir nota nem escolher produto (${width}px)`, async ({ page }, info) => {
  await page.setViewportSize({ width, height: 1000 });
  await page.addInitScript(() => { localStorage.setItem('controle-notas-area', 'controle'); localStorage.setItem('controle-notas-ia-provedor', 'GEMINI'); });
  await page.route(`${api}/suporte/assistente/config`, r => r.fulfill({ json: { principal: 'OPENAI', provedores: [{ id: 'GEMINI', nome: 'Gemini', configurado: true, modelo: 'modelo-ficticio' }] } }));
  const mensagens: any[] = [], pedidos: any[] = [];
  await page.route(`${api}/suporte/assistente/conversas`, r => r.fulfill({ json: { id, mensagens: [], revisao: 1, pendente: null } }));
  await page.route(`${api}/suporte/assistente/conversas/${id}/mensagens`, r => {
    const p = r.request().postDataJSON(); pedidos.push(p);
    mensagens.push({ id: `u${pedidos.length}`, papel: 'usuario', texto: p.texto, contexto: p.contexto, provedor: 'GEMINI' }, { id: `a${pedidos.length}`, papel: 'assistente', texto: 'Segundo o rascunho de duplicidade, confira o protocolo já autorizado. Sugestão a verificar.', contexto: p.contexto, provedor: 'GEMINI', fontes: [{ id: 987, titulo: 'REJEIÇÃO DE DUPLICIDADE DE NF-E (MODELO 55)', revisao: 3, estado: 'RASCUNHO', sistema: null }] });
    return r.fulfill({ json: { id, mensagens, revisao: pedidos.length + 1, pendente: null } });
  });
  await page.goto('/'); await page.getByRole('button', { name: 'Abrir assistente IA', exact: true }).click();
  const ia = page.getByRole('complementary', { name: 'Assistente IA', exact: true });
  const sistema = ia.getByRole('combobox', { name: 'Sistema das anotações', exact: true });
  await expect(sistema).toHaveValue(''); await expect(sistema.locator('option:checked')).toHaveText('Todos os sistemas (busca automática)');
  const pergunta = 'deu um erro no sistema, escrito "duplicidade de NF-e" oque posso fazer para consertar?';
  await ia.getByRole('textbox', { name: 'Pergunta ao assistente', exact: true }).fill(pergunta); await ia.getByRole('button', { name: /Enviar pergunta/ }).click();
  await expect(ia.getByText('Segundo o rascunho de duplicidade, confira o protocolo já autorizado. Sugestão a verificar.', { exact: true })).toBeVisible();
  expect(pedidos[0].texto).toBe(pergunta); expect(pedidos[0].contexto).toMatchObject({ area: 'controle', tela: 'painel' }); expect(pedidos[0].contexto.sistema).toBeUndefined(); expect(pedidos[0].contexto.anotacaoId).toBeUndefined();
  await expect(ia.locator('.assistente-fontes')).toContainText('REJEIÇÃO DE DUPLICIDADE'); await expect(ia.locator('.assistente-fontes')).toContainText('Sistema não informado'); await expect(ia.locator('.assistente-sugestao')).toBeVisible();
  await page.getByRole('button', { name: 'Suporte', exact: true }).click(); await expect(ia.getByText('Segundo o rascunho de duplicidade, confira o protocolo já autorizado. Sugestão a verificar.', { exact: true })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true); await page.screenshot({ path: info.outputPath(`ia-busca-automatica-${width}.png`), fullPage: true });
});
