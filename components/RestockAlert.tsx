'use client';

import Link from 'next/link';
import { useEffect, useId, useMemo, useState } from 'react';
import { restockTargets } from '@/lib/product-utils';
import type { Product } from '@/lib/types';

/**
 * ============================================================
 * 재입고 알림 받기 (2026-12-23)
 * ============================================================
 *
 * 품절된 옵션이 있는 상품에서만 나옵니다. 손님이 옵션과 휴대폰 번호를 남기면
 * 그 옵션이 다시 들어왔을 때 카카오톡(알림톡)으로 한 번 알려 드립니다.
 *
 * ★ 설정에서 켜 두었을 때만 나옵니다. (관리자 → 재입고 알림)
 *   상품 상세는 정적으로 구워 두는 화면이라 켜짐/꺼짐을 여기서 따로 묻습니다.
 *   품절 옵션이 하나도 없는 상품에서는 묻지도 않습니다.
 *
 * ★★ 품절 옵션은 위쪽 옵션 선택에서 고를 수 없게 막혀 있습니다.
 *   그래서 여기에 「품절된 옵션만」 모은 선택 칸을 따로 둡니다.
 *
 * ★★ 신청 1번에 알림 1번입니다. 다른 상품 홍보는 보내지 않습니다. (카카오 알림톡 기준)
 */

type Phase = 'idle' | 'sending' | 'done' | 'already';

