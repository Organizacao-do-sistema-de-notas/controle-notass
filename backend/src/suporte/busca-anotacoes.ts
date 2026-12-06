import type { AnotacaoConhecimento, Prisma } from '../../generated/prisma/client.ts';
import { prisma } from '../lib/prisma.ts';
import { clienteValido } from '../conhecimento/persistencia.ts';
import { normalizar } from '../conhecimento/validacao.ts';
import { nomesSistema, sistemaEmpresa, type SistemaEmpresa } from '../conhecimento/sistemas.ts';
import { documentoDaNota, textoDaNota } from './leitura-anotacoes.ts';
import { falhar } from './validacao.ts';
import type { ContextoAssistente, FonteAssistente } from './assistente.ts';

const comuns = new Set('como para uma uns umas que qual quais quero queria preciso saber voce voces pode poderia ajuda ajudar sobre isso isto esse essa esta este aquele aquela fazer feito resolver resolvo problema problemas erro erros sistema sistemas cliente clientes favor por com sem nao sim meu minha seus suas tem tenho temos esta estao ficou fica quando onde porque depois agora entao procedimento anotacao anotacoes rascunho revisado revisada master blue web masterblue masterweb masternew segundo diz dizer texto desta deste daqui aberta aberto selecionada selecionado resuma resumir resumo explique explicar leia ler repita repetir entendi entender detalhes detalhe melhor orientacao passo passos deu aconteceu acontece apareceu aparece aparecendo apresentado apresentada escrito escrita oque posso consigo conseguimos consertar arrumar corrigir'.split(' '));
const genericos = new Set(['nota', 'notas', 'nfe', 'nfce', 'cte', 'mdfe', 'rejeicao']);
const assunto = (v: string) => normalizar(v).replace(/\bnf[ -]*e\b/g, 'nfe').replace(/\bnfc[ -]*e\b/g, 'nfce').replace(/\bct[ -]*e\b/g, 'cte').replace(/\bmdf[ -]*e\b/g, 'mdfe');
const grafias = (t: string) => ({ nfe: ['nfe', 'nf-e', 'nf e'], nfce: ['nfce', 'nfc-e', 'nfc e'], cte: ['cte', 'ct-e', 'ct e'], mdfe: ['mdfe', 'mdf-e', 'mdf e'] }[t] || [t]);
export function termosDaPergunta(texto: string): string[] {
  return [...new Set((assunto(texto).match(/[a-z0-9]+/g) || []).filter(t => t.length >= 3 && !comuns.has(t)))].slice(0, 12);
}
function produtosNaPergunta(texto: string): SistemaEmpresa[] {
  const t = normalizar(texto), r: SistemaEmpresa[] = [];
  if (/\bmaster[\s_-]*blue\b/.test(t)) r.push('Master Blue');
  if (/\bmaster[\s_-]*web\b/.test(t)) r.push('Master Web');
  if (/\bmaster[\s_-]*new\b/.test(t)) r.push('MasterNew');
  return r;
}
export function relevancia(n: Pick<AnotacaoConhecimento, 'titulo' | 'erro' | 'descricao' | 'etapas' | 'solucao'>, termos: string[]): number {
  if (!termos.length) return 0;
  const titulo = assunto(n.titulo), erro = assunto(n.erro || ''), texto = assunto([n.descricao, ...n.etapas, n.solucao || ''].join(' '));
  const distintos = termos.filter(t => !genericos.has(t));
  if (distintos.length && !distintos.some(t => titulo.includes(t) || erro.includes(t) || texto.includes(t))) return 0;
  return termos.reduce((s, t) => s + (titulo.includes(t) ? 6 : erro.includes(t) ? 5 : texto.includes(t) ? 2 : 0) * (genericos.has(t) && distintos.length ? .2 : 1), 0);
}
export async function buscarOrientacoes(contexto: ContextoAssistente, pergunta: string, aberta?: AnotacaoConhecimento): Promise<{ base: string; fontes: FonteAssistente[] } | null> {
  const declarados = produtosNaPergunta(pergunta), informado = contexto.sistema || aberta?.sistema, sistema = sistemaEmpresa(informado) || (declarados.length === 1 && !informado ? declarados[0] : null);
  if (informado && !sistema) return null; // Preserva a consulta contextual de sistemas legados.
  if (sistema && (declarados.length > 1 || (declarados.length === 1 && declarados[0] !== sistema))) falhar('A pergunta menciona outro sistema. Selecione um produto por consulta para conferir as anotações corretas.', 409);
  const clienteId = contexto.clienteId ?? aberta?.clienteId ?? null, versao = contexto.versaoSistema || aberta?.versaoSistema;
  let termos = termosDaPergunta(pergunta);
  if (!termos.length && aberta && !sistema) return null;
  if (!termos.length && aberta) termos = termosDaPergunta(`${aberta.titulo} ${aberta.erro || ''}`);
  const referencia = aberta ? { id: aberta.id, titulo: textoDaNota(aberta.titulo, aberta.origem), estado: aberta.estado, revisao: aberta.revisao } : null;
  const selecionar = (notas: AnotacaoConhecimento[]) => {
    const ordenadas = notas.map(n => ({ n, pontos: relevancia(n, termos) })).filter(v => v.pontos >= 2).sort((a, b) => b.pontos - a.pontos || b.n.atualizadoEm.getTime() - a.n.atualizadoEm.getTime() || a.n.id - b.n.id);
    if (aberta && notas.some(n => n.id === aberta.id) && !ordenadas.some(v => v.n.id === aberta.id) && !termosDaPergunta(pergunta).length) ordenadas.unshift({ n: aberta, pontos: 2 });
    const escolhidas: AnotacaoConhecimento[] = []; let tamanho = 0;
    for (const { n } of ordenadas) { const bytes = JSON.stringify(documentoDaNota(n)).length; if (!escolhidas.length || tamanho + bytes <= 150000) { escolhidas.push(n); tamanho += bytes; } if (escolhidas.length === 5) break; }
    return escolhidas;
  };
  const resultado = await prisma.$transaction(async tx => {
    await clienteValido(tx, clienteId);
    if (aberta) {
      const atual = await tx.anotacaoConhecimento.findUnique({ where: { id: aberta.id }, select: { revisao: true, arquivadaEm: true, cliente: { select: { excluidoEm: true } } } });
      if (!atual || atual.arquivadaEm || atual.cliente?.excluidoEm || atual.revisao !== aberta.revisao) falhar('A anotação aberta foi alterada. Atualize a seleção antes de perguntar novamente.', 409);
    }
    if (!termos.length) return [];
    const escopo: Prisma.AnotacaoConhecimentoWhereInput = { arquivadaEm: null, AND: [
      ...(sistema ? [{ OR: [{ sistema: { in: nomesSistema(sistema), mode: 'insensitive' as const } }, { sistema: null }, { sistema: '' }] }] : []),
      { OR: [{ clienteId: null }, ...(clienteId ? [{ clienteId }] : [])] },
      { OR: [{ clienteId: null }, { cliente: { excluidoEm: null } }] },
      { OR: [{ versaoSistema: versao || null }, { independenteVersao: true }, { versaoSistema: null }] },
      { OR: termos.flatMap(t => grafias(t).map(v => ({ textoBusca: { contains: v.replace(/[\\%_]/g, '\\$&') } }))) },
    ] };
    const carregar = async (estado: 'REVISADO' | 'RASCUNHO') => {
      const ns = await tx.anotacaoConhecimento.findMany({ where: { ...escopo, estado }, take: 100, orderBy: [{ atualizadoEm: 'desc' }, { id: 'desc' }] });
      if (aberta?.estado === estado && !ns.some(n => n.id === aberta.id) && sistemaEmpresa(aberta.sistema) === sistema) ns.push(aberta);
      return selecionar(ns);
    };
    const revisadas = await carregar('REVISADO');
    return revisadas.length ? revisadas : carregar('RASCUNHO');
  }, { isolationLevel: 'RepeatableRead' });
  const rascunho = resultado[0]?.estado === 'RASCUNHO';
  return { fontes: resultado.map(n => ({ id: n.id, titulo: textoDaNota(n.titulo, n.origem), revisao: n.revisao, estado: n.estado, sistema: n.sistema, ...(n.id === aberta?.id ? { selecionada: true } : {}) })), base: JSON.stringify({
    modo: !resultado.length ? 'SEM_ORIENTACAO_COMPATIVEL' : rascunho ? 'RASCUNHO_SUGERIDO' : 'REVISADAS_PRIORITARIAS', sistema, referenciaAberta: referencia,
    escopo: sistema ? 'PRODUTO_E_NAO_CLASSIFICADAS' : 'TODOS_OS_SISTEMAS',
    aplicabilidade: 'A busca automática não depende de abrir uma anotação ou selecionar um sistema. Cada documento informa seu sistema. Não atribua sistema a uma nota sem classificação nem trate produtos diferentes como equivalentes. Informe o produto da fonte; se ele não estiver cadastrado, diga que a aplicação ao sistema precisa ser confirmada. Se houver procedimentos diferentes por produto, apresente essa distinção e peça qual o usuário utiliza antes de recomendar um deles.',
    aviso: rascunho ? 'Não foi encontrada orientação revisada adequada ao assunto. Os textos abaixo são rascunhos: apresente-os somente como sugestão ou hipótese a verificar, cite a fonte e peça conferência antes de aplicar.' : !resultado.length ? 'Nenhuma orientação compatível com o assunto foi encontrada. Peça mais detalhes e não invente procedimentos.' : 'Use as orientações revisadas relevantes abaixo. Rascunhos não são fornecidos como alternativa quando há uma orientação revisada adequada.',
    documentos: resultado.map(documentoDaNota),
  }) };
}
