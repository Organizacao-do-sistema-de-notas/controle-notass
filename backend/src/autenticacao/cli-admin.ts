import { createInterface } from 'node:readline/promises';
import { primeiroAdministrador } from './servico.ts';
import { prisma } from '../lib/prisma.ts';
async function senhaOculta(rotulo: string): Promise<string> {
  process.stdout.write(rotulo); process.stdin.setRawMode(true); process.stdin.resume();
  return new Promise((resolve, reject) => {
    let valor = '';
    const finalizar = () => { process.stdin.off('data', receber); process.stdin.setRawMode(false); process.stdin.pause(); process.stdout.write('\n'); };
    const receber = (b: Buffer) => {
      for (const c of b.toString('utf8')) {
        if (c === '\u0003') { finalizar(); reject(new Error('Operação cancelada.')); return; }
        if (c === '\r' || c === '\n') { finalizar(); resolve(valor); return; }
        if (c === '\u007f' || c === '\b') valor = [...valor].slice(0, -1).join(''); else if (c >= ' ' && valor.length < 129) valor += c;
      }
    }; process.stdin.on('data', receber);
  });
}
try {
  if (!process.stdin.isTTY) throw new Error('Abra um terminal interativo. Em Docker, use docker compose exec sem -T.');
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  const nome = await rl.question('Nome do primeiro administrador: '), login = await rl.question('Login ou e-mail (Enter para usar o nome): '); rl.close();
  const senha = await senhaOculta('Senha (12 a 128 caracteres, não será exibida): '), confirmacao = await senhaOculta('Confirme a senha: ');
  if (senha !== confirmacao) throw new Error('As senhas não coincidem.');
  const u = await primeiroAdministrador({ nome, login, senha }); console.log(`Administrador criado: ${u.nome}.`);
} catch (e) { console.error(e instanceof Error && !('code' in e) ? e.message : 'Não foi possível criar o administrador.'); process.exitCode = 1; }
finally { await prisma.$disconnect(); }
