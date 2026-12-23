'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import {
  deleteRestockRequestAction,
  setRestockEnabledAction,
} from '@/app/admin/restock-actions';

/**
 * 재입고 알림 관리 화면 (2026-12-23)
 *
 * ① 준비 상태 — 표가 있는지, 알림톡이 연결됐는지, 손님 화면 버튼이 켜졌는지
 * ② 신청 목록 — 상품·옵션별로 몇 명이 기다리는지
 *
 * ★ 휴대폰 번호는 가운데를 가려서 보여 줍니다. 발송은 시스템이 하므로
 *   운영자가 번호 전체를 볼 일이 없습니다.
 */

export type RestockGroup = {
  key: string;
  productName: string;
  productSlug: string;
  productId: string;
  optionLabel: string;
  /** 신청은 남아 있는데 그 옵션이 지금 다시 판매 중인지 */
  backInStock: boolean;
  waiting: number;
  rows: {
    id: string;
    phoneMasked: string;
    status: 'waiting' | 'sent' | 'failed' | 'cancelled';
    createdAt: string;
    notifiedAt: string | null;
  }[];
};

const STATUS_LABEL: Record<RestockGroup['rows'][number]['status'], string> = {
  waiting: '대기',
  sent: '보냄',
  failed: '발송 실패',
  cancelled: '취소',
};

function day(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString('ko-KR', { timeZone: 'Asia/Seoul' });
}

function Check({ ok, children }: { ok: boolean; children: React.ReactNode }) {
  return (
    <li className="flex items-start gap-2 text-[15px] leading-relaxed">
      <span
        aria-hidden="true"
        className={`mt-[3px] inline-block h-4 w-4 shrink-0 rounded-full text-center text-[11px] font-bold leading-4 text-white ${
          ok ? 'bg-emerald-600' : 'bg-slate-400'
        }`}
      >
        {ok ? '✓' : '·'}
      </span>
      <span className={ok ? 'text-slate-900' : 'text-slate-600'}>{children}</span>
    </li>
  );
}

