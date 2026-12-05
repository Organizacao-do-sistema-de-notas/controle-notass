import type { Anotacao } from './conhecimento-api';
import { textoAnotacao } from './texto-anotacao';
export const sistemasAnotacao = ['Master Blue', 'Master Web', 'MasterNew'] as const;
export function sistemaAnotacao(valor: string | null | undefined): string {
  const chave = (valor || '').toLowerCase().replace(/[\s_-]/g, '');
  return chave === 'masterblue' ? 'Master Blue' : chave === 'masterweb' ? 'Master Web' : chave === 'masternew' ? 'MasterNew' : '';
}
export function descricaoAnotacao(nota: Pick<Anotacao, 'descricao' | 'etapas' | 'solucao' | 'origem'>): string {
  const ler = (s: string) => textoAnotacao(s, nota.origem), blocos = [ler(nota.descricao)];
  if (nota.etapas.length) blocos.push(nota.etapas.map((s, i) => `${i + 1}. ${ler(s)}`).join('\n'));
  if (nota.solucao && ler(nota.solucao).trim() !== blocos[0].trim()) blocos.push(ler(nota.solucao));
  return blocos.join('\n\n');
}
