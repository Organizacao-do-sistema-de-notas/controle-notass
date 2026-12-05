import { useEffect, useRef, useState } from 'react';
import './xml.css';
import { erroDa, suporteApi, type DownloadXml as RespostaDownload, type IdentidadeCertificado, type LimiteXml } from './suporte-api';

type Config = { fonte: string; configurado: boolean; senhaPadraoConfigurada: boolean; ftps: boolean; ambiente: string; ufs: string[] };
type ArquivoCert = { id: string; nome: string; tamanho: number };
type Identificacao = { assinatura: string; dados: IdentidadeCertificado };
function chavesDaLista(valor: string) {
  return [...new Set(valor.split(/[\r\n;,]+/).map(l => l.replace(/\s/g, '')).filter(Boolean))];
}
function chaveValida(v: string) {
  if (!/^\d{44}$/.test(v) || v.slice(20, 22) !== '55') return false;
  let peso = 2, soma = 0;
  for (let i = 42; i >= 0; i--) { soma += Number(v[i]) * peso; peso = peso === 9 ? 2 : peso + 1; }
  const resto = soma % 11;
  return Number(v[43]) === (resto < 2 ? 0 : 11 - resto);
}
function IconeXml({ tipo }: { tipo: 'arquivo' | 'senha' | 'empresa' | 'download' | 'status' }) {
  const caminhos = {
    arquivo: 'M6 3h8l4 4v14H6z M14 3v5h4 M9 12h6 M9 16h6',
    senha: 'M14 8l7-7 M17 5l3 3 M8 8a6 6 0 1 0 0 12 6 6 0 0 0 0-12',
    empresa: 'M4 21V7h7v14 M11 3h9v18 M2 21h20 M7 10v1 M7 14v1 M14 7h3 M14 11h3 M14 15h3',
    download: 'M5 5h14v16H5z M8 3v4 M16 3v4 M5 10h14 M12 12v6 M9 15l3 3 3-3',
    status: 'M9 12l2 2 4-4 M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0',
  };
  return <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d={caminhos[tipo]} /></svg>;
}
const cnpjFormatado = (v: string) => v.replace(/^(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})$/, '$1.$2.$3/$4-$5');

