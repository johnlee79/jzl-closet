import { headers } from 'next/headers';
import { NextResponse } from 'next/server';
import { getStorefrontProductBySlug } from '@/lib/products';
import { clientIp, rateLimit } from '@/lib/rate-limit';
import { restockTargets } from '@/lib/product-utils';
import { createRestockRequest, normalizePhone } from '@/lib/restock';
import { getCachedRestock } from '@/lib/settings';
import { isSupabaseConfigured } from '@/lib/supabase/server';

/**
 * 재입고 알림 신청 (2026-12-23)
 *
 *   GET  /api/restock            → { enabled }   손님 화면이 신청 버튼을 그릴지 묻습니다.
 *   POST /api/restock            → 신청 한 건 저장
 *
 * ★ 상품 상세는 정적으로 구워 두는 화면이라, 켜짐/꺼짐을 페이지에 굽지 않고
 *   브라우저가 따로 묻게 했습니다. (품절 옵션이 있는 상품에서만 묻습니다)
 *
 * ★★ 누구나 부를 수 있는 주소입니다. 세 겹으로 막습니다.
 *   ① 설정이 꺼져 있으면 받지 않습니다
 *   ② 같은 곳에서 10분에 다섯 번까지만 받습니다
 *   ③ 실제로 품절인 옵션에만 받습니다 (서버가 상품을 다시 읽어 확인합니다)
 *
 * ★★ 휴대폰 번호는 로그에 남기지 않습니다.
 */
export const dynamic = 'force-dynamic';

const MAX_PER_WINDOW = 5;
const WINDOW_MS = 10 * 60_000;

export async function GET() {
  const enabled = isSupabaseConfigured() ? (await getCachedRestock()).enabled : false;
  return NextResponse.json({ enabled }, { headers: { 'Cache-Control': 'no-store' } });
}

function refuse(status: number, error: string) {
  return NextResponse.json({ ok: false, error }, { status });
}

export async function POST(request: Request) {
  try {
    if (!isSupabaseConfigured() || !(await getCachedRestock()).enabled) {
      return refuse(403, '지금은 재입고 알림 신청을 받지 않습니다.');
    }

    const ip = clientIp(headers());
    const limit = rateLimit(`restock:${ip}`, MAX_PER_WINDOW, WINDOW_MS);
    if (!limit.ok) {
      console.warn(`[restock] 너무 잦은 신청이라 거절했습니다 (${ip})`);
      return refuse(429, '신청이 너무 잦습니다. 잠시 뒤에 다시 시도해 주세요.');
    }

    const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
    if (!body) return refuse(400, '요청을 읽지 못했습니다.');

    if (body.agree !== true) return refuse(400, '개인정보 수집·이용에 동의해 주세요.');

    const phone = normalizePhone(body.phone);
    if (!phone) return refuse(400, '휴대폰 번호를 다시 확인해 주세요. (예: 010-1234-5678)');

    const slug = typeof body.slug === 'string' ? body.slug.slice(0, 200) : '';
    const optionKey = typeof body.optionKey === 'string' ? body.optionKey.slice(0, 200) : '';
    const product = slug ? await getStorefrontProductBySlug(slug) : null;
    if (!product) return refuse(404, '상품을 찾지 못했습니다.');

    // 품절이 아닌 옵션에는 신청을 받지 않습니다. (이미 살 수 있는 것을 기다릴 이유가 없습니다)
    const target = restockTargets(product).find((item) => item.key === optionKey);
    if (!target) {
      return refuse(409, '이 옵션은 지금 구매하실 수 있습니다. 화면을 새로고침해 주세요.');
    }

    const result = await createRestockRequest({ productId: product.id, optionKey, phone });
    if (!result.ok) {
      return refuse(503, '신청을 저장하지 못했습니다. 잠시 뒤에 다시 시도해 주세요.');
    }
    return NextResponse.json({ ok: true, already: result.already });
  } catch (error) {
    console.error('[restock] 신청 처리 중 오류:', error instanceof Error ? error.message : error);
    return refuse(500, '신청을 처리하지 못했습니다. 잠시 뒤에 다시 시도해 주세요.');
  }
}
