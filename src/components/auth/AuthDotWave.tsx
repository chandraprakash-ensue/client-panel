import { useEffect, useRef } from "react";

export function AuthDotWave() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvasEl = canvasRef.current;
    if (!canvasEl) return;

    const context = canvasEl.getContext("2d");
    if (!context) return;

    const canvas = canvasEl;
    const ctx = context;

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0;
    let width = 0;
    let height = 0;
    const mouse = { x: -9999, y: -9999, tx: -9999, ty: -9999, active: false };

    function resize() {
      const parent = canvas.parentElement;
      if (!parent) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = parent.clientWidth;
      height = parent.clientHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function draw(time: number) {
      ctx.clearRect(0, 0, width, height);
      ctx.fillStyle = "#f4f6f8";
      ctx.fillRect(0, 0, width, height);

      mouse.x += (mouse.tx - mouse.x) * 0.16;
      mouse.y += (mouse.ty - mouse.y) * 0.16;

      const gap = width < 640 ? 12 : 14;
      const t = reduceMotion ? 0 : time * 0.00035;
      const cols = Math.ceil(width / gap) + 2;
      const rows = Math.ceil(height / gap) + 2;
      const hoverRadius = width < 640 ? 90 : 130;

      for (let row = 0; row < rows; row++) {
        for (let col = 0; col < cols; col++) {
          const x = col * gap;
          const y = row * gap;
          const nx = x / Math.max(width, 1);
          const ny = y / Math.max(height, 1);

          const waveA = Math.sin(nx * 8.2 + ny * 3.4 + t);
          const waveB = Math.cos(nx * 3.1 - ny * 6.6 - t * 0.85);
          const waveC = Math.sin((nx + ny) * 5.4 + t * 0.55);
          const field = (waveA + waveB * 0.75 + waveC * 0.45) / 2.2;

          let drawX = x;
          let drawY = y + field * 11;
          let radius = 0.7 + Math.max(0, field + 0.15) * 2.1;
          let alpha = 0.22 + Math.max(0, field + 0.2) * 0.48;

          if (mouse.active) {
            const dx = drawX - mouse.x;
            const dy = drawY - mouse.y;
            const dist = Math.hypot(dx, dy);
            if (dist < hoverRadius) {
              const force = (1 - dist / hoverRadius) ** 2;
              const push = force * 16;
              const angle = Math.atan2(dy, dx);
              drawX += Math.cos(angle) * push;
              drawY += Math.sin(angle) * push;
              radius += force * 2.4;
              alpha = Math.min(0.9, alpha + force * 0.45);
            }
          }

          ctx.beginPath();
          ctx.fillStyle = `rgb(56 103 86 / ${alpha.toFixed(3)})`;
          ctx.arc(drawX, drawY, radius, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    function tick(now: number) {
      draw(now);
      raf = window.requestAnimationFrame(tick);
    }

    function onMove(event: MouseEvent) {
      const rect = canvas.getBoundingClientRect();
      mouse.tx = event.clientX - rect.left;
      mouse.ty = event.clientY - rect.top;
      if (!mouse.active) {
        mouse.x = mouse.tx;
        mouse.y = mouse.ty;
      }
      mouse.active = true;
    }

    function onLeave() {
      mouse.active = false;
      mouse.tx = -9999;
      mouse.ty = -9999;
    }

    resize();
    draw(0);
    raf = window.requestAnimationFrame(tick);

    const onResize = () => {
      resize();
      draw(performance.now());
    };
    window.addEventListener("resize", onResize);
    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseleave", onLeave);
    document.addEventListener("mouseleave", onLeave);

    return () => {
      window.cancelAnimationFrame(raf);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseleave", onLeave);
      document.removeEventListener("mouseleave", onLeave);
    };
  }, []);

  return <canvas ref={canvasRef} className="auth-dot-wave" aria-hidden />;
}