export function DownloadXml() {
  const [config, setConfig] = useState<Config | null>(null), [arquivos, setArquivos] = useState<ArquivoCert[]>([]);
  const [fonte, setFonte] = useState<'servidor' | 'arquivo'>('arquivo'), [certificadoId, setCertificadoId] = useState(''), [pfxBase64, setPfxBase64] = useState('');
  const [senha, setSenha] = useState(''), [outraSenha, setOutraSenha] = useState(false), [chaves, setChaves] = useState('');
  const [identificacao, setIdentificacao] = useState<Identificacao | null>(null), [resultado, setResultado] = useState<RespostaDownload | null>(null);
  const [erroArquivo, setErroArquivo] = useState('');
  const [erroConfig, setErroConfig] = useState(''), [erroCertificado, setErroCertificado] = useState(''), [erroDownload, setErroDownload] = useState('');
  const [carregando, setCarregando] = useState(true), [lendoArquivo, setLendoArquivo] = useState(false), [identificando, setIdentificando] = useState(false), [baixando, setBaixando] = useState(false);
  const [carregandoLista, setCarregandoLista] = useState(false), [atualizandoLimite, setAtualizandoLimite] = useState(false);
  const [revisaoConfig, setRevisaoConfig] = useState(0), [revisaoLista, setRevisaoLista] = useState(0), [tentativa, setTentativa] = useState(0);
  const gravando = useRef(false), leituraArquivo = useRef(0), leituraCertificado = useRef(0);
  const usarSenhaPadrao = Boolean(config?.senhaPadraoConfigurada && !outraSenha);
  const dadosCertificado = { ...(fonte === 'servidor' ? { certificadoId } : { pfxBase64 }), ...(!usarSenhaPadrao ? { senha } : {}) };
  const assinatura = JSON.stringify(dadosCertificado), assinaturaAtual = useRef(assinatura);
  assinaturaAtual.current = assinatura;
  const identidade = identificacao?.assinatura === assinatura ? identificacao.dados : null;
  const temCertificado = fonte === 'servidor' ? Boolean(certificadoId) : Boolean(pfxBase64);
  const temSenha = usarSenhaPadrao || Boolean(senha);
  const linhas = chavesDaLista(chaves), validas = linhas.filter(chaveValida), invalidas = linhas.length - validas.length;

  useEffect(() => {
    const abortar = new AbortController(); setCarregando(true); setErroConfig('');
    void suporteApi<Config>('/xml/config', 'GET', undefined, abortar.signal).then(r => { if (!abortar.signal.aborted) setConfig(r); })
      .catch(e => { if (!abortar.signal.aborted) setErroConfig(erroDa(e)); }).finally(() => { if (!abortar.signal.aborted) setCarregando(false); });
    return () => abortar.abort();
  }, [revisaoConfig]);
  useEffect(() => {
    if (fonte !== 'servidor' || !config?.configurado) return;
    const abortar = new AbortController(); setCarregandoLista(true); setErroDownload('');
    void suporteApi<{ arquivos: ArquivoCert[] }>('/xml/certificados', 'GET', undefined, abortar.signal)
      .then(r => { if (!abortar.signal.aborted) setArquivos(r.arquivos); }).catch(e => { if (!abortar.signal.aborted) setErroDownload(erroDa(e)); })
      .finally(() => { if (!abortar.signal.aborted) setCarregandoLista(false); });
    return () => abortar.abort();
  }, [fonte, config?.configurado, revisaoLista]);
  useEffect(() => {
    const ordem = ++leituraCertificado.current, abortar = new AbortController();
    setErroCertificado(''); setErroDownload(''); setResultado(null);
    if (carregando || !temCertificado || !temSenha) { setIdentificando(false); return; }
    setIdentificando(true);
    // Só a identificação da seleção atual pode preencher o CNPJ.
    const timer = window.setTimeout(() => {
      void suporteApi<IdentidadeCertificado>('/xml/certificado', 'POST', JSON.parse(assinatura), abortar.signal).then(r => {
        if (abortar.signal.aborted || ordem !== leituraCertificado.current) return;
        setIdentificacao({ assinatura, dados: r });
      }).catch(e => { if (!abortar.signal.aborted && ordem === leituraCertificado.current) setErroCertificado(erroDa(e)); })
        .finally(() => { if (!abortar.signal.aborted && ordem === leituraCertificado.current) setIdentificando(false); });
    }, 500);
    return () => { window.clearTimeout(timer); abortar.abort(); };
  }, [assinatura, carregando, temCertificado, temSenha, tentativa]);
  useEffect(() => {
    if (!baixando) return;
    const proteger = (e: BeforeUnloadEvent) => { e.preventDefault(); e.returnValue = ''; };
    window.addEventListener('beforeunload', proteger); return () => window.removeEventListener('beforeunload', proteger);
  }, [baixando]);

  function escolherArquivo(f: File | undefined) {
    const sequencia = ++leituraArquivo.current;
    setPfxBase64(''); setIdentificacao(null); setErroCertificado(''); setErroArquivo(''); setResultado(null); setLendoArquivo(false);
    if (!f) return;
    if (f.size > 2 * 1024 * 1024 || !/\.(pfx|p12)$/i.test(f.name)) { setErroArquivo('Selecione um certificado .pfx/.p12 de até 2 MiB.'); return; }
    const leitor = new FileReader(); setLendoArquivo(true);
    leitor.onload = () => { if (sequencia === leituraArquivo.current) { setPfxBase64(String(leitor.result).split(',')[1] || ''); setLendoArquivo(false); } };
    leitor.onerror = () => { if (sequencia === leituraArquivo.current) { setErroArquivo('Não foi possível ler o arquivo.'); setLendoArquivo(false); } };
    leitor.readAsDataURL(f);
  }
  function baixarArquivo(r: RespostaDownload) {
    if (!r.arquivoBase64) return;
    const binario = atob(r.arquivoBase64), bytes = Uint8Array.from(binario, c => c.charCodeAt(0));
    const url = URL.createObjectURL(new Blob([bytes], { type: 'application/zip' }));
    const a = document.createElement('a'); a.href = url; a.download = r.nomeArquivo; a.click(); window.setTimeout(() => URL.revokeObjectURL(url), 10000);
  }
  const podeBaixar = Boolean(identidade && !identificando && !lendoArquivo && !atualizandoLimite && validas.length && !invalidas && linhas.length <= 200 && identidade.limite.disponiveis > 0);
  async function baixar() {
    if (gravando.current || !podeBaixar || !identidade) return;
    gravando.current = true; setBaixando(true); setErroDownload(''); setResultado(null);
    try {
      const r = await suporteApi<RespostaDownload>('/xml/baixar', 'POST', { ...dadosCertificado, chaves, impressaoConfirmada: identidade.impressaoDigital });
      setResultado(r); setIdentificacao(atual => atual?.assinatura === assinatura ? { ...atual, dados: { ...atual.dados, limite: r.limite } } : atual); baixarArquivo(r);
    } catch (e) { setErroDownload(erroDa(e)); } finally { gravando.current = false; setBaixando(false); }
  }
  async function atualizarLimite() {
    if (!identidade || atualizandoLimite) return;
    setAtualizandoLimite(true); setErroDownload('');
    try {
      const limite = await suporteApi<LimiteXml>(`/xml/limite?cnpj=${identidade.cnpj}`);
      setIdentificacao(atual => atual?.assinatura === assinatura ? { ...atual, dados: { ...atual.dados, limite } } : atual);
    } catch (e) { if (assinaturaAtual.current === assinatura) setErroDownload(erroDa(e)); } finally { setAtualizandoLimite(false); }
  }

  return <section aria-label="Download de XMLs" className="xml-area">
    <div className="xml-navegacao"><h2 className="xml-tipo-ativo"><IconeXml tipo="arquivo" />NF-e de entrada</h2><span>Modelo 55</span></div>
    <div className="xml-layout">
      <form className="xml-formulario panel" onSubmit={e => { e.preventDefault(); void baixar(); }}>
        <fieldset disabled={baixando || carregando}>
          <legend className="visualmente-oculto">Download XML pelo certificado digital do cliente</legend>
          <div className="xml-certificado">
            <label className="xml-cert-local" hidden={fonte !== 'arquivo'}><span>Certificado digital A1 (.pfx / .p12)</span><input aria-label="Arquivo do certificado" type="file" accept=".pfx,.p12" onChange={e => escolherArquivo(e.target.files?.[0])} /></label>
            <label hidden={fonte !== 'servidor'}>Certificado digital A1 do servidor<select aria-label="Certificado do servidor" value={certificadoId} disabled={carregandoLista} onChange={e => setCertificadoId(e.target.value)}><option value="">Selecione o certificado do cliente...</option>{arquivos.map(a => <option key={a.id} value={a.id}>{a.nome}</option>)}</select></label>
            {config?.configurado && <details className="xml-opcoes-servidor"><summary>Certificados do servidor</summary><div className="xml-fonte">
              <label><input type="radio" name="fonte-certificado" checked={fonte === 'arquivo'} onChange={() => setFonte('arquivo')} />Escolher arquivo neste computador</label>
              <label><input type="radio" name="fonte-certificado" checked={fonte === 'servidor'} onChange={() => { setErroArquivo(''); setFonte('servidor'); }} />Pasta de certificados do servidor</label>
              {fonte === 'servidor' && <button type="button" className="xml-link" disabled={carregandoLista} onClick={() => setRevisaoLista(v => v + 1)}>{carregandoLista ? 'Carregando...' : 'Atualizar certificados'}</button>}
            </div></details>}
          </div>
          <div className="xml-dados-empresa">
            <div className="xml-campo-senha"><label htmlFor="xml-senha">Senha do certificado</label><div className="xml-input-icone"><IconeXml tipo="senha" /><input id="xml-senha" type="password" autoComplete="off" maxLength={256} readOnly={usarSenhaPadrao} value={usarSenhaPadrao ? '' : senha} placeholder="••••••••" onChange={e => setSenha(e.target.value)} /></div>
              {config?.senhaPadraoConfigurada && <label className="suporte-checkbox xml-outra-senha"><input type="checkbox" checked={outraSenha} onChange={e => setOutraSenha(e.target.checked)} />Usar outra senha</label>}
            </div>
            <div><label htmlFor="xml-cnpj">CNPJ da empresa</label><div className="xml-input-icone"><IconeXml tipo="empresa" /><input id="xml-cnpj" readOnly value={identidade ? cnpjFormatado(identidade.cnpj) : ''} placeholder={identificando ? 'Identificando CNPJ...' : '00.000.000/0000-00'} aria-busy={identificando} /></div>
              {identificando && <small className="xml-identificando" role="status">Identificando certificado...</small>}
            </div>
          </div>
          {identidade && <div className="xml-identidade"><span>{identidade.razaoSocial}</span><span>Válido até {new Date(identidade.validoAte).toLocaleDateString('pt-BR')}</span>
          </div>}
          {(erroArquivo || erroCertificado) && <div className="xml-erro-certificado"><p className="alert error" role="alert">{erroArquivo || erroCertificado}</p>{!erroArquivo && temCertificado && temSenha && <button type="button" className="xml-link" onClick={() => setTentativa(v => v + 1)}>Tentar identificar novamente</button>}</div>}
          <div className="xml-chaves"><div className="xml-chaves-titulo"><label htmlFor="xml-chaves">Chaves de acesso</label><span className={`xml-contador${invalidas ? ' invalido' : ''}`}>{validas.length} válida(s){invalidas ? ` · ${invalidas} inválida(s)` : ''}</span></div>
            <textarea id="xml-chaves" rows={9} maxLength={20000} value={chaves} onChange={e => setChaves(e.target.value)} placeholder="Cole a lista de chaves aqui..." />
            {linhas.length > 200 && <p role="alert" className="alert error">Informe até 200 chaves por lista.</p>}
          </div>
          <button type="submit" className="button primary xml-iniciar" disabled={!podeBaixar || baixando}><IconeXml tipo="download" />{baixando ? 'Consultando SEFAZ...' : 'Iniciar download'}</button>
        </fieldset>
      </form>
      <aside className={`panel xml-status${resultado ? ' tem-resultados' : ''}`} aria-label="Resultado do download">
        <header><h3><IconeXml tipo="status" />Status</h3><span className="xml-ambiente">{config?.ambiente || 'Carregando...'}</span></header>
        {baixando && <p className="xml-andamento" role="status">Consultando as chaves na SEFAZ. Aguarde a conclusão do lote...</p>}
        {erroConfig && <div role="alert"><p className="alert error">{erroConfig}</p><button type="button" className="xml-link" onClick={() => setRevisaoConfig(v => v + 1)}>Tentar carregar configurações</button></div>}
        {erroDownload && <p className="alert error" role="alert">{erroDownload}</p>}
        {!resultado && !baixando && !erroDownload && !erroConfig && <p className="xml-aguardando">{lendoArquivo ? 'Lendo arquivo...' : identificando ? 'Identificando certificado...' : atualizandoLimite ? 'Atualizando limite...' : erroArquivo || erroCertificado ? 'Confira o certificado selecionado.' : !identidade ? 'Selecione o certificado e informe a senha.' : !linhas.length ? 'Informe as chaves de acesso.' : invalidas || linhas.length > 200 ? 'Confira a lista de chaves.' : identidade.limite.disponiveis <= 0 ? 'Aguarde o limite da SEFAZ para este CNPJ.' : 'Pronto para consultar.'}</p>}
        {resultado && <div className="xml-lista-resultados"><strong>{resultado.baixados} XML(s) baixado(s) de {resultado.total} chave(s)</strong>
          {resultado.arquivoBase64 && <button type="button" className="xml-link" onClick={() => baixarArquivo(resultado)}>Salvar ZIP novamente</button>}
          <ol>{resultado.resultados.map(r => <li key={r.chave} className={`xml-resultado ${r.status.toLowerCase()}`}><strong>{r.status === 'BAIXADO' ? 'Baixado' : r.status === 'RESUMO' ? 'Resumo disponível' : r.status === 'NAO_CONSULTADO' ? 'Não consultado' : r.status === 'ERRO' ? 'Falha na consulta' : 'Não disponibilizado'}</strong><code>{r.chave}</code><span>{r.mensagem}</span>{r.cStat && <small>SEFAZ: {r.cStat}</small>}</li>)}</ol>
        </div>}
        <footer className="xml-cota">
          {identidade && <><p>Consultas disponíveis: <strong>{identidade.limite.disponiveis}/20</strong>{identidade.limite.bloqueadaAte && <><br />Aguarde até {new Date(identidade.limite.bloqueadaAte).toLocaleTimeString('pt-BR')}</>}</p><button type="button" className="xml-link" disabled={baixando || identificando || atualizandoLimite} onClick={() => void atualizarLimite()}>{atualizandoLimite ? 'Atualizando...' : 'Atualizar limite'}</button></>}
          <p>Até 20 consultas individuais por hora por CNPJ. O XML completo depende da liberação da SEFAZ.</p>
        </footer>
      </aside>
    </div>
  </section>;
}
