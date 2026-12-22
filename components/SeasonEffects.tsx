'use client';

import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { usePathname } from 'next/navigation';
import { resolveSeasonTheme, type SeasonMode, type SeasonTheme } from '@/lib/site-config';

/**
 * 시즌 테마 장식 (2026-12-22)
 *
 * 손님 화면 전체에 계절 장식을 얹습니다. 어떤 테마를 쓸지는
 * 관리자 > 디자인 관리 > 시즌 테마 에서 고릅니다. (자동이면 12~2월에 겨울)
 *
 *   겨울   : 눈 + 눈사람 + 테두리에 쌓인 눈
 *   설날   : 매화 꽃잎 + 복주머니
 *   추석   : 단풍·은행잎 + 보름달
 *
 * ★ 지키는 것
 *   - 클릭을 막지 않습니다 (pointer-events: none).
 *   - 결제·주문서 화면에는 그리지 않습니다. 돈 내는 화면은 조용해야 합니다.
 *   - 「움직임 줄이기」를 켠 사람에게는 떨어지는 것을 그리지 않습니다.
 *   - 다른 탭을 보고 있으면 멈춥니다.
 *   - 헤더·팝업(z-40)보다 아래(z-30)에 깝니다.
 *
 * ★ 「테두리에 쌓인 눈」은 여기서 <html data-season="winter"> 를 달아 주면
 *   app/globals.css 의 .season-cap 이 알아서 나타납니다. (헤더·배너·팝업)
 *
 * ★ 테마를 더 만들 때 — 아래 THEMES 와 MASCOTS 에 한 벌씩,
 *   lib/site-config.ts 의 SEASON_MODES 에 한 줄 넣으면 됩니다.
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
  draw: (ctx: CanvasRenderingContext2D, p: Particle) => void;
};

const LEAF_COLORS = ['200,116,43', '217,164,65', '168,69,46'];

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
  seollal: {
    count: [26, 14],
    size: [3, 5],
    speed: [25, 55],
    spin: 1.2,
    draw: (ctx, p) => {
      ctx.beginPath();
      ctx.ellipse(0, 0, p.size * 1.5, p.size, 0, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(${p.kind === 0 ? '236,160,180' : '246,200,212'},${p.alpha})`;
      ctx.fill();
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
      ctx.fillStyle = `rgba(${LEAF_COLORS[p.kind % LEAF_COLORS.length]},${p.alpha})`;
      ctx.fill();
    },
  },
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
    y: anywhere ? Math.random() * height : -12,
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
      p.y += p.vy * dt;
      p.phase += dt * 0.8;
      p.rot += p.vr * dt;
      if (p.y > height + 14) Object.assign(p, make(false));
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

/* ── 구석 장식 (직접 그린 그림) ───────────────────────────── */

function Snowman() {
  return (
    <svg viewBox="0 0 80 100" aria-hidden="true">
      <ellipse cx="40" cy="95" rx="30" ry="4" fill="rgba(20,20,26,0.10)" />
      <circle cx="40" cy="68" r="24" fill="#fff" stroke="#B9C6D6" strokeWidth="1.5" />
      <circle cx="40" cy="34" r="16" fill="#fff" stroke="#B9C6D6" strokeWidth="1.5" />
      {/* 모자 */}
      <rect x="27" y="4" width="26" height="15" rx="2" fill="#14141A" />
      <rect x="21" y="17" width="38" height="4" rx="2" fill="#14141A" />
      <rect x="27" y="13" width="26" height="4" fill="#6A2E3C" />
      {/* 얼굴 */}
      <circle cx="34" cy="31" r="1.8" fill="#14141A" />
      <circle cx="46" cy="31" r="1.8" fill="#14141A" />
      <path d="M40 35l11 3-11 2z" fill="#E08A3C" />
      <path d="M33 41q7 5 14 0" fill="none" stroke="#14141A" strokeWidth="1.4" strokeLinecap="round" />
      {/* 목도리 */}
      <path d="M25 46q15 8 30 0l1 6q-16 8-32 0z" fill="#6A2E3C" />
      <path d="M48 51l4 16-7 1-2-15z" fill="#6A2E3C" />
      {/* 단추 */}
      <circle cx="40" cy="62" r="2" fill="#14141A" />
      <circle cx="40" cy="72" r="2" fill="#14141A" />
      {/* 팔 */}
      <path d="M17 62L5 50M9 54l-5 1M10 55l0-6" stroke="#7A5A3C" strokeWidth="1.8" strokeLinecap="round" fill="none" />
      <path d="M63 62l12-12M71 54l5 1M70 55l0-6" stroke="#7A5A3C" strokeWidth="1.8" strokeLinecap="round" fill="none" />
    </svg>
  );
}