export default function RestockManager({
  groups,
  enabled,
  tableReady,
  keepDays,
}: {
  groups: RestockGroup[];
  enabled: boolean;
  tableReady: boolean;
  keepDays: number;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState<{ tone: 'ok' | 'bad'; text: string } | null>(null);
  const [openKey, setOpenKey] = useState<string | null>(null);

  const toggle = (next: boolean) => {
    setMessage(null);
    startTransition(async () => {
      const result = await setRestockEnabledAction(next);
      if (!result.ok) return setMessage({ tone: 'bad', text: result.error });
      setMessage({
        tone: 'ok',
        text: next
          ? '켰습니다. 품절 옵션이 있는 상품에 「재입고 알림 받기」 버튼이 나옵니다.'
          : '껐습니다. 손님 화면에서 버튼이 사라집니다. 이미 받은 신청은 그대로 남습니다.',
      });
      router.refresh();
    });
  };

  const remove = (id: string) => {
    setMessage(null);
    startTransition(async () => {
      const result = await deleteRestockRequestAction(id);
      if (!result.ok) return setMessage({ tone: 'bad', text: result.error });
      setMessage({ tone: 'ok', text: '신청 한 건을 지웠습니다.' });
      router.refresh();
    });
  };

  return (
    <div className="flex flex-col gap-5">
      <section className="admin-card p-5">
        <h2 className="text-[17px] font-semibold text-slate-900">준비 상태</h2>
        <ul className="mt-3 flex flex-col gap-2">
          <Check ok={tableReady}>
            신청을 담을 표{' '}
            {tableReady ? '준비됨' : (
              <>
                없음 — Supabase SQL Editor 에서 <code>supabase/schema-restock.sql</code> 을 실행해
                주세요.
              </>
            )}
          </Check>
          <Check ok={false}>
            카카오 알림톡 발송 — 아직 연결 전입니다. (카카오 비즈니스 채널 심사 → 문구 심사 후 연결)
          </Check>
          <Check ok={enabled}>손님 화면의 신청 버튼 — {enabled ? '켜짐' : '꺼짐'}</Check>
        </ul>

        {enabled ? (
          <p className="mt-4 rounded border border-amber-300 bg-amber-50 p-3 text-[14px] leading-relaxed text-amber-900">
            알림톡 발송이 아직 연결되지 않았습니다. 지금 받은 신청은 쌓이기만 하고, 재입고가 돼도
            알림이 자동으로 나가지 않습니다. 발송이 연결될 때까지는 꺼 두는 것을 권합니다.
          </p>
        ) : null}

        <div className="mt-4 flex flex-wrap items-center gap-3">
          <button
            type="button"
            disabled={pending || (!tableReady && !enabled)}
            onClick={() => toggle(!enabled)}
            className={enabled ? 'admin-btn' : 'admin-btn-primary'}
          >
            {enabled ? '손님 화면 버튼 끄기' : '손님 화면 버튼 켜기'}
          </button>
          {message ? (
            <p
              role="status"
              className={`text-[14px] ${message.tone === 'ok' ? 'text-emerald-700' : 'text-red-700'}`}
            >
              {message.text}
            </p>
          ) : null}
        </div>
      </section>

      <section className="admin-card p-5">
        <h2 className="text-[17px] font-semibold text-slate-900">신청 목록</h2>
        <p className="mt-1 text-[14px] leading-relaxed text-slate-600">
          기다리는 사람이 많은 순서입니다. 번호는 가운데를 가려 보여 주며, 신청 후 {keepDays}일이
          지나면 자동으로 지워집니다.
        </p>

        {groups.length === 0 ? (
          <p className="mt-5 text-[15px] text-slate-600">아직 들어온 신청이 없습니다.</p>
        ) : (
          <ul className="mt-4 divide-y divide-slate-200">
            {groups.map((group) => {
              const open = openKey === group.key;
              return (
                <li key={group.key} className="py-3">
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[15px] font-medium text-slate-900">
                        {group.productName}
                      </p>
                      <p className="text-[14px] text-slate-600">
                        {group.optionLabel}
                        {group.backInStock ? (
                          <span className="ml-2 rounded bg-emerald-100 px-1.5 py-0.5 text-[12px] font-medium text-emerald-800">
                            지금 판매 중
                          </span>
                        ) : (
                          <span className="ml-2 rounded bg-slate-100 px-1.5 py-0.5 text-[12px] text-slate-600">
                            품절
                          </span>
                        )}
                      </p>
                    </div>
                    <p className="text-[15px] tabular-nums text-slate-900">대기 {group.waiting}명</p>
                    {group.productSlug ? (
                      <Link
                        href={`/admin/products/${group.productId}`}
                        className="text-[14px] text-blue-700 underline underline-offset-2"
                      >
                        상품 열기
                      </Link>
                    ) : null}
                    <button
                      type="button"
                      onClick={() => setOpenKey(open ? null : group.key)}
                      aria-expanded={open}
                      className="admin-btn"
                    >
                      {open ? '접기' : `신청 ${group.rows.length}건 보기`}
                    </button>
                  </div>

                  {open ? (
                    <ul className="mt-3 flex flex-col gap-1.5 rounded bg-slate-50 p-3">
                      {group.rows.map((row) => (
                        <li
                          key={row.id}
                          className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[14px] text-slate-700"
                        >
                          <span className="tabular-nums">{row.phoneMasked}</span>
                          <span>신청 {day(row.createdAt)}</span>
                          <span>
                            {STATUS_LABEL[row.status]}
                            {row.notifiedAt ? ` (${day(row.notifiedAt)})` : ''}
                          </span>
                          <button
                            type="button"
                            disabled={pending}
                            onClick={() => remove(row.id)}
                            className="ml-auto text-[13px] text-red-700 underline underline-offset-2"
                          >
                            지우기
                          </button>
                        </li>
                      ))}
                    </ul>
                  ) : null}
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
