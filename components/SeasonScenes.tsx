import type { SeasonTheme } from '@/lib/site-config';

/**
 * 시즌 테마 그림 모음 (2026-12-22)
 *
 * 메인 배너 오른쪽 아래에 들어가는 움직이는 장면(SCENES)과,
 * 배너가 없는 화면 왼쪽 아래에 세우는 작은 그림(MASCOTS)입니다.
 *
 * ★ 전부 코드로 직접 그린 그림(SVG)입니다. 사진·GIF 파일이 아니라서 선명하고 가볍고,
 *   색·크기를 여기서 바로 고칠 수 있습니다.
 * ★ 움직임은 app/globals.css 가 맡습니다.
 *     sx-bob 위아래 · sx-sway 좌우 흔들 · sx-spin 회전 · sx-pulse 커졌다 작아짐
 *     sx-float 둥실 · sx-hop 깡충 · sx-late 박자를 반 박 늦춤
 *     ss-* 는 눈싸움 전용
 * ★ 모든 장면은 가로 320 · 세로 112 칸 안에 그립니다. 바닥(112)에 붙여 그리면 배너 아래에 섭니다.
 */

const part = 'ss-part';

/* ── 겨울: 눈사람 눈싸움 ─────────────────────────────────── */

/*
 * ★ 색은 사이트 색만 씁니다 — 아이보리(#FBFAF7) · 샴페인 골드(#C8A96A) · 먹색(#14141A) · 와인(#6A2E3C) · 짙은 녹색(#2F4A3C).
 *   선은 가늘게, 얼굴은 점 두 개만. 만화처럼 보이면 편집숍 분위기와 어긋납니다. (2026-12-22 johnlee)
 */
const IVORY = '#FBFAF7';
const GOLD = '#C8A96A';
const INK = '#14141A';

/** 눈사람 한 명. late 면 2초 늦게 던지고, 상대가 던진 박자에 맞습니다. */
function FightSnowman({ late }: { late?: boolean }) {
  const scarf = late ? '#2F4A3C' : '#6A2E3C';
  return (
    <g className={`${part} ss-body${late ? '' : ' ss-late'}`}>
      <circle cx="40" cy="70" r="22" fill={IVORY} stroke={GOLD} strokeWidth="1" />
      <circle cx="40" cy="38" r="14" fill={IVORY} stroke={GOLD} strokeWidth="1" />
      {/* 실크해트 */}
      <rect x="30" y="8" width="20" height="16" rx="1" fill={INK} />
      <rect x="24" y="23" width="32" height="2.500" rx="1.200" fill={INK} />
      <rect x="30" y="19" width="20" height="2.500" fill={GOLD} />
      <circle cx="37" cy="36" r="1.200" fill={INK} />
      <circle cx="46" cy="36" r="1.200" fill={INK} />
      <path d="M43 40l8 1.800-8 1.200z" fill={GOLD} />
      {/* 머플러 */}
      <path d="M27 49q13 6 26 0l0.800 4.500q-13.800 6-27.600 0z" fill={scarf} />
      <path d="M32 53l-2.500 15 5 0.600 1.500-14.600z" fill={scarf} />
      <circle cx="42" cy="64" r="1.400" fill={GOLD} />
      <circle cx="42" cy="73" r="1.400" fill={GOLD} />
      <path d="M19 64L8 55M11.500 57.800l-4.500 0.200" stroke="#5B4A3A" strokeWidth="1.200" strokeLinecap="round" fill="none" />
      <g className={`${part} ss-arm${late ? ' ss-late' : ''}`}>
        <path d="M61 64l11-11M68.500 56.500l4.500 0.800M68 57l0-5" stroke="#5B4A3A" strokeWidth="1.200" strokeLinecap="round" fill="none" />
      </g>
      <g className={`${part} ss-puff${late ? '' : ' ss-late'}`}>
        <circle cx="52" cy="56" r="2.400" fill={IVORY} />
        <circle cx="59" cy="50" r="1.600" fill={IVORY} />
        <circle cx="57" cy="61" r="1.800" fill={IVORY} />
        <circle cx="48" cy="49" r="1.300" fill={IVORY} />
      </g>
    </g>
  );
}

