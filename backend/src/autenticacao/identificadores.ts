import { emailValido, exigir, texto } from './base.ts';

export function loginValido(valor: unknown): string {
  const login = texto(valor, 'Nome de login', 150).normalize('NFC').toLocaleLowerCase('pt-BR').replace(/ +/g, ' ');
  exigir(/^[\p{L}\p{N}][\p{L}\p{M}\p{N} ._-]*$/u.test(login), 'Use letras, números, espaços, ponto, hífen ou sublinhado no nome de login.');
  return login;
}
const opcional = (v: unknown) => v === undefined || v === null || (typeof v === 'string' && !v.trim());
export function identificadoresDaConta(c: Record<string, unknown>) {
  let email = opcional(c.email) ? null : emailValido(c.email);
  let login: string | null = null;
  if (!opcional(c.login)) {
    const valor = texto(c.login, 'Login ou e-mail', 254);
    if (valor.includes('@')) {
      const e = emailValido(valor); exigir(!email || email === e, 'Os e-mails informados são diferentes.'); email = e;
    } else login = loginValido(valor);
  }
  return { login, email };
}
export function identificadoresCadastro(c: Record<string, unknown>, nome: string) {
  const ids = identificadoresDaConta(c);
  // Cadastro só com nome: esse nome passa a ser o login, sem exigir e-mail.
  if (!ids.login && !ids.email) {
    if (nome.includes('@')) ids.email = emailValido(nome); else ids.login = loginValido(nome);
  }
  return ids;
}
export function identificadorEntrada(c: Record<string, unknown>) {
  exigir((c.login === undefined) !== (c.email === undefined), 'Informe somente um login ou e-mail.');
  const valor = texto(c.login ?? c.email, 'Login ou e-mail', 254);
  if (c.email !== undefined || valor.includes('@')) {
    const email = emailValido(valor); return { chave: email, where: { email } };
  }
  const login = loginValido(valor); return { chave: login, where: { login } };
}
