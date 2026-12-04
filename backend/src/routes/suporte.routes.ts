import { Router, type ErrorRequestHandler, type RequestHandler } from 'express';
import { Prisma } from '../../generated/prisma/client.ts';
import { ErroAnotacao } from '../conhecimento/validacao.ts';
import { criarAcesso, editarAcesso, excluirAcesso, listarAcessos } from '../suporte/acessos.ts';
import { criarIdeia, editarIdeia, excluirIdeia, listarIdeias } from '../suporte/ideias.ts';
import { arquivarConversa, criarConversa, enviarMensagem, obterConversa } from '../suporte/assistente.ts';
import { configuracaoIA } from '../suporte/provedores-ia.ts';
import { configuracaoCertificados, identificarCertificado, listarCertificados } from '../suporte/certificados.ts';
import { analisarChaves, baixarXmls, limiteXml, unidadesFederativas } from '../suporte/xml-sefaz.ts';
import { ErroSuporte, idRota, objeto, texto, uuid } from '../suporte/validacao.ts';

export const suporteRouter = Router();
const executar = (acao: RequestHandler): RequestHandler => (req, res, next) => { Promise.resolve().then(() => acao(req, res, next)).catch(next); };
suporteRouter.get('/acessos', executar(async (req, res) => { res.json(await listarAcessos(req.query)); }));
suporteRouter.post('/acessos', executar(async (req, res) => { res.status(201).json(await criarAcesso(req.body)); }));
suporteRouter.patch('/acessos/:id', executar(async (req, res) => { res.json(await editarAcesso(idRota(req.params.id), req.body)); }));
suporteRouter.delete('/acessos/:id', executar(async (req, res) => { res.json(await excluirAcesso(idRota(req.params.id), req.body)); }));
suporteRouter.get('/ideias', executar(async (_req, res) => { res.json(await listarIdeias()); }));
suporteRouter.post('/ideias', executar(async (req, res) => { res.status(201).json(await criarIdeia(req.body)); }));
suporteRouter.patch('/ideias/:id', executar(async (req, res) => { res.json(await editarIdeia(idRota(req.params.id), req.body)); }));
suporteRouter.delete('/ideias/:id', executar(async (req, res) => { res.json(await excluirIdeia(idRota(req.params.id), req.body)); }));
suporteRouter.get('/assistente/config', (_req, res) => { res.json(configuracaoIA()); });
suporteRouter.post('/assistente/conversas', executar(async (req, res) => { objeto(req.body ?? {}, []); res.status(201).json(await criarConversa()); }));
suporteRouter.get('/assistente/conversas/:id', executar(async (req, res) => { res.json(await obterConversa(uuid(req.params.id))); }));
suporteRouter.delete('/assistente/conversas/:id', executar(async (req, res) => { objeto(req.body ?? {}, []); res.json(await arquivarConversa(uuid(req.params.id))); }));
suporteRouter.post('/assistente/conversas/:id/mensagens', executar(async (req, res) => { res.json(await enviarMensagem(uuid(req.params.id), req.body)); }));
suporteRouter.get('/xml/config', (_req, res) => { res.json({ ...configuracaoCertificados(), ambiente: process.env.SEFAZ_AMBIENTE === '2' ? 'Homologação' : 'Produção', ufs: Object.keys(unidadesFederativas) }); });
suporteRouter.get('/xml/certificados', executar(async (_req, res) => { res.json(await listarCertificados()); }));
suporteRouter.post('/xml/certificado', executar(async (req, res) => { const cert = await identificarCertificado(req.body); res.json({ ...cert, limite: await limiteXml(cert.cnpj) }); }));
suporteRouter.post('/xml/chaves', executar(async (req, res) => { const c = objeto(req.body, ['chaves']); res.json(analisarChaves(c.chaves)); }));
suporteRouter.get('/xml/limite', executar(async (req, res) => { objeto(req.query, ['cnpj']); res.json(await limiteXml(texto(req.query.cnpj, 'CNPJ', 14, true)!)); }));
suporteRouter.post('/xml/baixar', executar(async (req, res) => { res.json(await baixarXmls(req.body)); }));
export const erroSuporte: ErrorRequestHandler = (erro, _req, res, _next) => {
  if (erro instanceof ErroSuporte || erro instanceof ErroAnotacao) { res.status(erro.status).json({ erro: erro.message }); return; }
  if (erro?.type === 'entity.too.large') { res.status(413).json({ erro: 'Arquivo ou solicitação acima do limite de 4 MiB.' }); return; }
  if (erro instanceof SyntaxError) { res.status(400).json({ erro: 'JSON inválido.' }); return; }
  if (erro instanceof Prisma.PrismaClientKnownRequestError && erro.code === 'P2002') { res.status(409).json({ erro: 'Este ID remoto já está cadastrado para esse provedor. Pesquise o acesso existente antes de cadastrar outra vez.' }); return; }
  console.error('Falha no suporte:', erro instanceof Error ? erro.name : 'erro desconhecido');
  res.status(500).json({ erro: 'Não foi possível concluir a operação de suporte. Tente novamente.' });
};

// A página usa o proxy /api. Permissões adicionais ficam na configuração privada.
export const origemSuporte: RequestHandler = (req, res, next) => {
  const origem = req.get('origin');
  if (!origem) { next(); return; }
  const permitidas = (process.env.SUPORTE_ORIGENS_PERMITIDAS || '').split(',').map(v => v.trim()).filter(Boolean);
  let mesmoHost = false;
  try { const url = new URL(origem); mesmoHost = ['http:', 'https:'].includes(url.protocol) && url.host === req.get('host'); } catch {}
  if (!mesmoHost && !permitidas.includes(origem)) { res.status(403).json({ erro: 'Origem da página não permitida para as ferramentas de suporte.' }); return; }
  next();
};
