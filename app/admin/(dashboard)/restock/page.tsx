import RestockManager, { type RestockGroup } from '@/components/admin/RestockManager';
import { restockTargets } from '@/lib/product-utils';
import { getProductById } from '@/lib/products';
import {
  RESTOCK_KEEP_DAYS,
  isRestockTableReady,
  listRestockRequests,
  purgeOldRestockRequests,
} from '@/lib/restock';
import { getRestockSettings } from '@/lib/settings';
import { isSupabaseConfigured } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

export const metadata = { title: '재입고 알림' };

/**
 * 재입고 알림 (2026-12-23)
 *
 * 어떤 상품의 어떤 옵션을 몇 명이 기다리는지 보여 줍니다.
 * 무엇을 다시 들여와야 할지 고르는 자료로도 씁니다.
 */
export default async function AdminRestockPage() {
  const configured = isSupabaseConfigured();
  const tableReady = configured ? await isRestockTableReady() : false;
  const settings = configured ? await getRestockSettings() : { enabled: false };

  if (tableReady) await purgeOldRestockRequests();
  const rows = tableReady ? await listRestockRequests() : [];

  // 상품 이름·지금 재고 상태를 붙입니다. (신청이 걸린 상품만 읽습니다)
  const productIds = Array.from(new Set(rows.map((row) => row.productId)));
  const products = await Promise.all(productIds.map((id) => getProductById(id)));
  const byId = new Map(productIds.map((id, index) => [id, products[index]]));

  const groups = new Map<string, RestockGroup>();
  for (const row of rows) {
    const product = byId.get(row.productId) ?? null;
    const groupKey = `${row.productId}::${row.optionKey}`;
    let group = groups.get(groupKey);
    if (!group) {
      // 지금도 품절 목록에 있으면 아직 안 들어온 것, 없으면 다시 들어온 것입니다.
      const stillOut = product
        ? restockTargets(product).some((target) => target.key === row.optionKey)
        : true;
      group = {
        key: groupKey,
        productName: product?.name ?? '(삭제된 상품)',
        productSlug: product?.slug ?? '',
        productId: row.productId,
        optionLabel: row.optionKey ? row.optionKey.split('/').join(' / ') : '옵션 없음',
        backInStock: Boolean(product) && !stillOut,
        waiting: 0,
        rows: [],
      };
      groups.set(groupKey, group);
    }
    if (row.status === 'waiting') group.waiting += 1;
    group.rows.push({
      id: row.id,
      phoneMasked: row.phoneMasked,
      status: row.status,
      createdAt: row.createdAt,
      notifiedAt: row.notifiedAt,
    });
  }

  const list = Array.from(groups.values()).sort((a, b) => b.waiting - a.waiting);
  const waitingTotal = list.reduce((sum, group) => sum + group.waiting, 0);

  return (
    <div className="mx-auto w-full max-w-[1000px]">
      <h1 className="text-[24px] font-semibold text-slate-900">재입고 알림</h1>
      <p className="mt-1 text-[15px] text-slate-600">
        기다리는 신청 {waitingTotal}건 · 상품/옵션 {list.length}개
      </p>

      {!configured ? (
        <div className="admin-card mt-5 border-amber-300 bg-amber-50 p-4 text-[16px] leading-relaxed text-amber-900">
          Supabase 연결 정보가 없습니다.
        </div>
      ) : null}

      <div className="mt-5">
        <RestockManager
          groups={list}
          enabled={settings.enabled}
          tableReady={tableReady}
          keepDays={RESTOCK_KEEP_DAYS}
        />
      </div>
    </div>
  );
}
