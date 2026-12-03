import { createHash } from 'node:crypto';
import { TextDecoder } from 'node:util';
import { autor, campos, objeto, validarDados } from './validacao.ts';
import type { DadosAnotacao } from './validacao.ts';

export const LIMITE_ARQUIVO_ANOTACOES = 6 * 1024 * 1024;
export type RegistroImportacao = { linha?: number; dados: DadosAnotacao };
export type LoteAnotacoes = { hashArquivo: string; registros: RegistroImportacao[] };
export function lerLoteAnotacoes(arquivo: Uint8Array): LoteAnotacoes {
  if (!arquivo.length || arquivo.length > LIMITE_ARQUIVO_ANOTACOES) throw Error('Arquivo de anotações vazio ou acima do limite de 6 MiB.');
  let valor: unknown;
  try { valor = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(arquivo)); }
  catch { throw Error('Arquivo inválido: informe o JSON UTF-8 preparado para as anotações.'); }
  const raiz = objeto(valor, ['versaoFormato', 'status', 'origemSha256', 'observacao', 'registros', 'validacao']);
  if (raiz.versaoFormato !== 1 || (raiz.status !== undefined && raiz.status !== 'PREPARADO_NAO_IMPORTADO')) throw Error('Formato de anotações inválido. Acessos remotos não fazem parte desta importação.');
  if (!Array.isArray(raiz.registros) || !raiz.registros.length || raiz.registros.length > 200) throw Error('Informe um lote com 1 a 200 anotações.');
  const chaves = new Set<string>();
  const registros = raiz.registros.map((valor, indice): RegistroImportacao => {
    try {
      const registro = objeto(valor, ['arquivoOrigem', 'abaOrigem', 'linhaOrigem', 'registroOriginal', 'revisoesPendentes', 'rascunhoParaAPI']);
      if (registro.linhaOrigem !== undefined && (typeof registro.linhaOrigem !== 'number' || !Number.isSafeInteger(registro.linhaOrigem) || registro.linhaOrigem < 1)) throw Error('Linha de origem inválida.');
      const corpo = objeto(registro.rascunhoParaAPI, [...campos, 'autor']);
      autor(corpo.autor);
      const dados = validarDados(corpo);
      if (dados.estado !== 'RASCUNHO' || dados.clienteId !== null) throw Error('Esta importação aceita apenas rascunhos gerais, sem criar ou vincular clientes.');
      if (!dados.origem || !dados.referenciaOrigem) throw Error('Cada anotação precisa de origem e referenciaOrigem.');
      if (Buffer.byteLength(JSON.stringify(corpo), 'utf8') > 512 * 1024) throw Error('A anotação excede o limite de 512 KiB.');
      const chave = JSON.stringify([dados.origem, dados.referenciaOrigem]);
      if (chaves.has(chave)) throw Error('Origem/referência repetida no mesmo arquivo.');
      chaves.add(chave);
      return { linha: registro.linhaOrigem as number | undefined, dados };
    } catch (e) {
      throw Error(`Registro ${indice + 1}: ${e instanceof Error ? e.message : 'formato inválido'}`);
    }
  });
  return { hashArquivo: createHash('sha256').update(arquivo).digest('hex'), registros };
}
