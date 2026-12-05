import type { AnotacaoConhecimento } from '../../generated/prisma/client.ts';
export const textoDaNota = (texto: string, origem: string | null) => origem === 'planilha:Problemas'
  ? texto.replace(/_x(000d|000a|005f)_/gi, (_token, codigo: string) => codigo.toLowerCase() === '000d' ? '\r' : codigo.toLowerCase() === '000a' ? '\n' : '_').replace(/\r\n?/g, '\n') : texto;
export function documentoDaNota(n: AnotacaoConhecimento) {
  const ler = (v: string) => textoDaNota(v, n.origem);
  return { id: n.id, titulo: ler(n.titulo), revisao: n.revisao, estado: n.estado, sistema: n.sistema, versaoSistema: n.versaoSistema, independenteVersao: n.independenteVersao, clienteId: n.clienteId,
    descricao: ler(n.descricao), etapas: n.etapas.map(ler), erro: n.erro && ler(n.erro), solucao: n.solucao && ler(n.solucao) };
}
