import { sistemaEmpresa } from './sistemas.ts';
import { corpoValido, idValido } from '../utils/validacao-cliente.ts';

export class ErroAnotacao extends Error {
  constructor(public status: number, mensagem: string) { super(mensagem); }
}
export const tipos = ['ANOTACAO', 'PROCEDIMENTO', 'ERRO_SOLUCAO', 'INSTALACAO', 'DUVIDA'] as const;
export const estados = ['RASCUNHO', 'REVISADO'] as const;
export type DadosAnotacao = {
  clienteId: number | null; tipo: typeof tipos[number]; titulo: string; descricao: string;
  etapas: string[]; erro: string | null; solucao: string | null; sistema: string | null;
  versaoSistema: string | null; independenteVersao: boolean; estado: typeof estados[number];
  origem: string | null; referenciaOrigem: string | null;
};
export const campos = ['clienteId', 'tipo', 'titulo', 'descricao', 'etapas', 'erro', 'solucao', 'sistema',
  'versaoSistema', 'independenteVersao', 'estado', 'origem', 'referenciaOrigem'] as const;
export const normalizar = (texto: string) => texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('pt-BR').replace(/\s+/g, ' ').trim();
const invalido = (mensagem: string): never => { throw new ErroAnotacao(400, mensagem); };
export function objeto(valor: unknown, permitidos: readonly string[]): Record<string, unknown> {
  if (!corpoValido(valor) || Object.keys(valor).some(chave => !permitidos.includes(chave))) return invalido('Campos inválidos na solicitação de anotação.');
  return valor;
}
export function texto(valor: unknown, nome: string, limite: number, obrigatorio = false): string | null {
  if ((valor === null || valor === undefined) && !obrigatorio) return null;
  if (typeof valor !== 'string' || valor.length > limite || valor.includes('\0')) return invalido(`${nome} inválido ou acima do limite de ${limite} caracteres.`);
  const limpo = valor.trim();
  if (obrigatorio && !limpo) return invalido(`${nome} é obrigatório.`);
  return limpo || null;
}
export function autor(valor: unknown): string { return texto(valor, 'Autor', 150, true)!; }
export function revisao(valor: unknown): number {
  if (!idValido(valor)) return invalido('Informe revisaoAnterior como inteiro positivo.');
  return valor;
}
export function validarDados(corpo: Record<string, unknown>, anterior?: DadosAnotacao): DadosAnotacao {
  const dados: Record<string, unknown> = { clienteId: null, tipo: 'ANOTACAO', etapas: [], erro: null, solucao: null, sistema: null,
    versaoSistema: null, independenteVersao: false, estado: 'RASCUNHO', origem: null, referenciaOrigem: null,
    ...anterior, ...Object.fromEntries(campos.filter(campo => Object.hasOwn(corpo, campo)).map(campo => [campo, corpo[campo]])) };
  if (dados.clienteId !== null && !idValido(dados.clienteId)) return invalido('clienteId deve ser nulo (geral) ou um ID de cliente válido.');
  if (!tipos.includes(dados.tipo as DadosAnotacao['tipo'])) return invalido('Tipo de anotação inválido.');
  if (!estados.includes(dados.estado as DadosAnotacao['estado'])) return invalido('Estado de revisão inválido.');
  if (typeof dados.independenteVersao !== 'boolean') return invalido('independenteVersao deve ser booleano.');
  if (!Array.isArray(dados.etapas) || dados.etapas.length > 100) return invalido('Informe até 100 etapas ordenadas.');
  const resultado: DadosAnotacao = {
    clienteId: dados.clienteId as number | null, tipo: dados.tipo as DadosAnotacao['tipo'],
    titulo: texto(dados.titulo, 'Título', 200, true)!, descricao: texto(dados.descricao, 'Descrição', 50000, true)!,
    etapas: dados.etapas.map(etapa => texto(etapa, 'Etapa', 2000, true)!),
    erro: texto(dados.erro, 'Erro', 20000), solucao: texto(dados.solucao, 'Solução', 50000),
    sistema: texto(dados.sistema, 'Sistema', 100), versaoSistema: texto(dados.versaoSistema, 'Versão do sistema', 100),
    independenteVersao: dados.independenteVersao, estado: dados.estado as DadosAnotacao['estado'],
    origem: texto(dados.origem, 'Origem', 150), referenciaOrigem: texto(dados.referenciaOrigem, 'Referência da origem', 200),
  };
  const produto = sistemaEmpresa(resultado.sistema);
  if (resultado.independenteVersao && resultado.versaoSistema) return invalido('Escolha uma versão específica ou declare independência de versão.');
  if (Boolean(resultado.origem) !== Boolean(resultado.referenciaOrigem)) return invalido('Origem e referenciaOrigem devem ser informadas juntas.');
  if (resultado.estado === 'REVISADO') {
    if (!resultado.sistema || (!resultado.versaoSistema && !resultado.independenteVersao)) return invalido('Para revisar, informe o sistema e a versão aplicável ou declare independência de versão.');
    if (resultado.tipo === 'ERRO_SOLUCAO' && (!resultado.erro || (!produto && !resultado.solucao))) return invalido('Para revisar um erro/solução, preencha o erro ou sintomas e o procedimento de solução.');
  }
  return resultado;
}
export function inteiroQuery(valor: unknown, nome: string, padrao?: number, maximo = 2147483647): number {
  if (valor === undefined && padrao !== undefined) return padrao;
  if (typeof valor !== 'string' || !/^\d+$/.test(valor) || !idValido(Number(valor)) || Number(valor) > maximo) return invalido(`${nome} inválido.`);
  return Number(valor);
}
export function paginacao(query: Record<string, unknown>) {
  const pagina = inteiroQuery(query.pagina, 'Página', 1, 1000000);
  const limite = inteiroQuery(query.limite, 'Limite', 20, 100);
  return { pagina, limite, skip: (pagina - 1) * limite };
}
