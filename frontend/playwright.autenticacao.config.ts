import { defineConfig } from '@playwright/test';
import base from './playwright.config';
const servidores = Array.isArray(base.webServer) ? base.webServer : [base.webServer!];
export default defineConfig({ ...base,
  testMatch: '**/autenticacao-visual.spec.ts', testIgnore: [], globalSetup: './tests/autenticacao-global-setup.ts',
  webServer: servidores.map(s => ({ ...s, env: { ...s.env, AUTENTICACAO_OBRIGATORIA: 'true', AUTENTICACAO_COOKIE_SEGURO: 'false' } })),
});
