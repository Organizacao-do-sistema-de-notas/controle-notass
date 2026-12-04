import { useEffect, useRef, useState } from 'react';
import { erroDa, suporteApi, type DownloadXml as RespostaDownload, type IdentidadeCertificado } from './suporte-api';

type Config = { fonte: string; configurado: boolean; senhaPadraoConfigurada: boolean; ftps: boolean; ambiente: string; ufs: string[] };
type ArquivoCert = { id: string; nome: string; tamanho: number };
function chavesDaLista(valor: string) {
  return [...new Set(valor.split(/[\r\n;,]+/).map(l => l.replace(/\s/g, '')).filter(Boolean))];
}
function chaveValida(v: string) {
  if (!/^\d{44}$/.test(v) || v.slice(20, 22) !== '55') return false;
  let peso = 2, soma = 0; for (let i = 42; i >= 0; i--) { soma += Number(v[i]) * peso; peso = peso === 9 ? 2 : peso + 1; }
  const resto = soma % 11; return Number(v[43]) === (resto < 2 ? 0 : 11 - resto);
}
export function DownloadXml() {
  const [config, setConfig] = useState<Config | null>(null), [arquivos, setArquivos] = useState<ArquivoCert[]>([]);
  const [fonte, setFonte] = useState<'servidor' | 'arquivo'>('servidor'), [certificadoId, setCertificadoId] = useState(''), [pfxBase64, setPfxBase64] = useState('');
  const [senha, setSenha] = useState(''), [outraSenha, setOutraSenha] = useState(false), [uf, setUf] = useState(''), [chaves, setChaves] = useState('');
  const [identidade, setIdentidade] = useState<IdentidadeCertificado | null>(null), [resultado, setResultado] = useState<RespostaDownload | null>(null);
  const [erro, setErro] = useState(''), [ocupado, setOcupado] = useState(false), [acao, setAcao] = useState(''), [carregando, setCarregando] = useState(true);
  const gravando = useRef(false), ultimaIdentificacao = useRef(''), leituraArquivo = useRef(0);
  const linhas = chavesDaLista(chaves), validas = linhas.filter(chaveValida), invalidas = linhas.length - validas.length;
  async function carregarCertificados() {
    setCarregando(true); setErro('');
    try {
      const cfg = await suporteApi<Config>('/xml/config'); setConfig(cfg);
      if (cfg.configurado) setArquivos((await suporteApi<{ arquivos: ArquivoCert[] }>('/xml/certificados')).arquivos);
      else setFonte('arquivo');
    } catch (e) { setErro(erroDa(e)); } finally { setCarregando(false); }
  }
  useEffect(() => { void carregarCertificados(); }, []);
  useEffect(() => {
    if (!ocupado) return;
    const proteger = (e: BeforeUnloadEvent) => { e.preventDefault(); e.returnValue = ''; };
    window.addEventListener('beforeunload', proteger); return () => window.removeEventListener('beforeunload', proteger);
  }, [ocupado]);
  function dadosCertificado() { return { ...(fonte === 'servidor' ? { certificadoId } : { pfxBase64 }), ...(!config?.senhaPadraoConfigurada || outraSenha ? { senha } : {}) }; }
  const assinatura = `${fonte}|${certificadoId}|${pfxBase64}|${senha}|${outraSenha}`;
  async function identificar() {
    if (gravando.current) return;
    gravando.current = true; setOcupado(true); setAcao('Lendo certificado...'); setErro(''); setIdentidade(null);
    try { const r = await suporteApi<IdentidadeCertificado>('/xml/certificado', 'POST', dadosCertificado()); setIdentidade(r); ultimaIdentificacao.current = assinatura; if (r.uf) setUf(r.uf); }
    catch (e) { setErro(erroDa(e)); } finally { gravando.current = false; setOcupado(false); setAcao(''); }
  }
  function baixarArquivo(r: RespostaDownload) {
    if (!r.arquivoBase64) return;
    const binario = atob(r.arquivoBase64), bytes = Uint8Array.from(binario, c => c.charCodeAt(0));
    const url = URL.createObjectURL(new Blob([bytes], { type: 'application/zip' }));
    const a = document.createElement('a'); a.href = url; a.download = r.nomeArquivo; a.click(); window.setTimeout(() => URL.revokeObjectURL(url), 10000);
  }
  async function baixar() {
    if (gravando.current || !identidade || assinatura !== ultimaIdentificacao.current) return;
    gravando.current = true; setOcupado(true); setAcao('Consultando as chaves na SEFAZ. Aguarde a conclusão do lote...'); setErro(''); setResultado(null);
    try { const r = await suporteApi<RespostaDownload>('/xml/baixar', 'POST', { ...dadosCertificado(), uf, chaves, impressaoConfirmada: identidade.impressaoDigital }); setResultado(r); setIdentidade({ ...identidade, limite: r.limite }); baixarArquivo(r); }
    catch (e) { setErro(erroDa(e)); } finally { gravando.current = false; setOcupado(false); setAcao(''); }
  }
  const certAtual = identidade && assinatura === ultimaIdentificacao.current;
  const temCertificado = fonte === 'servidor' ? Boolean(certificadoId) : Boolean(pfxBase64);
  return <section aria-label="Download de XMLs">
    <div className="ferramenta-cabecalho"><div><h2>Download XML</h2><p>Consulte NF-e de entrada pelo certificado do cliente e pelas chaves de acesso.</p></div><span className="ferramenta-badge">NF-e · modelo 55</span></div>
    <div className="xml-layout"><form className="xml-formulario panel" onSubmit={e => { e.preventDefault(); void baixar(); }}>
      <fieldset disabled={ocupado || carregando}>
        <legend>Certificado digital A1 (.pfx / .p12)</legend>
        <div className="xml-fonte"><label><input type="radio" name="fonte-certificado" checked={fonte === 'servidor'} disabled={!config?.configurado} onChange={() => setFonte('servidor')} />Pasta de certificados do servidor</label><label><input type="radio" name="fonte-certificado" checked={fonte === 'arquivo'} onChange={() => setFonte('arquivo')} />Escolher arquivo neste computador</label></div>
        {fonte === 'servidor' ? <label>Certificado<select value={certificadoId} onChange={e => setCertificadoId(e.target.value)}><option value="">Selecione o certificado do cliente...</option>{arquivos.map(a => <option key={a.id} value={a.id}>{a.nome}</option>)}</select></label>
          : <label>Arquivo do certificado<input type="file" accept=".pfx,.p12" onChange={async e => {
            const sequencia = ++leituraArquivo.current; const f = e.target.files?.[0]; setPfxBase64(''); setIdentidade(null); if (!f) return;
            if (f.size > 2 * 1024 * 1024 || !/\.(pfx|p12)$/i.test(f.name)) { setErro('Selecione um certificado .pfx/.p12 de até 2 MiB.'); return; }
            const leitor = new FileReader(); leitor.onload = () => { if (sequencia === leituraArquivo.current) setPfxBase64(String(leitor.result).split(',')[1] || ''); }; leitor.onerror = () => { if (sequencia === leituraArquivo.current) setErro('Não foi possível ler o arquivo.'); }; leitor.readAsDataURL(f);
          }} /></label>}
        <button type="button" className="button secondary" onClick={() => void carregarCertificados()}>Atualizar certificados</button>
        {config?.senhaPadraoConfigurada && <label className="suporte-checkbox"><input type="checkbox" checked={outraSenha} onChange={e => setOutraSenha(e.target.checked)} />Usar outra senha (a senha padrão já está configurada)</label>}
        {(!config?.senhaPadraoConfigurada || outraSenha) && <label>Senha do certificado<input type="password" autoComplete="off" maxLength={256} value={senha} onChange={e => setSenha(e.target.value)} /></label>}
        <button type="button" className="button secondary" disabled={!temCertificado} onClick={() => void identificar()}>Ler certificado e identificar CNPJ</button>
        <div className="suporte-form-duplo"><label>CNPJ da empresa<input readOnly value={certAtual ? identidade.cnpj : ''} placeholder="Identificado pelo certificado" /></label><label>UF do cliente<select value={uf} onChange={e => setUf(e.target.value)}><option value="">Selecione...</option>{config?.ufs.map(u => <option key={u} value={u}>{u}</option>)}</select></label></div>
        {certAtual && <p className="xml-identidade">{identidade.razaoSocial}<br />Válido até {new Date(identidade.validoAte).toLocaleDateString('pt-BR')}</p>}
        <label>Chaves de acesso <span className="xml-contador">{validas.length} válida(s){invalidas ? ` · ${invalidas} inválida(s)` : ''}</span><textarea rows={9} maxLength={20000} value={chaves} onChange={e => setChaves(e.target.value)} placeholder="Cole as chaves de acesso, uma por linha..." /></label>
        <p className="xml-regra">A SEFAZ permite até 20 consultas individuais por hora e por CNPJ. O XML completo depende da autorização desse certificado. Resumos e chaves não liberadas serão identificados no resultado.</p>
        <button type="submit" className="button primary xml-iniciar" disabled={!certAtual || !uf || !validas.length || invalidas > 0 || (identidade?.limite.disponiveis ?? 0) === 0}>Iniciar download ↓</button>
      </fieldset>
    </form>
    <aside className="panel xml-status" aria-label="Resultado do download"><h3>Status</h3><span className="xml-ambiente">{config?.ambiente || 'Aguardando configuração'}</span>
      {acao && <p role="status">{acao}</p>}{erro && <p className="alert error" role="alert">{erro}</p>}
      {certAtual && <p>Consultas disponíveis: <strong>{identidade.limite.disponiveis}/20</strong>{identidade.limite.bloqueadaAte && <><br />Aguarde até {new Date(identidade.limite.bloqueadaAte).toLocaleTimeString('pt-BR')}</>}</p>}
      {!resultado && !ocupado && !erro && <p className="xml-aguardando">Aguardando as chaves e o certificado...</p>}
      {resultado && <><strong>{resultado.baixados} XML(s) baixado(s) de {resultado.total} chave(s)</strong>{resultado.arquivoBase64 && <button type="button" className="button secondary" onClick={() => baixarArquivo(resultado)}>Salvar ZIP novamente</button>}
        <ol>{resultado.resultados.map(r => <li key={r.chave} className={`xml-resultado ${r.status.toLowerCase()}`}><strong>{r.chave}</strong><span>{r.mensagem}</span>{r.cStat && <small>SEFAZ: {r.cStat}</small>}</li>)}</ol></>}
    </aside></div>
  </section>;
}
