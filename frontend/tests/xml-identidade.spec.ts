import { test, expect, type Page } from '@playwright/test';

const api = 'http://127.0.0.1:3010';
const limite = { utilizadas: 0, disponiveis: 20, limite: 20, bloqueadaAte: null };
const identidade = (extra = {}) => ({ cnpj: '00000000000191', razaoSocial: 'Empresa fictícia', uf: 'PR', validoAte: '2099-12-31', validoDe: '2026-01-01', impressaoDigital: 'ficticia', limite, ...extra });
const cfg = (extra = {}) => ({ fonte: 'ftp', configurado: true, senhaPadraoConfigurada: true, ftps: true, ambiente: 'Homologação', ufs: ['PR', 'SC'], ...extra });
const arquivo = (nome = 'cliente-ficticio.pfx') => ({ name: nome, mimeType: 'application/x-pkcs12', buffer: Buffer.from(`Arquivo fictício ${nome}`) });
async function abrir(page: Page) {
  await page.addInitScript(() => { localStorage.setItem('controle-notas-area', 'suporte'); localStorage.setItem('controle-notas-suporte-aba', 'xml'); });
  await page.goto('/');
}
function chave() {
  const p = '4126120000000000019155001000000001112345678'; let soma = 0, peso = 2;
  for (let i = 42; i >= 0; i--) { soma += Number(p[i]) * peso; peso = peso === 9 ? 2 : peso + 1; }
  const resto = soma % 11; return p + (resto < 2 ? 0 : 11 - resto);
}

test('arquivo local é o padrão mesmo com FTP configurado; o clique abre o seletor nativo e identifica CNPJ', async ({ page }) => {
  let listagens = 0, identificacoes = 0;
  await page.route(`${api}/suporte/xml/**`, route => {
    const p = new URL(route.request().url()).pathname;
    if (p.endsWith('/config')) return route.fulfill({ json: cfg() });
    if (p.endsWith('/certificados')) { listagens++; return route.fulfill({ json: { arquivos: [] } }); }
    identificacoes++; const body = route.request().postDataJSON(); expect(body.senha).toBeUndefined(); expect(body.certificadoId).toBeUndefined(); expect(body.pfxBase64).toBeTruthy();
    return route.fulfill({ json: identidade() });
  });
  await abrir(page);
  await expect(page.getByLabel('Arquivo do certificado', { exact: true })).toBeVisible();
  const seletor = page.waitForEvent('filechooser'); await page.getByLabel('Arquivo do certificado', { exact: true }).click(); await (await seletor).setFiles(arquivo());
  await expect(page.getByRole('textbox', { name: 'CNPJ da empresa', exact: true })).toHaveValue('00.000.000/0001-91');
  await expect(page.getByLabel('Senha do certificado', { exact: true })).toHaveAttribute('readonly', ''); await expect(page.getByLabel('Senha do certificado', { exact: true })).toHaveValue('');
  expect(listagens).toBe(0); expect(identificacoes).toBe(1);
  expect(await page.evaluate(() => Object.values(localStorage).some(v => /senha-ficticia/.test(v)))).toBe(false);
});

test('digitação de senha continua livre e resposta antiga não preenche o CNPJ', async ({ page }) => {
  let liberar!: () => void; const retida = new Promise<void>(r => liberar = r); const senhas: string[] = [];
  await page.route(`${api}/suporte/xml/**`, async route => {
    if (route.request().url().endsWith('/config')) return route.fulfill({ json: cfg({ configurado: false, senhaPadraoConfigurada: false }) });
    const senha = route.request().postDataJSON().senha; senhas.push(senha);
    if (senha === 'primeira-ficticia') { await retida; return route.fulfill({ json: identidade({ cnpj: '11111111111111' }) }).catch(() => {}); }
    return route.fulfill({ json: identidade() });
  });
  await abrir(page); await page.getByLabel('Arquivo do certificado', { exact: true }).setInputFiles(arquivo());
  expect(senhas).toHaveLength(0);
  const primeira = page.waitForRequest(r => r.url().endsWith('/xml/certificado') && r.method() === 'POST');
  await page.getByLabel('Senha do certificado', { exact: true }).fill('primeira-ficticia'); await primeira;
  await expect(page.getByLabel('Senha do certificado', { exact: true })).toBeEditable();
  await page.getByLabel('Senha do certificado', { exact: true }).fill('segunda-ficticia');
  await expect(page.getByRole('textbox', { name: 'CNPJ da empresa', exact: true })).toHaveValue('00.000.000/0001-91'); liberar();
  await expect(page.getByRole('textbox', { name: 'CNPJ da empresa', exact: true })).toHaveValue('00.000.000/0001-91');
  expect(senhas).toEqual(['primeira-ficticia', 'segunda-ficticia']);
});

