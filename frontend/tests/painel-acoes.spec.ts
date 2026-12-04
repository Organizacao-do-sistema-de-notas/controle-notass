import { test, expect } from '@playwright/test';

const api = 'http://127.0.0.1:3010';
const data = '2026-11-27T18:00:00Z';
const itens = [1, 2].map(numero => ({
  id: 900 + numero, competencia: '2026-11', status: numero === 1 ? 'PENDENTE' : 'CONCLUIDO',
  responsavel: null, observacao: null, mensagemContador: numero === 1 ? null : 'Mensagem fictícia já salva',
  temMensagemContador: numero === 2, criadoEm: data, atualizadoEm: data, concluidoEm: numero === 2 ? data : null,
  cliente: { id: 800 + numero, nome: numero === 1 ? 'Cliente fictício A' : 'Cliente fictício com um nome maior para conferir a quebra de linha', ativo: true },
  contabilidade: null, ultimaMovimentacao: { tipo: 'CRIACAO', autor: null, criadoEm: data },
}));

for (const largura of [1440, 390]) {
  test(`ícone abre o histórico correto, mensagem fica à esquerda e acesso abre as opções sem iniciar conexão (${largura}px)`, async ({ page, context }, testInfo) => {
    await page.setViewportSize({ width: largura, height: 900 });
    await page.clock.setFixedTime(new Date(data));
    await page.addInitScript(() => {
      localStorage.setItem('controle-notas-area', 'controle');
      localStorage.setItem('controle-notas-modo', 'painel');
      localStorage.setItem('controle-notas-painel-mes', '2026-11');
      (window as unknown as { textoCopiado: string }).textoCopiado = '';
      Object.defineProperty(navigator, 'clipboard', { value: { writeText: async (texto: string) => { (window as unknown as { textoCopiado: string }).textoCopiado = texto; } } });
    });
    const consultasHistorico: string[] = [], chamadas: string[] = [];
    await page.route(`${api}/**`, async rota => {
      const caminho = new URL(rota.request().url()).pathname;
      chamadas.push(`${rota.request().method()} ${caminho}`);
      const responder = (corpo: unknown) => rota.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(corpo) });
      if (caminho === '/suporte/acessos') return responder([]);
      if (caminho === '/painel/competencias') return responder(['2026-11']);
      if (caminho === '/painel') return responder({ competencia: '2026-11', ordemClientes: [801, 802], totais: { total: 2, emAberto: 1, pendente: 1, aguardandoCliente: 0, emAtendimento: 0, concluido: 1 }, pendencias: itens });
      if (/\/historico$/.test(caminho)) {
        consultasHistorico.push(caminho);
        return responder([{ id: 701, tipo: 'CRIACAO', autor: 'Operador fictício', criadoEm: data, valorAnterior: null, valorNovo: 'PENDENTE' }]);
      }
      if (/\/mensagem$/.test(caminho)) {
        const item = itens.find(item => caminho === `/pendencias/${item.id}/mensagem`)!;
        return responder({ pendenciaId: item.id, cliente: item.cliente, contabilidade: null, competencia: item.competencia, mensagem: item.mensagemContador, temMensagem: item.temMensagemContador, linkWhatsApp: null });
      }
      return rota.abort('failed');
    });
    await page.goto('/');
    const card = page.locator('.pendencia-card[data-cliente-id="801"]');
    const historico = card.getByRole('button', { name: 'Histórico', exact: true });
    await expect(historico).toHaveAttribute('title', 'Histórico');
    await expect(historico).toHaveText('');
    const titulo = await card.getByRole('heading', { name: itens[0].cliente.nome, exact: true }).boundingBox();
    const icone = await historico.boundingBox();
    expect(icone!.x).toBeGreaterThan(titulo!.x + titulo!.width);
    expect(Math.abs(icone!.y - titulo!.y)).toBeLessThan(5);
    await historico.hover();
    await historico.click();
    await expect(page.getByRole('dialog').getByRole('heading', { name: itens[0].cliente.nome, exact: true })).toBeVisible();
    await expect(page.getByText('Por Operador fictício', { exact: true })).toBeVisible();
    expect(consultasHistorico).toEqual(['/pendencias/901/historico']);
    await page.getByRole('dialog').getByRole('button', { name: '×', exact: true }).click();
    const criar = card.getByRole('button', { name: 'Criar mensagem', exact: true });
    const acessar = card.getByRole('button', { name: 'Acessar', exact: true });
    const a = (await criar.boundingBox())!, b = (await acessar.boundingBox())!;
    expect(a.x).toBeLessThan(b.x);
    expect(Math.abs(a.y - b.y)).toBeLessThan(3);
    await expect(acessar).toBeEnabled();
    await acessar.click();
    const acesso = page.getByRole('dialog', { name: /Acessos de/ });
    await expect(acesso).toBeVisible();
    await expect(acesso).toContainText('Nenhum acesso vinculado a este cliente.');
    expect(context.pages()).toHaveLength(1);
    await acesso.getByRole('button', { name: /Fechar/ }).click();
    await expect(card).not.toHaveAttribute('data-em-arrasto', 'true');
    await criar.click();
    await expect(page.getByRole('dialog', { name: itens[0].cliente.nome, exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Fechar mensagem', exact: true }).click();
    const segundo = page.locator('.pendencia-card[data-cliente-id="802"]');
    await segundo.getByRole('button', { name: 'Copiar', exact: true }).click();
    expect(await page.evaluate(() => (window as unknown as { textoCopiado: string }).textoCopiado)).toBe('Mensagem fictícia já salva');
    await segundo.getByRole('button', { name: 'Editar mensagem', exact: true }).click();
    await expect(page.getByRole('textbox', { name: 'Mensagem para o contador', exact: true })).toHaveValue('Mensagem fictícia já salva');
    await page.getByRole('button', { name: 'Fechar mensagem', exact: true }).click();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.screenshot({ path: testInfo.outputPath(`acoes-${largura}.png`), fullPage: true });
  });
}
