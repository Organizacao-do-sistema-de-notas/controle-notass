import { useEffect, useId, useLayoutEffect, useRef, type ReactNode } from 'react';
import { bloquearRolagem } from './bloquear-rolagem';

export function SuporteModal({ titulo, ocupado, alterado, aoFechar, children }: {
  titulo: string; ocupado: boolean; alterado: boolean; aoFechar: () => void; children: ReactNode;
}) {
  const dialog = useRef<HTMLDialogElement>(null), id = useId();
  useLayoutEffect(() => {
    const anterior = document.activeElement, liberar = bloquearRolagem(), el = dialog.current;
    el?.showModal(); el?.querySelector<HTMLElement>('input,textarea,select,button')?.focus();
    return () => { el?.close(); liberar(); if (anterior instanceof HTMLElement && anterior.isConnected) anterior.focus(); };
  }, []);
  useEffect(() => {
    if (!ocupado && !alterado) return;
    const proteger = (e: BeforeUnloadEvent) => { e.preventDefault(); e.returnValue = ''; };
    window.addEventListener('beforeunload', proteger); return () => window.removeEventListener('beforeunload', proteger);
  }, [ocupado, alterado]);
  function fechar() { if (!ocupado && (!alterado || window.confirm('Há alterações ainda não salvas. Deseja descartar este rascunho?'))) aoFechar(); }
  return <dialog className="suporte-modal" ref={dialog} aria-labelledby={id} aria-busy={ocupado}
    onCancel={e => { e.preventDefault(); fechar(); }}>
    <header><h2 id={id}>{titulo}</h2><button type="button" className="close-button" disabled={ocupado} aria-label={`Fechar ${titulo.toLowerCase()}`} onClick={fechar}>×</button></header>
    {children}
  </dialog>;
}
