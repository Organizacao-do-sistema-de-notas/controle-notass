import cors from "cors";
import express from "express";
import type { ErrorRequestHandler } from "express";

import { autenticacaoRouter, administracaoRouter } from './autenticacao/rotas.ts';
import { autenticacaoObrigatoria, cookieSeguro } from './autenticacao/base.ts';
import { atribuirAutor, auditarAtividade, carregarIdentidade, erroAutenticacao, origemPermitida, protegerApi } from './autenticacao/middleware.ts';
import { prisma } from './lib/prisma.ts';

import { clientesRouter } from "./routes/clientes.routes.ts";
import { contabilidadesRouter } from "./routes/contabilidades.routes.ts";
import { painelRouter } from "./routes/painel.routes.ts";
import { pendenciasRouter } from "./routes/pendencias.routes.ts";
import { excelRouter } from "./routes/excel.routes.ts";
import { conhecimentoRouter, erroConhecimento } from "./routes/conhecimento.routes.ts";
import { suporteRouter, erroSuporte, origemSuporte } from "./routes/suporte.routes.ts";

export const app = express();

autenticacaoObrigatoria(); cookieSeguro(); // Configuração inválida impede iniciar sem proteção por engano.
app.disable('x-powered-by');
app.use((req, res, next) => cors({ origin: (origem, cb) => cb(null, !origem || origemPermitida(req, origem)), credentials: true })(req, res, next));
app.get('/saude', async (_req, res) => { try { await prisma.$queryRaw`SELECT 1`; res.json({ status: 'ok' }); } catch { res.status(503).json({ status: 'indisponivel' }); } });
app.use(carregarIdentidade);
app.use('/autenticacao', express.json({ limit: '16kb' }), autenticacaoRouter, erroAutenticacao);
app.use('/administracao', express.json({ limit: '16kb' }), administracaoRouter, erroAutenticacao);
app.use(protegerApi, auditarAtividade, erroAutenticacao);
const erroExcel: ErrorRequestHandler = (erro, _req, res, _next) => {
  const status = erro?.type === "entity.too.large" ? 413 : erro instanceof SyntaxError ? 400 : 500;
  res.status(status).json({ erro: status === 413 ? "Os dados locais excedem o limite desta importação. Os originais continuam preservados." : status === 400 ? "JSON inválido." : "Não foi possível concluir a operação do controle compartilhado." });
};
app.use("/excel", express.json({ limit: "6mb" }), atribuirAutor, excelRouter, erroExcel);
app.use("/conhecimento", express.json({ limit: "512kb" }), atribuirAutor, conhecimentoRouter, erroConhecimento);
app.use("/suporte", origemSuporte, express.json({ limit: "4mb" }), atribuirAutor, suporteRouter, erroSuporte);
app.use(express.json(), atribuirAutor);

app.get("/", (_req, res) => {
  res.json({
    mensagem: "API Controle Notass funcionando!",
  });
});

app.use("/clientes", clientesRouter);
app.use("/contabilidades", contabilidadesRouter);
app.use("/painel", painelRouter);
app.use("/pendencias", pendenciasRouter);

app.use(erroAutenticacao);

app.use((_req, res) => {
  res.status(404).json({
    erro: "Rota não encontrada.",
  });
});
