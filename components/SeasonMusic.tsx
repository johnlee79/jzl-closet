'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * 시즌 배경 음악 (2026-12-22)
 *
 * ★ 브라우저는 「페이지가 열리자마자 소리」를 막습니다. 손님이 화면을 한 번 누른 뒤에만 소리를 낼 수 있습니다.
 *   그래서 첫 터치·클릭·키 입력에 맞춰 시작합니다. (이건 우리가 풀 수 없는 브라우저 규칙입니다)
 *
 * ★ 지키는 것
 *   - 서서히 커지며 시작합니다. 갑자기 크게 나오지 않습니다.
 *   - 곡을 순서대로 한 번씩만 틀고 멈춥니다. 끝없이 반복하면 손님이 불편합니다. (2026-12-22 johnlee)
 *     같은 방문 중에는 다시 저절로 틀지 않습니다. (버튼으로는 언제든 다시 들을 수 있음)
 *   - 「♪ 음악 끄기」 버튼은 오른쪽 아래 채팅 버튼 옆에 고정돼 스크롤해도 따라옵니다.
 *     한 번 끈 손님에게는 다음에 와도 다시 틀지 않습니다.
 *   - 다른 탭으로 가면 멈추고, 돌아오면 이어서 나옵니다.
 *   - 결제·주문 화면에서는 나오지 않습니다 (SeasonEffects 가 그 화면에서는 이 컴포넌트를 그리지 않음).
 *
 * ★ 음량 — 아이폰은 사이트가 음량을 조절하지 못하게 막습니다(항상 100%).
 *   그래서 음원 파일 자체를 작은 소리로 만들어 두고, 다른 기기에서는 여기 VOLUME 으로 맞춥니다.
 *
 * ★ 음원 — public/season/music/ 의 파일은 저작권이 끝난 옛 캐롤을 오르골 소리로 직접 합성한 것입니다.
 *   남의 녹음을 쓰지 않았습니다. 다른 음원으로 바꿀 때는 상업적 이용이 허용된 것만 넣으세요.
 */

const OFF_KEY = 'jzl-season-music';
const DONE_KEY = 'jzl-season-music-done';
const VOLUME = 0.48;
const FADE_MS = 2500;

export default function SeasonMusic({ tracks }: { tracks: string[] }) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const indexRef = useRef(0);
  const fadeRef = useRef(0);
  const wantRef = useRef(false); // 손님이 듣기로 한 상태인가 (탭을 떠나 잠깐 멈춘 것과 구분)
  const [playing, setPlaying] = useState(false);
  const [ready, setReady] = useState(false);

  const fadeIn = useCallback((audio: HTMLAudioElement) => {
    cancelAnimationFrame(fadeRef.current);
    const from = performance.now();
    const step = (now: number) => {
      const k = Math.min(1, (now - from) / FADE_MS);
      audio.volume = VOLUME * k;
      if (k < 1) fadeRef.current = requestAnimationFrame(step);
    };
    fadeRef.current = requestAnimationFrame(step);
  }, []);

  const play = useCallback(
    async (fresh: boolean) => {
      const audio = audioRef.current;
      if (!audio) return false;
      try {
        if (fresh || !audio.src) {
          audio.src = tracks[indexRef.current % tracks.length];
          audio.volume = 0;
        }
        await audio.play();
        if (audio.volume < VOLUME) fadeIn(audio);
        wantRef.current = true;
        setPlaying(true);
        return true;
      } catch {
        return false; // 아직 손님이 화면을 누르지 않았음
      }
    },
    [tracks, fadeIn]
  );

  useEffect(() => {
    const audio = new Audio();
    audio.preload = 'none';
    audioRef.current = audio;
    setReady(true);

    const onEnded = () => {
      if (indexRef.current + 1 < tracks.length) {
        indexRef.current += 1;
        void play(true);
        return;
      }
      // 마지막 곡까지 끝났으면 멈춥니다. 이번 방문 중에는 다시 저절로 틀지 않습니다.
      indexRef.current = 0;
      wantRef.current = false;
      setPlaying(false);
      try {
        window.sessionStorage.setItem(DONE_KEY, '1');
      } catch {}
    };
    audio.addEventListener('ended', onEnded);

    let off = false;
    try {
      off =
        window.localStorage.getItem(OFF_KEY) === 'off' ||
        window.sessionStorage.getItem(DONE_KEY) === '1';
    } catch {}

    const events = ['pointerdown', 'keydown', 'touchend'] as const;
    const onGesture = (event: Event) => {
      // ♪ 버튼을 누른 것이면 버튼이 알아서 합니다
      if (event.target instanceof Element && event.target.closest('[data-season-music]')) return;
      void play(true).then((ok) => {
        if (ok) events.forEach((name) => window.removeEventListener(name, onGesture));
      });
    };
    if (!off) {
      // 이미 화면을 누른 적이 있으면 바로 되고, 아니면 첫 터치를 기다립니다
      void play(true).then((ok) => {
        if (!ok) events.forEach((name) => window.addEventListener(name, onGesture, { passive: true }));
      });
    }

    const onVisibility = () => {
      if (document.visibilityState === 'hidden') audio.pause();
      else if (wantRef.current) void audio.play().catch(() => {});
    };
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      cancelAnimationFrame(fadeRef.current);
      events.forEach((name) => window.removeEventListener(name, onGesture));
      document.removeEventListener('visibilitychange', onVisibility);
      audio.removeEventListener('ended', onEnded);
      audio.pause();
      audio.removeAttribute('src');
      audioRef.current = null;
    };
  }, [tracks, play]);

  const toggle = () => {
    const audio = audioRef.current;
    if (!audio) return;
    if (playing) {
      audio.pause();
      wantRef.current = false;
      setPlaying(false);
      try {
        window.localStorage.setItem(OFF_KEY, 'off');
      } catch {}
    } else {
      try {
        window.localStorage.removeItem(OFF_KEY);
      } catch {}
      // 끝까지 들은 뒤 다시 켜면 처음 곡부터
      void play(!audio.src || audio.ended);
    }
  };

  if (!ready) return null;

  // 화면에 고정된 버튼 — 오른쪽 아래 채팅 버튼 바로 왼쪽에 나란히 둡니다. 스크롤해도 그대로 있습니다.
  // (자리는 app/globals.css 의 .season-music-fab — 채팅 버튼 .chat-fab 과 높이를 맞춰 둠)
  // 나오는 중에는 글씨가 있는 알약 모양으로 눈에 띄게, 꺼져 있을 때는 작은 동그라미로.
  return (
    <button
      type="button"
      data-season-music
      onClick={toggle}
      aria-label={playing ? '배경 음악 끄기' : '배경 음악 켜기'}
      aria-pressed={playing}
      title={playing ? '배경 음악 끄기' : '배경 음악 켜기'}
      className={`season-music-fab flex h-14 items-center justify-center gap-2 rounded-full border shadow-md transition ${
        playing
          ? 'border-ink bg-ink px-5 text-paper hover:opacity-90'
          : 'w-14 border-stone bg-paper/95 text-ink backdrop-blur hover:bg-paper'
      }`}
    >
      <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
        <path d="M9 18V5l11-2v13" />
        <circle cx="6.5" cy="18" r="2.5" />
        <circle cx="17.5" cy="16" r="2.5" />
        {playing ? null : <path d="M3 3l18 18" />}
      </svg>
      {playing ? <span className="whitespace-nowrap text-[14px] font-medium">음악 끄기</span> : null}
    </button>
  );
}
