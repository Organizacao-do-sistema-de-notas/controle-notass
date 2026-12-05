import { test, expect, type Page, type Route } from '@playwright/test';
import { textoAnotacao } from '../src/texto-anotacao';

const api = 'http://127.0.0.1:3010';
const data = '2026-11-27T18:00:00Z';
const responder = (rota: Route, status: number, corpo: unknown) => rota.fulfill({ status, contentType: 'application/json', body: JSON.stringify(corpo) });
const nota = (id: number) => ({ id, titulo: `Orientação fictícia ${id}`, tipo: 'ANOTACAO', estado: id % 2 ? 'RASCUNHO' : 'REVISADO',
  clienteId: null, sistema: id % 2 ? null : 'Sistema fictício', versaoSistema: id % 2 ? null : '1.0', independenteVersao: false,
  revisao: 1, origem: 'planilha:ficticia', referenciaOrigem: String(id), arquivadaEm: null, criadoEm: data, atualizadoEm: data,
  descricao: `Categoria fictícia\n\nTexto de suporte ${id}\n<img src=x onerror="window.notaExecutada=true">`, etapas: ['Etapa fictícia A', 'Etapa fictícia B'], erro: 'Erro fictício', solucao: 'Solução fictícia' });
const cliente = { id: 811, nome: 'Cliente fictício do Painel', ativo: true, contabilidadeId: null, contabilidade: null, criadoEm: data };
const pendencia = { id: 911, competencia: '2026-11', status: 'PENDENTE', responsavel: null, observacao: null,
  mensagemContador: null, temMensagemContador: false, criadoEm: data, atualizadoEm: data, concluidoEm: null,
  cliente, contabilidade: null, ultimaMovimentacao: { tipo: 'CRIACAO', autor: null, criadoEm: data } };
const areas = (page: Page) => page.getByRole('navigation', { name: 'Áreas do sistema', exact: true });
async function preparar(page: Page, suporte = false) {
  await page.clock.setFixedTime(new Date(data));
  await page.addInitScript(({ suporte }) => {
    if (!localStorage.getItem('controle-notas-area')) localStorage.setItem('controle-notas-area', suporte ? 'suporte' : 'controle');
    localStorage.setItem('controle-notas-painel-mes', '2026-11');
    localStorage.setItem('controle-notas-autor', 'Operador fictício');
  }, { suporte });
}
async function simular(page: Page) {
  await page.route(`${api}/**`, async rota => {
    const url = new URL(rota.request().url());
    if (url.pathname === '/painel/competencias') return responder(rota, 200, ['2026-11']);
    if (url.pathname === '/painel') return responder(rota, 200, { competencia: '2026-11', totais: { total: 1, emAberto: 1, pendente: 1, aguardandoCliente: 0, emAtendimento: 0, concluido: 0 }, pendencias: [pendencia] });
    if (url.pathname === '/clientes') return responder(rota, 200, [cliente]);
    if (url.pathname === '/conhecimento/anotacoes') {
      let itens = Array.from({ length: 14 }, (_, i) => nota(i + 1));
      for (const campo of ['tipo', 'estado'] as const) if (url.searchParams.get(campo)) itens = itens.filter(n => n[campo] === url.searchParams.get(campo));
      const busca = url.searchParams.get('busca');
      if (busca) itens = itens.filter(n => n.titulo.toLowerCase().includes(busca.toLowerCase()));
      const pagina = Number(url.searchParams.get('pagina') || 1), limite = Number(url.searchParams.get('limite') || 12);
      return responder(rota, 200, { itens: itens.slice((pagina - 1) * limite, pagina * limite), total: itens.length, pagina, limite });
    }
    if (/^\/conhecimento\/anotacoes\/\d+$/.test(url.pathname)) return responder(rota, 200, nota(Number(url.pathname.split('/').pop())));
    if (url.pathname === '/pendencias/911/mensagem') return responder(rota, 200, { pendenciaId: 911, cliente, contabilidade: null, competencia: '2026-11', mensagem: null, temMensagem: false, linkWhatsApp: null });
    return rota.abort('failed');
  });
}

