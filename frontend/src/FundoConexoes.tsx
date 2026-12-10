import { useEffect, useRef } from 'react';

type Ponto = { x: number; y: number; vx: number; vy: number; raio: number };
export function FundoConexoes() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current, pai = canvas?.parentElement, ctx = canvas?.getContext('2d');
    if (!canvas || !pai || !ctx) return;
    const movimento = window.matchMedia('(prefers-reduced-motion: reduce)');
    let pontos: Ponto[] = [], largura = 0, altura = 0, quadro = 0, anterior = 0;
    let mouse: { x: number; y: number } | null = null;
    function desenhar(tempo: number, animar = true) {
      const passo = anterior ? Math.min((tempo - anterior) / 1000, .05) : 0; anterior = tempo;
      ctx!.clearRect(0, 0, largura, altura);
      for (const p of pontos) {
        if (animar) { p.x += p.vx * passo; p.y += p.vy * passo; if (p.x < -5) p.x = largura + 5; if (p.x > largura + 5) p.x = -5; if (p.y < -5) p.y = altura + 5; if (p.y > altura + 5) p.y = -5; }
        ctx!.beginPath(); ctx!.arc(p.x, p.y, p.raio, 0, Math.PI * 2); ctx!.fillStyle = 'rgba(171, 208, 255, .65)'; ctx!.fill();
      }
      function ligar(a: {x: number; y: number}, b: {x: number; y: number}, alcance: number) {
        const d = Math.hypot(a.x - b.x, a.y - b.y); if (d > alcance) return;
        ctx!.beginPath(); ctx!.moveTo(a.x, a.y); ctx!.lineTo(b.x, b.y); ctx!.lineWidth = .65; ctx!.strokeStyle = `rgba(129, 176, 241, ${(1 - d / alcance) * .37})`; ctx!.stroke();
      }
      for (let i = 0; i < pontos.length; i++) { for (let j = i + 1; j < pontos.length; j++) ligar(pontos[i], pontos[j], 145); if (mouse) ligar(pontos[i], mouse, 180); }
    }
    function rodar(t: number) { desenhar(t); quadro = requestAnimationFrame(rodar); }
    function atualizarMovimento() { cancelAnimationFrame(quadro); anterior = 0; if (!movimento.matches && !document.hidden) quadro = requestAnimationFrame(rodar); else desenhar(performance.now(), false); }
    function dimensionar() {
      const r = pai!.getBoundingClientRect(), escala = Math.min(devicePixelRatio || 1, 2); largura = r.width; altura = r.height;
      canvas!.width = Math.round(largura * escala); canvas!.height = Math.round(altura * escala); ctx!.setTransform(escala, 0, 0, escala, 0, 0);
      pontos = Array.from({ length: Math.min(95, Math.max(28, Math.round(largura * altura / 10500))) }, () => ({ x: Math.random() * largura, y: Math.random() * altura, vx: (Math.random() - .5) * 17, vy: (Math.random() - .5) * 17, raio: .8 + Math.random() * 1.3 }));
      atualizarMovimento();
    }
    const observer = new ResizeObserver(dimensionar); observer.observe(pai);
    function mover(e: PointerEvent) { if (e.pointerType !== 'mouse' || e.buttons !== 0) return; const r = pai!.getBoundingClientRect(); mouse = { x: e.clientX - r.left, y: e.clientY - r.top }; if (movimento.matches) desenhar(performance.now(), false); }
    function sair() { mouse = null; if (movimento.matches) desenhar(performance.now(), false); }
    pai.addEventListener('pointermove', mover); pai.addEventListener('pointerleave', sair); movimento.addEventListener('change', atualizarMovimento); document.addEventListener('visibilitychange', atualizarMovimento);
    return () => { cancelAnimationFrame(quadro); observer.disconnect(); pai.removeEventListener('pointermove', mover); pai.removeEventListener('pointerleave', sair); movimento.removeEventListener('change', atualizarMovimento); document.removeEventListener('visibilitychange', atualizarMovimento); };
  }, []);
  return <canvas ref={ref} className="login-conexoes" aria-hidden="true" />;
}
