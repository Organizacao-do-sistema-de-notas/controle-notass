import assert from 'node:assert/strict';
import { beforeEach, afterEach, test } from 'node:test';
import { configuracaoIA, consultarModelo } from '../src/suporte/provedores-ia.ts';

// Somente transportes fictícios: nenhuma chave real ou chamada ao provedor.
const nomes = ['OPENAI_API_KEY', 'GEMINI_API_KEY', 'ANTHROPIC_API_KEY', 'OPENAI_MODEL', 'GEMINI_MODEL', 'ANTHROPIC_MODEL'];
let anteriores: Record<string, string | undefined>;
beforeEach(() => {
  anteriores = Object.fromEntries(nomes.map(n => [n, process.env[n]]));
  for (const n of nomes) delete process.env[n];
  process.env.OPENAI_API_KEY = 'sk-chave-ficticia-openai'; process.env.GEMINI_API_KEY = 'AIza-chave-ficticia-gemini'; process.env.ANTHROPIC_API_KEY = 'sk-ant-chave-ficticia-claude';
});
afterEach(() => { for (const n of nomes) { if (anteriores[n] === undefined) delete process.env[n]; else process.env[n] = anteriores[n]; } });
const cfgGemini = () => configuracaoIA().provedores.find(p => p.id === 'GEMINI')!;
const resposta = () => Response.json({ candidates: [{ content: { parts: [{ text: 'Resposta fictícia' }] } }] });

