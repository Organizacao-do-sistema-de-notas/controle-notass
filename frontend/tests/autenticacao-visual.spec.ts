import { test, expect, type Playwright, type Page } from '@playwright/test';
const api = 'http://127.0.0.1:3010', senha = 'Senha-Ficticia-Visual-070';
async function criar(playwright: Playwright, comEmail = false) {
  const admin = await playwright.request.newContext();
  expect((await admin.post(api + '/autenticacao/login', { data: { login: 'admin.visual', senha } })).status()).toBe(200);
  const login = 'equipe.' + Date.now() + '.' + Math.random().toString(16).slice(2, 7);
  const r = await admin.post(api + '/administracao/usuarios', { data: { nome: 'Pessoa visual fictícia', login, ...(comEmail ? { email: login + '@example.invalid' } : {}), senha, perfil: 'SUPORTE' } }); expect(r.status()).toBe(201); const u = await r.json(); await admin.dispose(); return { ...u, login };
}
async function entrar(page: Page, login = 'admin.visual', pass = senha) {
  await page.getByRole('textbox', { name: 'Nome ou e-mail', exact: true }).fill(login);
  await page.getByLabel('Senha', { exact: true }).fill(pass);
  await page.getByRole('button', { name: 'ENTRAR', exact: true }).click();
}
for (const width of [1440, 390]) test(`entrada segue o modelo, tem fundo de conexões e Master Suporte (${width}px)`, async ({ page }, info) => {
  await page.setViewportSize({ width, height: 1000 }); await page.goto('/login');
  await expect(page.getByRole('heading', { name: 'Entrar no Suporte do Suporte', exact: true })).toBeVisible();
  await expect(page.locator('.login-marca')).toContainText('Master'); await expect(page.locator('.login-marca')).toContainText('Suporte'); await expect(page.locator('.login-apresentacao')).not.toContainText('Master Blue');
  await expect(page.locator('canvas.login-conexoes')).toBeVisible(); await expect(page.getByRole('checkbox', { name: 'Manter-me conectado' })).not.toBeChecked();
  await page.getByLabel('Senha', { exact: true }).fill('Senha-fictícia'); await page.getByRole('button', { name: 'Mostrar senha', exact: true }).click(); await expect(page.getByLabel('Senha', { exact: true })).toHaveAttribute('type', 'text'); await page.getByRole('button', { name: 'Ocultar senha', exact: true }).click(); await page.getByLabel('Senha', { exact: true }).clear();
  await expect(page.getByRole('navigation', { name: 'Áreas do sistema', exact: true })).toHaveCount(0); expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.getByRole('heading', { name: 'Entrar no Suporte do Suporte', exact: true }).click();
  await page.screenshot({ path: info.outputPath(`login-${width}.png`), fullPage: true });
});
test('login real aceita nome, mantém sessão ao recarregar, usa credenciais na API e sai', async ({ page, context }) => {
  await page.goto('/login'); await entrar(page, 'admin.visual', 'Senha-errada-ficticia'); await expect(page.getByRole('alert')).toHaveText('Login ou senha inválidos.');
  await entrar(page); await expect(page.getByRole('navigation', { name: 'Áreas do sistema', exact: true })).toBeVisible();
  await expect(page.getByRole('textbox', { name: 'Quem está usando', exact: true })).toHaveValue('Administrador visual fictício'); await expect(page.getByRole('textbox', { name: 'Quem está usando', exact: true })).toHaveAttribute('readonly', '');
  const cookie = (await context.cookies()).find(c => c.name === 'controle_notas_sessao'); expect(cookie?.httpOnly).toBe(true); expect(cookie?.expires).toBe(-1);
  await page.reload(); await expect(page.getByRole('button', { name: 'Sair', exact: true })).toBeVisible(); await page.getByRole('button', { name: 'Sair', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Entrar no Suporte do Suporte', exact: true })).toBeVisible(); expect((await context.cookies()).some(c => c.name === 'controle_notas_sessao')).toBe(false);
});
test('primeiro acesso abre janela obrigatória, valida confirmação e salva a senha escolhida', async ({ page, playwright, context }, info) => {
  const u = await criar(playwright); await page.goto('/login'); await page.getByRole('checkbox', { name: 'Manter-me conectado' }).check(); await entrar(page, u.login);
  const modal = page.getByRole('dialog', { name: 'Agora, uma senha só sua.', exact: true }); await expect(modal).toBeVisible(); await page.keyboard.press('Escape'); await expect(modal).toBeVisible(); await expect(page.getByRole('navigation', { name: 'Áreas do sistema', exact: true })).toHaveCount(0);
  await page.screenshot({ path: info.outputPath('troca-senha.png'), fullPage: true });
  const nova = 'Senha-Pessoal-Visual-070'; await modal.getByLabel('Senha provisória', { exact: true }).fill(senha); await modal.getByLabel('Nova senha', { exact: true }).fill(nova); await modal.getByLabel('Confirme a nova senha', { exact: true }).fill('Confirmacao-diferente-070'); await modal.getByRole('button', { name: 'Salvar senha e entrar', exact: true }).click(); await expect(modal.getByRole('alert')).toContainText('não coincidem');
  await modal.getByLabel('Confirme a nova senha', { exact: true }).fill(nova); await modal.getByRole('button', { name: 'Salvar senha e entrar', exact: true }).click(); await expect(modal).toHaveCount(0); await expect(page.getByRole('navigation', { name: 'Áreas do sistema', exact: true })).toBeVisible();
  expect((await context.cookies()).find(c => c.name === 'controle_notas_sessao')!.expires).toBeGreaterThan(Date.now() / 1000); await page.getByRole('button', { name: 'Sair', exact: true }).click(); await entrar(page, u.login, nova); await expect(page.getByRole('navigation', { name: 'Áreas do sistema', exact: true })).toBeVisible();
});
test('esqueci a senha orienta redefinição pelo administrador', async ({ page }) => {
  await page.goto('/login'); await page.getByRole('button', { name: 'A gente dá um jeito.', exact: true }).click(); await expect(page.getByRole('status')).toContainText('administrador');
});
test('sessão revogada retorna à entrada sem mostrar dados do sistema', async ({ page, context }) => {
  await page.goto('/login'); await entrar(page); await expect(page.getByRole('navigation', { name: 'Áreas do sistema', exact: true })).toBeVisible();
  await context.request.post(api + '/autenticacao/logout', { data: {} });
  await page.getByRole('button', { name: 'Suporte', exact: true }).click(); await expect(page.getByRole('heading', { name: 'Entrar no Suporte do Suporte', exact: true })).toBeVisible(); await expect(page.getByRole('status')).toContainText('Sua sessão terminou'); await expect(page.getByRole('navigation', { name: 'Áreas do sistema', exact: true })).toHaveCount(0);
});
test('movimento reduzido mantém apresentação e formulário utilizáveis', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' }); await page.goto('/login'); await expect(page.locator('canvas.login-conexoes')).toBeVisible(); await expect(page.getByRole('button', { name: 'ENTRAR', exact: true })).toBeEnabled(); await expect(page.getByRole('textbox', { name: 'Nome ou e-mail', exact: true })).toBeVisible();
});
test('falha de configuração não libera o sistema e permite nova tentativa', async ({ page }) => {
  let falhar = true;
  await page.route(`${api}/autenticacao/config`, r => falhar ? r.fulfill({ status: 503, json: { erro: 'Serviço indisponível para teste.' } }) : r.continue());
  await page.goto('/'); await expect(page.getByRole('heading', { name: 'Não foi possível abrir o acesso.', exact: true })).toBeVisible(); await expect(page.getByRole('navigation', { name: 'Áreas do sistema', exact: true })).toHaveCount(0);
  falhar = false; await page.getByRole('button', { name: 'Tentar novamente', exact: true }).click(); await expect(page.getByRole('heading', { name: 'Entrar no Suporte do Suporte', exact: true })).toBeVisible();
});
test('e-mail entra no mesmo formulário e abre a troca obrigatória da conta', async ({ page, playwright }) => {
  const u = await criar(playwright, true); await page.goto('/login'); await entrar(page, u.email); await expect(page.getByRole('dialog', { name: 'Agora, uma senha só sua.', exact: true })).toBeVisible();
});
test('janela de senha inicial cabe no celular e permite sair sem liberar acesso', async ({ page, playwright }, info) => {
  await page.setViewportSize({ width: 390, height: 844 }); const u = await criar(playwright); await page.goto('/login'); await entrar(page, u.login);
  const modal = page.getByRole('dialog', { name: 'Agora, uma senha só sua.', exact: true }); await expect(modal).toBeVisible(); expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true); await page.screenshot({ path: info.outputPath('troca-senha-mobile.png'), fullPage: true });
  await modal.getByRole('button', { name: 'Sair e fazer isso depois', exact: true }).click(); await expect(modal).toHaveCount(0); await expect(page.getByRole('heading', { name: 'Entrar no Suporte do Suporte', exact: true })).toBeVisible();
});

