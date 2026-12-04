import { test, expect } from '@playwright/test';
const api = 'http://127.0.0.1:3010';
for (const largura of [1440, 390]) {
  test(`modelo efetivo pode ser atualizado sem apagar conversa ou rascunho (${largura}px)`, async ({ page }) => {
    await page.setViewportSize({ width: largura, height: 1000 });
    let modelo = 'gemini-2.5-flash-lite', falhar = false, consultas = 0;
    await page.addInitScript(() => { localStorage.setItem('controle-notas-area', 'suporte'); localStorage.setItem('controle-notas-suporte-aba', 'ideias'); localStorage.setItem('controle-notas-ia-provedor', 'GEMINI'); });
    await page.route(`${api}/suporte/assistente/config`, route => {
      consultas++;
      return falhar ? route.fulfill({ status: 503, json: { erro: 'Falha fictícia ao atualizar configuração' } }) : route.fulfill({ json: { principal: 'OPENAI', provedores: [{ id: 'GEMINI', nome: 'Gemini', modelo, configurado: true }] } });
    });
    await page.goto('/'); await page.getByRole('button', { name: 'Abrir assistente IA', exact: true }).click();
    const ia = page.getByRole('complementary', { name: 'Assistente IA', exact: true });
    await expect(ia.getByText('gemini-2.5-flash-lite', { exact: true })).toBeVisible();
    await ia.getByRole('textbox', { name: 'Pergunta ao assistente', exact: true }).fill('Rascunho fictício mantido');
    modelo = 'gemini-3.5-flash-lite'; await ia.getByRole('button', { name: 'Atualizar configuração da IA', exact: true }).click();
    await expect(ia.getByText(modelo, { exact: true })).toBeVisible(); await expect(ia.getByRole('textbox', { name: 'Pergunta ao assistente', exact: true })).toHaveValue('Rascunho fictício mantido');
    falhar = true; await ia.getByRole('button', { name: 'Atualizar configuração da IA', exact: true }).click();
    await expect(ia.getByRole('alert')).toContainText('Falha fictícia'); await expect(ia.getByText(modelo, { exact: true })).toBeVisible();
    falhar = false; await ia.getByRole('button', { name: 'Atualizar configuração da IA', exact: true }).click(); await expect(ia.getByRole('alert')).toHaveCount(0);
    await ia.getByRole('button', { name: 'Fechar assistente IA', exact: true }).click(); modelo = 'gemini-outro-ficticio';
    await page.getByRole('button', { name: 'Abrir assistente IA', exact: true }).click(); await expect(ia.getByText(modelo, { exact: true })).toBeVisible();
    await expect(ia.getByRole('textbox', { name: 'Pergunta ao assistente', exact: true })).toHaveValue('Rascunho fictício mantido'); expect(consultas).toBe(5);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  });
}
