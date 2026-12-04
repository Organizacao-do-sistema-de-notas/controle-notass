-- CreateEnum
CREATE TYPE "ProvedorAcessoRemoto" AS ENUM ('ANYDESK', 'RUSTDESK');

-- CreateEnum
CREATE TYPE "EstadoIdeia" AS ENUM ('IDEIAS', 'EM_VERIFICACAO', 'EM_PROCESSO', 'CONCLUIDO', 'NAO_IMPLEMENTAVEL');

-- CreateTable
CREATE TABLE "AcessoRemoto" (
    "id" SERIAL NOT NULL,
    "clienteId" INTEGER,
    "nome" VARCHAR(200) NOT NULL,
    "cidade" VARCHAR(150),
    "provedor" "ProvedorAcessoRemoto" NOT NULL,
    "idRemoto" VARCHAR(32) NOT NULL,
    "interno" BOOLEAN NOT NULL DEFAULT false,
    "origem" VARCHAR(150),
    "referenciaOrigem" VARCHAR(200),
    "revisao" INTEGER NOT NULL DEFAULT 1,
    "excluidoEm" TIMESTAMP(3),
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizadoEm" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AcessoRemoto_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "IdeiaSistema" (
    "id" SERIAL NOT NULL,
    "titulo" VARCHAR(200) NOT NULL,
    "descricao" TEXT NOT NULL,
    "estado" "EstadoIdeia" NOT NULL DEFAULT 'IDEIAS',
    "ordem" INTEGER NOT NULL DEFAULT 0,
    "revisao" INTEGER NOT NULL DEFAULT 1,
    "autor" VARCHAR(150),
    "excluidoEm" TIMESTAMP(3),
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizadoEm" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "IdeiaSistema_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ConversaAssistente" (
    "id" TEXT NOT NULL,
    "mensagens" JSONB NOT NULL DEFAULT '[]',
    "revisao" INTEGER NOT NULL DEFAULT 0,
    "pendente" TEXT,
    "pendenteDesde" TIMESTAMP(3),
    "arquivadaEm" TIMESTAMP(3),
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizadoEm" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ConversaAssistente_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ConsultaXmlSefaz" (
    "id" SERIAL NOT NULL,
    "cnpj" VARCHAR(14) NOT NULL,
    "chave" VARCHAR(44) NOT NULL,
    "cStat" VARCHAR(3),
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ConsultaXmlSefaz_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "AcessoRemoto_clienteId_excluidoEm_idx" ON "AcessoRemoto"("clienteId", "excluidoEm");

-- CreateIndex
CREATE UNIQUE INDEX "AcessoRemoto_provedor_idRemoto_key" ON "AcessoRemoto"("provedor", "idRemoto");

-- CreateIndex
CREATE UNIQUE INDEX "AcessoRemoto_origem_referenciaOrigem_key" ON "AcessoRemoto"("origem", "referenciaOrigem");

-- CreateIndex
CREATE INDEX "IdeiaSistema_estado_ordem_idx" ON "IdeiaSistema"("estado", "ordem");

-- CreateIndex
CREATE INDEX "ConsultaXmlSefaz_cnpj_criadoEm_idx" ON "ConsultaXmlSefaz"("cnpj", "criadoEm");

-- AddForeignKey
ALTER TABLE "AcessoRemoto" ADD CONSTRAINT "AcessoRemoto_clienteId_fkey" FOREIGN KEY ("clienteId") REFERENCES "Cliente"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
