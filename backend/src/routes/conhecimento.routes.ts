import { Router } from 'express';
import type { ErrorRequestHandler, Request, RequestHandler } from 'express';
import { Prisma } from '../../generated/prisma/client.ts';
import { obterId } from '../utils/validacao-cliente.ts';
import { autor, campos, ErroAnotacao, objeto, revisao, texto, validarDados } from '../conhecimento/validacao.ts';
import * as servico from '../conhecimento/servico.ts';
import { previaPacote, aplicarPacote } from '../conhecimento/pacotes-texto.ts';

export const conhecimentoRouter = Router();
const id = (req: Request) => {
  const valor = obterId(req.params.id);
  if (!valor) throw new ErroAnotacao(400, 'ID de anotação inválido.');
  return valor;
};
const tratar = (acao: RequestHandler): RequestHandler => (req, res, next) => { Promise.resolve().then(() => acao(req, res, next)).catch(next); };
conhecimentoRouter.get('/anotacoes', tratar(async (req, res) => { res.json(await servico.listar(req.query)); }));
conhecimentoRouter.get('/consulta', tratar(async (req, res) => { res.json(await servico.consultar(req.query)); }));
conhecimentoRouter.post('/pacotes-texto/previa', tratar(async (req, res) => { res.json(await previaPacote(req.body)); }));
conhecimentoRouter.post('/pacotes-texto/aplicar', tratar(async (req, res) => { res.json(await aplicarPacote(req.body)); }));
conhecimentoRouter.post('/anotacoes', tratar(async (req, res) => {
  const corpo = objeto(req.body, [...campos, 'autor']);
  const quem = autor(corpo.autor);
  res.status(201).json(await servico.criar(validarDados(corpo), quem));
}));
conhecimentoRouter.get('/anotacoes/:id', tratar(async (req, res) => { res.json(await servico.obter(id(req))); }));
conhecimentoRouter.get('/anotacoes/:id/revisoes', tratar(async (req, res) => { res.json(await servico.historico(id(req), req.query)); }));
conhecimentoRouter.patch('/anotacoes/:id', tratar(async (req, res) => {
  const corpo = objeto(req.body, [...campos, 'autor', 'revisaoAnterior']);
  res.json(await servico.editar(id(req), corpo, revisao(corpo.revisaoAnterior), autor(corpo.autor)));
}));
conhecimentoRouter.delete('/anotacoes/:id', tratar(async (req, res) => {
  const corpo = objeto(req.body, ['autor', 'revisaoAnterior', 'tituloConfirmado']);
  res.json(await servico.arquivar(id(req), revisao(corpo.revisaoAnterior), texto(corpo.tituloConfirmado, 'Título confirmado', 200, true)!, autor(corpo.autor)));
}));
export const erroConhecimento: ErrorRequestHandler = (erro, _req, res, _next) => {
  if (erro instanceof ErroAnotacao) { res.status(erro.status).json({ erro: erro.message }); return; }
  if (erro?.type === 'entity.too.large') { res.status(413).json({ erro: 'A anotação excede o limite de 512 KB por solicitação.' }); return; }
  if (erro instanceof SyntaxError) { res.status(400).json({ erro: 'JSON inválido.' }); return; }
  if (erro instanceof Prisma.PrismaClientKnownRequestError && erro.code === 'P2002') {
    res.status(409).json({ erro: 'Já existe uma anotação com esta origem e referência. Confira o registro existente antes de importar novamente.' }); return;
  }
  console.error('Falha na operação de conhecimento:', erro instanceof Error ? erro.name : 'erro desconhecido');
  res.status(500).json({ erro: 'Não foi possível concluir a operação de anotação.' });
};
