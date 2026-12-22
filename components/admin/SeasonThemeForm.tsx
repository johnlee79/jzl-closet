'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { saveSeasonAction } from '@/app/admin/settings-actions';
import {
  SEASON_MODES,
  SEASON_THEMES,
  resolveSeasonTheme,
  type SeasonMode,
} from '@/lib/site-config';

/**
 * 시즌 테마 고르기 (2026-12-22)
 * 손님 화면 전체에 계절 장식(눈·꽃잎·낙엽 등)을 얹습니다.
 * 목록은 lib/site-config.ts 의 SEASON_MODES 를 그대로 돌립니다.
 */
export default function SeasonThemeForm({ initial }: { initial: SeasonMode }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [mode, setMode] = useState<SeasonMode>(initial);
  const [message, setMessage] = useState<{ tone: 'ok' | 'error'; text: string } | null>(null);

  const save = () => {
    setMessage(null);
    startTransition(async () => {
      const result = await saveSeasonAction(mode);
      if (!result.ok) {
        setMessage({ tone: 'error', text: result.error });
        return;
      }
      setMessage({ tone: 'ok', text: '저장했습니다. 손님 화면에 바로 반영됩니다.' });
      router.refresh();
    });
  };

  const active = resolveSeasonTheme(mode);
  const activeLabel = active
    ? SEASON_THEMES.find((item) => item.key === active)?.label
    : null;

  return (
    <div className="admin-card p-4 md:p-5">
      <h2 className="text-[18px] font-semibold text-slate-900">시즌 테마</h2>
      <p className="mt-1 text-[15px] leading-relaxed text-slate-600">
        손님 화면 전체에 계절·기념일 장식을 얹습니다. 장식은 클릭을 막지 않고, 결제 화면에는
        나오지 않습니다. 「자동」으로 두면 아래 일정대로 저절로 바뀝니다.
      </p>

      <div className="mt-4 overflow-x-auto rounded-md border border-slate-200">
        <table className="w-full min-w-[520px] text-left text-[15px]">
          <thead className="bg-slate-50 text-slate-600">
            <tr>
              <th className="px-3 py-2 font-medium">테마</th>
              <th className="px-3 py-2 font-medium">자동으로 켜지는 기간</th>
              <th className="px-3 py-2 font-medium">장식</th>
              <th className="px-3 py-2 font-medium">미리 보기</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {SEASON_THEMES.map((item) => (
              <tr key={item.key}>
                <td className="px-3 py-2 font-medium text-slate-900">{item.label}</td>
                <td className="px-3 py-2 text-slate-700">{item.when}</td>
                <td className="px-3 py-2 text-slate-600">{item.note}</td>
                <td className="px-3 py-2">
                  <a
                    href={`/?season=${item.key}`}
                    target="_blank"
                    rel="noreferrer"
                    className="text-blue-700 underline"
                  >
                    보기 ↗
                  </a>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-2 text-[14px] leading-relaxed text-slate-500">
        기간이 겹치면 설날·추석 → 기념일 → 계절 순으로 먼저 나옵니다. 설날·추석 날짜는
        2031년까지 들어 있습니다. 「보기」는 내 화면에서만 보이고 설정은 바뀌지 않습니다.
      </p>

      <ul className="mt-4 flex flex-col divide-y divide-slate-200 border-y border-slate-200">
        {SEASON_MODES.map((item) => (
          <li key={item.key} className="py-3">
            <label className="flex cursor-pointer items-start gap-3">
              <input
                type="radio"
                name="season-mode"
                checked={mode === item.key}
                onChange={() => setMode(item.key)}
                className="mt-1 h-4 w-4 shrink-0"
              />
              <span className="min-w-0">
                <span className="block text-[16px] font-medium text-slate-900">{item.label}</span>
                <span className="mt-0.5 block text-[14px] leading-relaxed text-slate-500">
                  {item.note}
                </span>
              </span>
            </label>
          </li>
        ))}
      </ul>

      <p className="mt-3 text-[15px] text-slate-700">
        이 설정이면 오늘은 {activeLabel ? `「${activeLabel}」 장식이 나옵니다.` : '장식이 나오지 않습니다.'}
      </p>

      {message ? (
        <p
          role="status"
          className={`mt-4 rounded-md px-3 py-2 text-[16px] ${
            message.tone === 'ok' ? 'bg-green-50 text-green-800' : 'bg-red-50 text-red-700'
          }`}
        >
          {message.text}
        </p>
      ) : null}

      <div className="mt-4 flex flex-wrap gap-2">
        <button type="button" onClick={save} disabled={pending} className="admin-btn-primary">
          {pending ? '저장 중…' : '저장'}
        </button>
        <a href="/" target="_blank" rel="noreferrer" className="admin-btn">
          메인 보기 ↗
        </a>
      </div>
    </div>
  );
}
