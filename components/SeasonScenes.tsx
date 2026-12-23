import type { CSSProperties, ReactNode } from 'react';
import type { SeasonTheme } from '@/lib/site-config';

/**
 * 시즌 테마 그림 (2026-12-22)
 *
 * 메인 배너 아래쪽에 깔리는 수채 일러스트입니다. 그림은 johnlee 가 챗지피티로 만들었습니다.
 *   파일: public/season/<테마>.webp  (가로 1600, 투명 배경, 가로로 긴 띠 — 양 끝에 소재, 가운데는 비움)
 *
 * ★ 움직임 — 「딱딱하지 않게」가 원칙입니다. (johnlee)
 *   그림 한 장을 왼쪽 절반·오른쪽 절반으로 나눠 겹쳐 놓고, 각각 바닥을 축으로 아주 조금씩
 *   기울였다 폅니다. 바닥은 움직이지 않고 위로 갈수록 더 흔들려서, 바람에 살랑이는 것처럼 보입니다.
 *   박자가 일정하면 기계처럼 보이므로 좌우 속도를 다르게 하고 흔들림 폭도 들쭉날쭉하게 했습니다.
 *   (app/globals.css 의 .art-*)
 *
 * ★ 그림을 바꿀 때 — 같은 이름으로 public/season/ 에 덮어쓰고 아래 ART 의 세로 크기(h)만 맞추면 됩니다.
 *   새 테마를 만들 때 — ART 에 한 줄 넣으면 장면이 생깁니다.
 */

/** 그림별 세로 크기 (가로는 모두 1600) */
const ART: Record<SeasonTheme, { h: number }> = {
  winter: { h: 331 },
  seollal: { h: 418 },
  valentine: { h: 305 },
  whiteday: { h: 475 },
  spring: { h: 511 },
  children: { h: 533 },
  parents: { h: 374 },
  summer: { h: 524 },
  chuseok: { h: 376 },
  halloween: { h: 443 },
  pepero: { h: 460 },
  blackfriday: { h: 408 },
};

const ART_W = 1600;

/**
 * 그림 한 장을 좌우 절반으로 나눠 따로 흔듭니다.
 * 가운데 10%는 양쪽이 겹칩니다 (기울 때 바닥선에 틈이 생기지 않게).
 */
