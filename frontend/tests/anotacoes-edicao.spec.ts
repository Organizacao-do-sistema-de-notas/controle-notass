import { test, expect, type Page, type APIRequestContext } from '@playwright/test';
import { descricaoAnotacao } from '../src/sistemas-anotacao';
import { textoAnotacao, textoAnotacaoParaGravar } from '../src/texto-anotacao';
const api = 'http://127.0.0.1:3010/conhecimento';
const titulo = (s: string) => `Codex edição fictícia ${s} ${Date.now()}`;
async function abrir(page: Page) {
  await page.addInitScript(() => { localStorage.setItem('controle-notas-area', 'suporte'); localStorage.setItem('controle-notas-autor', 'Operador fictício'); });
  await page.goto('/');
}
async function criar(request: APIRequestContext, d: object = {}) {
  const r = await request.post(api + '/anotacoes', { data: { titulo: titulo('anotação'), descricao: 'Texto original fictício', sistema: 'Master Blue', independenteVersao: true, autor: 'Autor anterior', ...d, ...('versaoSistema' in d && !('independenteVersao' in d) ? { independenteVersao: false } : {}) } }); expect(r.status()).toBe(201); return r.json();
}
async function selecionar(page: Page, n: {id: number; titulo: string}) {
  await page.getByRole('searchbox', { name: 'Pesquisar anotações', exact: true }).fill(n.titulo);
  await page.locator(`#suporte-anotacao-${n.id}`).click();
  await expect(page.getByRole('button', { name: 'Editar anotação', exact: true })).toBeVisible();
}
for (const width of [1440, 390]) test(`criar, editar, revisar e consultar versão anterior (${width}px)`, async ({ page, request }, info) => {
  await page.setViewportSize({ width, height: 900 }); await abrir(page);
  await page.getByRole('button', { name: 'Nova anotação +', exact: true }).click();
  const editor = page.getByRole('dialog', { name: 'Nova anotação', exact: true }), nome = titulo(`nova ${width}`);
  await editor.getByRole('textbox', { name: 'Título', exact: true }).fill(nome);
  await editor.getByRole('textbox', { name: 'Descrição / solução', exact: true }).fill('Descrição fictícia\nSegunda linha');
  await editor.getByRole('combobox', { name: 'Sistema', exact: true }).selectOption('Master Blue');
  await expect(editor.getByRole('button', { name: 'Salvar como revisada', exact: true })).toBeEnabled();
  await editor.getByRole('button', { name: 'Salvar rascunho', exact: true }).click();
  await expect(editor).toHaveCount(0);
  const leitura = page.getByRole('region', { name: 'Leitura da anotação' });
  await expect(leitura.getByRole('heading', { name: nome, exact: true })).toBeVisible();
  const lista = await (await request.get(api + '/anotacoes?busca=' + encodeURIComponent(nome))).json(), id = lista.itens[0].id;
  await leitura.getByRole('button', { name: 'Editar anotação', exact: true }).click();
  const editar = page.getByRole('dialog', { name: 'Editar anotação', exact: true });
  await editar.getByRole('textbox', { name: 'Descrição / solução', exact: true }).fill('Orientação corrigida fictícia');
  await editar.getByRole('combobox', { name: 'Sistema', exact: true }).selectOption('MasterNew');
  await expect(editar.getByRole('textbox', { name: 'Versão aplicável', exact: true })).toHaveCount(0);
  await editar.getByRole('textbox', { name: 'Título', exact: true }).scrollIntoViewIfNeeded();
  await expect(editar.getByRole('button', { name: 'Salvar como revisada', exact: true })).toBeInViewport();
  await page.screenshot({ path: info.outputPath(`editor-${width}.png`) });
  expect(await editar.evaluate(el => el.scrollWidth <= el.clientWidth + 1)).toBe(true);
  await editar.getByRole('button', { name: 'Salvar como revisada', exact: true }).click();
  await expect(editar).toHaveCount(0); await expect(leitura.getByText('Revisada', { exact: true })).toBeVisible();
  const atual = await (await request.get(`${api}/anotacoes/${id}`)).json(); expect(atual.revisao).toBe(2); expect(atual.estado).toBe('REVISADO');
  await leitura.getByRole('button', { name: 'Histórico de revisões', exact: true }).click();
  const hist = page.getByRole('dialog', { name: 'Histórico da anotação', exact: true });
  await hist.getByRole('button', { name: 'Revisão 1 · Operador fictício', exact: true }).click();
  await expect(hist.getByRole('article', { name: 'Conteúdo da revisão 1' })).toContainText('Descrição fictícia');
  await expect(hist.getByRole('article', { name: 'Conteúdo da revisão 1' })).not.toContainText('Orientação corrigida');
  await hist.getByRole('button', { name: 'Fechar histórico da anotação', exact: true }).click();
  const consulta = await (await request.get(api + '/consulta?sistema=MasterNew')).json(); expect(consulta.itens.some((n: {id: number}) => n.id === id)).toBe(true);
});