function SnowballFight() {
  return (
    <>
      {/* 눈밭 — 낮고 얇게, 양 끝이 둥글게 내려앉습니다 */}
      <path d="M6 112Q26 101 90 100T170 100T240 98Q296 99 314 112Z" fill={IVORY} />
      <path d="M6 112Q26 101 90 100T170 100T240 98Q296 99 314 112" fill="none" stroke={GOLD} strokeWidth="0.600" opacity="0.7" />
      <g transform="translate(26 18) scale(0.86)">
        <FightSnowman />
      </g>
      <g transform="translate(294 18) scale(-0.86 0.86)">
        <FightSnowman late />
      </g>
      <g className="ss-bx">
        <g className="ss-by">
          <circle cx="90" cy="60" r="3.600" fill={IVORY} stroke={GOLD} strokeWidth="0.800" />
        </g>
      </g>
      <g className="ss-bx ss-bx--rev ss-late">
        <g className="ss-by ss-late">
          <circle cx="230" cy="60" r="3.600" fill={IVORY} stroke={GOLD} strokeWidth="0.800" />
        </g>
      </g>
    </>
  );
}

/** 배너 위에서 내려오는 오너먼트 (겨울). 가는 실에 매달려 천천히 흔들립니다. */
function Ornaments() {
  const bauble = (x: number, len: number, r: number, fill: string, late?: boolean) => (
    <g className={`${part} sx-swing sx-soft${late ? ' sx-late' : ''}`}>
      <path d={`M${x} 0V${len}`} stroke={GOLD} strokeWidth="0.700" />
      <rect x={x - 2.500} y={len} width="5" height="4" rx="1" fill={GOLD} />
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
      {/* 별 */}
      <g className={`${part} sx-pulse`}>
        <path d="M60 22l1.800 5 5 1.800-5 1.800-1.800 5-1.800-5-5-1.800 5-1.800z" fill={GOLD} />
      </g>
      <g className={`${part} sx-pulse sx-late`}>
        <path d="M150 104l1.300 3.600 3.600 1.300-3.600 1.300-1.300 3.600-1.300-3.600-3.600-1.300 3.600-1.300z" fill={GOLD} />
      </g>
    </svg>
  );
}

/* ── 공용 조각 ──────────────────────────────────────────── */

