import { buscarOrientacoes } from './busca-anotacoes.ts';
import { prisma } from '../lib/prisma.ts';
import { sistemaEmpresa } from '../conhecimento/sistemas.ts';
import { consultar } from '../conhecimento/servico.ts';
import { normalizar } from '../conhecimento/validacao.ts';
import { falhar } from './validacao.ts';
import type { ContextoAssistente, FonteAssistente } from './assistente.ts';

const lerTexto = (texto: string, origem: string | null) => origem === 'planilha:Problemas'
  ? texto.replace(/_x(000d|000a|005f)_/gi, (_token, codigo: string) => codigo.toLowerCase() === '000d' ? '\r' : codigo.toLowerCase() === '000a' ? '\n' : '_').replace(/\r\n?/g, '\n') : texto;
export async function fontesAnotacoes(contexto: ContextoAssistente, pergunta = ''): Promise<{ base: string; fontes: FonteAssistente[] }> {
  if (contexto.anotacaoId) {
    const n = await prisma.anotacaoConhecimento.findUnique({ where: { id: contexto.anotacaoId }, include: { cliente: { select: { excluidoEm: true } } } });
    if (!n || n.arquivadaEm || n.cliente?.excluidoEm) falhar('A anotação aberta não está disponível. Atualize as anotações antes de perguntar novamente.', 409);
    if (n.revisao !== contexto.revisaoAnotacao) falhar('A anotação aberta foi alterada. Clique em Atualizar anotações e envie a pergunta novamente.', 409);
    if ((contexto.sistema && n.sistema && (sistemaEmpresa(contexto.sistema) || normalizar(contexto.sistema)) !== (sistemaEmpresa(n.sistema) || normalizar(n.sistema))) ||
        (contexto.versaoSistema && n.versaoSistema && contexto.versaoSistema !== n.versaoSistema) ||
        (contexto.clienteId && n.clienteId && contexto.clienteId !== n.clienteId)) {
      falhar('O Contexto técnico informado difere da anotação aberta. Confira sistema, versão e cliente antes de perguntar novamente.', 409);
    }
    const prioritarias = await buscarOrientacoes(contexto, pergunta, n);
    if (prioritarias) return prioritarias;
    const ler = (s: string) => lerTexto(s, n.origem), titulo = ler(n.titulo);
    return { fontes: [{ id: n.id, titulo, revisao: n.revisao, estado: n.estado, selecionada: true }], base: JSON.stringify({
      modo: 'ANOTACAO_ABERTA', aviso: n.estado === 'RASCUNHO' ? 'Texto em rascunho, aberto pelo usuário para leitura. Informe esse estado ao responder; não o apresente como orientação revisada.' : null,
      documentos: [{ id: n.id, titulo, revisao: n.revisao, estado: n.estado, sistema: n.sistema, versaoSistema: n.versaoSistema,
        independenteVersao: n.independenteVersao, clienteId: n.clienteId, descricao: ler(n.descricao), etapas: n.etapas.map(ler), erro: n.erro && ler(n.erro), solucao: n.solucao && ler(n.solucao) }],
    }) };
  }
  const prioritarias = await buscarOrientacoes(contexto, pergunta);
  if (prioritarias) return prioritarias;
  if (!contexto.sistema) return { fontes: [], base: 'Nenhuma anotação foi selecionada. Para ler uma orientação cadastrada, peça ao usuário que abra a anotação ou informe sistema, versão e cliente quando necessários no Contexto técnico.' };
  const consulta = await consultar({ sistema: contexto.sistema, ...(contexto.versaoSistema ? { versaoSistema: contexto.versaoSistema } : {}), ...(contexto.clienteId ? { clienteId: String(contexto.clienteId) } : {}), limite: '5' });
  return { fontes: consulta.itens.map(n => ({ id: n.id, titulo: lerTexto(n.titulo, n.origem), revisao: n.revisao })), base: JSON.stringify({ modo: 'BASE_REVISADA', necessitaVersao: consulta.necessitaVersao, versoesDisponiveis: consulta.versoesDisponiveis,
    documentos: consulta.itens.map(n => ({ id: n.id, revisao: n.revisao, titulo: lerTexto(n.titulo, n.origem), descricao: lerTexto(n.descricao.slice(0, 6000), n.origem), etapas: n.etapas.slice(0, 10).map(s => lerTexto(s, n.origem)), erro: n.erro && lerTexto(n.erro.slice(0, 2000), n.origem), solucao: n.solucao && lerTexto(n.solucao.slice(0, 4000), n.origem) })),
  }) };
}