test('Gemini usa Flash Lite 3.5 como padrão na mesma chamada de geração', async () => {
  assert.equal(cfgGemini().modelo, 'gemini-3.5-flash-lite');
  const texto = await consultarModelo('GEMINI', 'Instrução fictícia', [{ papel: 'usuario', texto: 'Olá' }], async (url, opts) => {
    assert.equal(String(url), 'https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent');
    const corpo = JSON.parse(String(opts?.body)); assert.equal(corpo.systemInstruction.parts[0].text, 'Instrução fictícia'); assert.equal(corpo.contents[0].role, 'user');
    assert.equal((opts?.headers as Record<string, string>)['x-goog-api-key'], process.env.GEMINI_API_KEY);
    return resposta();
  });
  assert.equal(texto, 'Resposta fictícia');
});
test('nome copiado do catálogo models/ é normalizado na configuração pública e no endpoint', async () => {
  process.env.GEMINI_MODEL = ' models/gemini-3.5-flash-lite ';
  assert.equal(cfgGemini().modelo, 'gemini-3.5-flash-lite');
  await consultarModelo('GEMINI', '', [], async url => { assert.equal(String(url), 'https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent'); return resposta(); });
});
test('preserva modelo explicitamente escolhido e não alterna para outro após erro', async () => {
  process.env.GEMINI_MODEL = 'gemini-2.5-flash-lite'; let chamadas = 0;
  await assert.rejects(consultarModelo('GEMINI', '', [], async url => {
    chamadas++; assert.ok(String(url).includes('/gemini-2.5-flash-lite:'));
    return Response.json({ error: { status: 'NOT_FOUND', message: 'This model models/gemini-2.5-flash-lite is no longer available to new users. Please update your code to use models/gemini-3.5-flash-lite for the latest features and improvements.' } }, { status: 404 });
  }), erro => {
    assert.ok(erro instanceof Error); assert.match(erro.message, /não está disponível para novos usuários/); assert.match(erro.message, /gemini-3.5-flash-lite/); assert.match(erro.message, /HTTP 404; NOT_FOUND/); assert.match(erro.message, /GEMINI_MODEL/); return true;
  });
  assert.equal(chamadas, 1); assert.equal(process.env.GEMINI_MODEL, 'gemini-2.5-flash-lite');
});
test('404 genérico inclui o modelo efetivo e omite corpo arbitrário e credenciais', async () => {
  await assert.rejects(consultarModelo('GEMINI', '', [], async () => Response.json({ error: { status: 'NOT_FOUND', message: `Detalhe privado ${process.env.GEMINI_API_KEY}`, details: [{ metadata: { segredo: 'Outro dado privado' } }] } }, { status: 404 })), erro => {
    assert.ok(erro instanceof Error); assert.match(erro.message, /gemini-3.5-flash-lite/); assert.match(erro.message, /HTTP 404/); assert.ok(!erro.message.includes('privado')); assert.ok(!erro.message.includes(process.env.GEMINI_API_KEY!)); return true;
  });
});
test('recomendação em erro de aposentadoria não divulga uma chave embutida no nome sugerido', async () => {
  const segredo = process.env.GEMINI_API_KEY!;
  await assert.rejects(consultarModelo('GEMINI', '', [], async () => Response.json({ error: { message: `No longer available to new users. Please use models/gemini-${segredo}.` } }, { status: 404 })), erro => {
    assert.ok(erro instanceof Error); assert.ok(!erro.message.includes(segredo)); assert.ok(!erro.message.includes('Google indica')); return true;
  });
});
test('modelo contendo segredo, endereço ou recurso duplicado é recusado antes da chamada e ocultado no status', async () => {
  for (const modelo of [process.env.GEMINI_API_KEY!, process.env.OPENAI_API_KEY!, 'https://exemplo.invalid/modelo', 'models/models/gemini-3.5-flash-lite', 'gemini/../outro', 'gemini-3.5\nflash']) {
    process.env.GEMINI_MODEL = modelo; assert.equal(cfgGemini().modelo, 'Configuração inválida');
    await assert.rejects(consultarModelo('GEMINI', '', [], async () => { assert.fail('Não pode chamar o provedor'); }), { status: 503 });
    assert.ok(!JSON.stringify(configuracaoIA()).includes(process.env.GEMINI_API_KEY!));
  }
});
test('chave inválida em HTTP 400 é identificada sem reproduzir a resposta bruta', async () => {
  await assert.rejects(consultarModelo('GEMINI', '', [], async () => Response.json({ error: { status: 'INVALID_ARGUMENT', message: process.env.GEMINI_API_KEY, details: [{ reason: 'API_KEY_INVALID' }] } }, { status: 400 })), erro => {
    assert.ok(erro instanceof Error); assert.match(erro.message, /chave e as permissões/); assert.match(erro.message, /HTTP 400; INVALID_ARGUMENT/); assert.ok(!erro.message.includes(process.env.GEMINI_API_KEY!)); return true;
  });
});
test('limite de cota e indisponibilidade mostram código público sem fallback ou repetição', async () => {
  for (const [http, estado, status] of [[429, 'RESOURCE_EXHAUSTED', 429], [503, 'UNAVAILABLE', 502], [403, 'PERMISSION_DENIED', 502]] as const) {
    let chamadas = 0;
    await assert.rejects(consultarModelo('GEMINI', '', [], async () => { chamadas++; return Response.json({ error: { status: estado, message: process.env.GEMINI_API_KEY } }, { status: http }); }), erro => {
      assert.ok(erro instanceof Error && 'status' in erro); assert.equal(erro.status, status); assert.ok(erro.message.includes(`HTTP ${http}; ${estado}`)); assert.ok(!erro.message.includes(process.env.GEMINI_API_KEY!)); return true;
    }); assert.equal(chamadas, 1);
  }
});
test('retorno HTML não expõe conteúdo do intermediário e falha de rede fica controlada', async () => {
  await assert.rejects(consultarModelo('GEMINI', '', [], async () => new Response('<html>conteúdo privado</html>', { status: 404 })), erro => {
    assert.ok(erro instanceof Error); assert.match(erro.message, /HTTP 404/); assert.ok(!erro.message.includes('<html>')); return true;
  });
  await assert.rejects(consultarModelo('GEMINI', '', [], async () => { throw Error(process.env.GEMINI_API_KEY); }), erro => {
    assert.ok(erro instanceof Error); assert.match(erro.message, /conexão do servidor/); assert.ok(!erro.message.includes(process.env.GEMINI_API_KEY!)); return true;
  });
});
