import type { AnotacaoConhecimento, Prisma } from '../../generated/prisma/client.ts';
import { bloquearCliente } from '../services/historico-contabilidade.service.ts';
import { ErroAnotacao, campos, normalizar } from './validacao.ts';
import type { DadosAnotacao } from './validacao.ts';

export const dadosDa = (nota: AnotacaoConhecimento): DadosAnotacao => Object.fromEntries(campos.map(campo => [campo, nota[campo]])) as DadosAnotacao;
export const dto = ({ textoBusca: _busca, ...nota }: AnotacaoConhecimento) => nota;
export const indice = (dados: DadosAnotacao) => normalizar([dados.titulo, dados.descricao, ...dados.etapas, dados.erro ?? '', dados.solucao ?? '', dados.sistema ?? '', dados.versaoSistema ?? ''].join(' '));
export async function registrar(tx: Prisma.TransactionClient, nota: AnotacaoConhecimento, acao: 'CRIACAO' | 'EDICAO' | 'ARQUIVAMENTO', autor: string) {
  const conteudo = JSON.parse(JSON.stringify(dto(nota))) as Prisma.InputJsonValue;
  await tx.revisaoAnotacaoConhecimento.create({ data: { anotacaoId: nota.id, numero: nota.revisao, acao, autor, conteudo, criadoEm: new Date() } });
}
export async function clienteValido(tx: Prisma.TransactionClient, id: number | null) {
  if (id !== null && !await tx.cliente.findUnique({ where: { id, excluidoEm: null } })) throw new ErroAnotacao(404, 'Cliente não encontrado.');
}
export async function criarNaTransacao(tx: Prisma.TransactionClient, dados: DadosAnotacao, autor: string) {
  if (dados.clienteId !== null) await bloquearCliente(tx, dados.clienteId);
  await clienteValido(tx, dados.clienteId);
  const nota = await tx.anotacaoConhecimento.create({ data: { ...dados, textoBusca: indice(dados) } });
  await registrar(tx, nota, 'CRIACAO', autor);
  return dto(nota);
}
