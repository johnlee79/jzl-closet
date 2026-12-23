-- ============================================================
-- 재입고 알림 신청 (2026-12-23)
-- ============================================================
-- 손님이 품절된 상품·옵션에 「재입고 알림 받기」를 누르면 여기에 한 줄 쌓입니다.
-- 그 옵션의 품절이 풀리면 카카오 알림톡을 한 번 보내고 끝납니다.
--   (카카오 알림톡 기준: 신청 1번에 알림 1번, 신청한 내용 말고는 넣지 않습니다)
--
-- ★ 실행 방법: Supabase → SQL Editor 에 이 파일 내용을 통째로 붙여 넣고 Run.
--   여러 번 실행해도 안전합니다. (이미 있으면 건너뜁니다)
--
-- ★ 휴대폰 번호가 들어가는 표입니다. 밖에서 읽을 수 없게 막아 둡니다.
--   RLS 를 켜고 정책을 하나도 만들지 않습니다 = 우리 서버(service_role)만 접근.
--   (payment_logs · stock_moves 와 같은 방식)
-- ============================================================

create table if not exists public.restock_requests (
  id            uuid primary key default gen_random_uuid(),
  product_id    uuid not null references public.products(id) on delete cascade,
  -- 옵션 조합 키 ("블랙/M"). 옵션이 없는 상품이 통째로 품절이면 빈 문자열.
  option_key    text not null default '',
  -- 숫자만 저장합니다 (01012345678)
  phone         text not null,
  -- waiting 대기 · sent 보냄 · failed 발송 실패 · cancelled 취소
  status        text not null default 'waiting'
                check (status in ('waiting', 'sent', 'failed', 'cancelled')),
  -- 손님이 수집·이용에 동의한 시각
  consented_at  timestamptz not null default now(),
  created_at    timestamptz not null default now(),
  notified_at   timestamptz,
  notify_error  text
);

-- 같은 번호가 같은 옵션을 기다리는 줄은 하나만 둡니다. (여러 번 눌러도 알림은 한 번)
create unique index if not exists restock_requests_waiting_once
  on public.restock_requests (product_id, option_key, phone)
  where status = 'waiting';

create index if not exists restock_requests_by_product
  on public.restock_requests (product_id, status);

create index if not exists restock_requests_by_created
  on public.restock_requests (created_at);

alter table public.restock_requests enable row level security;
-- 정책 없음 = service_role 만 접근

-- ── 확인 ──────────────────────────────────────────────────
-- select relname, relrowsecurity from pg_class
--  where relnamespace = 'public'::regnamespace and relname = 'restock_requests';
--   (relrowsecurity 가 true 여야 정상)
-- select tablename, policyname from pg_policies
--  where schemaname = 'public' and tablename = 'restock_requests';
--   (결과가 0건이어야 정상)
