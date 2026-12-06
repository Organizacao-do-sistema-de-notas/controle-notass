import { useEffect, useRef, useState } from 'react';
import { sistemasAnotacao } from './sistemas-anotacao';
import { listarClientes } from './api';
import type { Cliente } from './types';
import { ConfirmarExclusao } from './ConfirmarExclusao';
import { ErroSuporteApi, erroDa, suporteApi, type ConfigIA, type LeituraAnotacaoIA, type ContextoIA, type ConversaIA, type ProvedorIA } from './suporte-api';

const nomesTelas: Record<string, string> = { painel: 'Painel', excel: 'Excel', anotacoes: 'Anotações', acessos: 'Acessos remotos', xml: 'Download XML', ideias: 'Ideias' };
export function AssistenteIA({ aberto, contexto, aoFechar, leitura }: { leitura: LeituraAnotacaoIA; aberto: boolean; contexto: ContextoIA; aoFechar: () => void }) {
  const [config, setConfig] = useState<ConfigIA | null>(null), [conversa, setConversa] = useState<ConversaIA | null>(null);
  const [provedor, setProvedor] = useState<ProvedorIA>(() => {
    const v = localStorage.getItem('controle-notas-ia-provedor'); return v === 'GEMINI' || v === 'CLAUDE' ? v : 'OPENAI';
  });
  const [pergunta, setPergunta] = useState(''), [erro, setErro] = useState(''), [ocupado, setOcupado] = useState(false), [limpar, setLimpar] = useState(false);
  const [sistema, setSistema] = useState(''), [versao, setVersao] = useState(''), [clienteId, setClienteId] = useState('');
  const [clientes, setClientes] = useState<Cliente[]>([]), [contextoAberto, setContextoAberto] = useState(false);
  const [atualizandoConfig, setAtualizandoConfig] = useState(false), [erroConfig, setErroConfig] = useState('');
  const carregado = useRef(false), enviando = useRef(false), buscandoConfig = useRef(false), fim = useRef<HTMLDivElement>(null);
  const pedido = useRef<{ id: string; texto: string; contexto: ContextoIA; provedor: ProvedorIA } | null>(null);
  async function atualizarConfiguracao() {
    if (buscandoConfig.current) return;
    buscandoConfig.current = true; setAtualizandoConfig(true); setErroConfig('');
    try { setConfig(await suporteApi<ConfigIA>('/assistente/config')); }
    catch (e) { setErroConfig(erroDa(e)); }
    finally { buscandoConfig.current = false; setAtualizandoConfig(false); }
  }
  useEffect(() => {
    if (!aberto) return;
    void atualizarConfiguracao();
    if (carregado.current) return;
    carregado.current = true;
    const id = localStorage.getItem('controle-notas-ia-conversa');
    if (id) void suporteApi<ConversaIA>(`/assistente/conversas/${encodeURIComponent(id)}`).then(setConversa).catch(e => {
      if (e instanceof ErroSuporteApi && e.status === 404) localStorage.removeItem('controle-notas-ia-conversa'); else setErro(erroDa(e));
    });
  }, [aberto]);
  useEffect(() => {
    if (!conversa?.pendente) return;
    const id = conversa.id;
    const timer = window.setInterval(() => { void suporteApi<ConversaIA>(`/assistente/conversas/${id}`).then(setConversa).catch(() => {}); }, 2000);
    return () => window.clearInterval(timer);
  }, [conversa?.id, conversa?.pendente]);
  useEffect(() => { if (aberto) fim.current?.scrollIntoView({ block: 'nearest' }); }, [conversa?.mensagens.length, ocupado, aberto]);
  useEffect(() => { if (contextoAberto && !clientes.length) void listarClientes().then(setClientes).catch(e => setErro(erroDa(e))); }, [contextoAberto, clientes.length]);
  const configuracaoAtual = config?.provedores.find(p => p.id === provedor);
  const conectado = configuracaoAtual?.configurado;
  async function enviar() {
    if (leitura.carregando || enviando.current || conversa?.pendente || !pergunta.trim() || !conectado || atualizandoConfig) return;
    enviando.current = true; setOcupado(true); setErro('');
    try {
      let atual = conversa;
      if (!atual) { atual = await suporteApi<ConversaIA>('/assistente/conversas', 'POST', {}); setConversa(atual); localStorage.setItem('controle-notas-ia-conversa', atual.id); }
      const contextoEnvio = { ...contexto, ...(sistema.trim() ? { sistema: sistema.trim() } : {}), ...(versao.trim() ? { versaoSistema: versao.trim() } : {}), ...(clienteId ? { clienteId: Number(clienteId) } : {}) };
      const texto = pergunta.trim();
      if (!pedido.current || pedido.current.texto !== texto || pedido.current.provedor !== provedor || JSON.stringify(pedido.current.contexto) !== JSON.stringify(contextoEnvio)) pedido.current = { id: crypto.randomUUID(), texto, contexto: contextoEnvio, provedor };
      const solicitado = pedido.current;
      const nova = await suporteApi<ConversaIA>(`/assistente/conversas/${atual.id}/mensagens`, 'POST', { pedido: solicitado.id, texto, contexto: contextoEnvio, provedor });
      setConversa(nova); setPergunta(''); pedido.current = null;
    } catch (e) { setErro(erroDa(e)); } finally { enviando.current = false; setOcupado(false); }
  }
  return <aside hidden={!aberto} className="assistente-painel" aria-label="Assistente IA">
    <header><div><strong>Assistente IA</strong><span>{contexto.area === 'controle' ? 'Controle' : 'Suporte'} / {nomesTelas[contexto.tela] || contexto.tela}</span></div>
      <div><button type="button" className="assistente-icone" aria-label="Excluir conversa" title="Excluir conversa" disabled={!conversa || ocupado || Boolean(conversa.pendente)} onClick={() => setLimpar(true)}>↺</button>
        <button type="button" className="assistente-icone" aria-label="Fechar assistente IA" title="Fechar" onClick={aoFechar}>×</button></div></header>
    <label className="assistente-provedor">Provedor<select value={provedor} disabled={ocupado || Boolean(conversa?.pendente)} onChange={e => { setProvedor(e.target.value as ProvedorIA); localStorage.setItem('controle-notas-ia-provedor', e.target.value); }}>
      {(['OPENAI', 'GEMINI', 'CLAUDE'] as const).map(p => <option key={p} value={p}>{p === 'OPENAI' ? 'OpenAI — principal' : p === 'GEMINI' ? 'Gemini' : 'Claude'}{config && !config.provedores.find(c => c.id === p)?.configurado ? ' · não configurado' : ''}</option>)}
    </select></label>
    <div className="assistente-configuracao"><small>Modelo: <span>{configuracaoAtual?.modelo || 'Carregando...'}</span></small><button type="button" className="assistente-icone" aria-label="Atualizar configuração da IA" title="Atualizar modelo do servidor" disabled={atualizandoConfig} onClick={() => void atualizarConfiguracao()}>↻</button></div>
    {erroConfig && <p role="alert" className="alert error assistente-erro-config">{erroConfig}</p>}
    {leitura.carregando ? <p className="assistente-anotacao" role="status">Carregando a anotação para a próxima pergunta...</p> : leitura.anotacao && <p className="assistente-anotacao" aria-label="Anotação consultada pela IA">Anotação aberta: <strong>{leitura.anotacao.titulo}</strong> · revisão {leitura.anotacao.revisao}{leitura.anotacao.estado === 'RASCUNHO' ? ' · Rascunho' : ' · Revisada'}</p>}
    <label className="assistente-provedor">Sistema das anotações<select value={sistema} onChange={e => setSistema(e.target.value)} disabled={ocupado || Boolean(conversa?.pendente)}><option value="">{leitura.anotacao ? 'Da anotação aberta' : 'Todos os sistemas (busca automática)'}</option>{sistemasAnotacao.map(s => <option key={s} value={s}>{s}</option>)}</select></label>
    <div className="assistente-conversa" aria-live="polite" aria-relevant="additions text">
      {!conversa?.mensagens.length && <div className="assistente-apresentacao"><h2>Ajuda enquanto você trabalha</h2><p>Descreva o problema: busco orientações nas anotações cadastradas. O sistema é um filtro opcional. A conversa acompanha você ao trocar de tela.</p></div>}
      {config && !conectado && <p className="assistente-config-aviso">Este provedor ainda não foi conectado. Configure sua chave no servidor para começar a conversar.</p>}
      {conversa?.mensagens.map(m => <article key={m.id} className={`assistente-mensagem mensagem-${m.papel}`}>
        <small>{m.papel === 'usuario' ? 'Você' : m.papel === 'erro' ? 'Solicitação não concluída' : m.provedor === 'OPENAI' ? 'OpenAI' : m.provedor === 'GEMINI' ? 'Gemini' : 'Claude'}</small>
        {m.fontes?.length && m.fontes.every(f => f.estado === 'RASCUNHO') ? <p className="assistente-sugestao">Sugestão a verificar: fonte ainda não revisada.</p> : null}
        <p>{m.texto}</p>
        {m.fontes && m.fontes.length > 0 && <div className="assistente-fontes"><strong>Fontes consultadas</strong>{m.fontes.map(f => <span key={f.id}>#{f.id} · {f.titulo} · revisão {f.revisao}{f.sistema !== undefined ? ` · ${f.sistema || 'Sistema não informado'}` : ''}{f.estado === 'RASCUNHO' ? ' · Rascunho — sugestão a verificar' : f.estado === 'REVISADO' ? ' · Revisada' : ''}{f.selecionada ? ' · Anotação aberta' : ''}</span>)}</div>}
      </article>)}
      {(ocupado || conversa?.pendente) && <p role="status">Aguardando resposta...</p>}
      {erro && <p role="alert" className="alert error">{erro}</p>}<div ref={fim} />
    </div>
    <details className="assistente-contexto" onToggle={e => setContextoAberto(e.currentTarget.open)}><summary>Contexto técnico (opcional)</summary>
      <label>Versão<input maxLength={100} value={versao} onChange={e => setVersao(e.target.value)} placeholder="Versão aplicável" /></label>
      <label>Cliente<select value={clienteId} onChange={e => setClienteId(e.target.value)}><option value="">Orientações gerais</option>{clientes.map(c => <option key={c.id} value={c.id}>#{c.id} — {c.nome}</option>)}</select></label>
    </details>
    <form className="assistente-compositor" onSubmit={e => { e.preventDefault(); void enviar(); }}>
      <label className="visualmente-oculto" htmlFor="pergunta-assistente">Pergunta ao assistente</label>
      <textarea id="pergunta-assistente" rows={3} maxLength={6000} value={pergunta} disabled={ocupado || Boolean(conversa?.pendente)} onChange={e => setPergunta(e.target.value)} placeholder="Como posso ajudar nesta tela?" />
      <button type="submit" className="button primary" disabled={leitura.carregando || ocupado || Boolean(conversa?.pendente) || !pergunta.trim() || !conectado || atualizandoConfig}>Enviar pergunta ↑</button>
    </form>
    {limpar && conversa && <ConfirmarExclusao descricao="Excluir esta conversa da sua lista e começar outra? O histórico permanece preservado no sistema." aoCancelar={() => setLimpar(false)} aoConfirmar={async () => {
      await suporteApi(`/assistente/conversas/${conversa.id}`, 'DELETE', {}); setConversa(null); setLimpar(false); setErro(''); pedido.current = null; localStorage.removeItem('controle-notas-ia-conversa');
    }} />}
  </aside>;
}
