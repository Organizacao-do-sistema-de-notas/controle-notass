import { useEffect, useMemo, useRef, useState } from 'react';
import { listarClientes } from './api';
import type { Cliente } from './types';
import { ConfirmarExclusao } from './ConfirmarExclusao';
import { SuporteModal } from './SuporteModal';
import { erroDa, suporteApi, type AcessoRemoto, type ProvedorRemoto } from './suporte-api';

type Editor = { id: number | null; nome: string; cidade: string; provedor: ProvedorRemoto; idRemoto: string; clienteId: number | null; interno: boolean; revisao: number };
const normalizar = (v: string) => v.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
export function AcessosRemotos({ clienteInicial }: { clienteInicial?: number | null }) {
  const [acessos, setAcessos] = useState<AcessoRemoto[]>([]), [clientes, setClientes] = useState<Cliente[]>([]);
  const [busca, setBusca] = useState(''), [provedor, setProvedor] = useState(''), [filtro, setFiltro] = useState('todos');
  const [erro, setErro] = useState(''), [carregando, setCarregando] = useState(true), [ocupado, setOcupado] = useState(false);
  const [editor, setEditor] = useState<Editor | null>(null), [base, setBase] = useState(''), [pesquisaCliente, setPesquisaCliente] = useState('');
  const [excluir, setExcluir] = useState<AcessoRemoto | null>(null); const gravando = useRef(false);
  async function carregar() {
    setCarregando(true); setErro('');
    try { const [lista, cadastros] = await Promise.all([suporteApi<AcessoRemoto[]>('/acessos'), listarClientes()]); setAcessos(lista); setClientes(cadastros); }
    catch (e) { setErro(erroDa(e)); } finally { setCarregando(false); }
  }
  useEffect(() => { void carregar(); }, []);
  function abrir(acesso?: AcessoRemoto) {
    const valor: Editor = acesso ? { id: acesso.id, nome: acesso.nome, cidade: acesso.cidade || '', provedor: acesso.provedor, idRemoto: acesso.idRemoto, clienteId: acesso.clienteId, interno: acesso.interno, revisao: acesso.revisao }
      : { id: null, nome: '', cidade: '', provedor: 'ANYDESK', idRemoto: '', clienteId: clienteInicial || null, interno: false, revisao: 0 };
    setEditor(valor); setBase(JSON.stringify(valor)); setPesquisaCliente(''); setErro('');
  }
  async function salvar() {
    if (!editor || gravando.current) return;
    gravando.current = true; setOcupado(true); setErro('');
    try {
      const { id, revisao, ...dados } = editor;
      const salvo = await suporteApi<AcessoRemoto>(id ? `/acessos/${id}` : '/acessos', id ? 'PATCH' : 'POST', { ...dados, ...(id ? { revisaoAnterior: revisao } : {}) });
      setAcessos(atuais => id ? atuais.map(a => a.id === salvo.id ? salvo : a) : [...atuais, salvo]); setEditor(null);
    } catch (e) { setErro(erroDa(e)); } finally { gravando.current = false; setOcupado(false); }
  }
  const filtrados = useMemo(() => acessos.filter(a => (!provedor || a.provedor === provedor) && (filtro !== 'internos' || a.interno) && (filtro !== 'sem-vinculo' || a.clienteId === null)
    && normalizar(`${a.nome} ${a.cidade || ''} ${a.idRemoto} ${a.cliente?.nome || ''}`).includes(normalizar(busca))), [acessos, busca, provedor, filtro]);
  const opcoesCliente = clientes.filter(c => normalizar([`#${c.id}`, c.nome, ...(c.nomesAlternativos || []).map(n => n.nome)].join(' ')).includes(normalizar(pesquisaCliente))).slice(0, 50);
  return <section aria-label="Cadastro de acessos remotos">
    <div className="ferramenta-cabecalho"><div><h2>Acessos remotos</h2><p>Cadastre cada equipamento e vincule-o ao cliente correspondente.</p></div>
      <div className="ferramenta-acoes"><button type="button" className="button secondary" disabled={carregando || ocupado} onClick={() => void carregar()}>Atualizar acessos</button><button type="button" className="button primary" disabled={ocupado} onClick={() => abrir()}>Novo acesso +</button></div></div>
    <div className="remotos-filtros"><label>Pesquisar acesso<input type="search" value={busca} onChange={e => setBusca(e.target.value)} placeholder="Cliente, equipamento, cidade ou ID..." /></label>
      <label>Programa<select value={provedor} onChange={e => setProvedor(e.target.value)}><option value="">Todos</option><option value="ANYDESK">AnyDesk</option><option value="RUSTDESK">RustDesk</option></select></label>
      <label>Mostrar<select value={filtro} onChange={e => setFiltro(e.target.value)}><option value="todos">Todos os acessos</option><option value="internos">Internos da empresa</option><option value="sem-vinculo">Sem vínculo com cliente</option></select></label></div>
    {erro && !editor && <p className="alert error" role="alert">{erro}</p>}{carregando && <p role="status">Carregando acessos...</p>}
    <div className="remotos-lista">{filtrados.map(a => <article key={a.id} className="remoto-linha" aria-label={`Acesso ${a.nome}`}>
      <div><small>{a.provedor === 'ANYDESK' ? 'AnyDesk' : 'RustDesk'}</small><strong>{a.idRemoto}</strong></div>
      <div><strong>{a.nome}</strong><span>{a.cliente ? `Cliente: ${a.cliente.nome}` : 'Sem vínculo com cliente'}{a.interno ? ' · Interno' : ''}</span></div>
      <div><small>Cidade</small><span>{a.cidade || '—'}</span></div>
      <div className="remoto-acoes"><button type="button" className="button secondary" disabled={ocupado} onClick={() => abrir(a)}>Editar / vincular</button><button type="button" className="button secondary" onClick={() => setExcluir(a)}>Excluir</button>
        <a className={`remoto-conectar ${a.provedor.toLowerCase()}`} href={a.link} aria-label={`Conectar a ${a.nome} pelo ${a.provedor === 'ANYDESK' ? 'AnyDesk' : 'RustDesk'}`}>Conectar ↗</a></div>
    </article>)}</div>
    {!carregando && filtrados.length === 0 && <p className="ferramenta-vazio">Nenhum acesso encontrado. Use Novo acesso para cadastrar um ID.</p>}
    {editor && <SuporteModal titulo={editor.id ? 'Editar acesso' : 'Novo acesso'} ocupado={ocupado} alterado={JSON.stringify(editor) !== base} aoFechar={() => setEditor(null)}>
      <form onSubmit={e => { e.preventDefault(); void salvar(); }}>
        <label>Nome do equipamento ou acesso<input required maxLength={200} disabled={ocupado} value={editor.nome} onChange={e => setEditor({ ...editor, nome: e.target.value })} placeholder="Ex.: Caixa 1, servidor, computador do financeiro..." /></label>
        <div className="suporte-form-duplo"><label>Programa<select disabled={ocupado} value={editor.provedor} onChange={e => setEditor({ ...editor, provedor: e.target.value as ProvedorRemoto })}><option value="ANYDESK">AnyDesk</option><option value="RUSTDESK">RustDesk</option></select></label>
          <label>ID remoto<input required inputMode="numeric" maxLength={32} disabled={ocupado} value={editor.idRemoto} onChange={e => setEditor({ ...editor, idRemoto: e.target.value })} /></label></div>
        <label>Cidade<input maxLength={150} disabled={ocupado} value={editor.cidade} onChange={e => setEditor({ ...editor, cidade: e.target.value })} /></label>
        <label className="suporte-checkbox"><input type="checkbox" disabled={ocupado} checked={editor.interno} onChange={e => setEditor({ ...editor, interno: e.target.checked })} />Acesso interno da empresa</label>
        <label>Pesquisar cliente para vincular<input type="search" disabled={ocupado} value={pesquisaCliente} onChange={e => setPesquisaCliente(e.target.value)} placeholder="Nome, apelido ou número..." /></label>
        <label>Cliente vinculado<select disabled={ocupado} value={editor.clienteId || ''} onChange={e => setEditor({ ...editor, clienteId: e.target.value ? Number(e.target.value) : null })}>
          <option value="">Sem vínculo — posso vincular depois</option>
          {editor.clienteId && !opcoesCliente.some(c => c.id === editor.clienteId) && <option value={editor.clienteId}>{clientes.find(c => c.id === editor.clienteId)?.nome || `Cliente #${editor.clienteId}`} (selecionado)</option>}
          {opcoesCliente.map(c => <option key={c.id} value={c.id}>#{c.id} — {c.nome}</option>)}
        </select></label>
        {erro && <p className="alert error" role="alert">{erro}</p>}<footer><button type="submit" className="button primary" disabled={ocupado}>{ocupado ? 'Salvando...' : 'Salvar acesso'}</button></footer>
      </form>
    </SuporteModal>}
    {excluir && <ConfirmarExclusao descricao={<>Excluir o acesso <strong>{excluir.nome}</strong> da lista?</>} aoCancelar={() => setExcluir(null)} aoConfirmar={async () => {
      await suporteApi(`/acessos/${excluir.id}`, 'DELETE', { revisaoAnterior: excluir.revisao, nomeConfirmado: excluir.nome });
      setAcessos(atuais => atuais.filter(a => a.id !== excluir.id)); setExcluir(null);
    }} />}
  </section>;
}

export function AcessosDoCliente({ cliente, aoFechar, aoCadastrar }: { cliente: { id: number; nome: string }; aoFechar: () => void; aoCadastrar: (id: number) => void }) {
  const [acessos, setAcessos] = useState<AcessoRemoto[]>([]), [carregando, setCarregando] = useState(true), [erro, setErro] = useState('');
  const [tentativa, setTentativa] = useState(0);
  useEffect(() => {
    const abortar = new AbortController(); setCarregando(true); setErro('');
    void suporteApi<AcessoRemoto[]>(`/acessos?clienteId=${cliente.id}`, 'GET', undefined, abortar.signal).then(a => { if (!abortar.signal.aborted) setAcessos(a); })
      .catch(e => { if (!abortar.signal.aborted) setErro(erroDa(e)); }).finally(() => { if (!abortar.signal.aborted) setCarregando(false); });
    return () => abortar.abort();
  }, [cliente.id, tentativa]);
  return <SuporteModal titulo={`Acessos de ${cliente.nome}`} ocupado={false} alterado={false} aoFechar={aoFechar}>
    {carregando ? <p role="status">Consultando acessos vinculados...</p> : erro ? <div role="alert"><p>{erro}</p><button type="button" className="button secondary" onClick={() => setTentativa(v => v + 1)}>Tentar novamente</button></div>
      : <>{acessos.length === 0 && <p>Nenhum acesso vinculado a este cliente.</p>}<div className="acessos-cliente-lista">{acessos.map(a => <article key={a.id}><div><strong>{a.nome}</strong><small>{a.provedor === 'ANYDESK' ? 'AnyDesk' : 'RustDesk'} · {a.idRemoto}</small></div><a className={`remoto-conectar ${a.provedor.toLowerCase()}`} href={a.link}>Conectar ↗</a></article>)}</div>
        <button type="button" className="button secondary" onClick={() => aoCadastrar(cliente.id)}>Cadastrar ou vincular acesso</button></>}
  </SuporteModal>;
}
