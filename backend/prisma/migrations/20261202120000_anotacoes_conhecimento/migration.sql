-- CreateEnum
CREATE TYPE "TipoAnotacao" AS ENUM ('ANOTACAO', 'PROCEDIMENTO', 'ERRO_SOLUCAO', 'INSTALACAO', 'DUVIDA');

-- CreateEnum
CREATE TYPE "EstadoAnotacao" AS ENUM ('RASCUNHO', 'REVISADO');

-- CreateEnum
CREATE TYPE "AcaoRevisaoAnotacao" AS ENUM ('CRIACAO', 'EDICAO', 'ARQUIVAMENTO');

-- CreateTable
CREATE TABLE "AnotacaoConhecimento" (
    "id" SERIAL NOT NULL,
    "clienteId" INTEGER,
    "tipo" "TipoAnotacao" NOT NULL DEFAULT 'ANOTACAO',
    "titulo" VARCHAR(200) NOT NULL,
    "descricao" TEXT NOT NULL,
    "etapas" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "erro" TEXT,
    "solucao" TEXT,
    "sistema" VARCHAR(100),
    "versaoSistema" VARCHAR(100),
    "independenteVersao" BOOLEAN NOT NULL DEFAULT false,
    "estado" "EstadoAnotacao" NOT NULL DEFAULT 'RASCUNHO',
    "origem" VARCHAR(150),
    "referenciaOrigem" VARCHAR(200),
    "textoBusca" TEXT NOT NULL,
    "revisao" INTEGER NOT NULL DEFAULT 1,
    "arquivadaEm" TIMESTAMP(3),
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizadoEm" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AnotacaoConhecimento_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RevisaoAnotacaoConhecimento" (
    "id" SERIAL NOT NULL,
    "anotacaoId" INTEGER NOT NULL,
    "numero" INTEGER NOT NULL,
    "acao" "AcaoRevisaoAnotacao" NOT NULL,
    "autor" VARCHAR(150) NOT NULL,
    "conteudo" JSONB NOT NULL,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "RevisaoAnotacaoConhecimento_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "AnotacaoConhecimento_clienteId_estado_arquivadaEm_idx" ON "AnotacaoConhecimento"("clienteId", "estado", "arquivadaEm");

-- CreateIndex
CREATE INDEX "AnotacaoConhecimento_sistema_versaoSistema_idx" ON "AnotacaoConhecimento"("sistema", "versaoSistema");

-- CreateIndex
CREATE UNIQUE INDEX "AnotacaoConhecimento_origem_referenciaOrigem_key" ON "AnotacaoConhecimento"("origem", "referenciaOrigem");

-- CreateIndex
CREATE UNIQUE INDEX "RevisaoAnotacaoConhecimento_anotacaoId_numero_key" ON "RevisaoAnotacaoConhecimento"("anotacaoId", "numero");

-- AddForeignKey
ALTER TABLE "AnotacaoConhecimento" ADD CONSTRAINT "AnotacaoConhecimento_clienteId_fkey" FOREIGN KEY ("clienteId") REFERENCES "Cliente"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RevisaoAnotacaoConhecimento" ADD CONSTRAINT "RevisaoAnotacaoConhecimento_anotacaoId_fkey" FOREIGN KEY ("anotacaoId") REFERENCES "AnotacaoConhecimento"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