test('erro e conflito mantêm o rascunho; fechar e carregar outra versão exigem descarte explícito', async ({ page, request }) => {
  const n = await criar(request); await abrir(page); await selecionar(page, n); await page.getByRole('button', { name: 'Editar anotação', exact: true }).click();
  const editor = page.getByRole('dialog', { name: 'Editar anotação', exact: true }), campo = editor.getByRole('textbox', { name: 'Descrição / solução', exact: true });
  await campo.fill('Rascunho local fictício');
  page.once('dialog', d => d.dismiss()); await editor.getByRole('button', { name: 'Fechar editar anotação', exact: true }).click(); await expect(campo).toHaveValue('Rascunho local fictício');
  let falhar = true;
  await page.route(`${api}/anotacoes/${n.id}`, rota => rota.request().method() === 'PATCH' && falhar ? rota.fulfill({ status: 503, contentType: 'application/json', body: JSON.stringify({ erro: 'Falha fictícia de gravação' }) }) : rota.continue());
  await editor.getByRole('button', { name: 'Salvar rascunho', exact: true }).click(); await expect(editor.getByRole('alert')).toContainText('Falha fictícia de gravação'); await expect(campo).toHaveValue('Rascunho local fictício');
  falhar = false; expect((await request.patch(`${api}/anotacoes/${n.id}`, { data: { revisaoAnterior: 1, autor: 'Computador B', descricao: 'Versão do servidor' } })).ok()).toBe(true);
  await editor.getByRole('button', { name: 'Salvar rascunho', exact: true }).click(); await expect(editor.getByRole('alert')).toContainText('Outro computador'); await expect(campo).toHaveValue('Rascunho local fictício');
  page.once('dialog', d => d.dismiss()); await editor.getByRole('button', { name: 'Carregar versão salva', exact: true }).click(); await expect(campo).toHaveValue('Rascunho local fictício');
  page.once('dialog', d => d.accept()); await editor.getByRole('button', { name: 'Carregar versão salva', exact: true }).click(); await expect(campo).toHaveValue('Versão do servidor');
  await campo.fill('Versão reconciliada'); await editor.getByRole('button', { name: 'Salvar rascunho', exact: true }).click(); await expect(editor).toHaveCount(0);
  expect((await (await request.get(`${api}/anotacoes/${n.id}`)).json()).revisao).toBe(3);
});

