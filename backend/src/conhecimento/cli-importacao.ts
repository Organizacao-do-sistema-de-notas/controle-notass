import { parseArgs } from 'node:util';
import { readFileSync, statSync, writeFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { PrismaClient } from '../../generated/prisma/client.ts';
import { PrismaPg } from '@prisma/adapter-pg';
import { validarDestinoLocal } from '../importacao/importar-confere.ts';
import { lerLoteAnotacoes, LIMITE_ARQUIVO_ANOTACOES } from './arquivo-importacao.ts';
import { aplicarLote, planejarLote, ImportacaoAnotacoesBloqueada } from './importacao.ts';
import { autor as validarAutor } from './validacao.ts';
import type { PlanoAnotacoes } from './importacao.ts';

async function main() {
  const { values } = parseArgs({ options: { arquivo: { type: 'string' }, autor: { type: 'string' }, relatorio: { type: 'string' }, aplicar: { type: 'boolean', default: false }, ajuda: { type: 'boolean' } }, allowPositionals: false });
  if (values.ajuda) {
    console.log('npm run importar:anotacoes -- --arquivo rascunhos.json [--relatorio novo-relatorio.json] [--aplicar --autor "Nome do operador"]\nSem --aplicar: somente simulação. Importa apenas rascunhos gerais e preserva os registros existentes.'); return;
  }
  if (!values.arquivo) throw Error('Informe --arquivo com o JSON preparado das anotações.');
  if (values.aplicar) validarAutor(values.autor);
  if (values.relatorio && (resolve(values.relatorio) === resolve(values.arquivo) || existsSync(values.relatorio))) throw Error('Escolha um relatório novo, diferente do arquivo de entrada.');
  let arquivo: Buffer;
  try {
    const info = statSync(values.arquivo);
    if (!info.isFile() || info.size > LIMITE_ARQUIVO_ANOTACOES) throw Error();
    arquivo = readFileSync(values.arquivo);
  } catch { throw Error('Não foi possível ler o arquivo; informe um JSON de até 6 MiB.'); }
  const lote = lerLoteAnotacoes(arquivo);
  const url = validarDestinoLocal(process.env.DATABASE_URL);
  const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: url.toString() }) });
  let plano: PlanoAnotacoes, aplicado = false;
  try {
    plano = values.aplicar ? await aplicarLote(prisma, lote, values.autor!) : await planejarLote(prisma, lote);
    aplicado = !!values.aplicar;
  } catch (e) {
    if (e instanceof ImportacaoAnotacoesBloqueada) plano = e.plano;
    else throw Error('Operação no banco local não confirmada. Confira a atualização 0.2.0 e execute a simulação novamente antes de gravar.');
  } finally { await prisma.$disconnect(); }
  const relatorio = { modo: aplicado ? 'APLICADO' : 'SIMULACAO', destino: { host: url.hostname, porta: url.port, banco: url.pathname.slice(1) }, ...plano };
  console.log(JSON.stringify({ modo: relatorio.modo, destino: relatorio.destino, hashArquivo: plano.hashArquivo, resumo: plano.resumo }, null, 2));
  if (values.relatorio) {
    try { writeFileSync(values.relatorio, JSON.stringify(relatorio, null, 2) + '\n', { flag: 'wx', mode: 0o600 }); }
    catch { throw Error(aplicado ? 'Importação concluída, mas o relatório não pôde ser criado. Confira a simulação antes de repetir.' : 'Não foi possível criar o relatório. Escolha um caminho novo e gravável.'); }
  }
  if (plano.resumo.conflitos) process.exitCode = 2;
}
main().catch(e => { console.error(e instanceof Error ? e.message : 'Falha na importação de anotações.'); process.exitCode = 1; });
