// Somente fixtures fictícias no banco guardado dos testes de navegador.
import { Pool } from 'pg';
import { prepararBancoDeTeste, urlDeTeste } from './banco.ts';
const url = urlDeTeste(), pool = new Pool({ connectionString: url.toString() });
const { prisma } = await import('../../src/lib/prisma.ts');
try {
  await prepararBancoDeTeste(pool);
  const nome = 'Administrador visual fictício', login = 'admin.visual', senha = 'Senha-Ficticia-Visual-070';
  const atual = await prisma.usuario.findUnique({ where: { login } });
  if (!atual) {
    if (await prisma.usuario.count() !== 0) throw Error('Use um banco novo de testes para a interface de login.');
    const { primeiroAdministrador } = await import('../../src/autenticacao/servico.ts'); await primeiroAdministrador({ nome, login, senha });
  } else {
    const { conferirSenha } = await import('../../src/autenticacao/senhas.ts');
    if (!atual.ativo || atual.perfil !== 'ADMINISTRADOR' || !await conferirSenha(senha, atual.senhaHash)) throw Error('A fixture de login foi alterada. Use outro banco de testes.');
  }
} finally { await prisma.$disconnect(); await pool.end(); }
