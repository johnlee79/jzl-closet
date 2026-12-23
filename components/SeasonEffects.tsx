'use client';

import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { usePathname } from 'next/navigation';
import {
  SEASON_THEMES,
  resolveSeasonTheme,
  type SeasonMode,
  type SeasonTheme,
} from '@/lib/site-config';
import { SCENES, SCENE_BOX, TOPPERS } from '@/components/SeasonScenes';
import SeasonMusic from '@/components/SeasonMusic';

/**
 * 시즌 테마 장식 (2026-12-22)
 *
 * 손님 화면 전체에 계절·기념일 장식을 얹습니다.
 *   - 화면 전체에 흩날리는 것 (눈·꽃잎·하트·색종이 …)  ← 이 파일의 THEMES
 *   - 메인 배너 안의 움직이는 장면, 구석 그림            ← components/SeasonScenes.tsx
 *   - 겨울의 「테두리에 쌓인 눈」                         ← app/globals.css (.season-cap)
 *
 * 어떤 테마를 쓸지는 관리자 > 디자인 관리 > 시즌 테마 에서 고릅니다.
 * 「자동」이면 lib/site-config.ts 의 일정대로 날짜에 맞춰 바뀝니다.
 *
 * ★ 미리 보기 — 주소 끝에 ?season=halloween 처럼 붙이면 그 테마를 내 화면에서만 볼 수 있습니다.
 *   (설정은 바뀌지 않습니다. 끄려면 ?season=off)
 *
 * ★ 지키는 것
 *   - 클릭을 막지 않습니다 (pointer-events: none).
 *   - 결제·주문서 화면에는 그리지 않습니다. 돈 내는 화면은 조용해야 합니다.
 *   - 「움직임 줄이기」를 켠 사람에게는 떨어지는 것을 그리지 않습니다.
 *   - 다른 탭을 보고 있으면 멈춥니다.
 *   - 헤더·팝업(z-40)보다 아래(z-30)에 깝니다.
 */

type Particle = {
  x: number;
  y: number;
  size: number;
  vy: number;
  drift: number;
  phase: number;
  rot: number;
  vr: number;
  alpha: number;
  kind: number;
};

type ThemeSpec = {
  /** [PC, 휴대폰] 개수 */
  count: [number, number];
  size: [number, number];
  speed: [number, number];
  spin: number;
  /** true 면 아래에서 위로 올라갑니다 (물방울) */
  rise?: boolean;
  draw: (ctx: CanvasRenderingContext2D, p: Particle) => void;
};

const pick = (colors: string[], p: Particle) => colors[p.kind % colors.length];

function drawHeart(ctx: CanvasRenderingContext2D, s: number) {
  ctx.beginPath();
  ctx.moveTo(0, s * 0.9);
  ctx.bezierCurveTo(-s * 1.6, -s * 0.2, -s * 0.8, -s * 1.3, 0, -s * 0.45);
  ctx.bezierCurveTo(s * 0.8, -s * 1.3, s * 1.6, -s * 0.2, 0, s * 0.9);
  ctx.fill();
}

