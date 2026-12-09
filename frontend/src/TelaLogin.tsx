import { useEffect, useState, type ReactNode } from 'react';
import { FundoConexoes } from './FundoConexoes';
import { autenticacaoApi, type UsuarioSessao } from './autenticacao-api';
import leao from './assets/leao-empresa.png';
import './login.css';
export function IconeLogin({ tipo }: { tipo: 'pessoa' | 'cadeado' | 'olho' | 'seta' }) {
  const d = { pessoa: 'M20 21v-2a7 7 0 0 0-14 0v2 M17 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0', cadeado: 'M6 10h12v11H6z M9 10V6a3 3 0 0 1 6 0v4 M12 14v3', olho: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12 M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0', seta: 'M4 12h16 M14 6l6 6-6 6' };
  return <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d[tipo]} /></svg>;
}
export function LayoutLogin({ children }: { children: ReactNode }) {
  useEffect(() => { const anterior = document.title; document.title = 'Master Suporte · Entrar'; return () => { document.title = anterior; }; }, []);
  return <main className="login-pagina">
    <section className="login-apresentacao" aria-label="Master Suporte">
      <FundoConexoes />
      <div className="login-assinatura"><span className="login-simbolo"><img src={leao} alt="" /></span><span>Suporte do Suporte</span></div>
      <h1>Quem salva o dia dos<br className="login-quebra" /> clientes, <span>entra por aqui.</span></h1>
      <div className="login-marca"><img className="login-leao" src={leao} alt="Leão, símbolo da empresa" /><div>Master<br /><strong>Suporte</strong></div></div>
    </section>
    <section className="login-entrada" aria-label="Acesso ao sistema">{children}</section>
  </main>;
}
export function TelaLogin({ aoEntrar, aviso = '' }: { aoEntrar: (usuario: UsuarioSessao) => void; aviso?: string }) {
  const [login, setLogin] = useState(''), [senha, setSenha] = useState(''), [manterConectado, setManterConectado] = useState(false);
  const [mostrar, setMostrar] = useState(false), [ajuda, setAjuda] = useState(false), [ocupado, setOcupado] = useState(false), [erro, setErro] = useState('');
  async function entrar() {
    if (ocupado) return; setOcupado(true); setErro('');
    try { const r = await autenticacaoApi<{usuario: UsuarioSessao}>('/login', { login: login.trim(), senha, manterConectado }); setSenha(''); aoEntrar(r.usuario); }
    catch (e) { setErro(e instanceof Error ? e.message : 'Não foi possível entrar. Tente novamente.'); }
    finally { setOcupado(false); }
  }
  return <LayoutLogin><div className="login-formulario">
    <header><h2>Entrar no Suporte do Suporte</h2><p>Identifique-se. Os clientes não serão atendidos sozinhos (ainda).</p></header>
    <form onSubmit={e => { e.preventDefault(); void entrar(); }} aria-busy={ocupado}>
      <label htmlFor="login-identificador">Nome ou e-mail</label>
      <div className="login-campo"><IconeLogin tipo="pessoa" /><input id="login-identificador" name="username" autoComplete="username" autoCapitalize="none" spellCheck={false} maxLength={254} required value={login} onChange={e => setLogin(e.target.value)} placeholder="Quem é a lenda tentando entrar?" disabled={ocupado} /></div>
      <label htmlFor="login-senha">Senha</label>
      <div className="login-campo"><IconeLogin tipo="cadeado" /><input id="login-senha" name="password" type={mostrar ? 'text' : 'password'} autoComplete="current-password" maxLength={128} required value={senha} onChange={e => setSenha(e.target.value)} placeholder="Sua senha, seu passe de entrada" disabled={ocupado} /><button type="button" className="login-olho" aria-label={mostrar ? 'Ocultar senha' : 'Mostrar senha'} aria-pressed={mostrar} onClick={() => setMostrar(v => !v)}><IconeLogin tipo="olho" /></button></div>
      <label className="login-lembrar" title="Mantém o acesso neste navegador por até 12 horas."><input type="checkbox" checked={manterConectado} disabled={ocupado} onChange={e => setManterConectado(e.target.checked)} />Manter-me conectado</label>
      {(erro || aviso) && <p className="login-aviso" role={erro ? 'alert' : 'status'}>{erro || aviso}</p>}
      <button className="login-entrar" disabled={ocupado} type="submit"><span>{ocupado ? 'Entrando...' : 'ENTRAR'}</span>{!ocupado && <IconeLogin tipo="seta" />}</button>
    </form>
    <footer><span>Esqueceu a senha?</span> <button type="button" className="login-ajuda" aria-expanded={ajuda} aria-controls="login-ajuda-senha" onClick={() => setAjuda(v => !v)}>A gente dá um jeito.</button>
      <p id="login-ajuda-senha" role="status" hidden={!ajuda}>Peça ao administrador para redefinir sua senha. Você receberá uma senha provisória e poderá escolher outra ao entrar.</p>
    </footer>
  </div></LayoutLogin>;
}
