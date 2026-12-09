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