test('checkbox tem tamanho correto, alterna pelo rótulo e pelo teclado e usa os placeholders escolhidos', async ({ page }) => {
  await page.goto('/login');
  await expect(page.getByLabel('Nome ou e-mail', { exact: true })).toHaveAttribute('placeholder', 'Quem é a lenda tentando entrar?');
  await expect(page.getByLabel('Senha', { exact: true })).toHaveAttribute('placeholder', 'Não vale AA');
  const check = page.getByRole('checkbox', { name: 'Manter-me conectado' });
  await expect(check).toBeVisible();
  const box = await check.boundingBox(); expect(box?.width).toBe(16); expect(box?.height).toBe(16);
  await page.locator('.login-lembrar').click(); await expect(check).toBeChecked();
  await check.focus(); await page.keyboard.press('Space'); await expect(check).not.toBeChecked();
  await page.keyboard.press('Space'); await expect(check).toBeChecked();
});

test('logo continua pintada depois de cliques e arraste; fundo reage somente ao passar o mouse', async ({ page }, info) => {
  await page.emulateMedia({ reducedMotion: 'reduce' }); await page.setViewportSize({ width: 1440, height: 1000 }); await page.goto('/login');
  const logo = page.getByRole('img', { name: 'Leão, símbolo da empresa', exact: true }); await expect(logo).toBeVisible();
  // Fundo sólido somente neste recorte de teste: elimina a animação detrás do desenho na comparação de pixels.
  await logo.evaluate(el => { (el as SVGElement).style.backgroundColor = '#0d1e3a'; });
  const antes = await logo.screenshot();
  const box = (await logo.boundingBox())!; const x = box.x + box.width / 2, y = box.y + box.height / 2;
  for (let i = 0; i < 6; i++) await page.mouse.click(x, y);
  await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.move(x + 25, y + 25, { steps: 5 }); await page.mouse.up();
  expect((await logo.screenshot()).equals(antes)).toBe(true); expect(page.url()).toContain('/login');
  expect(await page.evaluate(() => getSelection()?.toString() || '')).toBe('');
  await logo.evaluate(el => { (el as SVGElement).style.backgroundColor = ''; });
  const fundo = page.locator('canvas.login-conexoes');
  const pintura = () => fundo.evaluate(el => (el as HTMLCanvasElement).toDataURL());
  await page.mouse.move(1400, 900); const semHover = await pintura();
  await page.mouse.move(400, 450); const comHover = await pintura(); expect(comHover === semHover).toBe(false);
  await page.mouse.click(400, 450); expect((await pintura()) === comHover).toBe(true);
  await page.screenshot({ path: info.outputPath('login-sem-clique.png'), fullPage: true });
});
