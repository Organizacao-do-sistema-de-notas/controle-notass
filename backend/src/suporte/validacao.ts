export class ErroSuporte extends Error {
  constructor(public status: number, mensagem: string) { super(mensagem); }
}
export function falhar(mensagem: string, status = 400): never { throw new ErroSuporte(status, mensagem); }
export function objeto(valor: unknown, campos: readonly string[]): Record<string, unknown> {
  if (!valor || typeof valor !== 'object' || Array.isArray(valor) || Object.keys(valor).some(c => !campos.includes(c))) falhar('Campos inválidos na solicitação.');
  return valor as Record<string, unknown>;
}
export function texto(valor: unknown, nome: string, max: number, obrigatorio = false): string | null {
  if ((valor === undefined || valor === null) && !obrigatorio) return null;
  if (typeof valor !== 'string' || valor.length > max || valor.includes('\0')) return falhar(`${nome} inválido ou acima de ${max} caracteres.`);
  const resultado = valor.trim();
  if (obrigatorio && !resultado) falhar(`${nome} é obrigatório.`);
  return resultado || null;
}
export function inteiro(valor: unknown, nome = 'ID'): number {
  if (typeof valor !== 'number' || !Number.isSafeInteger(valor) || valor < 1 || valor > 2147483647) falhar(`${nome} inválido.`);
  return valor as number;
}
export const idRota = (valor: unknown) => inteiro(typeof valor === 'string' && /^\d+$/.test(valor) ? Number(valor) : valor);
export const normalizar = (v: string) => v.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('pt-BR');
export function uuid(valor: unknown, nome = 'Identificador'): string {
  if (typeof valor !== 'string' || !/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(valor)) falhar(`${nome} inválido.`);
  return valor as string;
}
