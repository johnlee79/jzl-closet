'use client';

import { useEffect, useRef } from 'react';

/**
 * 메인 배너 위에 은은하게 내리는 눈 (겨울 시즌 한정)
 *
 * ★ 언제 보이나 — 한국시간 12월 1일 ~ 2월 말일. 그 밖의 날에는 아무것도 그리지 않습니다.
 *   (2026-12-22 johnlee: 「12월~2월까지 놔두면 된다, 명절도 있으니」)
 *   내년에도 코드를 고칠 필요 없이 12월이 되면 저절로 켜집니다.
 *
 * ★ 「살짝」이 원칙입니다.
 *   - 배너 위에만 내립니다. 상품·글씨를 가리지 않습니다.
 *   - 눈송이 수: PC 55개, 휴대폰 28개. 작고 반투명하게, 천천히.
 *   - 마우스·터치를 막지 않습니다 (pointer-events: none). 배너 클릭은 그대로 됩니다.
 *   - 「움직임 줄이기」를 켠 사람에게는 그리지 않습니다.
 *   - 배너가 화면 밖이거나 다른 탭을 보고 있으면 멈춥니다 (배터리·속도).
 */

function isSnowSeason(now = new Date()): boolean {
  // 한국시간 기준 달
  const month = Number(
    new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Seoul', month: 'numeric' }).format(now)
  );
  return month === 12 || month === 1 || month === 2;
}

type Flake = { x: number; y: number; r: number; speed: number; drift: number; phase: number; alpha: number };

/** canvas 에 눈을 그리기 시작합니다. 멈출 때 부를 함수를 돌려줍니다. */
export function startSnow(canvas: HTMLCanvasElement): () => void {
  if (!isSnowSeason()) return () => {};
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return () => {};

  const ctx = canvas.getContext('2d');
  if (!ctx) return () => {};

  let width = 0;
  let height = 0;
  let flakes: Flake[] = [];
  let frame = 0;
  let running = false;
  let visible = true;
  let last = 0;

  const makeFlake = (anywhere: boolean): Flake => ({
    x: Math.random() * width,
    y: anywhere ? Math.random() * height : -6,
    r: 0.8 + Math.random() * 1.9,
    speed: 14 + Math.random() * 26, // px/초
    drift: 6 + Math.random() * 14,
    phase: Math.random() * Math.PI * 2,
    alpha: 0.35 + Math.random() * 0.5,
  });

  const resize = () => {
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = rect.width;
    height = rect.height;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const count = width < 768 ? 28 : 55;
    flakes = Array.from({ length: count }, () => makeFlake(true));
  };

  const draw = (t: number) => {
    const dt = last ? Math.min((t - last) / 1000, 0.05) : 0;
    last = t;
    ctx.clearRect(0, 0, width, height);
    for (const f of flakes) {
      f.y += f.speed * dt;
      f.phase += dt * 0.8;
      const x = f.x + Math.sin(f.phase) * f.drift;
      if (f.y > height + 6) Object.assign(f, makeFlake(false));
      ctx.beginPath();
      ctx.arc(x, f.y, f.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(255,255,255,${f.alpha})`;
      ctx.fill();
    }
    frame = requestAnimationFrame(draw);
  };

  const update = () => {
    const shouldRun = visible && document.visibilityState === 'visible';
    if (shouldRun && !running) {
      running = true;
      last = 0;
      frame = requestAnimationFrame(draw);
    } else if (!shouldRun && running) {
      running = false;
      cancelAnimationFrame(frame);
    }
  };

  resize();
  const ro = new ResizeObserver(resize);
  ro.observe(canvas);
  const io = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    update();
  });
  io.observe(canvas);
  document.addEventListener('visibilitychange', update);
  update();

  return () => {
    cancelAnimationFrame(frame);
    ro.disconnect();
    io.disconnect();
    document.removeEventListener('visibilitychange', update);
  };
}

export default function SnowFall() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    return startSnow(canvas);
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-[1] h-full w-full"
    />
  );
}
