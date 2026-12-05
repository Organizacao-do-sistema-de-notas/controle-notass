import { useEffect, useRef, useState } from 'react';
import { listarClientes } from './api';
import type { Cliente } from './types';
import { SuporteModal } from './SuporteModal';
import { ErroConhecimentoApi, requisicaoConhecimento, salvarAnotacao, tiposAnotacao, type Anotacao, type DadosAnotacao } from './conhecimento-api';
import { textoAnotacao, textoAnotacaoParaGravar } from './texto-anotacao';

type Formulario = DadosAnotacao & { autor: string; etapasTexto: string };
function formulario(nota: Anotacao | null): Formulario {
  const ler = (s: string | null | undefined) => textoAnotacao(s || '', nota?.origem || null);
  return { titulo: ler(nota?.titulo), descricao: ler(nota?.descricao), tipo: nota?.tipo || 'ANOTACAO', clienteId: nota?.clienteId ?? null,
    etapas: nota?.etapas || [], etapasTexto: nota?.etapas.map(ler).join('\n') || '', erro: ler(nota?.erro), solucao: ler(nota?.solucao), sistema: nota?.sistema || '',
    versaoSistema: nota?.versaoSistema || '', independenteVersao: nota?.independenteVersao || false, estado: nota?.estado || 'RASCUNHO', origem: nota?.origem ?? null,
    referenciaOrigem: nota?.referenciaOrigem ?? null, autor: localStorage.getItem('controle-notas-autor') || '' };
}
export function EditorAnotacao({ nota, aoFechar, aoSalvar }: { nota: Anotacao | null; aoFechar: () => void; aoSalvar: (nota: Anotacao) => void }) {
  const [original, setOriginal] = useState(nota), [form, setForm] = useState(() => formulario(nota)), [base, setBase] = useState(() => formulario(nota));
  const [clientes, setClientes] = useState<Cliente[]>([]), [buscaCliente, setBuscaCliente] = useState('');
  const [erro, setErro] = useState(''), [conflito, setConflito] = useState(false), [ocupado, setOcupado] = useState(false);
  const [arquivoErro, setArquivoErro] = useState(''), [lendo, setLendo] = useState(false);
  const gravando = useRef(false), leitura = useRef(0), titulo = useRef<HTMLInputElement>(null);
  useEffect(() => { titulo.current?.focus(); void listarClientes().then(setClientes).catch(() => {}); }, []);
  const alterado = JSON.stringify(form) !== JSON.stringify(base);
  const normalizar = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const encontrados = clientes.filter(c => normalizar(`${c.nome} #${c.id} ${(c.nomesAlternativos || []).map(n => n.nome).join(' ')}`).includes(normalizar(buscaCliente))).slice(0, 50);
  const revisavel = Boolean(form.sistema?.trim() && (form.independenteVersao || form.versaoSistema?.trim()) && (form.tipo !== 'ERRO_SOLUCAO' || (form.erro?.trim() && form.solucao?.trim())));
  async function salvar(estado: 'RASCUNHO' | 'REVISADO') {
    if (gravando.current || lendo) return;
    gravando.current = true; setOcupado(true); setErro(''); setConflito(false);
    try {
      const { autor, etapasTexto, ...dados } = form;
      const completos: DadosAnotacao = { ...dados, estado, versaoSistema: dados.independenteVersao ? null : dados.versaoSistema,
        etapas: etapasTexto === base.etapasTexto ? dados.etapas : etapasTexto.split(/\r?\n/).map(s => s.trim()).filter(Boolean) };
      const patch = original ? Object.fromEntries(Object.entries(completos).filter(([chave, valor]) => chave === 'estado' || JSON.stringify(valor) !== JSON.stringify(base[chave as keyof Formulario]))) : completos;
      if (original?.origem === 'planilha:Problemas') {
        for (const campo of ['titulo', 'descricao', 'erro', 'solucao'] as const) if (typeof patch[campo] === 'string') patch[campo] = textoAnotacaoParaGravar(patch[campo] as string, original.origem);
        if (Array.isArray(patch.etapas)) patch.etapas = patch.etapas.map(s => textoAnotacaoParaGravar(s, original.origem));
      }
      const salva = await salvarAnotacao(original, patch, autor);
      aoSalvar(salva);
    } catch (e) { setErro(e instanceof Error ? e.message : 'Não foi possível salvar.'); setConflito(e instanceof ErroConhecimentoApi && e.status === 409); }
    finally { gravando.current = false; setOcupado(false); }
  }
  async function recarregar() {
    if (!original || ocupado || !window.confirm('Substituir seu rascunho pela versão salva no servidor? Copie antes os trechos que deseja manter.')) return;
    setOcupado(true);
    try { const atual = await requisicaoConhecimento<Anotacao>(`/anotacoes/${original.id}`); setOriginal(atual); const f = formulario(atual); setForm(f); setBase(f); setConflito(false); setErro(''); }
    catch (e) { setErro(e instanceof Error ? e.message : 'Não foi possível recarregar.'); } finally { setOcupado(false); }
  }
  return <SuporteModal titulo={original ? 'Editar anotação' : 'Nova anotação'} ocupado={ocupado || lendo} alterado={alterado} aoFechar={aoFechar}>
    <form className="anotacao-editor" onSubmit={e => { e.preventDefault(); void salvar('RASCUNHO'); }}>
      <fieldset disabled={ocupado || lendo}>
        <label>Título<input ref={titulo} required maxLength={200} value={form.titulo} onChange={e => setForm({ ...form, titulo: e.target.value })} /></label>
        <div className="suporte-form-duplo"><label>Tipo da anotação<select value={form.tipo} onChange={e => setForm({ ...form, tipo: e.target.value as Formulario['tipo'] })}>{Object.entries(tiposAnotacao).map(([id, rotulo]) => <option key={id} value={id}>{rotulo}</option>)}</select></label>
          <label>Autor da alteração<input required maxLength={150} value={form.autor} onChange={e => setForm({ ...form, autor: e.target.value })} placeholder="Seu nome" /></label></div>
        <label>Descrição ou orientação<textarea required rows={9} maxLength={50000} value={form.descricao} onChange={e => setForm({ ...form, descricao: e.target.value })} /></label>
        <label className="anotacao-importar-txt">Carregar texto de arquivo (.txt)<input type="file" accept=".txt,text/plain" onChange={async e => {
          const f = e.target.files?.[0]; if (!f) return; const ordem = ++leitura.current; setArquivoErro('');
          if (!/\.txt$/i.test(f.name) || f.size > 200000) { setArquivoErro('Escolha um .txt de até 200 KB.'); return; }
          setLendo(true);
          try { const bytes = await f.arrayBuffer(); let texto: string; try { texto = new TextDecoder('utf-8', { fatal: true }).decode(bytes); } catch { texto = new TextDecoder('windows-1252').decode(bytes); }
            texto = texto.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n'); if (texto.length > 50000 || !texto.trim() || texto.includes('\0')) throw Error('O texto deve ter conteúdo válido de até 50.000 caracteres.');
            if (ordem === leitura.current) setForm(antes => ({ ...antes, descricao: texto, ...(!original && !antes.titulo.trim() ? { titulo: f.name.replace(/\.txt$/i, '').slice(0, 200) } : {}) }));
          } catch (erro) { if (ordem === leitura.current) setArquivoErro(erro instanceof Error ? erro.message : 'Falha na leitura.'); } finally { if (ordem === leitura.current) setLendo(false); }
        }} /></label>{arquivoErro && <p role="alert" className="alert error">{arquivoErro}</p>}
        <label>Etapas (uma por linha)<textarea rows={4} maxLength={200000} value={form.etapasTexto} onChange={e => setForm({ ...form, etapasTexto: e.target.value })} /></label>
        <div className="suporte-form-duplo"><label>Erro apresentado<textarea rows={3} maxLength={20000} value={form.erro || ''} onChange={e => setForm({ ...form, erro: e.target.value })} /></label><label>Solução<textarea rows={3} maxLength={50000} value={form.solucao || ''} onChange={e => setForm({ ...form, solucao: e.target.value })} /></label></div>
        <div className="suporte-form-duplo"><label>Sistema<input maxLength={100} value={form.sistema || ''} onChange={e => setForm({ ...form, sistema: e.target.value })} placeholder="Nome do sistema atendido" /></label><label>Versão aplicável<input maxLength={100} disabled={form.independenteVersao} value={form.versaoSistema || ''} onChange={e => setForm({ ...form, versaoSistema: e.target.value })} placeholder="Ex.: versão conferida no atendimento" /></label></div>
        <label className="suporte-checkbox"><input type="checkbox" checked={form.independenteVersao} onChange={e => setForm({ ...form, independenteVersao: e.target.checked })} />Conferi que esta orientação independe da versão</label>
        <label>Pesquisar cliente de contexto<input type="search" value={buscaCliente} onChange={e => setBuscaCliente(e.target.value)} placeholder="Nome, apelido ou código..." /></label>
        <label>Contexto da anotação<select value={form.clienteId || ''} onChange={e => setForm({ ...form, clienteId: e.target.value ? Number(e.target.value) : null })}><option value="">Orientação geral</option>
          {form.clienteId && !encontrados.some(c => c.id === form.clienteId) && <option value={form.clienteId}>Cliente #{form.clienteId} (selecionado)</option>}
          {encontrados.map(c => <option key={c.id} value={c.id}>#{c.id} — {c.nome}</option>)}</select></label>
        {original && <p className="anotacao-editor-origem">Anotação #{original.id} · revisão {original.revisao}{original.origem ? ` · Origem: ${original.origem} #${original.referenciaOrigem}` : ''}</p>}
        {!revisavel && <p className="anotacao-editor-ajuda">Para marcar como revisada, informe o sistema e a versão ou confira a independência de versão. Em erro e solução, preencha os dois campos.</p>}
      </fieldset>
      {erro && <div role="alert" className="alert error">{erro}{conflito && <><p>Seu texto continua no formulário. Confira a anotação salva antes de substituir o rascunho.</p><button type="button" className="button secondary" disabled={ocupado} onClick={() => void recarregar()}>Carregar versão salva</button></>}</div>}
      <footer className="anotacao-editor-salvar"><button type="submit" className="button secondary" disabled={ocupado || lendo}>{ocupado ? 'Salvando...' : 'Salvar rascunho'}</button><button type="button" className="button primary" disabled={ocupado || lendo || !revisavel || !form.titulo.trim() || !form.descricao.trim() || !form.autor.trim()} onClick={() => void salvar('REVISADO')}>Salvar como revisada</button></footer>
    </form>
  </SuporteModal>;
}
