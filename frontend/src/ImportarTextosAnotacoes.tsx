import { useEffect, useRef, useState } from 'react';
import { SuporteModal } from './SuporteModal';
import { aplicarTextos, previaTextos, requisicaoConhecimento, type CatalogoAnotacoes, type PacoteTextos, type PreviaTextos, type ResumoAnotacao } from './conhecimento-api';
import { textoAnotacao } from './texto-anotacao';
const erroDa = (e: unknown) => e instanceof Error ? e.message : 'Não foi possível concluir a importação.';
const rotulos = { CRIAR: 'Nova anotação', ATUALIZAR: 'Atualizar existente', PRESERVAR: 'Já importada', CONFLITO: 'Conferir conflito' };
export function ImportarTextosAnotacoes({ aoFechar, aoAplicar }: { aoFechar: () => void; aoAplicar: (plano: PreviaTextos) => void }) {
  const [pacote, setPacote] = useState<PacoteTextos | null>(null), [previa, setPrevia] = useState<PreviaTextos | null>(null);
  const [autor, setAutor] = useState(() => localStorage.getItem('controle-notas-autor') || ''), [erro, setErro] = useState(''), [ocupado, setOcupado] = useState(false);
  const [busca, setBusca] = useState(''), [opcoes, setOpcoes] = useState<ResumoAnotacao[]>([]), [buscando, setBuscando] = useState(false);
  const gravando = useRef(false);
  useEffect(() => {
    const abortar = new AbortController(); setBuscando(true);
    const t = window.setTimeout(() => void requisicaoConhecimento<CatalogoAnotacoes>(`/anotacoes?limite=100&busca=${encodeURIComponent(busca)}`, 'GET', undefined, abortar.signal).then(r => { if (!abortar.signal.aborted) setOpcoes(r.itens); }).catch(e => { if (!abortar.signal.aborted) setErro(erroDa(e)); }).finally(() => { if (!abortar.signal.aborted) setBuscando(false); }), busca ? 250 : 0);
    return () => { abortar.abort(); window.clearTimeout(t); };
  }, [busca]);
  async function carregar(arquivos: File[]) {
    if (!arquivos.length || gravando.current) return;
    setPrevia(null); setErro(''); setPacote(null); setOcupado(true); gravando.current = true;
    try {
      if (arquivos.length > 20 || arquivos.reduce((n, f) => n + f.size, 0) > 450000) throw Error('Escolha até 20 textos, com tamanho total de até 450 KB.');
      const ler = async (f: File) => { const bytes = await f.arrayBuffer(); try { return new TextDecoder('utf-8', { fatal: true }).decode(bytes).replace(/^\uFEFF/, ''); } catch { return new TextDecoder('windows-1252').decode(bytes).replace(/^\uFEFF/, ''); } };
      let novo: PacoteTextos;
      if (arquivos.length === 1 && /\.json$/i.test(arquivos[0].name)) {
        novo = JSON.parse(await ler(arquivos[0]));
        if (novo?.versaoFormato !== 2 || !Array.isArray(novo.registros) || !novo.registros.length || novo.registros.length > 20) throw Error('Selecione o pacote de textos versão 2 preparado para esta tela.');
        // A validação completa do pacote permanece no backend, antes de qualquer gravação.
        const plano = await previaTextos(novo); setPacote(novo); setPrevia(plano); return;
      }
      if (arquivos.some(f => !/\.txt$/i.test(f.name))) throw Error('Selecione arquivos .txt ou um único pacote .json.');
      const registros = [];
      for (const f of arquivos) {
        const descricao = (await ler(f)).replace(/\r\n?/g, '\n').trim();
        if (!descricao || descricao.length > 50000 || descricao.includes('\0')) throw Error('Cada texto deve ter conteúdo válido de até 50.000 caracteres.');
        registros.push({ origem: 'arquivo:texto-suporte', referenciaOrigem: f.name.normalize('NFC').toLowerCase(), dados: { titulo: f.name.replace(/\.txt$/i, '').slice(0, 200), descricao, tipo: 'ANOTACAO' as const } });
      }
      novo = { versaoFormato: 2, registros }; setPacote(novo);
    } catch (e) { setErro(erroDa(e)); } finally { setOcupado(false); gravando.current = false; }
  }
  async function conferir() {
    if (!pacote || gravando.current) return;
    gravando.current = true; setOcupado(true); setErro('');
    try { setPrevia(await previaTextos(pacote)); } catch (e) { setErro(erroDa(e)); } finally { gravando.current = false; setOcupado(false); }
  }
  async function aplicar() {
    if (!pacote || !previa || gravando.current || !autor.trim() || previa.resumo.conflitos) return;
    gravando.current = true; setOcupado(true); setErro('');
    try { aoAplicar(await aplicarTextos(pacote, previa, autor)); }
    catch (e) { setErro(erroDa(e)); setPrevia(null); }
    finally { gravando.current = false; setOcupado(false); }
  }
  return <SuporteModal titulo="Importar anotações de texto" ocupado={ocupado} alterado={Boolean(pacote)} aoFechar={aoFechar}>
    <section className="anotacao-importacao"><p>Selecione os textos e confira se cada um cria uma anotação ou atualiza uma existente. As versões anteriores serão mantidas no histórico.</p>
      <label>Arquivos de anotações<input type="file" accept=".txt,.json,text/plain,application/json" multiple disabled={ocupado} onChange={e => void carregar(Array.from(e.target.files || []))} /></label>
      <label>Autor da importação<input maxLength={150} required disabled={ocupado} value={autor} onChange={e => setAutor(e.target.value)} /></label>
      {pacote && <>
        {!previa && <label>Pesquisar anotação para atualizar<input type="search" disabled={ocupado} placeholder="Título ou trecho do texto existente..." value={busca} onChange={e => setBusca(e.target.value)} /></label>}
        {pacote.registros.map((r, i) => <article key={i} className="anotacao-importacao-item"><h3>{String(r.dados.titulo || r.referenciaOrigem)}</h3>
          {!previa ? <label>Destino do texto<select aria-label={`Destino de ${r.dados.titulo || r.referenciaOrigem}`} value={r.destino && 'id' in r.destino ? r.destino.id : r.destino ? 'origem' : ''} disabled={ocupado || buscando} onChange={e => { if (e.target.value === 'origem') return; const registros = pacote.registros.map((a, j) => { if (i !== j) return a; const { destino: _anterior, ...base } = a; return e.target.value ? { ...base, destino: { id: Number(e.target.value) } } : base; }); setPacote({ ...pacote, registros }); }}>
            <option value="">Criar nova anotação</option>
            {r.destino && !('id' in r.destino) && <option value="origem">Atualizar pela origem: {r.destino.origem} #{r.destino.referenciaOrigem}</option>}
            {r.destino && 'id' in r.destino && !opcoes.some(n => n.id === (r.destino as {id: number}).id) && <option value={r.destino.id}>Anotação #{r.destino.id} (selecionada)</option>}
            {opcoes.map(n => <option key={n.id} value={n.id}>#{n.id} — {textoAnotacao(n.titulo, n.origem)}</option>)}
          </select></label> : <><p className={`anotacao-importacao-acao acao-${previa.itens[i]?.acao.toLowerCase()}`}>{rotulos[previa.itens[i].acao]}{previa.itens[i].tituloAnterior && `: ${textoAnotacao(previa.itens[i].tituloAnterior!, previa.itens[i].dados?.origem || null)}`} {previa.itens[i].revisao ? `· revisão ${previa.itens[i].revisao}` : ''}</p>{previa.itens[i].motivo && <p>{previa.itens[i].motivo}</p>}</>}
          <details><summary>Conferir texto</summary><div className="suporte-texto">{String(r.dados.descricao || '')}</div>{r.dados.solucao && <><h4>Solução</h4><div className="suporte-texto">{r.dados.solucao}</div></>}</details>
        </article>)}
      </>}
      {previa && <p className="anotacao-importacao-resumo">{previa.resumo.criar} nova(s) · {previa.resumo.atualizar} atualização(ões) · {previa.resumo.preservar} já importada(s) · {previa.resumo.conflitos} conflito(s)</p>}
      {erro && <p role="alert" className="alert error">{erro}</p>}
      <footer className="anotacao-editor-salvar">{previa && <button type="button" className="button secondary" disabled={ocupado} onClick={() => setPrevia(null)}>Ajustar destinos</button>}
        <button type="button" className="button secondary" disabled={!pacote || ocupado} onClick={() => void conferir()}>{ocupado ? 'Aguarde...' : 'Conferir prévia'}</button>
        <button type="button" className="button primary" disabled={!previa || previa.resumo.conflitos > 0 || ocupado || !autor.trim()} onClick={() => void aplicar()}>Importar anotações</button>
      </footer>
    </section>
  </SuporteModal>;
}
