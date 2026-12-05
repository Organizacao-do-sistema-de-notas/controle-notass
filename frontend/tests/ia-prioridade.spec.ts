import { test, expect } from '@playwright/test';
const api = 'http://127.0.0.1:3010', id = '12345678-4321-4321-8123-123456789abc';
for (const width of [1440, 390]) test(`sistema da busca é explícito e rascunho aparece como sugestão a verificar (${width}px)`, async ({ page }, info) => {
  await page.setViewportSize({ width, height: 1000 });
  await page.addInitScript(() => { localStorage.setItem('controle-notas-area', 'suporte'); localStorage.setItem('controle-notas-ia-provedor', 'GEMINI'); });
  await page.route(`${api}/suporte/assistente/config`, r => r.fulfill({ json: { principal: 'OPENAI', provedores: [{ id: 'GEMINI', nome: 'Gemini', configurado: true, modelo: 'modelo-ficticio' }] } }));
  const mensagens: any[] = [], pedidos: any[] = [];
  await page.route(`${api}/suporte/assistente/conversas`, r => r.fulfill({ json: { id, mensagens: [], revisao: 1, pendente: null } }));
  await page.route(`${api}/suporte/assistente/conversas/${id}/mensagens`, r => {
    const p = r.request().postDataJSON(); pedidos.push(p); const estado = p.contexto.sistema === 'Master Web' ? 'RASCUNHO' : 'REVISADO';
    mensagens.push({ id: `u${pedidos.length}`, papel: 'usuario', texto: p.texto, contexto: p.contexto, provedor: 'GEMINI' }, { id: `a${pedidos.length}`, papel: 'assistente', texto: estado === 'RASCUNHO' ? 'Há uma sugestão fictícia que precisa ser conferida.' : 'Há uma orientação fictícia revisada.', contexto: p.contexto, provedor: 'GEMINI', fontes: [{ id: pedidos.length, titulo: 'Fonte fictícia', revisao: 1, estado }] });
    return r.fulfill({ json: { id, mensagens, revisao: pedidos.length + 1, pendente: null } });
  });
  await page.goto('/'); await page.getByRole('button', { name: 'Abrir assistente IA', exact: true }).click(); const ia = page.getByRole('complementary', { name: 'Assistente IA', exact: true });
  const sistema = ia.getByRole('combobox', { name: 'Sistema das anotações', exact: true }); await sistema.selectOption('Master Web');
  await ia.getByRole('textbox', { name: 'Pergunta ao assistente', exact: true }).fill('Como tratar duplicidade?'); await ia.getByRole('button', { name: /Enviar pergunta/ }).click();
  await expect(ia.getByText('Sugestão a verificar: fonte ainda não revisada.', { exact: true })).toBeVisible(); await expect(ia.locator('.assistente-fontes')).toContainText('Rascunho — sugestão a verificar'); expect(pedidos[0].contexto.sistema).toBe('Master Web'); expect(pedidos[0].contexto.anotacaoId).toBeUndefined();
  await sistema.selectOption('MasterNew'); await ia.getByRole('textbox', { name: 'Pergunta ao assistente', exact: true }).fill('E para o MasterNew?'); await ia.getByRole('button', { name: /Enviar pergunta/ }).click();
  const ultima = ia.locator('.mensagem-assistente').last(); await expect(ultima).toContainText('Há uma orientação fictícia revisada.'); await expect(ultima.locator('.assistente-fontes')).toContainText('Revisada'); await expect(ultima.locator('.assistente-sugestao')).toHaveCount(0); expect(pedidos[1].contexto.sistema).toBe('MasterNew');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true); await page.screenshot({ path: info.outputPath(`ia-prioridade-${width}.png`), fullPage: true });
});
