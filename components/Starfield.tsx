'use client';
/* Feito por Michel Brotherhood · campo de estrelas em canvas 2D, no padrão do behood.com.br */

import { useEffect, useRef } from 'react';

export function Starfield() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext('2d', { alpha: false });
    if (!canvas || !ctx) return;

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    type Star = { x: number; y: number; z: number; r: number; p: number; c: string };
    let stars: Star[] = [];
    type Shooter = { x: number; y: number; vx: number; vy: number; life: number; max: number };
    let shooters: Shooter[] = [];
    let nextShot = 2500, last = 0;
    let W = 0, H = 0, dpr = 1, raf = 0, running = false;
    const COLORS = ['#ffffff', '#ffffff', '#d8ecff', '#ffe9d9', '#c6f5ff'];

    const build = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      W = window.innerWidth;
      H = window.innerHeight;
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      const n = Math.min(700, Math.round((W * H) / 3000));
      stars = Array.from({ length: n }, () => {
        const k = Math.random();
        return { x: Math.random() * W, y: Math.random() * H, z: 0.15 + Math.random() * 0.85, r: k > 0.985 ? 1.6 : k > 0.9 ? 1.1 : 0.7, p: Math.random() * Math.PI * 2, c: COLORS[(Math.random() * COLORS.length) | 0] };
      });
    };

    const draw = (t: number) => {
      const dt = last ? Math.min(64, t - last) : 16;
      last = t;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = '#02060b';
      ctx.fillRect(0, 0, W, H);
      const sy = window.scrollY;
      for (const s of stars) {
        if (!reduced) { s.x += s.z * 0.012 * dt; if (s.x > W) s.x = 0; }
        const y = (((s.y - sy * s.z * 0.12) % H) + H) % H;
        const tw = reduced ? 0.8 : 0.55 + 0.45 * Math.sin(t * 0.0012 * (0.4 + s.z) + s.p);
        ctx.globalAlpha = tw * (0.35 + s.z * 0.65);
        ctx.fillStyle = s.c;
        ctx.fillRect(s.x, y, s.r, s.r);
      }
      ctx.globalAlpha = 1;
      if (reduced) return;
      // estrelas cadentes ocasionais
      if (t > nextShot && shooters.length < 2) {
        const a = (20 + Math.random() * 20) * (Math.PI / 180);
        const v = 0.55 + Math.random() * 0.4;
        shooters.push({ x: Math.random() * W * 0.8, y: Math.random() * H * 0.45, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0, max: 900 + Math.random() * 500 });
        nextShot = t + 3500 + Math.random() * 5000;
      }
      shooters = shooters.filter((o) => o.life < o.max);
      for (const o of shooters) {
        o.life += dt; o.x += o.vx * dt; o.y += o.vy * dt;
        const k = 1 - o.life / o.max;
        const tx = o.x - o.vx * 160, ty = o.y - o.vy * 160;
        const g = ctx.createLinearGradient(o.x, o.y, tx, ty);
        g.addColorStop(0, `rgba(198,245,255,${0.9 * k})`);
        g.addColorStop(1, 'rgba(198,245,255,0)');
        ctx.strokeStyle = g; ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.moveTo(o.x, o.y); ctx.lineTo(tx, ty); ctx.stroke();
      }
    };

    const loop = (t: number) => { draw(t); raf = requestAnimationFrame(loop); };
    const start = () => { if (running || reduced || document.hidden) return; running = true; raf = requestAnimationFrame(loop); };
    const stop = () => { running = false; cancelAnimationFrame(raf); };
    const onVis = () => (document.hidden ? stop() : start());
    const onResize = () => { build(); draw(performance.now()); };

    build();
    draw(0);
    start();
    window.addEventListener('resize', onResize);
    document.addEventListener('visibilitychange', onVis);
    return () => {
      stop();
      window.removeEventListener('resize', onResize);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, []);

  return <canvas ref={ref} className="starfield" aria-hidden="true" />;
}