function ArtScene({
  theme,
  leftClass = 'art-wind-a',
  rightClass = 'art-wind-b',
  children,
}: {
  theme: SeasonTheme;
  leftClass?: string;
  rightClass?: string;
  children?: ReactNode;
}) {
  const { h } = ART[theme];
  const src = `/season/${theme === 'winter' ? 'winter-snowfight' : theme}.webp`;
  const half = (side: 'left' | 'right', className: string) => (
    <div
      className={`art-half ${className}`}
      style={side === 'left' ? { left: 0, width: '55%' } : { right: 0, width: '55%' }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={src}
        alt=""
        width={ART_W}
        height={h}
        decoding="async"
        style={{
          position: 'absolute',
          top: 0,
          width: `${100 / 0.55}%`,
          maxWidth: 'none',
          height: '100%',
          ...(side === 'left' ? { left: 0 } : { right: 0 }),
        }}
      />
    </div>
  );
  return (
    <div className="relative w-full" style={{ aspectRatio: `${ART_W} / ${h}` }}>
      {half('left', leftClass)}
      {half('right', rightClass)}
      {children ? (
        <svg viewBox={`0 0 ${ART_W} ${h}`} className="absolute inset-0 h-full w-full overflow-visible">
          {children}
        </svg>
      ) : null}
    </div>
  );
}

/** 은은하게 일렁이는 불빛 (촛불·달빛). 자리와 크기는 그림 기준 % 입니다. */
function Glow({ x, y, size, color, late }: { x: number; y: number; size: number; color: string; late?: boolean }) {
  const style: CSSProperties = {
    left: `${x}%`,
    top: `${y}%`,
    width: `${size}%`,
    background: `radial-gradient(circle, ${color} 0%, transparent 68%)`,
  };
  return <span className={`art-glow${late ? ' art-late' : ''}`} style={style} />;
}

/* ── 겨울: 눈사람 눈싸움 ─────────────────────────────────── */

/**
 * 눈덩이 두 개가 그림 위를 포물선으로 오갑니다. (5초 주기)
 * 눈사람은 던지기 직전에 몸을 뒤로 젖혔다가 앞으로 내밀고, 맞으면 살짝 밀려납니다.
 * ★ 좌표는 그림(1600×331) 기준. 박자는 globals.css 의 art-throw-* 와 wc-* 가 서로 맞물려 있습니다.
 */
function WinterScene() {
  const ball = (cx: number, cy: number, dx: number, dy: number, late?: boolean) => (
    <g className={`wc-bx${late ? ' wc-late' : ''}`} style={{ ['--wc-dx' as string]: `${dx}px` }}>
      <g className={`wc-by${late ? ' wc-late' : ''}`} style={{ ['--wc-dy' as string]: `${dy}px` }}>
        <circle cx={cx} cy={cy} r="13" fill="#F4EFE6" stroke="#CDBFA6" strokeWidth="1.5" />
        <path d={`M${cx - 6} ${cy + 4}a8 8 0 0 0 11 3`} fill="none" stroke="#DDD2BE" strokeWidth="2" strokeLinecap="round" />
      </g>
    </g>
  );
  return (
    <ArtScene theme="winter" leftClass="art-throw-l" rightClass="art-throw-r">
      {ball(520, 78, 700, 110)}
      {ball(1400, 100, -1110, 60, true)}
    </ArtScene>
  );
}

function HalloweenScene() {
  return (
    <div className="relative">
      <ArtScene theme="halloween" />
      {/* 촛불과 랜턴 불빛 */}
      <Glow x={6} y={7.2} size={9} color="rgba(255,214,140,0.55)" />
      <Glow x={92.3} y={70.4} size={11} color="rgba(255,200,120,0.5)" late />
    </div>
  );
}

function ChuseokScene() {
  return (
    <div className="relative">
      {/* 달무리 — 그림 뒤에 깝니다 */}
      <Glow x={86.1} y={44.3} size={30} color="rgba(243,217,139,0.4)" />
      <ArtScene theme="chuseok" />
    </div>
  );
}

const plain = (theme: SeasonTheme) =>
  function Scene() {
    return <ArtScene theme={theme} />;
  };

/** 테마별 배너 장면 */
export const SCENES: Record<SeasonTheme, () => JSX.Element> = {
  winter: WinterScene,
  seollal: plain('seollal'),
  valentine: plain('valentine'),
  whiteday: plain('whiteday'),
  spring: plain('spring'),
  children: plain('children'),
  parents: plain('parents'),
  summer: plain('summer'),
  chuseok: ChuseokScene,
  halloween: HalloweenScene,
  pepero: plain('pepero'),
  blackfriday: plain('blackfriday'),
};

/**
 * 장면이 놓이는 자리와 크기.
 * PC 에서는 배너 오른쪽 58% (왼쪽 아래는 배너 글씨 자리. 왼쪽 끝은 서서히 사라짐).
 * 휴대폰에서는 배너 폭 그대로 맨 아래에 작게 깔고, 배너 글씨를 그 위로 올립니다.
 *   (globals.css 의 .banner-copy — 넓게 깔았더니 눈사람이 버튼 글씨를 가렸음. 2026-12-23 휴대폰 화면 점검)
 */
export const SCENE_BOX = 'season-scene-wide absolute bottom-0 right-0 w-full md:w-[58%]';

/* ── 배너 위쪽에 매다는 장식 ───────────────────────────────── */

const IVORY = '#FBFAF7';
const GOLD = '#C8A96A';

/** 오너먼트 (겨울). 가는 실에 매달려 천천히 흔들립니다. */
function Ornaments() {
  const bauble = (x: number, len: number, r: number, fill: string, late?: boolean) => (
    <g className={`ss-part sx-swing sx-soft${late ? ' sx-late' : ''}`}>
      <path d={`M${x} 0V${len}`} stroke={GOLD} strokeWidth="0.700" />
      <rect x={x - 2.5} y={len} width="5" height="4" rx="1" fill={GOLD} />
      <circle cx={x} cy={len + 4 + r} r={r} fill={fill} stroke={GOLD} strokeWidth="1" />
      <path
        d={`M${x - r * 0.55} ${len + 4 + r * 0.6}a${r * 0.7} ${r * 0.7} 0 0 1 ${r * 0.5}-${r * 0.5}`}
        fill="none"
        stroke={IVORY}
        strokeWidth="1"
        strokeLinecap="round"
        opacity="0.7"
      />
    </g>
  );
  return (
    <svg viewBox="0 0 200 130" className="block h-auto w-full overflow-visible">
      {bauble(36, 44, 12, '#6A2E3C')}
      {bauble(86, 78, 9, 'rgba(200,169,106,0.35)', true)}
      {bauble(128, 30, 15, '#2F4A3C')}
      {bauble(170, 62, 8, IVORY, true)}
      <g className="ss-part sx-pulse">
        <path d="M60 22l1.800 5 5 1.800-5 1.800-1.800 5-1.800-5-5-1.800 5-1.800z" fill={GOLD} />
      </g>
      <g className="ss-part sx-pulse sx-late">
        <path d="M150 104l1.300 3.600 3.600 1.300-3.600 1.300-1.300 3.600-1.300-3.600-3.600-1.300 3.600-1.300z" fill={GOLD} />
      </g>
    </svg>
  );
}

/** 배너 위쪽에 매다는 장식 (있는 테마만) */
export const TOPPERS: Partial<Record<SeasonTheme, () => JSX.Element>> = {
  winter: Ornaments,
};
