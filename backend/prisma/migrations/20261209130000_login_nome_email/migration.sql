-- Preserva contas/senhas existentes; acrescenta login e torna o e-mail opcional.
ALTER TABLE "Usuario" ADD COLUMN "login" VARCHAR(150);
ALTER TABLE "Usuario" ALTER COLUMN "email" DROP NOT NULL;
CREATE UNIQUE INDEX "Usuario_login_key" ON "Usuario"("login");
ALTER TABLE "Usuario" ADD CONSTRAINT "Usuario_identificador_check" CHECK (
  ("login" IS NOT NULL AND length(btrim("login")) > 0)
  OR ("email" IS NOT NULL AND length(btrim("email")) > 0)
);
