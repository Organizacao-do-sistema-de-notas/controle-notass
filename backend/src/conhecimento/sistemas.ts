export const sistemas = ['Master Blue', 'Master Web', 'MasterNew'] as const;
export type SistemaEmpresa = typeof sistemas[number];
export function sistemaEmpresa(valor: string | null | undefined): SistemaEmpresa | null {
  const chave = (valor || '').toLowerCase().replace(/[\s_-]/g, '');
  return chave === 'masterblue' ? 'Master Blue' : chave === 'masterweb' ? 'Master Web' : chave === 'masternew' ? 'MasterNew' : null;
}
export function nomesSistema(valor: string): string[] {
  const s = sistemaEmpresa(valor);
  return s === 'Master Blue' ? ['Master Blue', 'MasterBlue', 'Master_Blue', 'Master-Blue'] : s === 'Master Web' ? ['Master Web', 'MasterWeb', 'Master_Web', 'Master-Web'] : s === 'MasterNew' ? ['MasterNew', 'Master New', 'Master_New', 'Master-New'] : [valor];
}
