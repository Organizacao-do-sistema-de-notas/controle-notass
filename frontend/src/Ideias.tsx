import { useEffect, useRef, useState } from 'react';
import { ConfirmarExclusao } from './ConfirmarExclusao';
import { SuporteModal } from './SuporteModal';
import { colunasIdeias, erroDa, suporteApi, type EstadoIdeia, type Ideia } from './suporte-api';

type Editor = { id: number | null; titulo: string; descricao: string; estado: EstadoIdeia; revisao: number };
export function Ideias() {
  const [ideias, setIdeias] = useState<Ideia[]>([]), [carregando, setCarregando] = useState(true), [erro, setErro] = useState('');
  const [editor, setEditor] = useState<Editor | null>(null), [base, setBase] = useState(''), [excluir, setExcluir] = useState<Ideia | null>(null);
  const [ocupado, setOcupado] = useState(false), [arrastada, setArrastada] = useState<number | null>(null), [destino, setDestino] = useState<EstadoIdeia | null>(null);
  const [busca, setBusca] = useState('');
  const gravando = useRef(false);
  async function carregar() { try { setCarregando(true); setErro(''); setIdeias(await suporteApi<Ideia[]>('/ideias')); } catch (e) { setErro(erroDa(e)); } finally { setCarregando(false); } }
  useEffect(() => { void carregar(); }, []);
  function abrir(ideia?: Ideia) {
    const valor: Editor = ideia ? { id: ideia.id, titulo: ideia.titulo, descricao: ideia.descricao, estado: ideia.estado, revisao: ideia.revisao }
      : { id: null, titulo: '', descricao: '', estado: 'IDEIAS', revisao: 0 };
    setEditor(valor); setBase(JSON.stringify(valor)); setErro('');
  }
  async function salvar() {
    if (!editor || gravando.current) return;
    gravando.current = true; setOcupado(true); setErro('');
    try {
      const dados = { titulo: editor.titulo, descricao: editor.descricao, estado: editor.estado, autor: localStorage.getItem('controle-notas-autor') || undefined };
      const salva = await suporteApi<Ideia>(editor.id ? `/ideias/${editor.id}` : '/ideias', editor.id ? 'PATCH' : 'POST', { ...dados, ...(editor.id ? { revisaoAnterior: editor.revisao } : {}) });
      setIdeias(atuais => editor.id ? atuais.map(i => i.id === salva.id ? salva : i) : [...atuais, salva]); setEditor(null);
    } catch (e) { setErro(erroDa(e)); } finally { gravando.current = false; setOcupado(false); }
  }
  async function mover(ideia: Ideia, estado: EstadoIdeia, antesDeId: number | null = null) {
    if (gravando.current) return;
    gravando.current = true; setOcupado(true); setErro('');
    try {
      const salva = await suporteApi<Ideia>(`/ideias/${ideia.id}`, 'PATCH', { estado, antesDeId, revisaoAnterior: ideia.revisao });
      const outras = ideias.filter(i => i.id !== ideia.id);
      const coluna = outras.filter(i => i.estado === estado).sort((a, b) => a.ordem - b.ordem || a.id - b.id);
      const indice = antesDeId === null ? coluna.length : coluna.findIndex(i => i.id === antesDeId);
      coluna.splice(Math.max(0, indice), 0, salva);
      const ordens = new Map(coluna.map((i, pos) => [i.id, pos]));
      setIdeias([...outras.map(i => ordens.has(i.id) ? { ...i, ordem: ordens.get(i.id)! } : i), { ...salva, ordem: ordens.get(salva.id)! }]);
    } catch (e) { setErro(erroDa(e)); } finally { gravando.current = false; setOcupado(false); setArrastada(null); setDestino(null); }
  }
  const normalizar = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const visiveis = ideias.filter(i => normalizar(`${i.titulo} ${i.descricao}`).includes(normalizar(busca)));
  return <section aria-label="Quadro de ideias" className="ideias-area">
    <div className="ferramenta-cabecalho"><div><h2>Ideias para o sistema</h2><p>Organize o que quer melhorar e acompanhe cada etapa.</p></div>
      <div className="ferramenta-acoes"><button type="button" className="button secondary" disabled={carregando || ocupado} onClick={() => void carregar()}>Atualizar ideias</button><button type="button" className="button primary" disabled={ocupado} onClick={() => abrir()}>Nova ideia +</button></div></div>
    <label className="ferramenta-busca">Pesquisar ideias<input type="search" value={busca} onChange={e => setBusca(e.target.value)} placeholder="Título ou descrição..." /></label>
    {erro && !editor && <p role="alert" className="alert error">{erro}</p>}
    {carregando && <p role="status">Carregando ideias...</p>}
    <div className="kanban-quadro">
      {(Object.entries(colunasIdeias) as Array<[EstadoIdeia, string]>).map(([estado, rotulo]) => {
        const coluna = visiveis.filter(i => i.estado === estado).sort((a, b) => a.ordem - b.ordem || a.id - b.id);
        return <section key={estado} className={`kanban-coluna coluna-${estado.toLowerCase()}${destino === estado ? ' destino' : ''}`} aria-label={rotulo}
          onDragOver={e => { if (arrastada !== null && !ocupado) { e.preventDefault(); setDestino(estado); } }}
          onDrop={e => {
            e.preventDefault(); const ideia = ideias.find(i => i.id === arrastada); if (!ideia || ocupado) return;
            const alvo = (e.target as HTMLElement).closest<HTMLElement>('[data-ideia-id]');
            let antes: number | null = null;
            if (alvo && Number(alvo.dataset.ideiaId) !== ideia.id) {
              const id = Number(alvo.dataset.ideiaId), pos = coluna.findIndex(i => i.id === id), bounds = alvo.getBoundingClientRect();
              antes = e.clientY <= bounds.y + bounds.height / 2 ? id : coluna[pos + 1]?.id || null;
              if (antes === ideia.id) antes = coluna[pos + 2]?.id || null;
            }
            void mover(ideia, estado, antes);
          }}>
          <header><h3>{rotulo}</h3><span>{coluna.length}</span></header>
          {coluna.length === 0 && <p className="kanban-vazio">Arraste uma ideia para esta coluna.</p>}
          {coluna.map(ideia => <article key={ideia.id} data-ideia-id={ideia.id} className="kanban-cartao" draggable={!ocupado && !busca}
            onDragStart={e => { if (ocupado || busca) { e.preventDefault(); return; } e.dataTransfer.setData('text/plain', String(ideia.id)); e.dataTransfer.effectAllowed = 'move'; setArrastada(ideia.id); }}
            onDragEnd={() => { setArrastada(null); setDestino(null); }}>
            <h4>{ideia.titulo}</h4>{ideia.descricao && <p>{ideia.descricao}</p>}
            <small>{ideia.autor || 'Sem responsável'} · {new Date(ideia.criadoEm).toLocaleDateString('pt-BR')}</small>
            <label>Mover para<select aria-label={`Mover ${ideia.titulo}`} disabled={ocupado} value={ideia.estado} onChange={e => void mover(ideia, e.target.value as EstadoIdeia)}>{Object.entries(colunasIdeias).map(([e, r]) => <option key={e} value={e}>{r}</option>)}</select></label>
            <footer><button type="button" className="button secondary" disabled={ocupado} onClick={() => abrir(ideia)}>Editar</button><button type="button" className="button secondary" disabled={ocupado} onClick={() => setExcluir(ideia)}>Excluir</button></footer>
          </article>)}
        </section>;
      })}
    </div>
    {editor && <SuporteModal titulo={editor.id ? 'Editar ideia' : 'Nova ideia'} ocupado={ocupado} alterado={JSON.stringify(editor) !== base} aoFechar={() => setEditor(null)}>
      <form onSubmit={e => { e.preventDefault(); void salvar(); }}>
        <label>Título<input autoFocus required maxLength={200} value={editor.titulo} disabled={ocupado} onChange={e => setEditor({ ...editor, titulo: e.target.value })} /></label>
        <label>Descrição<textarea rows={5} maxLength={10000} value={editor.descricao} disabled={ocupado} onChange={e => setEditor({ ...editor, descricao: e.target.value })} /></label>
        <label>Coluna<select value={editor.estado} disabled={ocupado} onChange={e => setEditor({ ...editor, estado: e.target.value as EstadoIdeia })}>{Object.entries(colunasIdeias).map(([e, r]) => <option key={e} value={e}>{r}</option>)}</select></label>
        {erro && <p role="alert" className="alert error">{erro}</p>}<footer><button type="submit" className="button primary" disabled={ocupado}>{ocupado ? 'Salvando...' : 'Salvar ideia'}</button></footer>
      </form>
    </SuporteModal>}
    {excluir && <ConfirmarExclusao descricao={<>Excluir a ideia <strong>{excluir.titulo}</strong> do quadro?</>} aoCancelar={() => setExcluir(null)} aoConfirmar={async () => {
      await suporteApi(`/ideias/${excluir.id}`, 'DELETE', { revisaoAnterior: excluir.revisao, tituloConfirmado: excluir.titulo });
      setIdeias(atuais => atuais.filter(i => i.id !== excluir.id)); setExcluir(null);
    }} />}
  </section>;
}
