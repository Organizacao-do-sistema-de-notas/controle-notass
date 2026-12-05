import { useCallback, useEffect, useRef, useState } from "react";
import { listarAnotacoes, obterAnotacao, requisicaoConhecimento, tiposAnotacao, type Anotacao, type CatalogoAnotacoes, type ResumoAnotacao } from "./conhecimento-api";
import { EditorAnotacao } from './EditorAnotacao';
import { HistoricoAnotacao } from './HistoricoAnotacao';
import { ImportarTextosAnotacoes } from './ImportarTextosAnotacoes';
import { ConfirmarExclusao } from './ConfirmarExclusao';
import type { LeituraAnotacaoIA } from "./suporte-api";
import "./suporte.css";
import { textoAnotacao } from "./texto-anotacao";

function Situacao({ nota }: { nota: ResumoAnotacao }) {
  return <span className={`suporte-situacao ${nota.estado === "REVISADO" ? "revisada" : "rascunho"}`}>{nota.estado === "REVISADO" ? "Revisada" : "Rascunho"}</span>;
}
function DetalheAnotacao({ id, atualizacao, aoEditar, aoHistorico, aoCarregar }: { id: number; atualizacao: number; aoEditar: (nota: Anotacao) => void; aoHistorico: (nota: Anotacao) => void; aoCarregar: (id: number, atualizacao: number, nota: Anotacao | null, carregando?: boolean) => void }) {
  const [resposta, setResposta] = useState<{ id: number; nota: Anotacao } | null>(null);
  const [erro, setErro] = useState<{ id: number; mensagem: string } | null>(null);
  const [tentativa, setTentativa] = useState(0);
  useEffect(() => {
    const controle = new AbortController();
    setResposta(null); setErro(null); aoCarregar(id, atualizacao, null, true);
    void obterAnotacao(id, controle.signal).then(nota => {
      if (!controle.signal.aborted) { setResposta({ id, nota }); aoCarregar(id, atualizacao, nota); }
    }).catch(e => {
      if (!controle.signal.aborted) { setErro({ id, mensagem: e instanceof Error ? e.message : "Não foi possível abrir esta anotação." }); aoCarregar(id, atualizacao, null); }
    });
    return () => controle.abort();
  }, [id, atualizacao, tentativa, aoCarregar]);
  const nota = resposta?.id === id ? resposta.nota : null;
  if (erro?.id === id) return <div role="alert" className="suporte-vazio">
    <p>{erro.mensagem}</p><button type="button" className="button secondary" onClick={() => setTentativa(v => v + 1)}>Recarregar anotação</button>
  </div>;
  if (!nota) return <p className="suporte-vazio" role="status">Abrindo anotação...</p>;
  const texto = (valor: string) => textoAnotacao(valor, nota.origem);
  return <article className="suporte-leitura" aria-label={texto(nota.titulo)}>
    <div className="suporte-marcadores"><span>{tiposAnotacao[nota.tipo]}</span><Situacao nota={nota} /></div>
    <div className="suporte-anotacao-cabecalho">
      <div className="suporte-anotacao-titulo"><h2>{texto(nota.titulo)}</h2><button type="button" className="suporte-historico" aria-label="Histórico de revisões" title="Histórico de revisões" onClick={() => aoHistorico(nota)}><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 11a9 9 0 1 1 2.6 7.4M3 4v7h7" /><path d="M12 7v5l3 2" /></svg></button></div>
      <button type="button" className="button primary" disabled={Boolean(nota.arquivadaEm)} onClick={() => aoEditar(nota)}>Editar anotação</button>
    </div>
    {nota.estado === "RASCUNHO" && <p className="suporte-rascunho-aviso">Rascunho: confira as informações antes de utilizá-las no atendimento.</p>}
    <div className="suporte-texto">{texto(nota.descricao)}</div>
    {nota.etapas.length > 0 && <section><h3>Etapas</h3><ol>{nota.etapas.map((etapa, i) => <li key={i} className="suporte-texto">{texto(etapa)}</li>)}</ol></section>}
    {nota.erro && <section><h3>Erro</h3><div className="suporte-texto">{texto(nota.erro)}</div></section>}
    {nota.solucao && <section><h3>Solução</h3><div className="suporte-texto">{texto(nota.solucao)}</div></section>}
    <details className="suporte-informacoes"><summary>Informações da anotação</summary>
      <dl className="suporte-contexto">
        <div><dt>Sistema</dt><dd>{nota.sistema || "Não informado"}</dd></div>
        <div><dt>Versão aplicável</dt><dd>{nota.independenteVersao ? "Todas as versões" : nota.versaoSistema || "Não informada"}</dd></div>
        <div><dt>Contexto</dt><dd>{nota.clienteId === null ? "Orientação geral" : `Cliente #${nota.clienteId}`}</dd></div>
        <div><dt>Revisão</dt><dd>{nota.revisao}</dd></div>
      </dl>
      <p className="suporte-origem">Atualizada em {new Date(nota.atualizadoEm).toLocaleString("pt-BR")}
        {nota.origem && ` · Origem: ${nota.origem}${nota.referenciaOrigem ? ` #${nota.referenciaOrigem}` : ""}`}</p>
    </details>
  </article>;
}

export function Suporte({ incorporado = false, aoLeituraIA }: { incorporado?: boolean; aoLeituraIA?: (leitura: LeituraAnotacaoIA) => void }) {
  const leitura = useRef<HTMLElement>(null);
  const [busca, setBusca] = useState("");
  const [tipo, setTipo] = useState("");
  const [estado, setEstado] = useState("");
  const [pagina, setPagina] = useState(1);
  const [atualizacao, setAtualizacao] = useState(0);
  const [selecionada, setSelecionada] = useState<number | null>(null);
  const [lista, setLista] = useState<{ chave: string; dados: CatalogoAnotacoes } | null>(null);
  const [erro, setErro] = useState<{ chave: string; mensagem: string } | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [editor, setEditor] = useState<{ nota: Anotacao | null } | null>(null), [historico, setHistorico] = useState<Anotacao | null>(null), [importar, setImportar] = useState(false);
  const [excluir, setExcluir] = useState<{ nota: Anotacao; autor: string } | null>(null), [aviso, setAviso] = useState('');
  const [notaLida, setNotaLida] = useState<{ id: number; atualizacao: number; nota: Anotacao | null; carregando: boolean } | null>(null);
  const receberNota = useCallback((id: number, atualizacao: number, nota: Anotacao | null, carregando = false) => setNotaLida({ id, atualizacao, nota, carregando }), []);
  const notaAtual = notaLida?.id === selecionada && notaLida?.atualizacao === atualizacao ? notaLida.nota : null;
  const carregandoLeitura = selecionada !== null && (!notaLida || notaLida.id !== selecionada || notaLida.atualizacao !== atualizacao || notaLida.carregando);
  useEffect(() => {
    aoLeituraIA?.({ anotacao: notaAtual ? { id: notaAtual.id, titulo: textoAnotacao(notaAtual.titulo, notaAtual.origem), revisao: notaAtual.revisao, estado: notaAtual.estado } : null, carregando: carregandoLeitura });
  }, [aoLeituraIA, notaAtual, carregandoLeitura]);
  const chave = JSON.stringify([busca.trim(), tipo, estado, pagina]);
  useEffect(() => {
    const controle = new AbortController();
    setCarregando(true); setErro(null);
    const temporizador = window.setTimeout(() => {
      void listarAnotacoes({ busca, tipo, estado, pagina }, controle.signal).then(dados => {
        if (!controle.signal.aborted) setLista({ chave, dados });
      }).catch(e => {
        if (!controle.signal.aborted) setErro({ chave, mensagem: e instanceof Error ? e.message : "Não foi possível consultar as anotações." });
      }).finally(() => { if (!controle.signal.aborted) setCarregando(false); });
    }, busca.trim() ? 250 : 0);
    return () => { window.clearTimeout(temporizador); controle.abort(); };
  }, [busca, tipo, estado, pagina, chave, atualizacao]);
  const catalogo = lista?.chave === chave ? lista.dados : null;
  const erroAtual = erro?.chave === chave ? erro.mensagem : null;
  function filtrar(alterar: () => void) { alterar(); setPagina(1); setSelecionada(null); setAviso(''); }
  function selecionar(id: number) {
    setSelecionada(id);
    if (window.matchMedia("(max-width: 850px)").matches) requestAnimationFrame(() => {
      leitura.current?.focus({ preventScroll: true });
      leitura.current?.scrollIntoView({ block: "start" });
    });
  }
  const paginas = Math.max(1, Math.ceil((catalogo?.total ?? 0) / 12));
  return <section className={incorporado ? "suporte-page suporte-incorporado" : "app-shell suporte-page"} aria-label="Consulta das anotações">
    {!incorporado && <header className="topbar"><div><span className="eyebrow">Pedroso Automação</span><h1>Suporte</h1>
      <p>Anotações e orientações para o dia a dia do atendimento.</p></div></header>}
    <section className="panel suporte-filtros" aria-label="Pesquisar anotações">
      <label>Pesquisar anotações<input type="search" value={busca} maxLength={200}
        placeholder="Digite o problema, a orientação ou uma palavra-chave..."
        onChange={e => filtrar(() => setBusca(e.target.value))} /></label>
      <label>Tipo<select value={tipo} onChange={e => filtrar(() => setTipo(e.target.value))}>
        <option value="">Todos os tipos</option>{Object.entries(tiposAnotacao).map(([valor, rotulo]) => <option key={valor} value={valor}>{rotulo}</option>)}
      </select></label>
      <label>Revisão<select value={estado} onChange={e => filtrar(() => setEstado(e.target.value))}>
        <option value="">Rascunhos e revisadas</option><option value="RASCUNHO">Rascunhos</option><option value="REVISADO">Revisadas</option>
      </select></label>
      <button type="button" className="button secondary" disabled={carregando} onClick={() => setAtualizacao(v => v + 1)}>Atualizar anotações</button>
    </section>
    <div className="anotacao-acoes-pagina"><button type="button" className="button primary" onClick={() => setEditor({ nota: null })}>Nova anotação +</button><button type="button" className="button secondary" disabled={!notaAtual || Boolean(notaAtual.arquivadaEm)} onClick={() => { if (notaAtual) setExcluir({ nota: notaAtual, autor: localStorage.getItem('controle-notas-autor') || '' }); }}>Excluir anotação</button><button type="button" className="button secondary" onClick={() => setImportar(true)}>Importar textos</button></div>
    {aviso && <p role="status" className="anotacao-resultado">{aviso}</p>}
    {erroAtual && <p role="alert" className="alert error">{erroAtual}</p>}
    <div className="suporte-conteudo">
      <section className="panel suporte-catalogo" aria-label="Anotações de suporte" aria-busy={carregando}>
        <div className="suporte-lista-titulo"><h2>Anotações</h2><span role="status">{carregando ? "Buscando..." : catalogo ? `${catalogo.total} encontrada(s)` : "Consulta indisponível"}</span></div>
        <div className="suporte-itens">{catalogo?.itens.map(nota => <button type="button" key={nota.id} className="suporte-anotacao" id={`suporte-anotacao-${nota.id}`}
          aria-controls="suporte-leitura" aria-pressed={selecionada === nota.id} onClick={() => selecionar(nota.id)}>
          <strong>{textoAnotacao(nota.titulo, nota.origem)}</strong><div className="suporte-marcadores"><span>{tiposAnotacao[nota.tipo]}</span><Situacao nota={nota} /></div>
          {nota.sistema && <small>{nota.sistema}{nota.versaoSistema && ` · ${nota.versaoSistema}`}</small>}
        </button>)}</div>
        {catalogo?.itens.length === 0 && <p className="suporte-vazio">{busca || tipo || estado ? "Nenhuma anotação encontrada com esses filtros." : "Ainda não há anotações cadastradas. As anotações importadas aparecerão aqui após a importação."}</p>}
        {catalogo && catalogo.total > 12 && <div className="suporte-paginacao">
          <button type="button" className="button secondary" disabled={pagina <= 1 || carregando} onClick={() => { setPagina(p => p - 1); setSelecionada(null); }}>Anterior</button>
          <span>Página {pagina} de {paginas}</span>
          <button type="button" className="button secondary" disabled={pagina >= paginas || carregando} onClick={() => { setPagina(p => p + 1); setSelecionada(null); }}>Próxima</button>
        </div>}
      </section>
      <section className="panel suporte-detalhe" aria-label="Leitura da anotação" id="suporte-leitura" ref={leitura} tabIndex={-1}>
        {selecionada !== null && <button type="button" className="button secondary suporte-voltar" onClick={() => document.getElementById(`suporte-anotacao-${selecionada}`)?.focus()}>Voltar às anotações</button>}
        {selecionada === null ? <div className="suporte-vazio"><h2>Consulte uma anotação</h2><p>Selecione um título para ler a orientação completa e conferir seu contexto.</p></div>
          : <DetalheAnotacao id={selecionada} atualizacao={atualizacao} aoEditar={nota => setEditor({ nota })} aoHistorico={setHistorico} aoCarregar={receberNota} />}
      </section>
    </div>
    {editor && <EditorAnotacao nota={editor.nota} aoFechar={() => setEditor(null)} aoSalvar={nota => {
      if (!editor.nota) { setBusca(nota.titulo); setTipo(''); setEstado(''); setPagina(1); }
      setSelecionada(nota.id); setAtualizacao(v => v + 1); setEditor(null); setAviso(`Anotação salva. Revisão ${nota.revisao}.`);
    }} />}
    {historico && <HistoricoAnotacao nota={historico} aoFechar={() => setHistorico(null)} />}
    {importar && <ImportarTextosAnotacoes aoFechar={() => setImportar(false)} aoAplicar={plano => {
      setImportar(false); setBusca(''); setTipo(''); setEstado(''); setPagina(1); setAtualizacao(v => v + 1);
      setSelecionada(plano.itens.find(i => i.acao === 'ATUALIZAR')?.anotacaoId || plano.itens[0]?.anotacaoId || null);
      setAviso(`${plano.resumo.criar} anotação(ões) criada(s), ${plano.resumo.atualizar} atualizada(s), ${plano.resumo.preservar} preservada(s).`);
    }} />}
    {excluir && <ConfirmarExclusao descricao={<><p>Excluir a anotação <strong>{textoAnotacao(excluir.nota.titulo, excluir.nota.origem)}</strong> da lista? As revisões serão preservadas.</p><label className="anotacao-autor-exclusao">Autor da exclusão<input maxLength={150} value={excluir.autor} onChange={e => setExcluir({ ...excluir, autor: e.target.value })} /></label></>} aoCancelar={() => setExcluir(null)} aoConfirmar={async () => {
      if (!excluir.autor.trim()) throw Error('Informe o autor da exclusão.');
      await requisicaoConhecimento(`/anotacoes/${excluir.nota.id}`, 'DELETE', { autor: excluir.autor, revisaoAnterior: excluir.nota.revisao, tituloConfirmado: excluir.nota.titulo });
      setSelecionada(id => id === excluir.nota.id ? null : id); setAtualizacao(v => v + 1); setExcluir(null); setAviso('Anotação excluída da lista; histórico preservado.');
    }} />}
  </section>;
}