function petals(colors: string[]): ThemeSpec['draw'] {
  return (ctx, p) => {
    ctx.beginPath();
    ctx.ellipse(0, 0, p.size * 1.5, p.size, 0, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(${pick(colors, p)},${p.alpha})`;
    ctx.fill();
  };
}

function hearts(colors: string[]): ThemeSpec['draw'] {
  return (ctx, p) => {
    ctx.fillStyle = `rgba(${pick(colors, p)},${p.alpha})`;
    drawHeart(ctx, p.size);
  };
}

function confetti(colors: string[]): ThemeSpec['draw'] {
  return (ctx, p) => {
    ctx.fillStyle = `rgba(${pick(colors, p)},${p.alpha})`;
    ctx.fillRect(-p.size, -p.size * 0.45, p.size * 2, p.size * 0.9);
  };
}

const THEMES: Record<SeasonTheme, ThemeSpec> = {
  winter: {
    count: [70, 34],
    size: [1, 3],
    speed: [18, 45],
    spin: 0,
    draw: (ctx, p) => {
      // 밝은 바탕에서도 보이도록 옅은 푸른빛을 바깥에서 안쪽으로 번지게 그립니다.
      // (테두리와 속을 따로 칠하면 밝은 바탕에서 동그란 고리처럼 보입니다)
      const r = p.size + 1.4;
      const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
      glow.addColorStop(0, `rgba(255,255,255,${Math.min(1, p.alpha + 0.3)})`);
      glow.addColorStop(0.45, `rgba(232,239,247,${p.alpha})`);
      glow.addColorStop(1, 'rgba(150,172,200,0)');
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fillStyle = glow;
      ctx.fill();
    },
  },
  seollal: { count: [26, 14], size: [3, 5], speed: [25, 55], spin: 1.2, draw: petals(['236,160,180', '246,200,212', '222,120,150']) },
  valentine: { count: [24, 12], size: [4, 7], speed: [22, 48], spin: 0.4, draw: hearts(['200,50,75', '232,121,141', '242,167,181']) },
  whiteday: { count: [24, 12], size: [4, 7], speed: [22, 48], spin: 0.4, draw: hearts(['157,183,222', '199,182,230', '186,214,236']) },
  spring: { count: [34, 16], size: [3, 5], speed: [22, 50], spin: 1.4, draw: petals(['246,193,208', '248,215,224', '242,167,189']) },
  children: { count: [34, 16], size: [3, 5], speed: [35, 75], spin: 3, draw: confetti(['229,87,79', '242,201,76', '79,155,229', '89,179,107']) },
  parents: { count: [22, 12], size: [3, 5], speed: [22, 48], spin: 1.2, draw: petals(['210,53,74', '240,138,152', '226,96,116']) },
  summer: {
    count: [22, 12],
    size: [3, 8],
    speed: [18, 40],
    spin: 0,
    rise: true,
    draw: (ctx, p) => {
      ctx.beginPath();
      ctx.arc(0, 0, p.size, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(140,199,232,${p.alpha * 0.25})`;
      ctx.fill();
      ctx.strokeStyle = `rgba(95,174,219,${p.alpha * 0.8})`;
      ctx.lineWidth = 1;
      ctx.stroke();
    },
  },
  chuseok: {
    count: [22, 12],
    size: [4, 7],
    speed: [30, 65],
    spin: 1.6,
    draw: (ctx, p) => {
      const s = p.size;
      ctx.beginPath();
      ctx.moveTo(0, -s * 1.8);
      ctx.quadraticCurveTo(s * 1.3, 0, 0, s * 1.8);
      ctx.quadraticCurveTo(-s * 1.3, 0, 0, -s * 1.8);
      ctx.fillStyle = `rgba(${pick(['200,116,43', '217,164,65', '168,69,46'], p)},${p.alpha})`;
      ctx.fill();
    },
  },
  halloween: {
    count: [16, 9],
    size: [4, 7],
    speed: [20, 45],
    spin: 0,
    draw: (ctx, p) => {
      // 박쥐
      const s = p.size;
      ctx.beginPath();
      ctx.moveTo(0, s * 0.6);
      ctx.quadraticCurveTo(-s * 0.5, 0, -s * 1.1, s * 0.5);
      ctx.quadraticCurveTo(-s * 1.4, -s * 0.1, -s * 2.2, -s * 0.2);
      ctx.quadraticCurveTo(-s, -s * 1.2, 0, -s * 0.2);
      ctx.quadraticCurveTo(s, -s * 1.2, s * 2.2, -s * 0.2);
      ctx.quadraticCurveTo(s * 1.4, -s * 0.1, s * 1.1, s * 0.5);
      ctx.quadraticCurveTo(s * 0.5, 0, 0, s * 0.6);
      ctx.fillStyle = `rgba(${pick(['44,34,56', '74,52,96', '224,121,31'], p)},${p.alpha})`;
      ctx.fill();
    },
  },
  pepero: {
    count: [22, 12],
    size: [3, 5],
    speed: [28, 60],
    spin: 1.8,
    draw: (ctx, p) => {
      if (p.kind === 2) {
        ctx.fillStyle = `rgba(232,121,141,${p.alpha})`;
        drawHeart(ctx, p.size);
        return;
      }
      // 막대과자
      const s = p.size;
      ctx.fillStyle = `rgba(232,196,138,${p.alpha})`;
      ctx.fillRect(-s * 0.35, -s * 3, s * 0.7, s * 6);
      ctx.fillStyle = `rgba(90,52,32,${p.alpha})`;
      ctx.fillRect(-s * 0.45, -s * 3, s * 0.9, s * 4.4);
    },
  },
  blackfriday: { count: [34, 16], size: [3, 5], speed: [35, 75], spin: 3, draw: confetti(['217,164,65', '20,20,26', '233,196,106']) },
};

const rand = (min: number, max: number) => min + Math.random() * (max - min);

function startParticles(canvas: HTMLCanvasElement, spec: ThemeSpec): () => void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return () => {};

  let width = 0;
  let height = 0;
  let items: Particle[] = [];
  let frame = 0;
  let running = false;
  let last = 0;

  const make = (anywhere: boolean): Particle => ({
    x: Math.random() * width,
    y: anywhere ? Math.random() * height : spec.rise ? height + 12 : -12,
    size: rand(spec.size[0], spec.size[1]),
    vy: rand(spec.speed[0], spec.speed[1]),
    drift: rand(8, 22),
    phase: Math.random() * Math.PI * 2,
    rot: Math.random() * Math.PI * 2,
    vr: rand(-spec.spin, spec.spin),
    alpha: rand(0.4, 0.85),
    kind: Math.floor(Math.random() * 3),
  });

  const resize = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const count = width < 768 ? spec.count[1] : spec.count[0];
    items = Array.from({ length: count }, () => make(true));
  };

  const tick = (t: number) => {
    const dt = last ? Math.min((t - last) / 1000, 0.05) : 0;
    last = t;
    ctx.clearRect(0, 0, width, height);
    for (const p of items) {
      p.y += (spec.rise ? -p.vy : p.vy) * dt;
      p.phase += dt * 0.8;
      p.rot += p.vr * dt;
      if (spec.rise ? p.y < -14 : p.y > height + 14) Object.assign(p, make(false));
      ctx.save();
      ctx.translate(p.x + Math.sin(p.phase) * p.drift, p.y);
      if (p.vr) ctx.rotate(p.rot);
      spec.draw(ctx, p);
      ctx.restore();
    }
    frame = requestAnimationFrame(tick);
  };

  const update = () => {
    const shouldRun = document.visibilityState === 'visible';
    if (shouldRun && !running) {
      running = true;
      last = 0;
      frame = requestAnimationFrame(tick);
    } else if (!shouldRun && running) {
      running = false;
      cancelAnimationFrame(frame);
    }
  };

  resize();
  window.addEventListener('resize', resize);
  document.addEventListener('visibilitychange', update);
  update();

  return () => {
    cancelAnimationFrame(frame);
    window.removeEventListener('resize', resize);
    document.removeEventListener('visibilitychange', update);
  };
}