test('novo arquivo limpa a identidade anterior e envia a impressão digital do certificado atual', async ({ page }) => {
  let numero = 0, baixar: Record<string, unknown> | null = null;
  await page.route(`${api}/suporte/xml/**`, route => {
    const p = new URL(route.request().url()).pathname;
    if (p.endsWith('/config')) return route.fulfill({ json: cfg({ configurado: false }) });
    if (p.endsWith('/certificado')) { numero++; return route.fulfill({ json: identidade({ impressaoDigital: `certificado-${numero}` }) }); }
    baixar = route.request().postDataJSON(); return route.fulfill({ json: { resultados: [{ chave: chave(), status: 'RESUMO', mensagem: 'Somente resumo' }], baixados: 0, total: 1, arquivoBase64: null, limite, nomeArquivo: 'ficticio.zip', repetidas: 0 } });
  });
  await abrir(page); await page.getByLabel('Arquivo do certificado', { exact: true }).setInputFiles(arquivo('primeiro.pfx'));
  await expect(page.getByRole('textbox', { name: 'CNPJ da empresa', exact: true })).toHaveValue('00.000.000/0001-91'); await page.getByLabel('Chaves de acesso', { exact: true }).fill(chave());
  await page.getByLabel('Arquivo do certificado', { exact: true }).setInputFiles(arquivo('segundo.pfx'));
  await expect(page.getByRole('button', { name: 'Iniciar download', exact: true })).toBeDisabled();
  await expect(page.getByRole('button', { name: 'Iniciar download', exact: true })).toBeEnabled(); await page.getByRole('button', { name: 'Iniciar download', exact: true }).click();
  await expect.poll(() => baixar?.impressaoConfirmada).toBe('certificado-2');
  await expect(page.getByRole('complementary', { name: 'Resultado do download', exact: true })).toContainText('Resumo disponível');
});

test('arquivo inválido e falha de identificação mostram erro e permitem corrigir sem perder as chaves', async ({ page }) => {
  let falhar = true, leituras = 0;
  await page.route(`${api}/suporte/xml/**`, route => {
    if (route.request().url().endsWith('/config')) return route.fulfill({ json: cfg({ configurado: false }) });
    leituras++; return falhar ? route.fulfill({ status: 503, json: { erro: 'Falha fictícia ao ler certificado' } }) : route.fulfill({ json: identidade() });
  });
  await abrir(page); await page.getByLabel('Chaves de acesso', { exact: true }).fill(chave());
  await page.getByLabel('Arquivo do certificado', { exact: true }).setInputFiles(arquivo('invalido.txt'));
  await expect(page.getByRole('alert')).toContainText('Selecione um certificado .pfx/.p12 de até 2 MiB.'); expect(leituras).toBe(0);
  await page.getByLabel('Arquivo do certificado', { exact: true }).setInputFiles(arquivo()); await expect(page.getByRole('alert')).toContainText('Falha fictícia');
  falhar = false; await page.getByRole('button', { name: 'Tentar identificar novamente', exact: true }).click();
  await expect(page.getByRole('textbox', { name: 'CNPJ da empresa', exact: true })).toHaveValue('00.000.000/0001-91');
  await expect(page.getByLabel('Chaves de acesso', { exact: true })).toHaveValue(chave()); expect(leituras).toBe(2);
});