export default function RestockAlert({ product }: { product: Product }) {
  const targets = useMemo(() => restockTargets(product), [product]);
  const [enabled, setEnabled] = useState(false);
  const [open, setOpen] = useState(false);
  const [optionKey, setOptionKey] = useState('');
  const [phone, setPhone] = useState('');
  const [agree, setAgree] = useState(false);
  const [phase, setPhase] = useState<Phase>('idle');
  const [error, setError] = useState('');
  const formId = useId();

  const hasTargets = targets.length > 0;
  const single = targets.length === 1;

  useEffect(() => {
    if (!hasTargets) return;
    let alive = true;
    fetch('/api/restock', { cache: 'no-store' })
      .then((response) => (response.ok ? response.json() : { enabled: false }))
      .then((data: { enabled?: boolean }) => {
        if (alive) setEnabled(data.enabled === true);
      })
      .catch((reason) => {
        // 버튼이 안 나올 뿐 구매에는 지장이 없습니다. 그래도 왜 안 나왔는지는 남깁니다.
        console.warn('[restock] 사용 여부를 확인하지 못했습니다.', reason);
      });
    return () => {
      alive = false;
    };
  }, [hasTargets]);

  // 품절 옵션이 하나뿐이면 고를 것 없이 그것으로 정합니다.
  useEffect(() => {
    if (single) setOptionKey(targets[0].key);
  }, [single, targets]);

  if (!hasTargets || !enabled) return null;

  const chosen = single ? targets[0] : targets.find((item) => item.key === optionKey);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError('');
    if (!chosen) return setError('알림 받을 옵션을 골라 주세요.');
    if (!/^01[016789]\d{7,8}$/.test(phone.replace(/\D/g, ''))) {
      return setError('휴대폰 번호를 다시 확인해 주세요. (예: 010-1234-5678)');
    }
    if (!agree) return setError('개인정보 수집·이용에 동의해 주세요.');

    setPhase('sending');
    try {
      const response = await fetch('/api/restock', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ slug: product.slug, optionKey: chosen.key, phone, agree }),
      });
      const data = (await response.json().catch(() => ({}))) as {
        ok?: boolean;
        already?: boolean;
        error?: string;
      };
      if (!response.ok || !data.ok) {
        setPhase('idle');
        setError(data.error || '신청하지 못했습니다. 잠시 뒤에 다시 시도해 주세요.');
        return;
      }
      setPhase(data.already ? 'already' : 'done');
      setPhone('');
    } catch {
      setPhase('idle');
      setError('연결이 원활하지 않습니다. 잠시 뒤에 다시 시도해 주세요.');
    }
  };

  if (phase === 'done' || phase === 'already') {
    return (
      <div role="status" className="mt-6 border border-stone px-5 py-4">
        <p className="text-[15px] leading-relaxed text-ink">
          {phase === 'done'
            ? '재입고 알림을 신청했습니다.'
            : '이미 신청해 두신 옵션입니다.'}{' '}
          {chosen && chosen.key ? `${chosen.label} 옵션이 ` : ''}다시 들어오면 카카오톡으로 한 번
          알려 드립니다.
        </p>
        {targets.length > 1 ? (
          <button
            type="button"
            onClick={() => {
              setPhase('idle');
              setOptionKey('');
            }}
            className="link-wine mt-2 text-[14px]"
          >
            다른 옵션도 신청하기
          </button>
        ) : null}
      </div>
    );
  }

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-expanded={false}
        aria-controls={formId}
        className="btn-secondary mt-6 w-full"
      >
        {single && targets[0].key === '' ? '재입고 알림 받기' : '품절 옵션 재입고 알림 받기'}
      </button>
    );
  }

  return (
    <form id={formId} onSubmit={submit} className="mt-6 border border-stone px-5 py-5" noValidate>
      <p className="text-[16px] font-medium text-ink">재입고 알림 받기</p>
      <p className="mt-1 text-[14px] leading-relaxed text-muted">
        다시 들어오면 카카오톡으로 한 번 알려 드립니다.
      </p>

      {single ? (
        targets[0].key ? (
          <p className="mt-4 text-[15px] text-ink">옵션 · {targets[0].label}</p>
        ) : null
      ) : (
        <label className="mt-4 flex flex-col gap-2">
          <span className="text-[14px] tracking-[0.14em] text-muted">품절된 옵션</span>
          <select
            value={optionKey}
            onChange={(event) => setOptionKey(event.target.value)}
            className="w-full appearance-none rounded-none border border-stone bg-transparent px-4 py-3.5 text-[16px] text-ink outline-none transition-colors duration-200 focus:border-ink"
          >
            <option value="">알림 받을 옵션을 골라 주세요</option>
            {targets.map((item) => (
              <option key={item.key} value={item.key}>
                {item.label}
              </option>
            ))}
          </select>
        </label>
      )}

      <label className="mt-4 flex flex-col gap-2">
        <span className="text-[14px] tracking-[0.14em] text-muted">휴대폰 번호</span>
        <input
          type="tel"
          inputMode="numeric"
          autoComplete="tel"
          placeholder="010-1234-5678"
          maxLength={16}
          value={phone}
          onChange={(event) => setPhone(event.target.value)}
          className="w-full rounded-none border border-stone bg-transparent px-4 py-3.5 text-[16px] text-ink outline-none transition-colors duration-200 focus:border-ink"
        />
      </label>

      <label className="mt-4 flex items-start gap-3">
        <input
          type="checkbox"
          checked={agree}
          onChange={(event) => setAgree(event.target.checked)}
          className="mt-1 h-4 w-4 shrink-0 accent-[#14141A]"
        />
        <span className="text-[13px] leading-relaxed text-muted">
          재입고 알림을 보내기 위해 휴대폰 번호를 수집·이용하는 데 동의합니다. 알림을 보낸 뒤
          또는 신청일로부터 6개월이 지나면 삭제합니다.{' '}
          <Link href="/privacy" className="underline underline-offset-2">
            개인정보처리방침
          </Link>
        </span>
      </label>

      {error ? (
        <p role="alert" className="mt-3 text-[14px] leading-relaxed text-wine">
          {error}
        </p>
      ) : null}

      <div className="mt-5 flex gap-3">
        <button type="submit" disabled={phase === 'sending'} className="btn-primary flex-1">
          {phase === 'sending' ? '신청하는 중…' : '알림 신청'}
        </button>
        <button
          type="button"
          onClick={() => {
            setOpen(false);
            setError('');
          }}
          className="btn-secondary px-5"
        >
          닫기
        </button>
      </div>
    </form>
  );
}