test('guardar sem mudar conserva dados Excel; edição preserva exemplos literais e etapas com várias linhas', async ({ page, request }) => {
  const n = await criar(request, { origem: 'planilha:Problemas', referenciaOrigem: titulo('origem'), descricao: 'Linha A_x000D_\nLinha B', etapas: ['Um_x000D_Dois'], erro: 'Exemplo _x005F_x000D_' });
  await abrir(page); await selecionar(page, n);
  await page.getByRole('button', { name: 'Editar anotação', exact: true }).click(); let editor = page.getByRole('dialog', { name: 'Editar anotação', exact: true });
  await expect(editor.getByRole('textbox', { name: 'Descrição / solução', exact: true })).toHaveValue('Linha A\nLinha B\n\n1. Um\nDois');
  await editor.getByRole('button', { name: 'Salvar rascunho', exact: true }).click(); await expect(editor).toHaveCount(0);
  const unificada = await (await request.get(`${api}/anotacoes/${n.id}`)).json(); expect(unificada.descricao).toBe('Linha A\nLinha B\n\n1. Um\nDois'); expect(unificada.etapas).toEqual([]); expect((await (await request.get(`${api}/anotacoes/${n.id}/revisoes`)).json()).itens[1].conteudo).toEqual(n);
  await page.getByRole('button', { name: 'Editar anotação', exact: true }).click(); editor = page.getByRole('dialog', { name: 'Editar anotação', exact: true });
  await editor.getByRole('textbox', { name: 'Descrição / solução', exact: true }).fill('Literal _x000D_ e _x005F_x000A_\nLinha nova');
  await editor.getByRole('button', { name: 'Salvar rascunho', exact: true }).click(); await expect(editor).toHaveCount(0);
  const atual = await (await request.get(`${api}/anotacoes/${n.id}`)).json(); expect(atual.etapas).toEqual([]); expect(atual.erro).toBe(n.erro);
  expect(textoAnotacao(atual.descricao, atual.origem)).toBe('Literal _x000D_ e _x005F_x000A_\nLinha nova');
});

