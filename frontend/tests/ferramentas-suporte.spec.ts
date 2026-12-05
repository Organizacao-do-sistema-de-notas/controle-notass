import { test, expect, type Page } from '@playwright/test';

const api = 'http://127.0.0.1:3010';
const area = (page: Page) => page.getByRole('navigation', { name: 'Áreas do sistema', exact: true });
const menu = (page: Page) => page.getByRole('navigation', { name: 'Ferramentas de suporte', exact: true });
test('proxy /api acompanha a origem da página e rejeita origem diferente nas ferramentas', async ({ request }) => {
  const permitida = await request.get('/api/suporte/xml/config', { headers: { Origin: 'http://127.0.0.1:5175' } });
  expect(permitida.status()).toBe(200); expect((await permitida.json()).ufs).toContain('PR');
  const recusada = await request.get('/api/suporte/xml/config', { headers: { Origin: 'https://outra-pagina.invalid' } }); expect(recusada.status()).toBe(403);
});
async function abrir(page: Page, aba: string) {
  await page.addInitScript(aba => {
    localStorage.setItem('controle-notas-area', 'suporte'); localStorage.setItem('controle-notas-suporte-aba', aba);
    localStorage.setItem('controle-notas-autor', 'Operador fictício');
  }, aba);
  await page.goto('/');
}
for (const largura of [1440, 390]) {
  test(`IA acompanha navegação, mantém resposta e rascunho sem chamadas extras (${largura}px)`, async ({ page }, testInfo) => {
    await page.setViewportSize({ width: largura, height: 1000 });
    let mensagens: unknown[] = [], envios = 0;
    const id = '11111111-1111-4111-8111-111111111111';
    await page.route(`${api}/suporte/assistente/**`, async route => {
      const path = new URL(route.request().url()).pathname;
      if (path.endsWith('/config')) return route.fulfill({ json: { principal: 'OPENAI', provedores: ['OPENAI', 'GEMINI', 'CLAUDE'].map(id => ({ id, nome: id, configurado: true, modelo: 'modelo-ficticio' })) } });
      if (route.request().method() === 'POST' && path.endsWith('/mensagens')) {
        envios++; const body = route.request().postDataJSON();
        mensagens = [{ id: 'usuario', ...body, papel: 'usuario', criadoEm: new Date().toISOString() }, { id: 'resposta', ...body, papel: 'assistente', texto: 'Vá a Controle, abra o Painel e clique em Criar mensagem no cartão do cliente.', criadoEm: new Date().toISOString() }];
      }
      return route.fulfill({ json: { id, mensagens, pendente: null, revisao: mensagens.length } });
    });
    await abrir(page, 'anotacoes');
    await page.getByRole('button', { name: 'Abrir assistente IA', exact: true }).click();
    const ia = page.getByRole('complementary', { name: 'Assistente IA', exact: true });
    await ia.getByRole('textbox', { name: 'Pergunta ao assistente', exact: true }).fill('Onde crio mensagem para o contador?');
    await ia.getByRole('button', { name: /Enviar pergunta/ }).click();
    const resposta = ia.getByText('Vá a Controle, abra o Painel e clique em Criar mensagem no cartão do cliente.', { exact: true });
    await expect(resposta).toBeVisible();
    await ia.getByRole('textbox', { name: 'Pergunta ao assistente', exact: true }).fill('Rascunho que deve continuar');
    const elemento = await resposta.elementHandle();
    await area(page).getByRole('button', { name: 'Controle', exact: true }).click();
    await expect(ia).toContainText('Controle / Painel'); await expect(resposta).toBeVisible();
    expect(await resposta.evaluate((el, anterior) => el === anterior, elemento)).toBe(true);
    await page.getByRole('button', { name: 'Excel', exact: true }).click(); await expect(ia).toContainText('Controle / Excel');
    await area(page).getByRole('button', { name: 'Suporte', exact: true }).click();
    await menu(page).getByRole('button', { name: 'Ideias', exact: true }).click(); await expect(ia).toContainText('Suporte / Ideias');
    await expect(ia.getByRole('textbox', { name: 'Pergunta ao assistente', exact: true })).toHaveValue('Rascunho que deve continuar');
    expect(envios).toBe(1);
    await ia.getByRole('button', { name: 'Fechar assistente IA' }).click();
    await page.getByRole('button', { name: 'Abrir assistente IA', exact: true }).click(); await expect(resposta).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.screenshot({ path: testInfo.outputPath(`assistente-${largura}.png`), fullPage: true });
    await page.reload(); await page.getByRole('button', { name: 'Abrir assistente IA', exact: true }).click(); await expect(resposta).toBeVisible(); expect(envios).toBe(1);
  });
}
test('provedor sem chave mostra configuração pendente e não simula resposta', async ({ page }) => {
  let chamadas = 0;
  await page.route(`${api}/suporte/assistente/**`, route => { chamadas++; return route.fulfill({ json: { principal: 'OPENAI', provedores: ['OPENAI', 'GEMINI', 'CLAUDE'].map(id => ({ id, configurado: false, modelo: 'ficticio' })) } }); });
  await abrir(page, 'ideias'); await page.getByRole('button', { name: 'Abrir assistente IA', exact: true }).click();
  const ia = page.getByRole('complementary', { name: 'Assistente IA', exact: true }); await expect(ia).toContainText('Este provedor ainda não foi conectado');
  await ia.getByRole('textbox').fill('Pergunta fictícia'); await expect(ia.getByRole('button', { name: /Enviar pergunta/ })).toBeDisabled();
  await ia.getByRole('combobox', { name: 'Provedor', exact: true }).selectOption('CLAUDE'); await expect(ia.getByRole('button', { name: /Enviar pergunta/ })).toBeDisabled(); expect(chamadas).toBe(1);
});
test('Kanban sem Mover para: arraste e edição de coluna persistem e exclusão confirma', async ({ page }, testInfo) => {
  const titulo = `Ideia fictícia UI ${Date.now()}`;
  await abrir(page, 'ideias'); await page.getByRole('button', { name: 'Nova ideia +', exact: true }).click();
  const editor = page.getByRole('dialog', { name: 'Nova ideia', exact: true }); await editor.getByRole('textbox', { name: 'Título', exact: true }).fill(titulo);
  await editor.getByRole('textbox', { name: 'Descrição', exact: true }).fill('Melhoria fictícia para verificar o fluxo.'); await editor.getByRole('button', { name: 'Salvar ideia', exact: true }).click();
  const card = page.locator('.kanban-cartao').filter({ has: page.getByRole('heading', { name: titulo, exact: true }) }); await expect(card).toBeVisible();
  await card.dragTo(page.getByRole('region', { name: 'Em verificação', exact: true })); await expect(page.getByRole('region', { name: 'Em verificação', exact: true }).getByRole('heading', { name: titulo })).toBeVisible();
  await expect(card.getByRole('combobox')).toHaveCount(0); await expect(card.getByText('Mover para', { exact: true })).toHaveCount(0);
  for (const [estado, coluna] of [['EM_PROCESSO', 'Em processo'], ['CONCLUIDO', 'Concluído'], ['NAO_IMPLEMENTAVEL', 'Não será possível implementar']]) {
    await card.getByRole('button', { name: 'Editar', exact: true }).click(); const editar = page.getByRole('dialog', { name: 'Editar ideia', exact: true });
    await editar.getByRole('combobox', { name: 'Coluna', exact: true }).selectOption(estado); await editar.getByRole('button', { name: 'Salvar ideia', exact: true }).click(); await expect(editar).toHaveCount(0);
    await expect(page.getByRole('region', { name: coluna, exact: true }).getByRole('heading', { name: titulo, exact: true })).toBeVisible();
  }
  await page.reload(); await expect(page.getByRole('region', { name: 'Não será possível implementar', exact: true }).getByRole('heading', { name: titulo })).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath('kanban.png'), fullPage: true });
  await card.getByRole('button', { name: 'Excluir', exact: true }).click(); const confirmar = page.getByRole('alertdialog', { name: 'Confirmar exclusão', exact: true });
  await confirmar.getByRole('button', { name: 'Cancelar', exact: true }).click(); await expect(card).toBeVisible();
  await card.getByRole('button', { name: 'Excluir', exact: true }).click(); await page.getByRole('alertdialog', { name: 'Confirmar exclusão', exact: true }).getByRole('button', { name: 'Excluir', exact: true }).click(); await expect(card).toHaveCount(0);
});
test('acessos podem ser cadastrados sem vínculo e ligados depois ao cliente correto', async ({ page }, testInfo) => {
  const nome = `Equipamento fictício UI ${Date.now()}`, idRemoto = String(Date.now());
  const cliente = await (await page.request.post(`${api}/clientes`, { data: { nome: `Cliente ${nome}` } })).json();
  await abrir(page, 'acessos'); await page.getByRole('button', { name: 'Novo acesso +', exact: true }).click();
  let editor = page.getByRole('dialog', { name: 'Novo acesso', exact: true });
  await editor.getByRole('textbox', { name: 'Nome do equipamento ou acesso', exact: true }).fill(nome); await editor.getByRole('textbox', { name: 'ID remoto', exact: true }).fill(idRemoto);
  await editor.getByRole('button', { name: 'Salvar acesso', exact: true }).click();
  const linha = page.getByRole('article', { name: `Acesso ${nome}`, exact: true }); await expect(linha).toContainText('Sem vínculo com cliente');
  await linha.getByRole('button', { name: 'Editar / vincular', exact: true }).click(); editor = page.getByRole('dialog', { name: 'Editar acesso', exact: true });
  await editor.getByRole('searchbox', { name: 'Pesquisar cliente para vincular', exact: true }).fill(nome);
  await editor.getByRole('combobox', { name: 'Cliente vinculado', exact: true }).selectOption(String(cliente.id)); await editor.getByRole('combobox', { name: 'Programa', exact: true }).selectOption('RUSTDESK');
  await editor.getByRole('button', { name: 'Salvar acesso', exact: true }).click(); await expect(linha).toContainText(`Cliente: ${cliente.nome}`);
  await expect(linha.getByRole('link')).toHaveAttribute('href', `rustdesk://connection/new/${idRemoto}`);
  await page.reload(); await expect(linha).toBeVisible(); await page.screenshot({ path: testInfo.outputPath('acessos.png'), fullPage: true });
  await linha.getByRole('button', { name: 'Excluir', exact: true }).click(); await page.getByRole('alertdialog', { name: 'Confirmar exclusão', exact: true }).getByRole('button', { name: 'Excluir', exact: true }).click(); await expect(linha).toHaveCount(0);
});
test('Acessar mostra somente os equipamentos do cliente escolhido sem iniciar conexão', async ({ page, context }) => {
  const nome = `Cliente acessos fictícios ${Date.now()}`;
  const cliente = await (await page.request.post(`${api}/clientes`, { data: { nome } })).json();
  const numero = String(Date.now());
  for (const provedor of ['ANYDESK', 'RUSTDESK']) {
    const r = await page.request.post(`${api}/suporte/acessos`, { data: { nome: `Equipamento ${provedor}`, provedor, idRemoto: numero, clienteId: cliente.id } }); expect(r.status()).toBe(201);
  }
  await page.addInitScript(() => { localStorage.setItem('controle-notas-area', 'controle'); localStorage.setItem('controle-notas-modo', 'painel'); });
  await page.route(`${api}/painel?*`, route => route.fulfill({ json: { competencia: '2026-12', ordemClientes: [cliente.id], totais: { total: 1, emAberto: 1, pendente: 1, aguardandoCliente: 0, emAtendimento: 0, concluido: 0 }, pendencias: [{ id: 700001, cliente, contabilidade: null, competencia: '2026-12', status: 'PENDENTE', temMensagemContador: false, atualizadoEm: new Date().toISOString() }] } }));
  await page.goto('/'); await page.locator(`.pendencia-card[data-cliente-id="${cliente.id}"]`).getByRole('button', { name: 'Acessar', exact: true }).click();
  const dialog = page.getByRole('dialog', { name: `Acessos de ${nome}`, exact: true });
  await expect(dialog.getByRole('link')).toHaveCount(2); await expect(dialog.getByRole('link').nth(0)).toHaveAttribute('href', `anydesk:${numero}`); await expect(dialog.getByRole('link').nth(1)).toHaveAttribute('href', `rustdesk://connection/new/${numero}`);
  expect(context.pages()).toHaveLength(1);
});
for (const largura of [1440, 390]) {
  test(`XML identifica CNPJ, guarda seleção entre telas e baixa ZIP com relatório (${largura}px)`, async ({ page }, testInfo) => {
    await page.setViewportSize({ width: largura, height: 1000 });
    const chave = '41261200000000000191550010000000011123456785'; let chamadas = 0;
    await page.route(`${api}/suporte/xml/**`, route => {
      const path = new URL(route.request().url()).pathname;
      if (path.endsWith('/config')) return route.fulfill({ json: { fonte: 'arquivo', configurado: false, senhaPadraoConfigurada: true, ftps: true, ambiente: 'Homologação', ufs: ['PR', 'SC'] } });
      const limite = { utilizadas: 0, disponiveis: 20, limite: 20, bloqueadaAte: null };
      if (path.endsWith('/certificado')) { expect(route.request().postDataJSON().senha).toBeUndefined(); return route.fulfill({ json: { cnpj: '00000000000191', razaoSocial: 'Empresa fictícia', uf: 'PR', validoAte: '2099-12-31', validoDe: '2026-01-01', impressaoDigital: 'ficticia', limite } }); }
      chamadas++; expect(route.request().postDataJSON().impressaoConfirmada).toBe('ficticia');
      return route.fulfill({ json: { resultados: [{ chave, status: 'BAIXADO', mensagem: 'XML completo disponibilizado pela SEFAZ.' }], baixados: 1, total: 1, repetidas: 0, arquivoBase64: 'UEsFBgAAAAAAAAAAAAAAAAAAAAAAAA==', nomeArquivo: 'XMLs_ficticios.zip', limite: { ...limite, utilizadas: 1, disponiveis: 19 } } });
    });
    await abrir(page, 'xml'); await page.getByLabel('Arquivo do certificado', { exact: true }).setInputFiles({ name: 'ficticio.pfx', mimeType: 'application/x-pkcs12', buffer: Buffer.from('Certificado fictício de teste de interface') });
    await expect(page.getByRole('textbox', { name: 'CNPJ da empresa', exact: true })).toHaveValue('00.000.000/0001-91');
    await expect(page.getByRole('textbox', { name: 'CNPJ da empresa', exact: true })).toHaveAttribute('readonly', '');
    await page.getByRole('textbox', { name: /Chaves de acesso/ }).fill('inválida'); await expect(page.getByRole('button', { name: /Iniciar download/ })).toBeDisabled();
    // Calcula o DV da chave fictícia para não depender de documentos reais.
    const prefixo = chave.slice(0, 43); let soma = 0, peso = 2; for (let i = 42; i >= 0; i--) { soma += Number(prefixo[i]) * peso; peso = peso === 9 ? 2 : peso + 1; } const resto = soma % 11;
    const valida = prefixo + (resto < 2 ? 0 : 11 - resto);
    await page.getByRole('textbox', { name: /Chaves de acesso/ }).fill(valida);
    await menu(page).getByRole('button', { name: 'Ideias', exact: true }).click(); await menu(page).getByRole('button', { name: 'Download XML', exact: true }).click();
    await expect(page.getByRole('textbox', { name: /Chaves de acesso/ })).toHaveValue(valida);
    const download = page.waitForEvent('download'); await page.getByRole('button', { name: /Iniciar download/ }).click(); expect((await download).suggestedFilename()).toBe('XMLs_ficticios.zip');
    await expect(page.getByRole('complementary', { name: 'Resultado do download', exact: true })).toContainText('1 XML(s) baixado(s) de 1 chave(s)'); expect(chamadas).toBe(1);
    const novamente = page.waitForEvent('download'); await page.getByRole('button', { name: 'Salvar ZIP novamente', exact: true }).click(); await novamente; expect(chamadas).toBe(1);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true); await page.screenshot({ path: testInfo.outputPath(`xml-${largura}.png`), fullPage: true });
  });
}
