export function OrnamentoSuporte({ engrenagem }: { engrenagem: boolean }) {
  return <svg className="suporte-ornamento" data-tipo={engrenagem ? 'engrenagem' : 'circuito'} aria-hidden="true" viewBox="0 0 100 100" fill="none" stroke="currentColor" strokeWidth="1.5">
    {engrenagem ? <>
      <path d="M0 20A20 20 0 0 0 20 0 M0 39A39 39 0 0 0 39 0 M0 57A57 57 0 0 0 57 0" />
      <path d="M0 47A47 47 0 0 0 47 0" strokeDasharray="7 6" />
      <path d="m5 30 1 6 8-2 4 5 7-5-2-6 5-5 6 2 5-7-5-4 2-8-6-1" strokeWidth="2" />
    </> : <>
      <path d="M0 18h16l10 10h27 M0 39h26l10 10h29 M16 0v14l12 12h13 M0 61h17" />
      <circle cx="57" cy="28" r="4" /><circle cx="69" cy="49" r="4" /><circle cx="45" cy="26" r="3" /><circle cx="21" cy="61" r="3" />
    </>}
  </svg>;
}
