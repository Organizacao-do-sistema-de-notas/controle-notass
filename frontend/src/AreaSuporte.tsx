import { useState } from 'react';
import { Suporte } from './Suporte';
import type { LeituraAnotacaoIA } from './suporte-api';
import { AcessosRemotos } from './AcessosRemotos';
import { DownloadXml } from './DownloadXml';
import { Ideias } from './Ideias';
import { OrnamentoSuporte } from './OrnamentoSuporte';
import leaoEmpresa from './assets/leao-empresa.png';
import './ferramentas-suporte.css';

export type AbaSuporte = 'anotacoes' | 'acessos' | 'xml' | 'ideias';
export const abasSuporte: Record<AbaSuporte, string> = { anotacoes: 'Anotações de suporte', acessos: 'Acessos remotos', xml: 'Download XML', ideias: 'Ideias' };
function IconeFerramenta({ aba }: { aba: AbaSuporte }) {
  const caminhos = {
    anotacoes: 'M5 4h14v16H5z M8 8h8 M8 12h8 M8 16h5',
    acessos: 'M3 4h18v12H3z M8 20h8 M12 16v4 M8 10h8 M12 6l4 4-4 4',
    xml: 'M12 3v12 M7 10l5 5 5-5 M5 17v4h14v-4',
    ideias: 'M3 4h18v16H3z M9 4v16 M15 4v16 M5 8h2 M11 11h2 M17 8h2',
  };
  return <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d={caminhos[aba]} /></svg>;
}
export function AreaSuporte({ aba, aoAlterarAba, clienteInicial, aoLeituraIA }: { aba: AbaSuporte; aoAlterarAba: (aba: AbaSuporte) => void; clienteInicial: number | null; aoLeituraIA: (leitura: LeituraAnotacaoIA) => void }) {
  const [visitadas, setVisitadas] = useState<AbaSuporte[]>([aba]);
  const montadas = new Set([...visitadas, aba]);
  function abrir(proxima: AbaSuporte) { setVisitadas(anteriores => [...new Set([...anteriores, aba, proxima])]); aoAlterarAba(proxima); }
  return <main className="suporte-workspace">
    <nav className="suporte-menu" aria-label="Ferramentas de suporte">
      <OrnamentoSuporte engrenagem={aba === 'acessos' || aba === 'xml'} />
      <div className="suporte-marca"><img src={leaoEmpresa} alt="Símbolo da empresa: leão" /></div>
      {(Object.entries(abasSuporte) as Array<[AbaSuporte, string]>).map(([id, nome]) => <button type="button" key={id} className="suporte-menu-button" aria-current={aba === id ? 'page' : undefined} onClick={() => abrir(id)}>
        <IconeFerramenta aba={id} />{nome}</button>)}
    </nav>
    <div className="suporte-ferramentas"><header className={aba === 'xml' ? 'suporte-area-titulo visualmente-oculto' : 'suporte-area-titulo'}><h1>Suporte</h1><p>Anotações, acessos e ferramentas para o atendimento.</p></header>
      <div hidden={aba !== 'anotacoes'} className="suporte-ferramenta">{montadas.has('anotacoes') && <Suporte incorporado aoLeituraIA={aoLeituraIA} />}</div>
      <div hidden={aba !== 'acessos'} className="suporte-ferramenta">{montadas.has('acessos') && <AcessosRemotos clienteInicial={clienteInicial} />}</div>
      <div hidden={aba !== 'xml'} className="suporte-ferramenta">{montadas.has('xml') && <DownloadXml />}</div>
      <div hidden={aba !== 'ideias'} className="suporte-ferramenta">{montadas.has('ideias') && <Ideias />}</div>
    </div>
  </main>;
}
