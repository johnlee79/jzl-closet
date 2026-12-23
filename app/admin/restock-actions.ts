'use server';

import { revalidatePath, revalidateTag } from 'next/cache';
import { isAdmin } from '@/lib/admin-guard';
import { deleteRestockRequest, isRestockTableReady } from '@/lib/restock';
import { RESTOCK_KEY, SETTINGS_TAG, writeSetting } from '@/lib/settings';

/**
 * 재입고 알림 관리자 액션 (2026-12-23)
 *
 * ★ 스위치를 켜려면 표(restock_requests)가 먼저 있어야 합니다.
 *   표 없이 켜면 손님이 신청 버튼을 눌러도 저장이 안 됩니다.
 */

export type RestockActionResult = { ok: true } | { ok: false; error: string };

function fail(error: unknown, fallback: string): { ok: false; error: string } {
  const message = error instanceof Error ? error.message : fallback;
  console.error('[admin/restock]', message);
  return { ok: false, error: message };
}

export async function setRestockEnabledAction(enabled: boolean): Promise<RestockActionResult> {
  if (!(await isAdmin())) return { ok: false, error: '로그인이 필요합니다.' };
  try {
    if (enabled && !(await isRestockTableReady())) {
      return {
        ok: false,
        error:
          '신청을 담을 표가 아직 없습니다. Supabase SQL Editor 에서 supabase/schema-restock.sql 을 먼저 실행해 주세요.',
      };
    }
    await writeSetting(RESTOCK_KEY, { enabled });
    revalidateTag(SETTINGS_TAG);
    revalidatePath('/admin/restock');
    console.log(`[admin/restock] 손님 화면 신청 버튼: ${enabled ? '켬' : '끔'}`);
    return { ok: true };
  } catch (error) {
    return fail(error, '설정을 저장하지 못했습니다.');
  }
}

export async function deleteRestockRequestAction(id: string): Promise<RestockActionResult> {
  if (!(await isAdmin())) return { ok: false, error: '로그인이 필요합니다.' };
  try {
    await deleteRestockRequest(id);
    revalidatePath('/admin/restock');
    return { ok: true };
  } catch (error) {
    return fail(error, '신청을 지우지 못했습니다.');
  }
}