test('status diferencia baixadas, resumo e limite e permite atualizar cota sem nova consulta fiscal', async ({ page }) => {
  let downloads = 0, cotas = 0;
  await page.route(`${api}/suporte/xml/**`, route => {
    const p = new URL(route.request().url()).pathname;
    if (p.endsWith('/config')) return route.fulfill({ json: cfg({ configurado: false }) });
    if (p.endsWith('/certificado')) return route.fulfill({ json: identidade() });
    if (p.endsWith('/limite')) { cotas++; return route.fulfill({ json: limite }); }
    downloads++; return route.fulfill({ json: { resultados: [
      { chave: 'ficticia-1', status: 'BAIXADO', mensagem: 'XML completo disponibilizado.' },
      { chave: 'ficticia-2', status: 'RESUMO', mensagem: 'Somente resumo.' },
      { chave: 'ficticia-3', status: 'NAO_CONSULTADO', mensagem: 'Aguarde uma hora.' },
    ], baixados: 1, total: 3, arquivoBase64: null, limite: { ...limite, utilizadas: 20, disponiveis: 0 }, nomeArquivo: 'ficticio.zip', repetidas: 0 } });
  });
  await abrir(page); await page.getByLabel('Arquivo do certificado', { exact: true }).setInputFiles(arquivo()); await page.getByLabel('Chaves de acesso', { exact: true }).fill(chave());
  await expect(page.getByRole('button', { name: 'Iniciar download', exact: true })).toBeEnabled(); await page.getByRole('button', { name: 'Iniciar download', exact: true }).click();
  const status = page.getByRole('complementary', { name: 'Resultado do download', exact: true });
  for (const texto of ['Baixado', 'Resumo disponível', 'Não consultado', '0/20']) await expect(status.getByText(texto, { exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Iniciar download', exact: true })).toBeDisabled();
  await status.getByRole('button', { name: 'Atualizar limite', exact: true }).click(); await expect(status.getByText('20/20', { exact: true })).toBeVisible(); expect(downloads).toBe(1); expect(cotas).toBe(1);
});

for (const largura of [1440, 390]) {
  test(`menu azul com leão e ornamento conforme a ferramenta; XML sem transbordamento (${largura}px)`, async ({ page }, testInfo) => {
    await page.setViewportSize({ width: largura, height: 1000 });
    await page.route(`${api}/suporte/xml/config`, route => route.fulfill({ json: cfg({ configurado: false }) }));
    await abrir(page);
    const menu = page.getByRole('navigation', { name: 'Ferramentas de suporte', exact: true });
    const logo = menu.getByRole('img', { name: 'Símbolo da empresa: leão', exact: true });
    await expect(logo).toBeVisible(); await expect.poll(() => logo.evaluate((el: HTMLImageElement) => el.naturalWidth)).toBeGreaterThan(0);
    await expect(menu.getByText(/pedroso|automação/i)).toHaveCount(0);
    expect(await page.locator('.suporte-workspace').evaluate(el => getComputedStyle(el).borderTopLeftRadius)).toBe('0px');
    expect(await menu.evaluate(el => getComputedStyle(el).backgroundColor)).toBe('rgb(23, 67, 140)');
    for (const [nome, tipo] of [['Anotações de suporte', 'circuito'], ['Acessos remotos', 'engrenagem'], ['Ideias', 'circuito'], ['Download XML', 'engrenagem']]) {
      await menu.getByRole('button', { name: nome, exact: true }).click(); await expect(menu.locator('.suporte-ornamento')).toHaveAttribute('data-tipo', tipo);
    }
    const formulario = (await page.locator('.xml-formulario').boundingBox())!, status = (await page.locator('.xml-status').boundingBox())!;
    if (largura > 1200) { expect(status.x).toBeGreaterThan(formulario.x + formulario.width); expect(Math.abs(status.y - formulario.y)).toBeLessThan(3); }
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.screenshot({ path: testInfo.outputPath(`xml-identidade-${largura}.png`), fullPage: true });
  });
}

test('pasta do servidor permanece opcional e voltar ao computador conserva o arquivo escolhido', async ({ page }) => {
  let listagens = 0;
  const fontes: string[] = [];
  await page.route(`${api}/suporte/xml/**`, route => {
    const p = new URL(route.request().url()).pathname;
    if (p.endsWith('/config')) return route.fulfill({ json: cfg() });
    if (p.endsWith('/certificados')) { listagens++; return route.fulfill({ json: { arquivos: [{ id: 'cert-ficticio', nome: 'Certificado do servidor.pfx', tamanho: 200 }] } }); }
    const body = route.request().postDataJSON(); fontes.push(body.certificadoId ? 'servidor' : 'arquivo');
    return route.fulfill({ json: identidade() });
  });
  await abrir(page); await page.getByLabel('Arquivo do certificado', { exact: true }).setInputFiles(arquivo());
  await expect(page.getByRole('textbox', { name: 'CNPJ da empresa', exact: true })).toHaveValue('00.000.000/0001-91');
  await page.getByText('Certificados do servidor', { exact: true }).click();
  await page.getByRole('radio', { name: 'Pasta de certificados do servidor', exact: true }).check();
  await expect(page.getByLabel('Arquivo do certificado', { exact: true })).toBeHidden();
  await page.getByRole('combobox', { name: 'Certificado do servidor', exact: true }).selectOption('cert-ficticio');
  await expect(page.getByRole('textbox', { name: 'CNPJ da empresa', exact: true })).toHaveValue('00.000.000/0001-91');
  await page.getByRole('radio', { name: 'Escolher arquivo neste computador', exact: true }).check();
  await expect(page.getByLabel('Arquivo do certificado', { exact: true })).toHaveValue(/cliente-ficticio.pfx$/);
  await expect(page.getByRole('textbox', { name: 'CNPJ da empresa', exact: true })).toHaveValue('00.000.000/0001-91');
  expect(listagens).toBe(1); expect(fontes).toEqual(['arquivo', 'servidor', 'arquivo']);
});

for (const largura of [1440, 390]) test(`certificado correto sem UF libera nova tentativa após rejeição 640; senha tem oito pontos escuros (${largura}px)`, async ({ page }, info) => {
  await page.setViewportSize({ width: largura, height: 1000 }); let leituras = 0, consultas = 0;
  await page.route(`${api}/suporte/xml/**`, r => {
    const path = new URL(r.request().url()).pathname;
    if (path.endsWith('/config')) return r.fulfill({ json: cfg({ configurado: false }) });
    const body = r.request().postDataJSON(); expect(body.senha).toBeUndefined();
    if (path.endsWith('/certificado')) { leituras++; return r.fulfill({ json: identidade({ uf: leituras === 1 ? 'PR' : null, impressaoDigital: `certificado-${leituras}` }) }); }
    consultas++; expect(body.uf).toBeUndefined(); expect(body.impressaoConfirmada).toBe(`certificado-${consultas}`);
    return r.fulfill({ json: { resultados: [{ chave: chave(), status: consultas === 1 ? 'NAO_LOCALIZADO' : 'RESUMO', mensagem: consultas === 1 ? 'CNPJ não possui permissão para consultar esta NF-e.' : 'Somente resumo liberado.', cStat: consultas === 1 ? '640' : '138' }], baixados: 0, total: 1, arquivoBase64: null, limite, nomeArquivo: 'ficticio.zip', repetidas: 0 } });
  });
  await abrir(page); const senha = page.getByLabel('Senha do certificado', { exact: true }); await expect(senha).toHaveAttribute('placeholder', '••••••••'); await expect(senha).toHaveValue('');
  expect(await senha.evaluate(el => getComputedStyle(el, '::placeholder').color)).toBe('rgb(23, 43, 64)'); expect(await senha.evaluate(el => getComputedStyle(el, '::placeholder').opacity)).toBe('1');
  await page.getByLabel('Chaves de acesso', { exact: true }).fill(chave()); await page.getByLabel('Arquivo do certificado', { exact: true }).setInputFiles(arquivo('errado-ficticio.pfx'));
  const iniciar = page.getByRole('button', { name: 'Iniciar download', exact: true }); await expect(iniciar).toBeEnabled(); await iniciar.click(); const status = page.getByRole('complementary', { name: 'Resultado do download', exact: true }); await expect(status).toContainText('SEFAZ: 640');
  await page.getByLabel('Arquivo do certificado', { exact: true }).setInputFiles(arquivo('correto-sem-uf.pfx')); await expect(iniciar).toBeEnabled(); await expect(page.getByRole('combobox', { name: 'UF do cliente', exact: true })).toHaveCount(0); await expect(status).toContainText('Pronto para consultar.'); await expect(status).not.toContainText('SEFAZ: 640');
  await iniciar.click(); await expect(status).toContainText('Resumo disponível'); await expect(iniciar).toBeEnabled(); expect(consultas).toBe(2);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true); await page.screenshot({ path: info.outputPath(`xml-retentativa-${largura}.png`), fullPage: true });
});

test('falha de download libera o botão para repetir com o mesmo certificado sem perder as chaves', async ({ page }) => {
  let consultas = 0;
  await page.route(`${api}/suporte/xml/**`, r => {
    const path = new URL(r.request().url()).pathname; if (path.endsWith('/config')) return r.fulfill({ json: cfg({ configurado: false }) });
    if (path.endsWith('/certificado')) return r.fulfill({ json: identidade({ uf: null }) });
    consultas++; return consultas === 1 ? r.fulfill({ status: 503, json: { erro: 'Falha fictícia de conexão' } }) : r.fulfill({ json: { resultados: [{ chave: chave(), status: 'RESUMO', mensagem: 'Resumo liberado' }], baixados: 0, total: 1, arquivoBase64: null, limite, nomeArquivo: 'ficticio.zip', repetidas: 0 } });
  });
  await abrir(page); await page.getByLabel('Chaves de acesso', { exact: true }).fill(chave()); await page.getByLabel('Arquivo do certificado', { exact: true }).setInputFiles(arquivo());
  const iniciar = page.getByRole('button', { name: 'Iniciar download', exact: true }); await expect(iniciar).toBeEnabled(); await iniciar.click(); await expect(page.getByRole('alert')).toContainText('Falha fictícia de conexão'); await expect(iniciar).toBeEnabled(); await expect(page.getByLabel('Chaves de acesso', { exact: true })).toHaveValue(chave());
  await iniciar.click(); await expect(page.getByRole('alert')).toHaveCount(0); await expect(page.getByRole('complementary', { name: 'Resultado do download', exact: true })).toContainText('Resumo disponível'); expect(consultas).toBe(2);
});
