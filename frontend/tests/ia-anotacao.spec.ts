import { test, expect, type Page } from '@playwright/test';
const api = 'http://127.0.0.1:3010', id = '12345678-1234-4123-8123-123456789abc';
async function preparar(page: Page) {
  await page.addInitScript(() => { localStorage.setItem('controle-notas-area', 'suporte'); localStorage.setItem('controle-notas-ia-provedor', 'GEMINI'); localStorage.setItem('controle-notas-autor', 'Operador fictício'); });
  await page.route(`${api}/suporte/assistente/config`, r => r.fulfill({ json: { principal: 'OPENAI', provedores: [{ id: 'GEMINI', nome: 'Gemini', configurado: true, modelo: 'gemini-ficticio' }] } }));
  const mensagens: any[] = [], pedidos: any[] = [];
  await page.route(`${api}/suporte/assistente/conversas`, r => r.fulfill({ json: { id, mensagens, revisao: 1, pendente: null } }));
  await page.route(`${api}/suporte/assistente/conversas/${id}/mensagens`, async r => {
    const p = r.request().postDataJSON(); pedidos.push(p);
    mensagens.push({ id: `u${pedidos.length}`, pedido: p.pedido, papel: 'usuario', texto: p.texto, contexto: p.contexto, provedor: p.provedor });
    mensagens.push({ id: `a${pedidos.length}`, pedido: p.pedido, papel: 'assistente', texto: `Resposta fictícia ${pedidos.length} baseada na anotação enviada.`, contexto: p.contexto, provedor: p.provedor,
      fontes: p.contexto.anotacaoId ? [{ id: p.contexto.anotacaoId, titulo: 'Fonte fictícia', revisao: p.contexto.revisaoAnotacao, estado: 'RASCUNHO', selecionada: true }] : [] });
    await r.fulfill({ json: { id, mensagens, revisao: pedidos.length + 1, pendente: null } });
  });
  await page.goto('/'); await page.getByRole('button', { name: 'Abrir assistente IA', exact: true }).click();
  return pedidos;
}
for (const width of [1440, 390]) test(`nota aberta acompanha pergunta, edição e navegação sem perder a conversa (${width}px)`, async ({ page, request }, info) => {
  await page.setViewportSize({ width, height: 1000 });
  const titulo = `Codex fonte aberta fictícia ${width} ${Date.now()}`;
  const n = await (await request.post(api + '/conhecimento/anotacoes', { data: { titulo, descricao: 'Procedimento integral fictício', sistema: 'Master Blue', independenteVersao: true, autor: 'Operador' } })).json();
  const pedidos = await preparar(page), ia = page.getByRole('complementary', { name: 'Assistente IA', exact: true });
  await page.getByRole('searchbox', { name: 'Pesquisar anotações', exact: true }).fill(titulo); await page.locator(`#suporte-anotacao-${n.id}`).click();
  const fonte = ia.getByLabel('Anotação consultada pela IA', { exact: true }); await expect(fonte).toContainText(titulo); await expect(fonte).toContainText('Rascunho');
  const campo = ia.getByRole('textbox', { name: 'Pergunta ao assistente', exact: true }); await campo.fill('Como resolver o problema desta anotação?'); await ia.getByRole('button', { name: /Enviar pergunta/ }).click();
  await expect(ia.getByText('Resposta fictícia 1 baseada na anotação enviada.', { exact: true })).toBeVisible();
  expect(pedidos[0].contexto).toEqual({ area: 'suporte', tela: 'anotacoes', anotacaoId: n.id, revisaoAnotacao: 1 });
  expect(JSON.stringify(pedidos[0])).not.toContain('Procedimento integral fictício'); // Somente referência; o backend busca o conteúdo.
  await expect(ia.locator('.assistente-fontes')).toContainText(`#${n.id}`); await expect(ia.locator('.assistente-fontes')).toContainText('Rascunho');
  await page.getByRole('button', { name: 'Editar anotação', exact: true }).click(); const editor = page.getByRole('dialog', { name: 'Editar anotação', exact: true });
  await editor.getByRole('textbox', { name: 'Descrição / solução', exact: true }).fill('Procedimento integral corrigido'); await editor.getByRole('button', { name: 'Salvar rascunho', exact: true }).click(); await expect(editor).toHaveCount(0);
  await expect(fonte).toContainText('revisão 2'); await campo.fill('E agora?'); await ia.getByRole('button', { name: /Enviar pergunta/ }).click(); await expect(ia.getByText('Resposta fictícia 2 baseada na anotação enviada.', { exact: true })).toBeVisible(); expect(pedidos[1].contexto.revisaoAnotacao).toBe(2);
  await campo.fill('Rascunho da conversa preservado'); await page.getByRole('navigation', { name: 'Áreas do sistema', exact: true }).getByRole('button', { name: 'Controle', exact: true }).click();
  await expect(fonte).toHaveCount(0); await expect(campo).toHaveValue('Rascunho da conversa preservado'); await expect(ia.getByText('Resposta fictícia 1 baseada na anotação enviada.', { exact: true })).toBeVisible();
  await campo.fill('Onde crio a mensagem?'); await ia.getByRole('button', { name: /Enviar pergunta/ }).click(); await expect(ia.getByText('Resposta fictícia 3 baseada na anotação enviada.', { exact: true })).toBeVisible(); expect(pedidos[2].contexto.anotacaoId).toBeUndefined();
  await page.getByRole('navigation', { name: 'Áreas do sistema', exact: true }).getByRole('button', { name: 'Suporte', exact: true }).click(); await expect(fonte).toContainText(titulo); await expect(fonte).toContainText('revisão 2');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true); await page.screenshot({ path: info.outputPath(`ia-fonte-${width}.png`), fullPage: true });
});