test('pacote de três textos mostra prévia, completa o destino e permite repetir sem duplicação', async ({ page, request }) => {
  const antiga = await criar(request), fonte = titulo('pacote');
  const pacote = { versaoFormato: 2, registros: [0, 1, 2].map(i => ({ origem: fonte, referenciaOrigem: String(i), dados: { titulo: `${fonte} ${i}`, descricao: `Conteúdo fictício completo ${i}`, tipo: 'PROCEDIMENTO' }, ...(i === 1 ? { destino: { id: antiga.id } } : {}) })) };
  await abrir(page); await page.getByRole('button', { name: 'Importar textos', exact: true }).click();
  let dialog = page.getByRole('dialog', { name: 'Importar anotações de texto', exact: true });
  await dialog.getByLabel('Arquivos de anotações', { exact: true }).setInputFiles({ name: 'pacote-ficticio.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(pacote)) });
  await expect(dialog.getByText('2 nova(s) · 1 atualização(ões) · 0 já importada(s) · 0 conflito(s)', { exact: true })).toBeVisible();
  expect((await (await request.get(`${api}/anotacoes/${antiga.id}`)).json()).revisao).toBe(1);
  await dialog.getByRole('button', { name: 'Importar anotações', exact: true }).click(); await expect(dialog).toHaveCount(0);
  const atual = await (await request.get(`${api}/anotacoes/${antiga.id}`)).json(); expect(atual.titulo).toBe(fonte + ' 1'); expect(atual.revisao).toBe(2); expect(atual.estado).toBe('RASCUNHO');
  const historico = await (await request.get(`${api}/anotacoes/${antiga.id}/revisoes`)).json(); expect(historico.itens[1].conteudo).toEqual(antiga);
  await page.getByRole('button', { name: 'Importar textos', exact: true }).click(); dialog = page.getByRole('dialog', { name: 'Importar anotações de texto', exact: true });
  await dialog.getByLabel('Arquivos de anotações', { exact: true }).setInputFiles({ name: 'pacote-ficticio.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(pacote)) });
  await expect(dialog.getByText('0 nova(s) · 0 atualização(ões) · 3 já importada(s) · 0 conflito(s)', { exact: true })).toBeVisible();
  await dialog.getByRole('button', { name: 'Importar anotações', exact: true }).click(); await expect(dialog).toHaveCount(0);
  expect((await (await request.get(api + '/anotacoes?busca=' + encodeURIComponent(fonte))).json()).total).toBe(3);
  expect((await (await request.get(`${api}/anotacoes/${antiga.id}`)).json()).revisao).toBe(2);
});

test('TXT Windows permite escolher anotação existente; SQL e HTML continuam texto; destino ausente bloqueia lote', async ({ page, request }) => {
  const antiga = await criar(request); await abrir(page); await page.getByRole('button', { name: 'Importar textos', exact: true }).click();
  const dialog = page.getByRole('dialog', { name: 'Importar anotações de texto', exact: true }), nome = titulo('TXT');
  await dialog.getByLabel('Arquivos de anotações', { exact: true }).setInputFiles({ name: `${nome}.txt`, mimeType: 'text/plain', buffer: Buffer.from('Orienta\xe7\xe3o fict\xedcia\r\nSELECT teste;\r\n<img src=x onerror="window.injetou=true">', 'latin1') });
  await dialog.getByRole('searchbox', { name: 'Pesquisar anotação para atualizar', exact: true }).fill(antiga.titulo);
  const destino = dialog.getByRole('combobox', { name: `Destino de ${nome}`, exact: true }); await expect(destino).toBeEnabled(); await expect(destino.locator(`option[value="${antiga.id}"]`)).toHaveCount(1); await destino.selectOption(String(antiga.id));
  await dialog.getByRole('button', { name: 'Conferir prévia', exact: true }).click(); await expect(dialog.getByText('0 nova(s) · 1 atualização(ões) · 0 já importada(s) · 0 conflito(s)', { exact: true })).toBeVisible();
  await dialog.getByRole('button', { name: 'Importar anotações', exact: true }).click(); await expect(dialog).toHaveCount(0);
  const leitura = page.getByRole('region', { name: 'Leitura da anotação' }); await expect(leitura).toContainText('Orientação fictícia'); await expect(leitura).toContainText('SELECT teste;'); expect(await page.evaluate(() => (window as any).injetou)).toBeUndefined(); expect(await leitura.locator('img').count()).toBe(0);
  await page.getByRole('button', { name: 'Importar textos', exact: true }).click();
  await dialog.getByLabel('Arquivos de anotações', { exact: true }).setInputFiles({ name: 'destino-ficticio.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify({ versaoFormato: 2, registros: [{ origem: nome, referenciaOrigem: 'x', dados: { titulo: 'Ausente', descricao: 'Texto fictício' }, destino: { id: 2147483647 } }] })) });
  await expect(dialog.getByText('A anotação a atualizar não foi encontrada. Nada será duplicado.', { exact: true })).toBeVisible(); await expect(dialog.getByRole('button', { name: 'Importar anotações', exact: true })).toBeDisabled();
});

test('exclusão central pode ser cancelada; confirmar arquiva e conserva revisões', async ({ page, request }) => {
  const n = await criar(request); await abrir(page); await selecionar(page, n);
  await page.getByRole('button', { name: 'Excluir anotação', exact: true }).click(); const dialog = page.getByRole('alertdialog', { name: 'Confirmar exclusão', exact: true });
  await expect(dialog.getByRole('button', { name: 'Excluir', exact: true })).toHaveCSS('background-color', 'rgb(220, 21, 31)');
  await dialog.getByRole('button', { name: 'Cancelar', exact: true }).click(); expect((await (await request.get(`${api}/anotacoes/${n.id}`)).json()).arquivadaEm).toBeNull();
  await page.getByRole('button', { name: 'Excluir anotação', exact: true }).click(); await dialog.getByRole('button', { name: 'Excluir', exact: true }).click(); await expect(dialog).toHaveCount(0);
  const atual = await (await request.get(`${api}/anotacoes/${n.id}`)).json(); expect(atual.arquivadaEm).toBeTruthy(); expect(atual.revisao).toBe(2);
  expect((await (await request.get(`${api}/anotacoes/${n.id}/revisoes`)).json()).total).toBe(2);
});

test('codificação de escrita evita interpretar exemplos literais do Excel novamente', () => {
  for (const texto of ['A\nB', 'Literal _x000D_ e _x000a_', '_x005F_x000D_', '_x005f__x005F_', 'C:\\diretorio\\arquivo.txt', '<script>apenas texto</script>']) expect(textoAnotacao(textoAnotacaoParaGravar(texto, 'planilha:Problemas'), 'planilha:Problemas')).toBe(texto);
  expect(textoAnotacaoParaGravar('_x000D_', 'manual')).toBe('_x000D_');
});

test('histórico permite repetir consulta e paginar sem perder as versões antigas', async ({ page, request }) => {
  const n = await criar(request);
  for (let i = 1; i <= 11; i++) expect((await request.patch(`${api}/anotacoes/${n.id}`, { data: { autor: 'Revisor fictício', revisaoAnterior: i, descricao: `Conteúdo da revisão ${i + 1}` } })).ok()).toBe(true);
  await abrir(page); await selecionar(page, n); let falhar = true;
  await page.route(`${api}/anotacoes/${n.id}/revisoes?*`, rota => falhar ? rota.fulfill({ status: 503, contentType: 'application/json', body: JSON.stringify({ erro: 'Falha fictícia no histórico' }) }) : rota.continue());
  await page.getByRole('button', { name: 'Histórico de revisões', exact: true }).click(); const hist = page.getByRole('dialog', { name: 'Histórico da anotação', exact: true });
  await expect(hist.getByRole('alert')).toContainText('Falha fictícia no histórico'); falhar = false; await hist.getByRole('button', { name: 'Recarregar histórico', exact: true }).click();
  await expect(hist.getByRole('article', { name: 'Conteúdo da revisão 12' })).toContainText('Conteúdo da revisão 12');
  await hist.getByRole('button', { name: 'Revisões anteriores', exact: true }).click(); await hist.getByRole('button', { name: 'Revisão 1 · Autor anterior', exact: true }).click();
  await expect(hist.getByRole('article', { name: 'Conteúdo da revisão 1' })).toContainText('Texto original fictício');
  await hist.getByRole('button', { name: 'Revisões mais recentes', exact: true }).click(); await expect(hist.getByRole('article', { name: 'Conteúdo da revisão 12' })).toBeVisible();
});

for (const width of [1440, 390]) test(`ações da nota ficam nas posições pedidas e exclusão acompanha a seleção (${width}px)`, async ({ page, request }, info) => {
  const prefixo = titulo(`ações ${width}`), a = await criar(request, { titulo: prefixo + ' A', sistema: 'Sistema fictício', versaoSistema: '1.0' }), b = await criar(request, { titulo: prefixo + ' B' });
  await page.setViewportSize({ width, height: 900 }); await abrir(page);
  const excluir = page.getByRole('button', { name: 'Excluir anotação', exact: true }); await expect(excluir).toBeDisabled();
  await page.getByRole('searchbox', { name: 'Pesquisar anotações', exact: true }).fill(prefixo);
  await page.locator(`#suporte-anotacao-${a.id}`).click(); await expect(excluir).toBeEnabled();
  const leitura = page.getByRole('region', { name: 'Leitura da anotação' }), historico = leitura.getByRole('button', { name: 'Histórico de revisões', exact: true });
  await expect(leitura.getByRole('button', { name: 'Excluir anotação', exact: true })).toHaveCount(0);
  await expect(historico).toHaveAttribute('title', 'Histórico de revisões'); await expect(historico.locator('svg')).toBeVisible(); expect(await historico.innerText()).toBe('');
  await expect(leitura.getByText('Sistema fictício', { exact: true })).not.toBeVisible();
  await leitura.getByText('Informações da anotação', { exact: true }).click(); await expect(leitura.getByText('Sistema fictício', { exact: true })).toBeVisible();
  await leitura.getByText('Informações da anotação', { exact: true }).click();
  const novoBox = await page.getByRole('button', { name: 'Nova anotação +', exact: true }).boundingBox(), excluirBox = await excluir.boundingBox();
  expect(novoBox).toBeTruthy(); expect(excluirBox).toBeTruthy(); expect(excluirBox!.x).toBeGreaterThan(novoBox!.x); expect(Math.abs(excluirBox!.y - novoBox!.y)).toBeLessThan(2);
  const editarBox = await leitura.getByRole('button', { name: 'Editar anotação', exact: true }).boundingBox(), cabecalhoBox = await leitura.locator('.suporte-anotacao-cabecalho').boundingBox(); expect(Math.abs(editarBox!.x + editarBox!.width - cabecalhoBox!.x - cabecalhoBox!.width)).toBeLessThan(2);
  await leitura.scrollIntoViewIfNeeded(); await page.screenshot({ path: info.outputPath(`anotacoes-${width}.png`), fullPage: true });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  let iniciou = false, liberar!: () => void; const portao = new Promise<void>(resolve => { liberar = resolve; });
  await page.route(`${api}/anotacoes/${b.id}`, async rota => { iniciou = true; await portao; await rota.continue(); });
  await page.locator(`#suporte-anotacao-${b.id}`).click(); await expect.poll(() => iniciou).toBe(true); await expect(excluir).toBeDisabled();
  liberar(); await expect(excluir).toBeEnabled(); await excluir.click();
  const dialog = page.getByRole('alertdialog', { name: 'Confirmar exclusão', exact: true }); await expect(dialog).toContainText(b.titulo); await expect(dialog).not.toContainText(a.titulo);
  await dialog.getByRole('button', { name: 'Cancelar', exact: true }).click();
  await page.getByRole('searchbox', { name: 'Pesquisar anotações', exact: true }).fill('Sem resultados fictícios'); await expect(excluir).toBeDisabled();
  expect((await (await request.get(`${api}/anotacoes/${a.id}`)).json()).arquivadaEm).toBeNull(); expect((await (await request.get(`${api}/anotacoes/${b.id}`)).json()).arquivadaEm).toBeNull();
});

test('formulário usa descrição como solução e permite revisar erro ou sintomas por produto sem versão', async ({ page, request }) => {
  await abrir(page); await page.getByRole('button', { name: 'Nova anotação +', exact: true }).click();
  const editor = page.getByRole('dialog', { name: 'Nova anotação', exact: true }), nome = titulo('sintoma Master Web');
  for (const label of ['Etapas (uma por linha)', 'Solução', 'Versão aplicável']) await expect(editor.getByLabel(label, { exact: true })).toHaveCount(0);
  const sistema = editor.getByRole('combobox', { name: 'Sistema', exact: true }); expect(await sistema.locator('option').allTextContents()).toEqual(['Selecione o sistema...', 'Master Blue', 'Master Web', 'MasterNew']);
  await editor.getByRole('textbox', { name: 'Título', exact: true }).fill(nome); await editor.getByRole('combobox', { name: 'Tipo da anotação', exact: true }).selectOption('ERRO_SOLUCAO');
  await editor.getByRole('textbox', { name: 'Descrição / solução', exact: true }).fill('Procedimento fictício completo para verificar o travamento'); await sistema.selectOption('Master Web');
  await expect(editor.getByRole('button', { name: 'Salvar como revisada', exact: true })).toBeDisabled();
  await editor.getByRole('textbox', { name: 'Erro apresentado ou sintomas', exact: true }).fill('A tela não responde, sem mensagem de erro'); await editor.getByRole('button', { name: 'Salvar como revisada', exact: true }).click(); await expect(editor).toHaveCount(0);
  const lista = await (await request.get(api + '/anotacoes?busca=' + encodeURIComponent(nome))).json(), n = await (await request.get(`${api}/anotacoes/${lista.itens[0].id}`)).json();
  expect(n.sistema).toBe('Master Web'); expect(n.solucao).toBeNull(); expect(n.etapas).toEqual([]); expect(n.versaoSistema).toBeNull(); expect(n.estado).toBe('REVISADO'); expect(n.descricao).toContain('Procedimento fictício completo');
});

test('textos legados de descrição, etapas e solução ficam reunidos sem repetir solução idêntica', () => {
  expect(descricaoAnotacao({ descricao: 'Descrição original', etapas: ['Etapa A', 'Etapa B'], solucao: 'Solução anterior', origem: null })).toBe('Descrição original\n\n1. Etapa A\n2. Etapa B\n\nSolução anterior');
  expect(descricaoAnotacao({ descricao: 'Mesmo procedimento', etapas: [], solucao: 'Mesmo procedimento', origem: null })).toBe('Mesmo procedimento');
});
