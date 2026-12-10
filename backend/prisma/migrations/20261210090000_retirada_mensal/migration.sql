-- A retirada pertence ao mês; o cadastro e os dados da pendência são preservados.
ALTER TABLE "Pendencia" ADD COLUMN "retiradaEm" TIMESTAMP(3);
ALTER TYPE "TipoHistoricoPendencia" ADD VALUE 'RETIRADA';
ALTER TYPE "TipoHistoricoPendencia" ADD VALUE 'REINCLUSAO';
