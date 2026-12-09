import { useRef, useState } from "react";

import { useSessao } from "./Sessao";
import { App } from "./App";
import { ExcelViewV2 } from "./ExcelViewV2";
import { Cadastros, type AbaCadastro } from "./Cadastros";
import { MenuCadastros } from "./MenuCadastros";
import { SeletorMes } from "./SeletorMes";
import { competenciaRapida } from "./meses";
import { ConsultaMeses } from "./ConsultaMeses";
import { AreaSuporte, type AbaSuporte } from "./AreaSuporte";
import { AcessosDoCliente } from "./AcessosRemotos";
import { AssistenteIA } from "./AssistenteIA";
import type { LeituraAnotacaoIA } from "./suporte-api";
import "./areas-sistema.css";

type ModoTela = "painel" | "excel";
type AreaSistema = "controle" | "suporte";

export function RootApp() {
  const { usuario, sair } = useSessao();
  const [saindo, setSaindo] = useState(false), [erroSaida, setErroSaida] = useState('');
  const [area, setArea] = useState<AreaSistema>(() => localStorage.getItem("controle-notas-area") === "suporte" ? "suporte" : "controle");
  const [abaSuporte, setAbaSuporte] = useState<AbaSuporte>(() => {
    const v = localStorage.getItem('controle-notas-suporte-aba'); return v === 'acessos' || v === 'xml' || v === 'ideias' ? v : 'anotacoes';
  });
  const [suporteVisitado, setSuporteVisitado] = useState(area === 'suporte');
  const [assistenteAberto, setAssistenteAberto] = useState(false);
  const [leituraIA, setLeituraIA] = useState<LeituraAnotacaoIA>({ anotacao: null, carregando: false });
  const leituraAtiva = area === 'suporte' && abaSuporte === 'anotacoes' ? leituraIA : { anotacao: null, carregando: false };
  const [acessosCliente, setAcessosCliente] = useState<{ id: number; nome: string } | null>(null);
  const [clienteParaVincular, setClienteParaVincular] = useState<number | null>(null);
  const [competenciaPainel, setCompetenciaPainel] = useState(() => competenciaRapida(localStorage.getItem('controle-notas-painel-mes')));
  const [cadastroAberto, setCadastroAberto] = useState<AbaCadastro | null>(null);
  const [consultaAberta, setConsultaAberta] = useState(false);
  const [revisaoCadastros, setRevisaoCadastros] = useState(0);
  const botaoCadastros = useRef<HTMLButtonElement>(null);
  const [pendenciasExcel, setPendenciasExcel] = useState({ gravando: false, rascunhos: false });
  const [pendenciasPainel, setPendenciasPainel] = useState({ gravando: false, rascunhos: false });
  const [modo, setModo] = useState<ModoTela>(() => {
    return localStorage.getItem("controle-notas-modo") === "excel" ? "excel" : "painel";
  });
  const [competenciaExcel, setCompetenciaExcel] = useState(() => {
    return competenciaRapida(localStorage.getItem("controle-notas-excel-mes"));
  });

  function podeSairDoControle() {
    const pendencias = modo === "excel" ? pendenciasExcel : pendenciasPainel;
    const nome = modo === "excel" ? "Excel" : "Painel";
    return !pendencias.gravando && (!pendencias.rascunhos || window.confirm(`Há alterações ainda não salvas no ${nome}. Deseja sair e descartar os rascunhos?`));
  }

  function trocarArea(novaArea: AreaSistema) {
    if (novaArea === area) return true;
    if (area === "controle" && !podeSairDoControle()) return false;
    if (novaArea === 'suporte') setSuporteVisitado(true);
    setArea(novaArea);
    localStorage.setItem("controle-notas-area", novaArea);
    return true;
  }

  function trocarAbaSuporte(aba: AbaSuporte) { setAbaSuporte(aba); localStorage.setItem('controle-notas-suporte-aba', aba); }

  function trocarModo(novoModo: ModoTela) {
    if (novoModo !== modo && !podeSairDoControle()) return;
    setModo(novoModo);
    localStorage.setItem("controle-notas-modo", novoModo);
  }

  function trocarCompetencia(valor: string) {
    setCompetenciaExcel(valor);
    localStorage.setItem("controle-notas-excel-mes", valor);
  }

  return (
    <>
      <div className={assistenteAberto ? 'sistema-conteudo assistente-aberto' : 'sistema-conteudo'}>
      <nav className="mode-switcher" aria-label="Alternar visualização do sistema">
        <div className="mode-switcher-inner">
          <div className="mode-switcher-left">
            <div className="mode-switcher-copy">
              <strong>{area === "controle" ? "Visualização" : "Suporte"}</strong>
              <span>{area === "controle" ? "Escolha como acompanhar o mês" : "Anotações para o atendimento"}</span>
            </div>

            {area === "controle" && modo === "excel" && (
              <SeletorMes valor={competenciaExcel} aoAlterar={trocarCompetencia} rotulo="Mês"
                contexto="Excel" nomeAcessivel="Selecionar mês da visão Excel" />
            )}
          </div>

          <nav className="area-switcher" aria-label="Áreas do sistema">
            <button type="button" className="area-button" aria-current={area === "suporte" ? "page" : undefined}
              disabled={area === "controle" && (modo === "excel" ? pendenciasExcel.gravando : pendenciasPainel.gravando)}
              onClick={() => trocarArea("suporte")}>Suporte</button>
            <button type="button" className="area-button" aria-current={area === "controle" ? "page" : undefined}
              onClick={() => trocarArea("controle")}>Controle</button>
          </nav>

          <div className="mode-switcher-actions">
            <button type="button" className="assistente-abrir" aria-label={assistenteAberto ? 'Ocultar assistente IA' : 'Abrir assistente IA'} title="Assistente IA"
              aria-expanded={assistenteAberto} onClick={() => setAssistenteAberto(v => !v)}>✧ IA</button>
            {area === "controle" && <div className="mode-switcher-segmented">
              <button
                type="button"
                className={modo === "painel" ? "mode-button active" : "mode-button"}
                disabled={modo === "excel" && pendenciasExcel.gravando}
                onClick={() => trocarModo("painel")}
              >
                Painel
              </button>
              <button
                type="button"
                className={modo === "excel" ? "mode-button active" : "mode-button"}
                disabled={modo === "painel" && pendenciasPainel.gravando}
                onClick={() => trocarModo("excel")}
              >
                Excel
              </button>
            </div>}
            {!usuario && <a href="/login" className="sessao-entrar" onClick={e => { if (area === 'controle' && !podeSairDoControle()) e.preventDefault(); }}>Entrar</a>}
            {usuario && <div className="sessao-conta"><span title={usuario.login || usuario.email || usuario.nome}>{usuario.nome}</span><button type="button" disabled={saindo} onClick={() => {
              if (area === 'controle' && !podeSairDoControle()) return;
              setSaindo(true); setErroSaida(''); void sair().catch(e => { setErroSaida(e instanceof Error ? e.message : 'Não foi possível sair.'); setSaindo(false); });
            }}>{saindo ? 'Saindo...' : 'Sair'}</button></div>}
            <MenuCadastros aoAbrir={setCadastroAberto} aoConsultarMeses={() => setConsultaAberta(true)} refBotao={botaoCadastros} />
          </div>
        </div>
      </nav>

      {erroSaida && <p className="alert error" role="alert">{erroSaida}</p>}
      <div hidden={area !== 'suporte'} className="area-suporte-conteudo">{suporteVisitado && <AreaSuporte aba={abaSuporte} aoAlterarAba={trocarAbaSuporte} clienteInicial={clienteParaVincular} aoLeituraIA={setLeituraIA} />}</div>
      {area === 'controle' && (modo === "painel" ? <App revisaoCadastros={revisaoCadastros} aoPendenciasAlteradas={setPendenciasPainel} aoCompetenciaAlterada={setCompetenciaPainel} aoAbrirAcessos={setAcessosCliente} /> : <ExcelViewV2 competencia={competenciaExcel} aoPendenciasAlteradas={setPendenciasExcel} />)}
      {consultaAberta && <ConsultaMeses aoFechar={() => {
        setConsultaAberta(false);
        requestAnimationFrame(() => botaoCadastros.current?.focus());
      }} />}
      {cadastroAberto && <Cadastros abaInicial={cadastroAberto}
        aoFechar={() => {
          setCadastroAberto(null);
          requestAnimationFrame(() => botaoCadastros.current?.focus());
        }}
        aoAtualizar={() => setRevisaoCadastros(valor => valor + 1)} />}
      {acessosCliente && <AcessosDoCliente cliente={acessosCliente} aoFechar={() => setAcessosCliente(null)} aoCadastrar={id => {
        if (!trocarArea('suporte')) return;
        setAcessosCliente(null); setClienteParaVincular(id); trocarAbaSuporte('acessos');
      }} />}
      </div>
      <AssistenteIA leitura={leituraAtiva} aberto={assistenteAberto} aoFechar={() => setAssistenteAberto(false)} contexto={{ area, tela: area === 'controle' ? modo : abaSuporte,
        ...(area === 'controle' ? { competencia: modo === 'excel' ? competenciaExcel : competenciaPainel } : {}),
        ...(leituraAtiva.anotacao ? { anotacaoId: leituraAtiva.anotacao.id, revisaoAnotacao: leituraAtiva.anotacao.revisao } : {}) }} />
    </>
  );
}
