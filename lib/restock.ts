import 'server-only';

import { requireSupabaseAdmin } from '@/lib/supabase/server';

/**
 * ============================================================
 * 재입고 알림 신청 (2026-12-23)
 * ============================================================
 *
 * 손님이 품절된 옵션에 휴대폰 번호를 남기면, 그 옵션이 다시 들어왔을 때
 * 카카오 알림톡을 한 번 보냅니다.
 *
 * ★ 1단계(이 파일)는 「신청 받기 · 목록 보기 · 지우기」까지입니다.
 *   알림톡 발송은 카카오 비즈니스 채널 심사와 문구 심사가 끝난 뒤에 붙입니다.
 *   그래서 손님 화면의 신청 버튼은 설정(restock.enabled)이 켜져야만 나옵니다.
 *
 * ★★ 휴대폰 번호는 로그에 남기지 않습니다. 남기는 것은 상품 id · 옵션 · 성공/실패뿐입니다.
 *
 * ★★ 표(restock_requests)가 아직 없을 수 있습니다. (supabase/schema-restock.sql 실행 전)
 *   그때는 오류를 던지지 않고 「준비 안 됨」으로 답하고, 한 줄 로그를 남깁니다.
 */

const TABLE = 'restock_requests';
const MISSING_TABLE_CODES = new Set(['42P01', 'PGRST205', 'PGRST202']);
const UNIQUE_VIOLATION = '23505';

/** 신청 후 이 기간이 지나도록 재입고가 없으면 번호를 지웁니다. (동의 문구와 같은 값이어야 합니다) */
export const RESTOCK_KEEP_DAYS = 180;

export type RestockStatus = 'waiting' | 'sent' | 'failed' | 'cancelled';

export type RestockRow = {
  id: string;
  productId: string;
  optionKey: string;
  /** 가운데를 가린 번호 (010-****-1234). 원래 번호는 화면으로 내보내지 않습니다. */
  phoneMasked: string;
  status: RestockStatus;
  createdAt: string;
  notifiedAt: string | null;
};

/** 010-1234-5678 · 01012345678 · +82 10-1234-5678 → 01012345678. 휴대폰 번호가 아니면 null. */
export function normalizePhone(input: unknown): string | null {
  if (typeof input !== 'string') return null;
  let digits = input.replace(/\D/g, '');
  if (digits.startsWith('82')) digits = `0${digits.slice(2)}`;
  return /^01[016789]\d{7,8}$/.test(digits) ? digits : null;
}

export function maskPhone(digits: string): string {
  if (digits.length < 10) return '***';
  return `${digits.slice(0, 3)}-****-${digits.slice(-4)}`;
}

function isMissingTable(code: string | undefined): boolean {
  return Boolean(code && MISSING_TABLE_CODES.has(code));
}

/** 표가 만들어져 있는지. 관리자 화면의 준비 상태 표시에 씁니다. */
export async function isRestockTableReady(): Promise<boolean> {
  try {
    const { error } = await requireSupabaseAdmin().from(TABLE).select('id').limit(1);
    if (!error) return true;
    if (!isMissingTable(error.code)) {
      console.warn(`[restock] 표 확인 실패: ${error.message}`);
    }
    return false;
  } catch (error) {
    console.warn('[restock] 표 확인 실패:', error instanceof Error ? error.message : error);
    return false;
  }
}

export type CreateResult =
  | { ok: true; already: boolean }
  | { ok: false; reason: 'not-ready' | 'error' };

/** 신청 한 건을 저장합니다. 같은 번호·같은 옵션이 이미 기다리는 중이면 그대로 성공으로 칩니다. */
export async function createRestockRequest(input: {
  productId: string;
  optionKey: string;
  phone: string;
}): Promise<CreateResult> {
  const supabase = requireSupabaseAdmin();
  const { error } = await supabase.from(TABLE).insert({
    product_id: input.productId,
    option_key: input.optionKey,
    phone: input.phone,
  });

  if (!error) {
    console.log(`[restock] 신청 저장 (상품 ${input.productId}, 옵션 "${input.optionKey}")`);
    return { ok: true, already: false };
  }
  if (error.code === UNIQUE_VIOLATION) return { ok: true, already: true };
  if (isMissingTable(error.code)) {
    console.warn('[restock] 표가 없어 신청을 받지 못했습니다. supabase/schema-restock.sql 실행이 필요합니다.');
    return { ok: false, reason: 'not-ready' };
  }
  console.error(`[restock] 신청 저장 실패 (상품 ${input.productId}): ${error.message}`);
  return { ok: false, reason: 'error' };
}

/**
 * 오래된 신청을 지웁니다. (동의 문구: 신청일로부터 6개월이 지나면 삭제)
 * 따로 예약 작업을 두지 않고 관리자 목록을 열 때 함께 돕니다. 실패해도 목록은 보여 줍니다.
 */
export async function purgeOldRestockRequests(): Promise<number> {
  try {
    const cutoff = new Date(Date.now() - RESTOCK_KEEP_DAYS * 86_400_000).toISOString();
    const { data, error } = await requireSupabaseAdmin()
      .from(TABLE)
      .delete()
      .lt('created_at', cutoff)
      .select('id');
    if (error) {
      if (!isMissingTable(error.code)) console.warn(`[restock] 오래된 신청 정리 실패: ${error.message}`);
      return 0;
    }
    const count = data?.length ?? 0;
    if (count > 0) console.log(`[restock] ${RESTOCK_KEEP_DAYS}일 지난 신청 ${count}건을 지웠습니다.`);
    return count;
  } catch (error) {
    console.warn('[restock] 오래된 신청 정리 실패:', error instanceof Error ? error.message : error);
    return 0;
  }
}

/** 관리자 목록. 최근 것부터. 번호는 가려서 돌려줍니다. */
export async function listRestockRequests(limit = 500): Promise<RestockRow[]> {
  const { data, error } = await requireSupabaseAdmin()
    .from(TABLE)
    .select('id, product_id, option_key, phone, status, created_at, notified_at')
    .order('created_at', { ascending: false })
    .limit(limit);

  if (error) {
    if (isMissingTable(error.code)) return [];
    throw new Error(`재입고 알림 신청 목록을 읽지 못했습니다: ${error.message}`);
  }

  return (data ?? []).map((row) => ({
    id: String(row.id),
    productId: String(row.product_id),
    optionKey: String(row.option_key ?? ''),
    phoneMasked: maskPhone(String(row.phone ?? '')),
    status: row.status as RestockStatus,
    createdAt: String(row.created_at),
    notifiedAt: row.notified_at ? String(row.notified_at) : null,
  }));
}

/** 신청 한 건을 지웁니다. (손님이 취소를 원하거나, 시험용 데이터를 지울 때) */
export async function deleteRestockRequest(id: string): Promise<void> {
  const { data, error } = await requireSupabaseAdmin().from(TABLE).delete().eq('id', id).select('id');
  if (error) throw new Error(`신청을 지우지 못했습니다: ${error.message}`);
  if (!data || data.length === 0) {
    throw new Error('지울 대상을 찾지 못했습니다. 목록을 새로고침한 뒤 다시 시도해 주세요.');
  }
  console.log(`[restock] 신청 삭제 (${id})`);
}
