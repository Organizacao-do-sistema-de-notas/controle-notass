-- Aditiva: sem contas/senhas padrão e sem atribuir conversas antigas a usuários novos.
CREATE TYPE "PerfilUsuario" AS ENUM ('ADMINISTRADOR', 'SUPORTE', 'CONSULTA');
CREATE TYPE "EstadoAuditoria" AS ENUM ('INICIADO', 'CONCLUIDO', 'RECUSADO', 'FALHA');
CREATE TABLE "Usuario" (
  "id" SERIAL NOT NULL,
  "nome" VARCHAR(150) NOT NULL,
  "email" VARCHAR(254) NOT NULL,
  "senhaHash" VARCHAR(300) NOT NULL,
  "perfil" "PerfilUsuario" NOT NULL DEFAULT 'CONSULTA',
  "ativo" BOOLEAN NOT NULL DEFAULT true,
  "trocaSenhaObrigatoria" BOOLEAN NOT NULL DEFAULT true,
  "revisao" INTEGER NOT NULL DEFAULT 1,
  "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "atualizadoEm" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "Usuario_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "Usuario_email_key" ON "Usuario"("email");
CREATE TABLE "SessaoUsuario" (
  "id" TEXT NOT NULL,
  "revisaoUsuario" INTEGER NOT NULL,
  "tokenHash" VARCHAR(64) NOT NULL,
  "usuarioId" INTEGER NOT NULL,
  "expiraEm" TIMESTAMP(3) NOT NULL,
  "revogadaEm" TIMESTAMP(3),
  "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "SessaoUsuario_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "SessaoUsuario_tokenHash_key" ON "SessaoUsuario"("tokenHash");
CREATE INDEX "SessaoUsuario_usuarioId_revogadaEm_idx" ON "SessaoUsuario"("usuarioId", "revogadaEm");
CREATE INDEX "SessaoUsuario_expiraEm_idx" ON "SessaoUsuario"("expiraEm");
ALTER TABLE "SessaoUsuario" ADD CONSTRAINT "SessaoUsuario_usuarioId_fkey" FOREIGN KEY ("usuarioId") REFERENCES "Usuario"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
CREATE TABLE "LimiteLogin" (
  "id" VARCHAR(64) NOT NULL,
  "tentativas" INTEGER NOT NULL DEFAULT 0,
  "inicioEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "LimiteLogin_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "EventoAuditoria" (
  "id" TEXT NOT NULL,
  "usuarioId" INTEGER,
  "usuarioNome" VARCHAR(150),
  "acao" VARCHAR(80) NOT NULL,
  "recurso" VARCHAR(80) NOT NULL,
  "alvoId" VARCHAR(100),
  "metodo" VARCHAR(10),
  "rota" VARCHAR(150),
  "estado" "EstadoAuditoria" NOT NULL DEFAULT 'INICIADO',
  "httpStatus" INTEGER,
  "detalhes" JSONB NOT NULL DEFAULT '{}',
  "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "concluidoEm" TIMESTAMP(3),
  CONSTRAINT "EventoAuditoria_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "EventoAuditoria_criadoEm_id_idx" ON "EventoAuditoria"("criadoEm", "id");
CREATE INDEX "EventoAuditoria_usuarioId_criadoEm_idx" ON "EventoAuditoria"("usuarioId", "criadoEm");
CREATE INDEX "EventoAuditoria_recurso_alvoId_idx" ON "EventoAuditoria"("recurso", "alvoId");
ALTER TABLE "EventoAuditoria" ADD CONSTRAINT "EventoAuditoria_usuarioId_fkey" FOREIGN KEY ("usuarioId") REFERENCES "Usuario"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "ConversaAssistente" ADD COLUMN "usuarioId" INTEGER;
ALTER TABLE "ConversaAssistente" ADD CONSTRAINT "ConversaAssistente_usuarioId_fkey" FOREIGN KEY ("usuarioId") REFERENCES "Usuario"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
