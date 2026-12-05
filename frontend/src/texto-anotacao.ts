/** Decode Excel line breaks only when reading notes from the known XLSX import.
 * Keep the stored source and revisions intact. A single pass preserves escaped
 * literals: _x005F_x000D_ is displayed as _x000D_, never decoded a second time.
 */
export function textoAnotacao(texto: string, origem: string | null): string {
  if (origem !== "planilha:Problemas") return texto;
  return texto.replace(/_x(000d|000a|005f)_/gi, (_token, codigo: string) => {
    switch (codigo.toLowerCase()) {
      case "000d": return "\r";
      case "000a": return "\n";
      default: return "_";
    }
  }).replace(/\r\n?/g, "\n");
}

/** Preserve tokens typed literally when editing a note whose reader decodes XLSX escapes. */
export function textoAnotacaoParaGravar(texto: string, origem: string | null): string {
  return origem === 'planilha:Problemas' ? texto.replace(/_(?=x(?:000d|000a|005f)_)/gi, '_x005F_') : texto;
}
