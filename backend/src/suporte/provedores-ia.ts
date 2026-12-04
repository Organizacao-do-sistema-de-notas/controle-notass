import { falhar } from './validacao.ts';

export const provedoresIA = ['OPENAI', 'GEMINI', 'CLAUDE'] as const;
export type ProvedorIA = typeof provedoresIA[number];
export type MensagemModelo = { papel: 'usuario' | 'assistente'; texto: string };
const definicoes = {
  OPENAI: { chave: 'OPENAI_API_KEY', modelo: 'OPENAI_MODEL', padrao: 'gpt-4.1-mini', nome: 'OpenAI' },
  GEMINI: { chave: 'GEMINI_API_KEY', modelo: 'GEMINI_MODEL', padrao: 'gemini-2.5-flash', nome: 'Gemini' },
  CLAUDE: { chave: 'ANTHROPIC_API_KEY', modelo: 'ANTHROPIC_MODEL', padrao: 'claude-sonnet-4-5', nome: 'Claude' },
} as const;
export function configuracaoIA() {
  return { principal: 'OPENAI', provedores: provedoresIA.map(id => ({ id, nome: definicoes[id].nome,
    configurado: Boolean(process.env[definicoes[id].chave]?.trim()), modelo: process.env[definicoes[id].modelo]?.trim() || definicoes[id].padrao })) };
}
export async function consultarModelo(provedor: ProvedorIA, instrucao: string, mensagens: MensagemModelo[], transporte: typeof fetch = fetch): Promise<string> {
  if (!provedoresIA.includes(provedor)) falhar('Provedor de IA inválido.');
  const d = definicoes[provedor], chave = process.env[d.chave]?.trim(), modelo = process.env[d.modelo]?.trim() || d.padrao;
  if (!chave) falhar(`${d.nome} ainda não foi configurado no servidor.`, 503);
  if (!/^[a-zA-Z0-9_.:/-]{1,100}$/.test(modelo)) falhar('O nome do modelo configurado é inválido.', 503);
  let url: string, corpo: unknown, headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (provedor === 'OPENAI') {
    url = 'https://api.openai.com/v1/responses'; headers.Authorization = `Bearer ${chave}`;
    corpo = { model: modelo, store: false, instructions: instrucao, max_output_tokens: 1600,
      input: mensagens.map(m => ({ role: m.papel === 'usuario' ? 'user' : 'assistant', content: m.texto })) };
  } else if (provedor === 'GEMINI') {
    url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(modelo)}:generateContent`;
    headers['x-goog-api-key'] = chave;
    corpo = { systemInstruction: { parts: [{ text: instrucao }] }, generationConfig: { maxOutputTokens: 1600 },
      contents: mensagens.map(m => ({ role: m.papel === 'usuario' ? 'user' : 'model', parts: [{ text: m.texto }] })) };
  } else {
    url = 'https://api.anthropic.com/v1/messages'; headers['x-api-key'] = chave; headers['anthropic-version'] = '2023-06-01';
    corpo = { model: modelo, max_tokens: 1600, system: instrucao,
      messages: mensagens.map(m => ({ role: m.papel === 'usuario' ? 'user' : 'assistant', content: m.texto })) };
  }
  let resposta: Response;
  try { resposta = await transporte(url, { method: 'POST', headers, body: JSON.stringify(corpo), signal: AbortSignal.timeout(60000) }); }
  catch { return falhar('Não foi possível obter uma resposta da IA. Confira a conexão do servidor e tente novamente.', 502); }
  if (!resposta.ok) {
    if (resposta.status === 401 || resposta.status === 403) falhar(`Confira a chave e as permissões do ${d.nome} no servidor.`, 502);
    if (resposta.status === 429) falhar(`${d.nome} atingiu um limite de uso. Aguarde ou escolha outro provedor.`, 429);
    if (resposta.status === 404) falhar(`O modelo configurado no ${d.nome} não está disponível. Confira o modelo no servidor.`, 502);
    falhar(`${d.nome} não concluiu a resposta. Tente novamente.`, 502);
  }
  let json: any;
  try { json = await resposta.json(); } catch { return falhar('A IA devolveu uma resposta inválida.', 502); }
  const resultado = provedor === 'OPENAI' ? (json.output || []).flatMap((i: any) => i.content || []).filter((i: any) => i.type === 'output_text').map((i: any) => i.text).join('\n')
    : provedor === 'GEMINI' ? (json.candidates?.[0]?.content?.parts || []).map((i: any) => i.text || '').join('\n')
    : (json.content || []).filter((i: any) => i.type === 'text').map((i: any) => i.text).join('\n');
  if (typeof resultado !== 'string' || !resultado.trim() || resultado.length > 20000) falhar('A IA não devolveu uma resposta de texto utilizável. Tente novamente.', 502);
  return resultado.trim();
}