test('troca de seleção bloqueia envio até carregar; fonte antiga não é reutilizada e limpar filtro remove contexto', async ({ page, request }) => {
  const tag = `Codex troca fonte fictícia ${Date.now()}`;
  const criar = async (titulo: string) => (await request.post(api + '/conhecimento/anotacoes', { data: { titulo, descricao: 'Texto fictício', autor: 'Operador' } })).json();
  const a = await criar(tag + ' A'), b = await criar(tag + ' B'); let liberar!: () => void, iniciou = false; const portao = new Promise<void>(r => { liberar = r; });
  await page.route(`${api}/conhecimento/anotacoes/${b.id}`, async r => { iniciou = true; await portao; await r.continue(); });
  const pedidos = await preparar(page), ia = page.getByRole('complementary', { name: 'Assistente IA', exact: true }), busca = page.getByRole('searchbox', { name: 'Pesquisar anotações', exact: true });
  await busca.fill(tag); await page.locator(`#suporte-anotacao-${a.id}`).click(); await expect(ia.getByLabel('Anotação consultada pela IA', { exact: true })).toContainText(a.titulo);
  await ia.getByRole('textbox', { name: 'Pergunta ao assistente', exact: true }).fill('Como resolver?'); await page.locator(`#suporte-anotacao-${b.id}`).click(); await expect.poll(() => iniciou).toBe(true);
  await expect(ia.getByRole('button', { name: /Enviar pergunta/ })).toBeDisabled(); await expect(ia.getByText('Carregando a anotação para a próxima pergunta...', { exact: true })).toBeVisible();
  liberar(); await expect(ia.getByLabel('Anotação consultada pela IA', { exact: true })).toContainText(b.titulo); await ia.getByRole('button', { name: /Enviar pergunta/ }).click(); await expect(ia.getByText('Resposta fictícia 1 baseada na anotação enviada.', { exact: true })).toBeVisible(); expect(pedidos[0].contexto.anotacaoId).toBe(b.id);
  await busca.fill('Busca fictícia sem nota'); await expect(ia.getByLabel('Anotação consultada pela IA', { exact: true })).toHaveCount(0);
});
