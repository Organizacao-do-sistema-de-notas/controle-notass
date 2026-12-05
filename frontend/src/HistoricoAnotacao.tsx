import { useEffect, useState } from 'react';
import { SuporteModal } from './SuporteModal';
import { historicoAnotacao, tiposAnotacao, type Anotacao, type HistoricoAnotacao as Historico } from './conhecimento-api';
import { textoAnotacao } from './texto-anotacao';

export function HistoricoAnotacao({ nota, aoFechar }: { nota: Anotacao; aoFechar: () => void }) {
  const [pagina, setPagina] = useState(1), [dados, setDados] = useState<Historico | null>(null), [erro, setErro] = useState(''), [tentativa, setTentativa] = useState(0), [numero, setNumero] = useState<number | null>(null);
  useEffect(() => {
    const abortar = new AbortController(); setDados(null); setErro('');
    void historicoAnotacao(nota.id, pagina, abortar.signal).then(r => { if (!abortar.signal.aborted) { setDados(r); setNumero(r.itens[0]?.numero || null); } }).catch(e => { if (!abortar.signal.aborted) setErro(e instanceof Error ? e.message : 'Falha ao consultar revisões.'); });
    return () => abortar.abort();
  }, [nota.id, pagina, tentativa]);
  const revisao = dados?.itens.find(r => r.numero === numero), conteudo = revisao?.conteudo;
  const texto = (s: string | null | undefined) => textoAnotacao(s || '', conteudo?.origem || null);
  return <SuporteModal titulo="Histórico da anotação" ocupado={false} alterado={false} aoFechar={aoFechar}>
    <section className="anotacao-historico" aria-label="Revisões da anotação"><h3>{textoAnotacao(nota.titulo, nota.origem)}</h3>
      {erro ? <div role="alert"><p>{erro}</p><button type="button" className="button secondary" onClick={() => setTentativa(v => v + 1)}>Recarregar histórico</button></div> : !dados ? <p role="status">Carregando revisões...</p> : <>
        <div className="anotacao-revisoes">{dados.itens.map(r => <button key={r.numero} type="button" className="button secondary" aria-pressed={numero === r.numero} onClick={() => setNumero(r.numero)}>Revisão {r.numero} · {r.autor}</button>)}</div>
        {conteudo && revisao && <article aria-label={`Conteúdo da revisão ${revisao.numero}`}><p className="anotacao-editor-ajuda">{({ CRIACAO: 'Criação', EDICAO: 'Edição', ARQUIVAMENTO: 'Exclusão da lista' } as Record<string, string>)[revisao.acao] || revisao.acao} por {revisao.autor} · {new Date(revisao.criadoEm).toLocaleString('pt-BR')}</p>
          <h3>{texto(conteudo.titulo)}</h3><p>{tiposAnotacao[conteudo.tipo]} · {conteudo.estado === 'REVISADO' ? 'Revisada' : 'Rascunho'}</p>
          <dl className="suporte-contexto"><div><dt>Sistema</dt><dd>{conteudo.sistema || 'Não informado'}</dd></div><div><dt>Versão</dt><dd>{conteudo.independenteVersao ? 'Todas as versões' : conteudo.versaoSistema || 'Não informada'}</dd></div><div><dt>Contexto</dt><dd>{conteudo.clienteId === null ? 'Orientação geral' : `Cliente #${conteudo.clienteId}`}</dd></div></dl>
          <div className="suporte-texto">{texto(conteudo.descricao)}</div>
          {conteudo.etapas.length > 0 && <><h4>Etapas</h4><ol>{conteudo.etapas.map((s, i) => <li key={i} className="suporte-texto">{texto(s)}</li>)}</ol></>}
          {conteudo.erro && <><h4>Erro</h4><p className="suporte-texto">{texto(conteudo.erro)}</p></>}{conteudo.solucao && <><h4>Solução</h4><p className="suporte-texto">{texto(conteudo.solucao)}</p></>}
        </article>}
        {dados.total > 10 && <div className="suporte-paginacao"><button type="button" className="button secondary" disabled={pagina === 1} onClick={() => setPagina(p => p - 1)}>Revisões mais recentes</button><span>Página {pagina} de {Math.ceil(dados.total / 10)}</span><button type="button" className="button secondary" disabled={pagina * 10 >= dados.total} onClick={() => setPagina(p => p + 1)}>Revisões anteriores</button></div>}
      </>}
    </section>
  </SuporteModal>;
}