function Heart({ x, y, size, fill, className }: { x: number; y: number; size: number; fill: string; className?: string }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${size / 20})`}>
      <path
        className={className ? `${part} ${className}` : undefined}
        d="M0 9C-16-2-8-13 0-4.500C8-13 16-2 0 9Z"
        fill={fill}
      />
    </g>
  );
}

function Ground({ fill, shade }: { fill: string; shade: string }) {
  return (
    <>
      <path d="M0 112Q14 100 80 99T160 99T240 97Q304 98 320 112Z" fill={fill} />
      <path d="M30 112Q50 105 100 104T180 104T240 103Q280 104 292 112Z" fill={shade} />
    </>
  );
}

function Pouch({ x, color, late }: { x: number; color: string; late?: boolean }) {
  return (
    <g transform={`translate(${x} 22) scale(0.85)`}>
      <g className={`${part} sx-bob${late ? ' sx-late' : ''}`}>
        <path d="M22 40q-14 26 2 46 16 10 32 0 16-20 2-46z" fill={color} />
        <path d="M22 40q18 8 36 0l4-18q-22-10-44 0z" fill="#D9A441" />
        <path d="M20 22q20-12 40 0-20 8-40 0z" fill="#E9C46A" />
        <path d="M24 40q16 6 32 0" fill="none" stroke="#6A2E3C" strokeWidth="3" strokeLinecap="round" />
        <circle cx="40" cy="66" r="9" fill="none" stroke="#E9C46A" strokeWidth="2" />
        <path d="M35 66h10M40 61v10" stroke="#E9C46A" strokeWidth="2" strokeLinecap="round" />
      </g>
    </g>
  );
}

/* ── 테마별 장면 ─────────────────────────────────────────── */

function SeollalScene() {
  return (
    <>
      <Ground fill="#F3E3C8" shade="#EAD3AC" />
      <Pouch x={70} color="#B8323C" />
      <Pouch x={180} color="#2E5E8C" late />
      {/* 엽전 */}
      <g className={`${part} sx-hop`}>
        <circle cx="160" cy="88" r="9" fill="#E9C46A" stroke="#B98A2E" strokeWidth="1.5" />
        <rect x="156.500" y="84.500" width="7" height="7" fill="#F3E3C8" stroke="#B98A2E" strokeWidth="1" />
      </g>
    </>
  );
}

function ValentineScene() {
  return (
    <>
      <Heart x={160} y={70} size={62} fill="#C8324B" className="sx-pulse" />
      <Heart x={92} y={74} size={30} fill="#E8798D" className="sx-float" />
      <Heart x={232} y={66} size={26} fill="#F2A7B5" className="sx-float sx-late" />
      <Heart x={128} y={30} size={14} fill="#F2A7B5" className="sx-float sx-late" />
      <Heart x={204} y={28} size={12} fill="#E8798D" className="sx-float" />
    </>
  );
}

function WhiteDayScene() {
  return (
    <>
      <Ground fill="#EAF1FA" shade="#DCE7F5" />
      {/* 막대사탕 */}
      <g className={`${part} sx-sway`}>
        <rect x="118" y="52" width="4" height="52" rx="2" fill="#fff" stroke="#B9C6D6" strokeWidth="1" />
        <circle cx="120" cy="40" r="22" fill="#fff" stroke="#9DB7DE" strokeWidth="2" />
        <path d="M120 40m-15 0a15 15 0 1 0 30 0a11 11 0 1 0-22 0a7 7 0 1 0 14 0" fill="none" stroke="#9DB7DE" strokeWidth="3" strokeLinecap="round" />
      </g>
      {/* 포장 사탕 */}
      <g className={`${part} sx-bob sx-late`}>
        <path d="M176 78l-16-10v20zM224 78l16-10v20z" fill="#C7B6E6" />
        <ellipse cx="200" cy="78" rx="24" ry="15" fill="#DCCFF3" stroke="#B3A0DA" strokeWidth="1.5" />
        <path d="M188 70q12 8 24 0M188 86q12-8 24 0" fill="none" stroke="#fff" strokeWidth="2" />
      </g>
      <Heart x={258} y={50} size={20} fill="#9DB7DE" className="sx-float" />
    </>
  );
}

function Flower({ x, h, color, late }: { x: number; h: number; color: string; late?: boolean }) {
  const top = 104 - h;
  return (
    <g className={`${part} sx-sway${late ? ' sx-late' : ''}`}>
      <path d={`M${x} 104V${top + 10}`} stroke="#5E8F5A" strokeWidth="3" strokeLinecap="round" />
      <path d={`M${x} ${top + 34}q-14-4-16-16 14 0 16 16zM${x} ${top + 44}q14-4 16-16-14 0-16 16z`} fill="#7BAE72" />
      {[0, 72, 144, 216, 288].map((deg) => (
        <ellipse key={deg} cx={x} cy={top - 4} rx="6.500" ry="10" fill={color} transform={`rotate(${deg} ${x} ${top + 6})`} />
      ))}
      <circle cx={x} cy={top + 6} r="5" fill="#F2C94C" />
    </g>
  );
}

function SpringScene() {
  return (
    <>
      <Ground fill="#CFE5C4" shade="#B9D8AC" />
      <Flower x={96} h={58} color="#F6C1D0" />
      <Flower x={160} h={74} color="#F8D7E0" late />
      <Flower x={224} h={52} color="#F2A7BD" />
    </>
  );
}

function Balloon({ x, y, color, late }: { x: number; y: number; color: string; late?: boolean }) {
  return (
    <g className={`${part} sx-float${late ? ' sx-late' : ''}`}>
      <path d={`M${x} ${y + 24}q-6 18 2 ${104 - y - 24}`} fill="none" stroke="#8A8A8A" strokeWidth="1" />
      <ellipse cx={x} cy={y} rx="17" ry="22" fill={color} />
      <path d={`M${x - 4} ${y + 21}h8l-4 6z`} fill={color} />
      <ellipse cx={x - 6} cy={y - 8} rx="4" ry="7" fill="#fff" opacity="0.45" />
    </g>
  );
}

function ChildrenScene() {
  return (
    <>
      <Balloon x={84} y={40} color="#E5574F" />
      <Balloon x={124} y={30} color="#F2C94C" late />
      <Balloon x={160} y={44} color="#4F9BE5" />
      {/* 바람개비 */}
      <path d="M236 54V108" stroke="#8A6A4A" strokeWidth="3" strokeLinecap="round" />
      <g className={`${part} sx-spin`}>
        <path d="M236 54l0-28q16 6 0 28z" fill="#E5574F" />
        <path d="M236 54l28 0q-6 16-28 0z" fill="#F2C94C" />
        <path d="M236 54l0 28q-16-6 0-28z" fill="#4F9BE5" />
        <path d="M236 54l-28 0q6-16 28 0z" fill="#59B36B" />
      </g>
      <circle cx="236" cy="54" r="3.500" fill="#fff" stroke="#8A8A8A" strokeWidth="1" />
    </>
  );
}

function Carnation({ x, h, late }: { x: number; h: number; late?: boolean }) {
  const top = 106 - h;
  return (
    <g className={`${part} sx-sway${late ? ' sx-late' : ''}`}>
      <path d={`M${x} 106V${top + 16}`} stroke="#4E8A55" strokeWidth="3" strokeLinecap="round" />
      <path d={`M${x} ${top + 44}q-16-2-20-14 16-2 20 14zM${x} ${top + 56}q16-2 20-14-16-2-20 14z`} fill="#6AA86F" />
      <path d={`M${x - 8} ${top + 18}h16l-3 10h-10z`} fill="#4E8A55" />
      <path
        d={`M${x - 18} ${top + 16}l3-10-5-6 8-2 0-9 8 5 4-8 4 8 8-5 0 9 8 2-5 6 3 10q-18 8-36 0z`}
        fill="#D2354A"
      />
      <path d={`M${x - 10} ${top + 12}l4-8 6 6 6-6 4 8`} fill="none" stroke="#F08A98" strokeWidth="2" strokeLinejoin="round" />
    </g>
  );
}

function ParentsScene() {
  return (
    <>
      <Ground fill="#F6E4E0" shade="#EFD3CD" />
      <Carnation x={130} h={76} />
      <Carnation x={190} h={60} late />
    </>
  );
}

function SummerScene() {
  return (
    <>
      {/* 해 */}
      <g className={`${part} sx-spin sx-slow`}>
        {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
          <rect key={deg} x="78.500" y="6" width="3" height="12" rx="1.500" fill="#F2B84B" transform={`rotate(${deg} 80 40)`} />
        ))}
      </g>
      <circle cx="80" cy="40" r="17" fill="#F7CE5B" />
      {/* 파라솔 */}
      <g className={`${part} sx-sway`}>
        <path d="M214 46V106" stroke="#8A6A4A" strokeWidth="3" strokeLinecap="round" />
        <path d="M164 50q50-48 100 0z" fill="#E5574F" />
        <path d="M194 50q20-40 40 0z" fill="#fff" />
        <path d="M164 50q10 6 16 0 7 6 14 0 10 6 20 0 10 6 20 0 7 6 14 0 6 6 16 0" fill="none" stroke="#C9423B" strokeWidth="2" />
      </g>
      {/* 물결 */}
      <path className={`${part} sx-bob`} d="M0 112V100q20-8 40 0t40 0 40 0 40 0 40 0 40 0 40 0 40 0v12z" fill="#8CC7E8" />
      <path className={`${part} sx-bob sx-late`} d="M0 112V105q20-6 40 0t40 0 40 0 40 0 40 0 40 0 40 0 40 0v7z" fill="#5FAEDB" />
    </>
  );
}

function ChuseokScene() {
  return (
    <>
      <circle cx="220" cy="48" r="40" fill="#F3D98B" stroke="#E0BC5A" strokeWidth="1.5" />
      <circle cx="206" cy="38" r="7" fill="#E7C870" />
      <circle cx="234" cy="58" r="9" fill="#E7C870" />
      <circle cx="228" cy="30" r="4" fill="#E7C870" />
      <Ground fill="#E9D7B5" shade="#DCC59A" />
      {/* 토끼 */}
      <g className={`${part} sx-hop`}>
        <ellipse cx="108" cy="86" rx="22" ry="15" fill="#fff" stroke="#CFC8BE" strokeWidth="1.5" />
        <circle cx="130" cy="72" r="12" fill="#fff" stroke="#CFC8BE" strokeWidth="1.5" />
        <path d="M126 62q-8-26 2-28 6 12 4 28zM134 62q0-26 10-26 2 14-4 28z" fill="#fff" stroke="#CFC8BE" strokeWidth="1.5" />
        <path d="M128 58q-4-14 0-20M137 58q2-12 5-18" stroke="#F2A7B5" strokeWidth="2.500" strokeLinecap="round" fill="none" />
        <circle cx="134" cy="70" r="1.800" fill="#14141A" />
        <circle cx="141.500" cy="75" r="1.500" fill="#E8798D" />
        <circle cx="86" cy="82" r="6" fill="#fff" stroke="#CFC8BE" strokeWidth="1.5" />
      </g>
    </>
  );
}

function HalloweenScene() {
  return (
    <>
      <Ground fill="#3B2E4A" shade="#2C2238" />
      {/* 호박 */}
      <g className={`${part} sx-pulse sx-soft`}>
        <path d="M110 46q-4-12 6-14l2 6q-4 2-2 8z" fill="#4E7A3A" />
        <ellipse cx="88" cy="76" rx="24" ry="28" fill="#E0791F" />
        <ellipse cx="134" cy="76" rx="24" ry="28" fill="#E0791F" />
        <ellipse cx="111" cy="76" rx="26" ry="30" fill="#EE8A2B" />
        <path d="M92 66l12-6-2 12zM130 66l-12-6 2 12z" fill="#2C1A0A" />
        <path d="M88 84q23 16 46 0l-6 0-4 6-5-6-6 6-6-6-5 6-4-6z" fill="#2C1A0A" />
      </g>
      {/* 유령 */}
      <g className={`${part} sx-float`}>
        <path d="M196 96V52q0-24 22-24t22 24v44l-8-7-7 7-7-7-7 7-7-7z" fill="#fff" stroke="#CFC8DA" strokeWidth="1.5" />
        <ellipse cx="210" cy="52" rx="3.500" ry="5" fill="#14141A" />
        <ellipse cx="226" cy="52" rx="3.500" ry="5" fill="#14141A" />
        <ellipse cx="218" cy="66" rx="4" ry="5.500" fill="#14141A" />
      </g>
      {/* 박쥐 */}
      <g className={`${part} sx-float sx-late`}>
        <path d="M272 30q-10-12-22-4 8 0 8 8 6-6 10 0 2-6 4-2 2-4 4 2 4-6 10 0 0-8 8-8-12-8-22 4z" fill="#2C2238" />
      </g>
    </>
  );
}

function PeperoStick({ x, tilt, late }: { x: number; tilt: number; late?: boolean }) {
  return (
    <g transform={`rotate(${tilt} ${x} 106)`}>
      <g className={`${part} sx-sway sx-soft${late ? ' sx-late' : ''}`}>
        <rect x={x - 4} y="16" width="8" height="90" rx="4" fill="#E8C48A" />
        <rect x={x - 5} y="16" width="10" height="66" rx="5" fill="#5A3420" />
        <path d={`M${x - 5} 34h10M${x - 5} 52h10M${x - 5} 68h10`} stroke="#7A4A2E" strokeWidth="2" />
      </g>
    </g>
  );
}

function PeperoScene() {
  return (
    <>
      <PeperoStick x={126} tilt={-16} />
      <PeperoStick x={160} tilt={0} late />
      <PeperoStick x={194} tilt={16} />
      <Heart x={160} y={52} size={34} fill="#C8324B" className="sx-pulse" />
      <Heart x={84} y={66} size={16} fill="#F2A7B5" className="sx-float" />
      <Heart x={238} y={60} size={18} fill="#E8798D" className="sx-float sx-late" />
    </>
  );
}

function BlackFridayScene() {
  return (
    <>
      <Ground fill="#2A2A30" shade="#1C1C21" />
      {/* 가격표 */}
      <g className={`${part} sx-swing`}>
        <path d="M118 6V26" stroke="#D9A441" strokeWidth="2" />
        <path d="M92 40l26-16 26 16v48a6 6 0 0 1-6 6H98a6 6 0 0 1-6-6z" fill="#14141A" stroke="#D9A441" strokeWidth="2" />
        <circle cx="118" cy="38" r="4" fill="#F6F5F2" stroke="#D9A441" strokeWidth="1.5" />
        <circle cx="108" cy="58" r="6" fill="none" stroke="#E9C46A" strokeWidth="3" />
        <circle cx="128" cy="80" r="6" fill="none" stroke="#E9C46A" strokeWidth="3" />
        <path d="M132 54l-28 30" stroke="#E9C46A" strokeWidth="3.500" strokeLinecap="round" />
      </g>
      {/* 쇼핑백 */}
      <g className={`${part} sx-bob sx-late`}>
        <path d="M196 56q0-22 20-22t20 22" fill="none" stroke="#D9A441" strokeWidth="3" />
        <path d="M180 54h72l6 50h-84z" fill="#14141A" stroke="#D9A441" strokeWidth="2" />
        <path d="M180 54h72l1.500 12h-75z" fill="#D9A441" />
      </g>
    </>
  );
}

function wrap(Inner: () => JSX.Element) {
  return function Scene() {
    return (
      <svg viewBox="0 0 320 112" className="block h-auto w-full overflow-visible">
        <Inner />
      </svg>
    );
  };
}

/** 테마별 배너 장면 */
export const SCENES: Record<SeasonTheme, () => JSX.Element> = {
  winter: wrap(SnowballFight),
  seollal: wrap(SeollalScene),
  valentine: wrap(ValentineScene),
  whiteday: wrap(WhiteDayScene),
  spring: wrap(SpringScene),
  children: wrap(ChildrenScene),
  parents: wrap(ParentsScene),
  summer: wrap(SummerScene),
  chuseok: wrap(ChuseokScene),
  halloween: wrap(HalloweenScene),
  pepero: wrap(PeperoScene),
  blackfriday: wrap(BlackFridayScene),
};

/** 배너 위쪽에 매다는 장식 (있는 테마만) */
export const TOPPERS: Partial<Record<SeasonTheme, () => JSX.Element>> = {
  winter: Ornaments,
};

/* ── 구석 장식 (배너가 없는 화면, PC 전용) ───────────────────── */

function Snowman() {
  return (
    <svg viewBox="0 0 80 100">
      <circle cx="40" cy="70" r="22" fill={IVORY} stroke={GOLD} strokeWidth="1" />
      <circle cx="40" cy="38" r="14" fill={IVORY} stroke={GOLD} strokeWidth="1" />
      <rect x="30" y="8" width="20" height="16" rx="1" fill={INK} />
      <rect x="24" y="23" width="32" height="2.500" rx="1.200" fill={INK} />
      <rect x="30" y="19" width="20" height="2.500" fill={GOLD} />
      <circle cx="36" cy="36" r="1.200" fill={INK} />
      <circle cx="44" cy="36" r="1.200" fill={INK} />
      <path d="M27 49q13 6 26 0l0.800 4.500q-13.800 6-27.600 0z" fill="#6A2E3C" />
      <path d="M46 53l2.500 15-5 0.600-1.500-14.600z" fill="#6A2E3C" />
      <circle cx="40" cy="64" r="1.400" fill={GOLD} />
      <circle cx="40" cy="73" r="1.400" fill={GOLD} />
    </svg>
  );
}

/** 구석 장식은 있는 테마만. 없는 테마는 구석에 아무것도 세우지 않습니다. */
export const MASCOTS: Partial<Record<SeasonTheme, () => JSX.Element>> = {
  winter: Snowman,
};
