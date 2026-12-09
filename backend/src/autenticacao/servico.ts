import { randomBytes } from 'node:crypto';
import type { Prisma, Usuario } from '../../generated/prisma/client.ts';
import { prisma } from '../lib/prisma.ts';
import { conferirSenha, gerarHash, resumir, validarSenha } from './senhas.ts';
import { exigir, inteiro, objeto, perfis, permissoesDo, texto, usuarioAtual, type Identidade } from './base.ts';
import { identificadorEntrada, identificadoresCadastro, identificadoresDaConta } from './identificadores.ts';
import { registrarSeguranca } from './auditoria.ts';
export const camposPublicos = { id: true, nome: true, login: true, email: true, perfil: true, ativo: true, trocaSenhaObrigatoria: true, revisao: true, criadoEm: true, atualizadoEm: true } as const;
type Publico = Pick<Usuario, keyof typeof camposPublicos>;
export const usuarioPublico = (u: Publico) => ({ ...(Object.fromEntries(Object.keys(camposPublicos).map(k => [k, u[k as keyof Publico]])) as Publico), permissoes: permissoesDo(u.perfil) });
const lockUsuarios = (tx: Prisma.TransactionClient) => tx.$executeRaw`SELECT pg_advisory_xact_lock(704901)`;
async function conferirAdministrador(tx: Prisma.TransactionClient) {
  const identidade = usuarioAtual(); exigir(identidade, 'Faça login para continuar.', 401);
  const s = await tx.sessaoUsuario.findUnique({ where: { id: identidade.sessaoId }, include: { usuario: true } });
  exigir(s && !s.revogadaEm && s.expiraEm.getTime() > Date.now() && s.usuario.ativo && s.revisaoUsuario === s.usuario.revisao && s.usuario.perfil === 'ADMINISTRADOR' && !s.usuario.trocaSenhaObrigatoria, 'A conta administradora foi alterada. Faça login novamente.', 403);
}
async function novaSessao(tx: Prisma.TransactionClient, usuarioId: number, revisaoUsuario: number, persistente = false) {
  const token = randomBytes(32).toString('base64url'), expiraEm = new Date(Date.now() + 12 * 3600000);
  await tx.sessaoUsuario.create({ data: { usuarioId, revisaoUsuario, persistente, tokenHash: resumir(token), expiraEm } }); return { token, expiraEm, persistente };
}
export async function identificarSessao(token: string | null): Promise<Identidade | null> {
  if (!token || !/^[A-Za-z0-9_-]{43}$/.test(token)) return null;
  const s = await prisma.sessaoUsuario.findUnique({ where: { tokenHash: resumir(token) }, include: { usuario: { select: camposPublicos } } });
  if (!s || s.revogadaEm || s.expiraEm.getTime() <= Date.now() || !s.usuario.ativo || s.revisaoUsuario !== s.usuario.revisao) return null;
  const { id, nome, login, email, perfil, trocaSenhaObrigatoria } = s.usuario; return { id, nome, login, email, perfil, trocaSenhaObrigatoria, sessaoId: s.id };
}
export async function primeiroAdministrador(entrada: unknown) {
  const c = objeto(entrada, ['nome', 'login', 'email', 'senha']), nome = texto(c.nome, 'Nome', 150), ids = identificadoresCadastro(c, nome), senhaHash = await gerarHash(validarSenha(c.senha));
  return prisma.$transaction(async tx => {
    await lockUsuarios(tx); exigir(await tx.usuario.count() === 0, 'A instalação já possui usuários. Use uma conta administradora existente.', 409);
    const u = await tx.usuario.create({ data: { nome, ...ids, senhaHash, perfil: 'ADMINISTRADOR', trocaSenhaObrigatoria: false } });
    await registrarSeguranca(tx, 'PRIMEIRO_ADMINISTRADOR_CRIADO', u.id, { origem: 'TERMINAL_LOCAL' }); return usuarioPublico(u);
  });
}
export async function entrar(entrada: unknown, ip: string) {
  const c = objeto(entrada, ['login', 'email', 'senha', 'manterConectado']), identificador = identificadorEntrada(c);
  exigir(c.manterConectado === undefined || typeof c.manterConectado === 'boolean', 'Manter conectado deve ser true ou false.');
  exigir(typeof c.senha === 'string' && c.senha.length > 0 && c.senha.length <= 128, 'Login ou senha inválidos.', 401);
  const encontrada = await prisma.usuario.findUnique({ where: identificador.where, select: { id: true } });
  // Nome e e-mail da mesma conta compartilham o limite de falhas.
  const conta = resumir(encontrada ? 'usuario:' + encontrada.id : 'conta:' + identificador.chave), origem = resumir('origem:' + ip);
  const r = await prisma.$transaction(async tx => {
    // Locks em ordem fixa evitam ultrapassar os limites com logins concorrentes.
    for (const id of [conta, origem].sort()) await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${id}, 0))`;
    const agora = new Date(), corte = Date.now() - 15 * 60000;
    const carregar = async (id: string) => {
      let b = await tx.limiteLogin.findUnique({ where: { id } });
      if (!b || b.inicioEm.getTime() < corte) b = await tx.limiteLogin.upsert({ where: { id }, create: { id }, update: { tentativas: 0, inicioEm: agora } }); return b;
    };
    const b = await carregar(origem);
    if (b.tentativas >= 30) {
      await registrarSeguranca(tx, 'LOGIN_LIMITADO', null, {}, null); return { status: 429, erro: 'Muitas tentativas. Aguarde até 15 minutos antes de tentar novamente.' };
    }
    const a = await carregar(conta);
    if (a.tentativas >= 5) {
      await registrarSeguranca(tx, 'LOGIN_LIMITADO', null, {}, null); return { status: 429, erro: 'Muitas tentativas. Aguarde até 15 minutos antes de tentar novamente.' };
    }
    await tx.limiteLogin.update({ where: { id: origem }, data: { tentativas: { increment: 1 } } });
    const u = await tx.usuario.findUnique({ where: identificador.where });
    const correta = await conferirSenha(c.senha, u?.senhaHash);
    if (!u || !correta || !u.ativo || (encontrada && u.id !== encontrada.id)) {
      await tx.limiteLogin.update({ where: { id: conta }, data: { tentativas: { increment: 1 } } });
      await registrarSeguranca(tx, 'LOGIN_RECUSADO', null, {}, null); return { status: 401, erro: 'Login ou senha inválidos.' };
    }
    await tx.limiteLogin.delete({ where: { id: conta } });
    const sessao = await novaSessao(tx, u.id, u.revisao, c.manterConectado === true);
    await registrarSeguranca(tx, 'LOGIN_REALIZADO', u.id, {}, { ...u, sessaoId: '' });
    return { usuario: usuarioPublico(u), ...sessao };
  }, { timeout: 15000 });
  if ('erro' in r) exigir(false, r.erro!, r.status); return r;
}
export async function sair() {
  const u = usuarioAtual(); if (!u) return;
  await prisma.$transaction(async tx => { await tx.sessaoUsuario.updateMany({ where: { id: u.sessaoId, revogadaEm: null }, data: { revogadaEm: new Date() } }); await registrarSeguranca(tx, 'LOGOUT_REALIZADO', u.id); });
}
export async function minhaConta() {
  const u = usuarioAtual(); exigir(u, 'Faça login para continuar.', 401);
  return usuarioPublico(await prisma.usuario.findUniqueOrThrow({ where: { id: u.id }, select: camposPublicos }));
}
export async function trocarSenha(entrada: unknown) {
  const identidade = usuarioAtual(); exigir(identidade, 'Faça login para continuar.', 401);
  const c = objeto(entrada, ['senhaAtual', 'novaSenha']), novaSenha = validarSenha(c.novaSenha), atual = await prisma.usuario.findUniqueOrThrow({ where: { id: identidade.id } });
  exigir(await conferirSenha(c.senhaAtual, atual.senhaHash), 'Senha atual inválida.', 401);
  exigir(c.senhaAtual !== novaSenha, 'Escolha uma senha diferente da atual.'); const senhaHash = await gerarHash(novaSenha);
  return prisma.$transaction(async tx => {
    const n = await tx.usuario.updateMany({ where: { id: atual.id, senhaHash: atual.senhaHash, ativo: true }, data: { senhaHash, trocaSenhaObrigatoria: false, revisao: { increment: 1 } } }); exigir(n.count === 1, 'A conta foi alterada. Faça login novamente.', 409);
    await tx.sessaoUsuario.updateMany({ where: { usuarioId: atual.id, revogadaEm: null }, data: { revogadaEm: new Date() } });
    const atualizada = await tx.usuario.findUniqueOrThrow({ where: { id: atual.id } });
    const anterior = await tx.sessaoUsuario.findUnique({ where: { id: identidade.sessaoId }, select: { persistente: true } });
    const sessao = await novaSessao(tx, atual.id, atualizada.revisao, anterior?.persistente ?? false); await registrarSeguranca(tx, 'SENHA_ALTERADA', atual.id);
    return { usuario: usuarioPublico(atualizada), ...sessao };
  });
}
export async function listarUsuarios() { return (await prisma.usuario.findMany({ select: camposPublicos, orderBy: [{ nome: 'asc' }, { id: 'asc' }] })).map(usuarioPublico); }
export async function criarUsuario(entrada: unknown) {
  const c = objeto(entrada, ['nome', 'login', 'email', 'senha', 'perfil']), nome = texto(c.nome, 'Nome', 150), ids = identificadoresCadastro(c, nome);
  exigir(perfis.includes(c.perfil as Usuario['perfil']), 'Perfil inválido.'); const senhaHash = await gerarHash(validarSenha(c.senha));
  return prisma.$transaction(async tx => {
    await lockUsuarios(tx); await conferirAdministrador(tx); const u = await tx.usuario.create({ data: { nome, ...ids, senhaHash, perfil: c.perfil as Usuario['perfil'], trocaSenhaObrigatoria: true } });
    await registrarSeguranca(tx, 'USUARIO_CRIADO', u.id, { perfil: u.perfil }); return usuarioPublico(u);
  });
}
export async function alterarUsuario(id: number, entrada: unknown) {
  const c = objeto(entrada, ['nome', 'login', 'email', 'perfil', 'ativo', 'revisaoAnterior']), revisao = inteiro(c.revisaoAnterior, 'Revisão');
  const dados: Partial<Pick<Usuario, 'nome' | 'login' | 'email' | 'perfil' | 'ativo'>> = {};
  if (c.nome !== undefined) dados.nome = texto(c.nome, 'Nome', 150);
  const ids = identificadoresDaConta(c);
  if (c.login !== undefined) dados.login = ids.login;
  if (c.email !== undefined || (typeof c.login === 'string' && c.login.includes('@'))) dados.email = ids.email;
  if (c.perfil !== undefined) { exigir(perfis.includes(c.perfil as Usuario['perfil']), 'Perfil inválido.'); dados.perfil = c.perfil as Usuario['perfil']; }
  if (c.ativo !== undefined) { exigir(typeof c.ativo === 'boolean', 'Ativo deve ser true ou false.'); dados.ativo = c.ativo; }
  exigir(Object.keys(dados).length, 'Informe ao menos um campo para alterar.');
  return prisma.$transaction(async tx => {
    await lockUsuarios(tx); await conferirAdministrador(tx); const atual = await tx.usuario.findUnique({ where: { id } }); exigir(atual, 'Usuário não encontrado.', 404); exigir(atual.revisao === revisao, 'A conta foi alterada. Atualize antes de salvar.', 409);
    exigir((dados.login === undefined ? atual.login : dados.login) || (dados.email === undefined ? atual.email : dados.email), 'Mantenha ao menos um nome de login ou e-mail.');
    if (atual.ativo && atual.perfil === 'ADMINISTRADOR' && (dados.ativo === false || (dados.perfil && dados.perfil !== 'ADMINISTRADOR'))) exigir(await tx.usuario.count({ where: { ativo: true, perfil: 'ADMINISTRADOR' } }) > 1, 'Não é possível remover o último administrador ativo.', 409);
    const u = await tx.usuario.update({ where: { id }, data: { ...dados, revisao: { increment: 1 } } });
    await tx.sessaoUsuario.updateMany({ where: { usuarioId: id, revogadaEm: null }, data: { revogadaEm: new Date() } });
    await registrarSeguranca(tx, 'USUARIO_ALTERADO', id, { campos: Object.keys(dados), perfilAnterior: atual.perfil, perfilNovo: u.perfil, ativoAnterior: atual.ativo, ativoNovo: u.ativo }); return usuarioPublico(u);
  });
}
export async function redefinirSenha(id: number, entrada: unknown) {
  const c = objeto(entrada, ['senha', 'revisaoAnterior']), revisao = inteiro(c.revisaoAnterior, 'Revisão'), senhaHash = await gerarHash(validarSenha(c.senha));
  return prisma.$transaction(async tx => {
    await lockUsuarios(tx); await conferirAdministrador(tx); const u = await tx.usuario.findUnique({ where: { id } }); exigir(u, 'Usuário não encontrado.', 404); exigir(u.revisao === revisao, 'A conta foi alterada. Atualize antes de salvar.', 409);
    await tx.usuario.update({ where: { id }, data: { senhaHash, trocaSenhaObrigatoria: true, revisao: { increment: 1 } } });
    await tx.sessaoUsuario.updateMany({ where: { usuarioId: id, revogadaEm: null }, data: { revogadaEm: new Date() } });
    await registrarSeguranca(tx, 'SENHA_REDEFINIDA_POR_ADMINISTRADOR', id); return { redefinida: true };
  });
}