for (const largura of [1440, 390]) {
  test(`área ativa, consulta, persistência e layout sem transbordamento (${largura}px)`, async ({ page }, testInfo) => {
    await page.setViewportSize({ width: largura, height: 900 });
    await preparar(page); await simular(page);
    const falhas: string[] = [];
    page.on('pageerror', erro => falhas.push(erro.message));
    await page.goto('/');
    await expect(areas(page).getByRole('button', { name: 'Controle', exact: true })).toHaveAttribute('aria-current', 'page');
    await areas(page).getByRole('button', { name: 'Suporte', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Suporte', exact: true })).toBeVisible();
    await expect(page.locator('.suporte-anotacao')).toHaveCount(12);
    await expect(areas(page).getByRole('button', { name: 'Suporte', exact: true })).toHaveAttribute('aria-current', 'page');
    await expect(page.getByRole('button', { name: 'Painel', exact: true })).toHaveCount(0);
    await expect(page.getByRole('combobox', { name: 'Competência', exact: true })).toHaveCount(0);
    const card = page.locator('#suporte-anotacao-1');
    await card.click();
    const leitura = page.getByRole('region', { name: 'Leitura da anotação' });
    await expect(leitura.getByRole('heading', { name: 'Orientação fictícia 1', exact: true })).toBeVisible();
    await expect(leitura.getByText('Rascunho: confira as informações antes de utilizá-las no atendimento.')).toBeVisible();
    await expect(leitura.locator('.suporte-procedimento')).toContainText('<img src=x');
    expect(await page.evaluate(() => (window as unknown as { notaExecutada?: boolean }).notaExecutada)).toBeUndefined();
    await expect(leitura.locator('img')).toHaveCount(0);
    await expect(leitura.locator('.suporte-procedimento')).toContainText('Etapa fictícia A');
    if (largura < 850) {
      await expect(leitura).toBeInViewport();
      await leitura.getByRole('button', { name: 'Voltar às anotações', exact: true }).click();
      await expect(card).toBeFocused();
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.screenshot({ path: testInfo.outputPath(`suporte-${largura}.png`), fullPage: true });
    await page.reload();
    await expect(page.getByRole('heading', { name: 'Suporte', exact: true })).toBeVisible();
    await areas(page).getByRole('button', { name: 'Controle', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Controle de Notas', exact: true })).toBeVisible();
    expect(falhas).toEqual([]);
  });
}

test('busca progressiva, paginação e filtros de tipo/revisão usam o catálogo inteiro', async ({ page }) => {
  await preparar(page, true); await simular(page); await page.goto('/');
  await expect(page.locator('.suporte-anotacao')).toHaveCount(12);
  await page.getByRole('button', { name: 'Próxima', exact: true }).click();
  await expect(page.locator('.suporte-anotacao')).toHaveCount(2);
  await expect(page.locator('#suporte-anotacao-14')).toBeVisible();
  const busca = page.getByRole('searchbox', { name: 'Pesquisar anotações', exact: true });
  await busca.fill('14');
  await expect(page.locator('.suporte-anotacao')).toHaveCount(1);
  await expect(page.locator('#suporte-anotacao-14')).toBeVisible();
  await busca.fill('');
  await page.getByRole('combobox', { name: 'Revisão', exact: true }).selectOption('RASCUNHO');
  await expect(page.locator('.suporte-anotacao')).toHaveCount(7);
  await expect(page.locator('#suporte-anotacao-2')).toHaveCount(0);
  await page.getByRole('combobox', { name: 'Tipo', exact: true }).selectOption('PROCEDIMENTO');
  await expect(page.getByText('Nenhuma anotação encontrada com esses filtros.')).toBeVisible();
});

test('falha de catálogo permite repetir; atualização mantém a lista montada e o estado vazio é explícito', async ({ page }) => {
  await preparar(page, true); await simular(page);
  let falhar = true, vazio = false;
  await page.route(`${api}/conhecimento/anotacoes?*`, rota => falhar ? responder(rota, 503, { erro: 'Falha fictícia na consulta' })
    : vazio ? responder(rota, 200, { itens: [], total: 0, pagina: 1, limite: 12 }) : rota.fallback());
  await page.goto('/');
  await expect(page.getByRole('alert')).toHaveText('Falha fictícia na consulta');
  falhar = false;
  await page.getByRole('button', { name: 'Atualizar anotações', exact: true }).click();
  await expect(page.locator('.suporte-anotacao')).toHaveCount(12);
  const referencias = await page.evaluateHandle(() => Array.from(document.querySelectorAll('.suporte-anotacao')));
  falhar = true;
  await page.getByRole('button', { name: 'Atualizar anotações', exact: true }).click();
  await expect(page.getByRole('alert')).toHaveText('Falha fictícia na consulta');
  expect(await referencias.evaluate(items => items.every(item => item.isConnected))).toBe(true);
  falhar = false; vazio = true;
  await page.getByRole('button', { name: 'Atualizar anotações', exact: true }).click();
  await expect(page.getByText(/Ainda não há anotações cadastradas/)).toBeVisible();
  await referencias.dispose();
});

test('respostas atrasadas não trocam a nota selecionada; leitura permite repetir após falha', async ({ page }) => {
  await preparar(page, true); await simular(page);
  let falhar = true, iniciou = false;
  let liberar!: () => void;
  const portao = new Promise<void>(resolve => { liberar = resolve; });
  await page.route(`${api}/conhecimento/anotacoes/1`, async rota => { iniciou = true; await portao; await responder(rota, 200, nota(1)).catch(() => {}); });
  await page.route(`${api}/conhecimento/anotacoes/2`, rota => falhar ? responder(rota, 503, { erro: 'Falha fictícia ao abrir nota' }) : rota.fallback());
  await page.goto('/');
  await page.locator('#suporte-anotacao-1').click();
  await expect.poll(() => iniciou).toBe(true);
  await page.locator('#suporte-anotacao-2').click();
  await expect(page.getByRole('alert')).toContainText('Falha fictícia ao abrir nota');
  falhar = false;
  await page.getByRole('button', { name: 'Recarregar anotação', exact: true }).click();
  const titulo = page.getByRole('region', { name: 'Leitura da anotação' }).getByRole('heading', { name: 'Orientação fictícia 2', exact: true });
  await expect(titulo).toBeVisible();
  liberar();
  await expect(titulo).toBeVisible();
  await expect(page.getByRole('region', { name: 'Leitura da anotação' }).getByText('Rascunho:', { exact: false })).toHaveCount(0);
});

test('pesquisas antigas não substituem a busca mais recente e navegação por teclado destaca a área', async ({ page }) => {
  await preparar(page, true); await simular(page);
  let iniciou = false;
  let liberar!: () => void;
  const portao = new Promise<void>(resolve => { liberar = resolve; });
  await page.route(`${api}/conhecimento/anotacoes?*`, async rota => {
    if (new URL(rota.request().url()).searchParams.get('busca') !== 'antiga') return rota.fallback();
    iniciou = true; await portao; await responder(rota, 200, { itens: [nota(1)], total: 1, pagina: 1, limite: 12 }).catch(() => {});
  });
  await page.goto('/');
  const busca = page.getByRole('searchbox', { name: 'Pesquisar anotações', exact: true });
  await busca.fill('antiga'); await expect.poll(() => iniciou).toBe(true);
  await busca.fill('14');
  await expect(page.locator('#suporte-anotacao-14')).toBeVisible();
  liberar();
  await expect(page.locator('.suporte-anotacao')).toHaveCount(1);
  await expect(page.locator('#suporte-anotacao-14')).toBeVisible();
  await areas(page).getByRole('button', { name: 'Controle', exact: true }).focus();
  await page.keyboard.press('Enter');
  await expect(areas(page).getByRole('button', { name: 'Controle', exact: true })).toHaveAttribute('aria-current', 'page');
});

test('troca de área protege o rascunho do Painel e fica bloqueada durante uma gravação', async ({ page }) => {
  await preparar(page); await simular(page); await page.goto('/');
  await page.getByRole('button', { name: 'Criar mensagem', exact: true }).click();
  const dialog = page.getByRole('dialog', { name: cliente.nome, exact: true });
  const campo = dialog.getByRole('textbox', { name: 'Mensagem para o contador', exact: true });
  await campo.fill('Rascunho fictício deve ser preservado');
  page.once('dialog', d => d.dismiss());
  await areas(page).getByRole('button', { name: 'Suporte', exact: true }).evaluate(el => (el as HTMLButtonElement).click());
  await expect(campo).toHaveValue('Rascunho fictício deve ser preservado');
  let iniciou = false;
  let liberar!: () => void;
  const portao = new Promise<void>(resolve => { liberar = resolve; });
  await page.route(`${api}/pendencias/911/mensagem`, async rota => {
    if (rota.request().method() !== 'PUT') return rota.fallback();
    iniciou = true; await portao;
    return responder(rota, 200, { pendenciaId: 911, cliente, contabilidade: null, competencia: '2026-11', mensagem: 'Rascunho fictício deve ser preservado', temMensagem: true, linkWhatsApp: null });
  });
  await dialog.getByRole('button', { name: 'Salvar mensagem', exact: true }).click();
  await expect.poll(() => iniciou).toBe(true);
  await expect(areas(page).getByRole('button', { name: 'Suporte', exact: true })).toBeDisabled();
  liberar();
  await expect(dialog.getByRole('button', { name: 'Salvar mensagem', exact: true })).toBeEnabled();
  await campo.fill('Segundo rascunho fictício');
  page.once('dialog', d => d.accept());
  await areas(page).getByRole('button', { name: 'Suporte', exact: true }).evaluate(el => (el as HTMLButtonElement).click());
  await expect(page.getByRole('heading', { name: 'Suporte', exact: true })).toBeVisible();
});

test('Excel preserva mês e modo, permite cancelar a saída e não grava durante a consulta do suporte', async ({ page, request }) => {
  await preparar(page);
  const nome = `Codex suporte Excel fictício ${Date.now()}`;
  const c = await (await request.post(`${api}/clientes`, { data: { nome, contabilidadeId: null } })).json();
  expect((await request.patch(`${api}/clientes/${c.id}/ficha`, { data: { frequenciaAcesso: 'MENSAL' } })).ok()).toBe(true);
  await page.goto('/'); await page.getByRole('button', { name: 'Excel', exact: true }).click();
  await page.getByRole('combobox', { name: 'Selecionar mês da visão Excel', exact: true }).selectOption('2026-12');
  await page.getByPlaceholder('Nome fantasia, razão social, apelido ou outro nome do cliente...').fill(nome);
  const campo = page.locator(`.excel-table-row[data-cliente-id="${c.id}"]`).getByRole('textbox');
  await page.route(`${api}/excel/estado`, rota => rota.request().method() === 'PATCH' ? responder(rota, 503, { erro: 'Rascunho fictício preservado' }) : rota.continue());
  await campo.fill('Observação fictícia não salva');
  await expect(page.getByText('Rascunho fictício preservado', { exact: true })).toBeVisible();
  page.once('dialog', d => d.dismiss());
  await areas(page).getByRole('button', { name: 'Suporte', exact: true }).click();
  await expect(campo).toHaveValue('Observação fictícia não salva');
  page.once('dialog', d => d.accept());
  await areas(page).getByRole('button', { name: 'Suporte', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Suporte', exact: true })).toBeVisible();
  await areas(page).getByRole('button', { name: 'Controle', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Excel', exact: true })).toHaveClass(/active/);
  await expect(page.getByRole('combobox', { name: 'Selecionar mês da visão Excel', exact: true })).toHaveValue('2026-12');
});

test('consulta uma anotação fictícia persistida pela API, com acentos e sem mudar seu estado', async ({ page, request }) => {
  await preparar(page, true);
  const titulo = `Codex suporte emissão fictícia ${Date.now()}`;
  const criado = await request.post(`${api}/conhecimento/anotacoes`, { data: { titulo, descricao: 'Linha fictícia 1\nLinha fictícia 2', autor: 'Operador fictício', origem: 'teste-suporte', referenciaOrigem: titulo } });
  expect(criado.status()).toBe(201);
  const antes = await criado.json();
  await page.goto('/');
  await page.getByRole('searchbox', { name: 'Pesquisar anotações', exact: true }).fill(titulo.replace('emissão', 'emissao'));
  await page.locator(`#suporte-anotacao-${antes.id}`).click();
  const leitura = page.getByRole('region', { name: 'Leitura da anotação' });
  await expect(leitura.getByRole('heading', { name: titulo, exact: true })).toBeVisible();
  await expect(leitura.locator('.suporte-texto').first()).toHaveText('Linha fictícia 1\nLinha fictícia 2');
  const depois = await (await request.get(`${api}/conhecimento/anotacoes/${antes.id}`)).json();
  expect(depois).toEqual(antes);
});

test('leitura da planilha interpreta CR/LF uma vez e conserva exemplos literais de outras origens', () => {
  const origem = 'planilha:Problemas';
  expect(textoAnotacao('A_x000D_\nB_x000d_C_x000A_D\r\nE\rF', origem)).toBe('A\nB\nC\nD\nE\nF');
  expect(textoAnotacao('A_x000D_\n_x000D_\nB', origem)).toBe('A\n\nB');
  expect(textoAnotacao('Literal: _x005F_x000D_ e _x005f_x000A_', origem)).toBe('Literal: _x000D_ e _x000A_');
  for (const outra of [null, 'manual', 'planilha:ficticia']) expect(textoAnotacao('Exemplo _x000D_\r\n_x0041_', outra)).toBe('Exemplo _x000D_\r\n_x0041_');
  expect(textoAnotacao('Instruções com acentos, <img> e C:\\pasta\\arquivo', origem)).toBe('Instruções com acentos, <img> e C:\\pasta\\arquivo');
});

test('anotação já importada fica legível sem reimportar ou alterar os dados do servidor', async ({ page, request }) => {
  await preparar(page, true);
  const titulo = `Codex formatação fictícia ${Date.now()}`;
  const descricao = 'Categoria fictícia\n\nPrimeira linha_x000D_\nSegunda linha_x000D_\n_x000D_\nÚltima linha com acentuação';
  const criado = await request.post(`${api}/conhecimento/anotacoes`, { data: { titulo, descricao, autor: 'Operador fictício', origem: 'planilha:Problemas', referenciaOrigem: titulo,
    etapas: ['Etapa A_x000D_Etapa B'], erro: 'Erro A_x000D_\nErro B', solucao: 'Solução A_x000D_\nSolução B' } });
  expect(criado.status()).toBe(201);
  const antes = await criado.json();
  await page.goto('/');
  await page.getByRole('searchbox', { name: 'Pesquisar anotações', exact: true }).fill(titulo);
  await page.locator(`#suporte-anotacao-${antes.id}`).click();
  const leitura = page.getByRole('region', { name: 'Leitura da anotação' });
  await expect(leitura.locator('.suporte-procedimento')).toBeVisible();
  expect(await leitura.locator('.suporte-procedimento').textContent()).toBe('Categoria fictícia\n\nPrimeira linha\nSegunda linha\n\nÚltima linha com acentuação\n\n1. Etapa A\nEtapa B\n\nSolução A\nSolução B');
  await expect(leitura).not.toContainText('_x000D_');
  await expect(leitura.locator('.suporte-procedimento')).toContainText('Etapa A\nEtapa B');
  const depois = await (await request.get(`${api}/conhecimento/anotacoes/${antes.id}`)).json();
  expect(depois).toEqual(antes);
});