function LuckyPouch() {
  return (
    <svg viewBox="0 0 80 100" aria-hidden="true">
      <ellipse cx="40" cy="95" rx="26" ry="4" fill="rgba(20,20,26,0.10)" />
      <path d="M22 40q-14 26 2 46 16 10 32 0 16-20 2-46z" fill="#B8323C" />
      <path d="M22 40q18 8 36 0l4-18q-22-10-44 0z" fill="#D9A441" />
      <path d="M20 22q20-12 40 0-20 8-40 0z" fill="#E9C46A" />
      <path d="M24 40q16 6 32 0" fill="none" stroke="#6A2E3C" strokeWidth="3" strokeLinecap="round" />
      <path d="M40 43v14M36 57h8l-4 9z" stroke="#E9C46A" strokeWidth="2" fill="#E9C46A" strokeLinejoin="round" />
      <circle cx="40" cy="70" r="9" fill="none" stroke="#E9C46A" strokeWidth="2" />
      <path d="M35 70h10M40 65v10" stroke="#E9C46A" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

function FullMoon() {
  return (
    <svg viewBox="0 0 80 100" aria-hidden="true">
      <circle cx="40" cy="46" r="30" fill="#F3D98B" />
      <circle cx="40" cy="46" r="30" fill="none" stroke="#E0BC5A" strokeWidth="1.5" />
      <circle cx="30" cy="38" r="5" fill="#E7C870" />
      <circle cx="50" cy="52" r="7" fill="#E7C870" />
      <circle cx="46" cy="32" r="3" fill="#E7C870" />
      <path d="M6 78q8-10 18-4 6-10 18-4 10-8 18 2 10-2 14 6z" fill="#fff" stroke="#DBD7D1" strokeWidth="1.2" />
    </svg>
  );
}

const MASCOTS: Record<SeasonTheme, () => JSX.Element> = {
  winter: Snowman,
  seollal: LuckyPouch,
  chuseok: FullMoon,
};

/* ── 배너 안 장면 ─────────────────────────────────────────
 * 메인 배너 오른쪽 아래에 들어가는 움직이는 그림입니다. (MainBanner 의 #season-scene-slot)
 * 움직임은 app/globals.css 의 .ss-* 가 맡습니다. 그림 파일(GIF)이 아니라 코드로 그린 것이라
 * 선명하고 가볍고, 색·크기를 바로 고칠 수 있습니다.
 * ★ 명절 장면을 만들 때 — 아래 SCENES 에 테마 이름으로 하나 더 넣으면 됩니다.
 */

/** 눈사람 한 명. late 면 2초 늦게 던지고 2초 늦게 맞습니다. */
function FightSnowman({ late }: { late?: boolean }) {
  const lateClass = late ? ' ss-late' : '';
  return (
    // 맞는 쪽은 상대가 던진 박자에 흔들려야 하므로 몸통은 던지는 팔과 반대 박자입니다.
    <g className={`ss-part ss-body${late ? '' : ' ss-late'}`}>
      <circle cx="40" cy="68" r="24" fill="#fff" stroke="#B9C6D6" strokeWidth="1.5" />
      <circle cx="40" cy="34" r="16" fill="#fff" stroke="#B9C6D6" strokeWidth="1.5" />
      <rect x="27" y="4" width="26" height="15" rx="2" fill="#14141A" />
      <rect x="21" y="17" width="38" height="4" rx="2" fill="#14141A" />
      <rect x="27" y="13" width="26" height="4" fill={late ? '#2F5D46' : '#6A2E3C'} />
      <circle cx="36" cy="31" r="1.8" fill="#14141A" />
      <circle cx="48" cy="31" r="1.8" fill="#14141A" />
      <path d="M43 35l12 3-12 2z" fill="#E08A3C" />
      <path d="M36 41q7 5 13 0" fill="none" stroke="#14141A" strokeWidth="1.4" strokeLinecap="round" />
      <path d="M25 46q15 8 30 0l1 6q-16 8-32 0z" fill={late ? '#2F5D46' : '#6A2E3C'} />
      <path d="M30 51l-4 16 7 1 2-15z" fill={late ? '#2F5D46' : '#6A2E3C'} />
      <circle cx="42" cy="62" r="2" fill="#14141A" />
      <circle cx="42" cy="72" r="2" fill="#14141A" />
      {/* 뒤쪽 팔 */}
      <path d="M17 62L5 52M9 55l-5 0M10 56l1-6" stroke="#7A5A3C" strokeWidth="1.8" strokeLinecap="round" fill="none" />
      {/* 던지는 팔 — 어깨(왼쪽 아래)를 축으로 돕니다 */}
      <g className={`ss-part ss-arm${lateClass}`}>
        <path d="M63 62l12-12M71 54l5 1M70 55l0-6" stroke="#7A5A3C" strokeWidth="1.8" strokeLinecap="round" fill="none" />
      </g>
      {/* 맞았을 때 튀는 눈 */}
      <g className={`ss-part ss-puff${late ? '' : ' ss-late'}`}>
        <circle cx="52" cy="54" r="3" fill="#fff" />
        <circle cx="60" cy="48" r="2" fill="#fff" />
        <circle cx="58" cy="60" r="2.2" fill="#fff" />
        <circle cx="48" cy="46" r="1.6" fill="#fff" />
      </g>
    </g>
  );
}

function SnowballFight() {
  return (
    <svg viewBox="0 0 320 112" className="block h-auto w-full">
      {/* 눈밭 */}
      <path d="M0 112V98q40-10 80-4t80 0 80-4 80 6v16z" fill="#fff" />
      <path d="M0 112V102q40-8 80-3t80 0 80-3 80 4v12z" fill="#EEF3F8" />
      {/* 왼쪽 눈사람 */}
      <g transform="translate(18 12) scale(0.9)">
        <FightSnowman />
      </g>
      {/* 오른쪽 눈사람 (거울처럼 뒤집어 마주 봅니다) */}
      <g transform="translate(302 12) scale(-0.9 0.9)">
        <FightSnowman late />
      </g>
      {/* 왼쪽 → 오른쪽 눈덩이 */}
      <g className="ss-bx">
        <g className="ss-by">
          <circle cx="86" cy="56" r="4.5" fill="#fff" stroke="#B9C6D6" strokeWidth="1" />
        </g>
      </g>
      {/* 오른쪽 → 왼쪽 눈덩이 (2초 늦게) */}
      <g className="ss-bx ss-bx--rev ss-late">
        <g className="ss-by ss-late">
          <circle cx="234" cy="56" r="4.5" fill="#fff" stroke="#B9C6D6" strokeWidth="1" />
        </g>
      </g>
    </svg>
  );
}

/** 테마별 배너 장면. 없는 테마는 구석 장식 그림을 그 자리에 세웁니다. */
const SCENES: Partial<Record<SeasonTheme, () => JSX.Element>> = {
  winter: SnowballFight,
};

/** 결제·주문서 화면에는 장식을 그리지 않습니다. */
const QUIET_PATHS = ['/checkout', '/payment', '/order'];

export default function SeasonEffects({ mode }: { mode: SeasonMode }) {
  const pathname = usePathname();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  // 날짜 판단은 브라우저에서 합니다. 서버가 미리 만들어 둔 화면에 굳지 않게 하려는 것입니다.
  const [theme, setTheme] = useState<SeasonTheme | null>(null);

  const quiet = QUIET_PATHS.some((path) => pathname?.startsWith(path));

  useEffect(() => {
    setTheme(quiet ? null : resolveSeasonTheme(mode));
  }, [mode, quiet]);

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
    return startParticles(canvas, THEMES[theme]);
  }, [theme]);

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

  const Mascot = MASCOTS[theme];
  const Scene = SCENES[theme];

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-30">
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />
      {slot
        ? createPortal(
            // 배너 오른쪽 아래. 이미지를 조금 가리더라도 잘 보이는 자리에 둡니다.
            <div className="absolute bottom-0 right-[3%] w-[46%] max-w-[190px] md:right-[4%] md:w-[34%] md:max-w-[440px]">
              {Scene ? (
                <Scene />
              ) : (
                <div className="season-mascot ml-auto w-[45%]">
                  <Mascot />
                </div>
              )}
            </div>,
            slot
          )
        : (
          /* 배너가 없는 화면에서는 왼쪽 아래 여백에 작게 세웁니다. (휴대폰은 생략) */
          <div className="season-mascot absolute bottom-4 left-1 hidden w-[50px] md:block 2xl:left-6 2xl:w-20">
            <Mascot />
          </div>
        )}
    </div>
  );
}
