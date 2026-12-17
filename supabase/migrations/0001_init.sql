-- 초안과 카카오 토큰을 담는 표, 사진 보관함을 만든다.
-- 모든 표는 RLS를 켜고 정책을 두지 않아, 서버(서비스 키)만 읽고 쓸 수 있다.

-- 초안: 발행일 하루에 1건
create table if not exists public.drafts (
  id uuid primary key default gen_random_uuid(),
  publish_date date not null unique,
  memo text not null,
  title text,
  body text,
  photo_paths text[] not null default '{}',
  status text not null default 'pending' check (status in ('pending', 'ready', 'failed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.drafts enable row level security;

-- 카카오 토큰: 사용자 1명이므로 1줄만 둔다
create table if not exists public.kakao_tokens (
  id smallint primary key default 1 check (id = 1),
  kakao_user_id bigint not null,
  access_token text not null,
  refresh_token text not null,
  access_expires_at timestamptz not null,
  refresh_expires_at timestamptz,
  updated_at timestamptz not null default now()
);
alter table public.kakao_tokens enable row level security;

-- 사진 보관함: 비공개
insert into storage.buckets (id, name, public)
values ('photos', 'photos', false)
on conflict (id) do nothing;