/**
 * 테마별 배경 음악 (순서대로 한 번씩 틀고 멈춥니다). 없는 테마는 음악이 없습니다.
 * 겨울: 신나는 곡 먼저 → 고요한 곡 (2026-12-22 johnlee)
 * ★ 음원은 상업적 이용이 허용된 것만. 지금 파일은 저작권이 끝난 옛 캐롤을 직접 합성한 오르골 연주입니다.
 */
const MUSIC: Partial<Record<SeasonTheme, string[]>> = {
  winter: ['/season/music/carol-bright.mp3?v=3', '/season/music/carol-calm.mp3?v=3'],
};

/** 결제·주문서 화면에는 장식을 그리지 않습니다. */
const QUIET_PATHS = ['/checkout', '/payment', '/order'];

export default function SeasonEffects({ mode }: { mode: SeasonMode }) {
  const pathname = usePathname();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  // 날짜 판단은 브라우저에서 합니다. 서버가 미리 만들어 둔 화면에 굳지 않게 하려는 것입니다.
  const [theme, setTheme] = useState<SeasonTheme | null>(null);

  const quiet = QUIET_PATHS.some((path) => pathname?.startsWith(path));
  const onProductDetail = Boolean(pathname?.startsWith('/products/'));

  useEffect(() => {
    if (quiet) {
      setTheme(null);
      return;
    }
    // 미리 보기: 주소에 ?season=테마이름 (내 화면에서만. 설정은 그대로)
    const preview = new URLSearchParams(window.location.search).get('season');
    if (preview === 'off') {
      setTheme(null);
      return;
    }
    if (preview && SEASON_THEMES.some((item) => item.key === preview)) {
      setTheme(preview as SeasonTheme);
      return;
    }
    setTheme(resolveSeasonTheme(mode));
  }, [mode, quiet, pathname]);

  // 「테두리에 쌓인 눈」 같은 CSS 장식을 켜는 표시
  useEffect(() => {
    if (!theme) return;
    document.documentElement.dataset.season = theme;
    return () => {
      delete document.documentElement.dataset.season;
    };
  }, [theme]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!theme || !canvas) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    // 상품 상세 화면에서는 떨어지는 것을 그리지 않습니다.
    // 눈송이가 옷 사진 위에 얹히면 옷에 묻은 흠처럼 보입니다. (2026-12-23 휴대폰 화면 점검)
    if (onProductDetail) return;
    return startParticles(canvas, THEMES[theme]);
  }, [theme, onProductDetail]);

  // 메인 배너 안의 장면 자리. 화면을 옮길 때마다 다시 찾습니다.
  const [slot, setSlot] = useState<Element | null>(null);
  useEffect(() => {
    if (!theme) {
      setSlot(null);
      return;
    }
    const find = () => setSlot(document.getElementById('season-scene-slot'));
    find();
    const timer = window.setTimeout(find, 600); // 화면 전환 직후 배너가 늦게 붙는 경우
    return () => window.clearTimeout(timer);
  }, [theme, pathname]);

  if (!theme) return null;

  const Scene = SCENES[theme];
  const Topper = TOPPERS[theme];

  const tracks = MUSIC[theme];

  return (
    <>
    {tracks ? <SeasonMusic tracks={tracks} /> : null}
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-30">
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />
      {slot
        ? createPortal(
            // 배너 오른쪽 아래. 이미지를 조금 가리더라도 잘 보이는 자리에 둡니다.
            <>
              {Topper ? (
                // 배너 위쪽 왼편에 매다는 장식. 오른편은 모델 얼굴이 오는 자리라 가리면 안 됩니다.
                <div className="absolute left-[4%] top-0 w-[26%] max-w-[100px] md:left-[2%] md:w-[13%] md:max-w-[170px]">
                  <Topper />
                </div>
              ) : null}
              <div className={SCENE_BOX}>
                <Scene />
              </div>
            </>,
            slot
          )
        : null}
    </div>
    </>
  );
}
