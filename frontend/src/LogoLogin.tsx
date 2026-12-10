import { useId } from 'react';
import leao from './assets/leao-empresa.png';

// Usa o desenho original. A transparência fica na própria imagem SVG, sem
// depender de mix-blend-mode com o canvas animado atrás da marca.
export function LogoLogin({ className, rotulo }: { className?: string; rotulo?: string }) {
  const filtro = 'leao-login-' + useId().replace(/[^a-zA-Z0-9_-]/g, '');
  return <svg className={className} viewBox="0 0 100 100" role={rotulo ? 'img' : undefined}
    aria-label={rotulo} aria-hidden={rotulo ? undefined : true} focusable="false">
    <defs><filter id={filtro} x="0" y="0" width="100%" height="100%" colorInterpolationFilters="sRGB">
      <feColorMatrix type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  1.2756 4.2912 .4332 0 -2.5" />
    </filter></defs>
    <image href={leao} width="100" height="100" preserveAspectRatio="xMidYMid meet" filter={`url(#${filtro})`} pointerEvents="none" />
  </svg>;
}
