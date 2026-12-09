import { useLayoutEffect, useRef, useState } from 'react';
import { autenticacaoApi, type UsuarioSessao } from './autenticacao-api';
import { bloquearRolagem } from './bloquear-rolagem';
export function TrocaSenhaInicial({ nome, aoSalvar, aoSair }: { nome: string; aoSalvar: (usuario: UsuarioSessao) => void; aoSair: () => Promise<void> }) {
  const ref = useRef<HTMLDialogElement>(null), [atual, setAtual] = useState(''), [nova, setNova] = useState(''), [confirmacao, setConfirmacao] = useState('');
  const [ocupado, setOcupado] = useState(false), [erro, setErro] = useState('');
  useLayoutEffect(() => { const el = ref.current, liberar = bloquearRolagem(); el?.showModal(); el?.querySelector('input')?.focus(); return () => { el?.close(); liberar(); }; }, []);
  async function salvar() {
    if (ocupado) return; setErro(''); if (nova !== confirmacao) { setErro('As senhas não coincidem. Confira a confirmação.'); return; }
    setOcupado(true);
    try { const r = await autenticacaoApi<{usuario: UsuarioSessao}>('/senha', { senhaAtual: atual, novaSenha: nova }); setAtual(''); setNova(''); setConfirmacao(''); aoSalvar(r.usuario); }
    catch (e) { setErro(e instanceof Error ? e.message : 'Não foi possível alterar a senha.'); } finally { setOcupado(false); }
  }
  return <dialog className="login-troca" ref={ref} aria-labelledby="login-troca-titulo" aria-describedby="login-troca-descricao" onCancel={e => e.preventDefault()}>
    <div className="login-troca-simbolo" aria-hidden="true"><svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><rect x="5" y="10" width="14" height="11" rx="2" /><path d="M8 10V6a4 4 0 0 1 8 0v4 M12 14v3" /></svg></div><h2 id="login-troca-titulo">Agora, uma senha só sua.</h2>
    <p id="login-troca-descricao">Olá, {nome}. Troque a senha provisória para começar a usar o Master Suporte.</p>
    <form onSubmit={e => { e.preventDefault(); void salvar(); }} aria-busy={ocupado}>
      <label>Senha provisória<input type="password" autoComplete="current-password" required maxLength={128} value={atual} onChange={e => setAtual(e.target.value)} disabled={ocupado} /></label>
      <label>Nova senha<input type="password" autoComplete="new-password" required minLength={12} maxLength={128} value={nova} onChange={e => setNova(e.target.value)} disabled={ocupado} aria-describedby="login-troca-regra" /></label>
      <small id="login-troca-regra">Use de 12 a 128 caracteres.</small>
      <label>Confirme a nova senha<input type="password" autoComplete="new-password" required minLength={12} maxLength={128} value={confirmacao} onChange={e => setConfirmacao(e.target.value)} disabled={ocupado} /></label>
      {erro && <p className="login-aviso" role="alert">{erro}</p>}
      <button className="login-entrar" type="submit" disabled={ocupado}>{ocupado ? 'Salvando...' : 'Salvar senha e entrar'}</button>
      <button className="login-sair-troca" type="button" disabled={ocupado} onClick={() => { setOcupado(true); void aoSair().catch(e => { setErro(e instanceof Error ? e.message : 'Não foi possível sair.'); setOcupado(false); }); }}>Sair e fazer isso depois</button>
    </form>
  </dialog>;
}
