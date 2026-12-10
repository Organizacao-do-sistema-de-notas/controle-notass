import type { ErrorRequestHandler, Request, RequestHandler } from 'express';
import { Prisma } from '../../generated/prisma/client.ts';
import { prisma } from '../lib/prisma.ts';
import { identificarSessao } from './servico.ts';
import { autenticacaoObrigatoria, contextoAutenticado, cookieNome, ErroAutenticacao, exigir, permissoesDo, usuarioAtual, type Permissao } from './base.ts';
export function origemPermitida(req: Request, origem: string): boolean {
  try {
    const u = new URL(origem); if (!['http:', 'https:'].includes(u.protocol) || u.origin !== origem) return false;
    return u.host === req.get('host') || [process.env.AUTENTICACAO_ORIGENS_PERMITIDAS, process.env.SUPORTE_ORIGENS_PERMITIDAS].join(',').split(',').map(v => v.trim()).filter(Boolean).includes(origem);
  } catch { return false; }
}
export const conferirOrigem: RequestHandler = (req, res, next) => {
  const origem = req.get('origin');
  if ((origem && !origemPermitida(req, origem)) || (!origem && req.get('sec-fetch-site') === 'cross-site')) { res.status(403).json({ erro: 'Origem da página não permitida.' }); return; } next();
};
export const carregarIdentidade: RequestHandler = async (req, res, next) => {
  try {
    const cookies = (req.get('cookie') || '').split(';').map(v => v.trim()).filter(v => v.startsWith(cookieNome + '='));
    const token = cookies.length === 1 ? cookies[0].slice(cookieNome.length + 1) : null;
    const u = await identificarSessao(token); res.locals.sessaoInvalida = cookies.length > 0 && !u;
    if (u) res.set('Cache-Control', 'no-store');
    contextoAutenticado.run(u, next);
  } catch (e) { next(e); }
};
export function conferirUsuario(permitirTrocaSenha = false) {
  const u = usuarioAtual(); exigir(u, 'Faça login para continuar.', 401);
  exigir(permitirTrocaSenha || !u.trocaSenhaObrigatoria, 'Altere sua senha para continuar.', 403); return u;
}
const segmentos = new Set('clientes contabilidades ficha procedimentos painel competencias pendencias mes historico mensagem excel estado importar conhecimento anotacoes consulta revisoes pacotes-texto previa aplicar suporte acessos ideias assistente config conversas mensagens xml certificados certificado chaves limite baixar administracao usuarios senha perfis auditoria'.split(' '));
function rotaPublica(req: Request): string { return req.path.toLowerCase().split('/').map(v => !v || segmentos.has(v) ? v : /^\d+$/.test(v) || /^[a-f0-9-]{36}$/i.test(v) ? ':id' : ':outro').join('/').slice(0, 150); }
function alvoDa(req: Request): string | null { return req.path.split('/').filter(v => /^\d{1,10}$/.test(v) || /^[a-f0-9-]{36}$/i.test(v)).at(-1) || null; }
async function registrarRecusa(req: Request, e: unknown) {
  if (!(e instanceof ErroAutenticacao) || ![401, 403].includes(e.status)) return;
  const u = usuarioAtual(); await prisma.eventoAuditoria.create({ data: { usuarioId: u?.id, usuarioNome: u?.nome, acao: 'ACESSO_RECUSADO', recurso: operacao(req)?.recurso || 'ADMINISTRACAO', rota: rotaPublica(req), alvoId: alvoDa(req), metodo: req.method, estado: 'RECUSADO', httpStatus: e.status, concluidoEm: new Date() } });
}
export const exigirPermissao = (p: Permissao): RequestHandler => async (req, _res, next) => {
  try { const u = conferirUsuario(); exigir(permissoesDo(u.perfil).includes(p), 'Seu perfil não permite esta operação.', 403); next(); }
  catch (e) { try { await registrarRecusa(req, e); next(e); } catch (falha) { next(falha); } }
};
export function operacao(req: Request): { recurso: string; permissao: Permissao; leitura: boolean } | null {
  const leitura = ['GET', 'HEAD'].includes(req.method), p = req.path.toLowerCase().replace(/\/+$/, '');
  if (/^\/(clientes|contabilidades)(\/|$)/.test(p)) return { recurso: 'CADASTROS', permissao: leitura ? 'CADASTROS_LER' : 'CADASTROS_EDITAR', leitura };
  if (/^\/(painel|pendencias|excel)(\/|$)/.test(p)) return { recurso: 'CONTROLE', permissao: leitura ? 'CONTROLE_LER' : 'CONTROLE_EDITAR', leitura };
  if (/^\/conhecimento\//.test(p)) return { recurso: 'ANOTACOES', permissao: leitura ? 'ANOTACOES_LER' : 'ANOTACOES_EDITAR', leitura };
  if (/^\/suporte\/acessos(\/|$)/.test(p)) return { recurso: 'ACESSOS', permissao: leitura ? 'ACESSOS_LER' : 'ACESSOS_EDITAR', leitura };
  if (/^\/suporte\/ideias(\/|$)/.test(p)) return { recurso: 'IDEIAS', permissao: leitura ? 'IDEIAS_LER' : 'IDEIAS_EDITAR', leitura };
  if (/^\/suporte\/assistente\//.test(p)) return { recurso: 'IA', permissao: 'IA_USAR', leitura };
  if (/^\/suporte\/xml\//.test(p)) return { recurso: 'XML', permissao: 'XML_BAIXAR', leitura };
  return null;
}
export const protegerApi: RequestHandler = async (req, res, next) => {
  try {
    const op = operacao(req); if (!op) { next(); return; }
    if (!autenticacaoObrigatoria() && !usuarioAtual() && !res.locals.sessaoInvalida) { next(); return; }
    const origem = req.get('origin');
    exigir(!(origem && !origemPermitida(req, origem)) && !(req.get('sec-fetch-site') === 'cross-site' && !origem), 'Origem da página não permitida.', 403);
    exigir(!res.locals.sessaoInvalida, 'Sessão expirada ou revogada. Faça login novamente.', 401);
    const u = conferirUsuario(); exigir(permissoesDo(u.perfil).includes(op.permissao), 'Seu perfil não permite esta operação.', 403); next();
  } catch (e) { try { await registrarRecusa(req, e); next(e); } catch (falha) { next(falha); } }
};
// Primeiro persiste a tentativa; só depois libera a operação de escrita.
// Se o processo cair durante a requisição, INICIADO permanece visível na auditoria.
export const auditarAtividade: RequestHandler = async (req, res, next) => {
  const op = operacao(req); if (!op || (op.leitura && !['ACESSOS', 'XML', 'IA'].includes(op.recurso))) { next(); return; }
  try {
    const u = usuarioAtual();
    const evento = await prisma.eventoAuditoria.create({ data: { usuarioId: u?.id, usuarioNome: u?.nome, recurso: op.recurso, acao: 'SOLICITACAO_' + req.method, metodo: req.method, rota: rotaPublica(req), alvoId: alvoDa(req), detalhes: { identidade: u ? 'AUTENTICADA' : 'LEGADO_SEM_AUTENTICACAO' } } });
    res.set('X-Auditoria-Id', evento.id);
    let alvoId = evento.alvoId;
    const original = res.json.bind(res);
    res.json = ((corpo: unknown) => { if (corpo && typeof corpo === 'object' && 'id' in corpo && (typeof corpo.id === 'number' || (typeof corpo.id === 'string' && /^[a-f0-9-]{36}$/i.test(corpo.id)))) alvoId = String(corpo.id); return original(corpo); }) as typeof res.json;
    res.once('finish', () => {
      const status = res.statusCode;
      void prisma.eventoAuditoria.update({ where: { id: evento.id }, data: { alvoId, httpStatus: status, estado: status >= 500 ? 'FALHA' : status >= 400 ? 'RECUSADO' : 'CONCLUIDO', concluidoEm: new Date() } }).catch(() => console.error('Conclusão da auditoria não registrada:', evento.id));
    });
    next();
  } catch (e) { next(e); }
};
// Compatibilidade com os históricos existentes: autor vem da sessão, nunca do formulário.
export const atribuirAutor: RequestHandler = (req, _res, next) => {
  const u = usuarioAtual(), p = req.originalUrl.split('?')[0].toLowerCase().replace(/\/+$/, '');
  if (u && req.body && typeof req.body === 'object' && !Array.isArray(req.body) && (
    (/^\/conhecimento\/anotacoes(?:\/\d+)?$/.test(p) && ['POST', 'PATCH', 'DELETE'].includes(req.method)) ||
    (p === '/conhecimento/pacotes-texto/aplicar' && req.method === 'POST') ||
    (/^\/pendencias(?:\/\d+)?$/.test(p) && ['POST', 'PATCH'].includes(req.method)) ||
    (/^\/pendencias\/\d+\/mensagem$/.test(p) && req.method === 'PUT') ||
    (/^\/clientes\/\d+\/ficha$/.test(p) && req.method === 'PATCH') ||
    (/^\/suporte\/ideias(?:\/\d+)?$/.test(p) && ['POST', 'PATCH'].includes(req.method)))) req.body.autor = u.nome;
  next();
};
export const erroAutenticacao: ErrorRequestHandler = (erro, _req, res, _next) => {
  res.set('Cache-Control', 'no-store');
  if (erro instanceof ErroAutenticacao) { res.status(erro.status).json({ erro: erro.message }); return; }
  if (erro instanceof Prisma.PrismaClientKnownRequestError && erro.code === 'P2002') { res.status(409).json({ erro: 'Já existe uma conta com esse nome de login ou e-mail.' }); return; }
  if (erro?.type === 'entity.too.large') { res.status(413).json({ erro: 'Solicitação acima do limite permitido.' }); return; }
  if (erro instanceof SyntaxError) { res.status(400).json({ erro: 'JSON inválido.' }); return; }
  console.error('Falha de autenticação ou auditoria:', erro instanceof Error ? erro.name : 'erro desconhecido');
  res.status(503).json({ erro: 'Não foi possível verificar o acesso ou registrar a operação. Tente novamente.' });
};
