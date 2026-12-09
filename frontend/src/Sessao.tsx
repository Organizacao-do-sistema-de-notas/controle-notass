import { createContext, Fragment, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { autenticacaoApi, ErroAutenticacaoApi, type ConfigAutenticacao, type UsuarioSessao } from './autenticacao-api';
import { eventoSessaoEncerrada, renovarGeracaoSessao } from './requisicao-sessao';
import { LayoutLogin, TelaLogin } from './TelaLogin';
import { TrocaSenhaInicial } from './TrocaSenhaInicial';
const Contexto = createContext<{ usuario: UsuarioSessao | null; sair: () => Promise<void> }>({ usuario: null, sair: async () => {} });
export const useSessao = () => useContext(Contexto);
export function Sessao({ children }: { children: ReactNode }) {
  const [config, setConfig] = useState<ConfigAutenticacao | null>(null), [usuario, setUsuario] = useState<UsuarioSessao | null>(null);
  const [carregando, setCarregando] = useState(true), [erro, setErro] = useState(''), [aviso, setAviso] = useState('');
  const [forcarLogin, setForcarLogin] = useState(() => window.location.pathname.replace(/\/$/, '') === '/login');
  const [tentativa, setTentativa] = useState(0), operacao = useRef(0);
  function atualizarUsuario(u: UsuarioSessao) {
    renovarGeracaoSessao(); try { localStorage.setItem('controle-notas-autor', u.nome); } catch { /* A identidade continua vindo da sessão. */ }
    setUsuario(u); setAviso(''); setForcarLogin(false);
    if (!u.trocaSenhaObrigatoria && window.location.pathname.replace(/\/$/, '') === '/login') window.history.replaceState(null, '', '/');
  }
  useEffect(() => {
    const controller = new AbortController(), numero = ++operacao.current; setCarregando(true); setErro('');
    void (async () => {
      try {
        const c = await autenticacaoApi<ConfigAutenticacao>('/config', undefined, controller.signal);
        let u: UsuarioSessao | null = null;
        try { u = (await autenticacaoApi<{usuario: UsuarioSessao}>('/me', undefined, controller.signal)).usuario; }
        catch (e) { if (!(e instanceof ErroAutenticacaoApi && e.status === 401)) throw e; }
        if (controller.signal.aborted || numero !== operacao.current) return;
        setConfig(c); if (u) atualizarUsuario(u); else setUsuario(null);
      } catch (e) { if (!controller.signal.aborted) setErro(e instanceof Error ? e.message : 'Não foi possível verificar o acesso.'); }
      finally { if (!controller.signal.aborted && numero === operacao.current) setCarregando(false); }
    })(); return () => { controller.abort(); };
  }, [tentativa]);
  useEffect(() => {
    function expirar() { renovarGeracaoSessao(); setUsuario(null); setForcarLogin(true); setAviso('Sua sessão terminou. Entre novamente para continuar.'); }
    window.addEventListener(eventoSessaoEncerrada, expirar); return () => window.removeEventListener(eventoSessaoEncerrada, expirar);
  }, []);
  async function sair() {
    await autenticacaoApi('/logout', {}); renovarGeracaoSessao(); setUsuario(null); setForcarLogin(true); setAviso('');
    window.history.replaceState(null, '', '/login');
  }
  if (carregando || erro) return <LayoutLogin><div className="login-verificando" role={erro ? 'alert' : 'status'}><h2>{erro ? 'Não foi possível abrir o acesso.' : 'Só um instante...'}</h2><p>{erro || 'Preparando o seu espaço de suporte.'}</p>{erro && <button type="button" className="login-entrar" onClick={() => setTentativa(v => v + 1)}>Tentar novamente</button>}</div></LayoutLogin>;
  if (!usuario && (config?.obrigatoria || forcarLogin)) return <TelaLogin aoEntrar={atualizarUsuario} aviso={aviso} />;
  if (usuario?.trocaSenhaObrigatoria) return <LayoutLogin><div className="login-verificando"><h2>Bem-vindo, {usuario.nome}.</h2><p>Falta só escolher sua senha.</p></div><TrocaSenhaInicial nome={usuario.nome} aoSalvar={atualizarUsuario} aoSair={sair} /></LayoutLogin>;
  return <Contexto.Provider value={{ usuario, sair }}><Fragment key={usuario?.id ?? 'legado'}>{children}</Fragment></Contexto.Provider>;
}
