# Smart Bookmark App

Private Google-only bookmark manager with realtime updates.

## Features
- Google OAuth login (Supabase Auth)
- Add and delete bookmarks
- Per-user privacy via RLS
- Realtime updates across tabs
- Clean, responsive UI

## Tech Stack
- Next.js (App Router)
- Supabase (Auth, Postgres, Realtime)
- Tailwind CSS

## Local Setup
1) Install dependencies:
```bash
npm install
```

2) Create `.env.local`:
```
NEXT_PUBLIC_SUPABASE_URL=your_project_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_anon_key
```

3) Run the app:
```bash
npm run dev
```
Open http://localhost:3000

## Supabase Setup
### Table + RLS
Run in Supabase SQL editor:
```sql
create table public.bookmarks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  title text not null,
  url text not null,
  created_at timestamptz not null default now()
);

alter table public.bookmarks enable row level security;

create policy "Users can view their own bookmarks"
on public.bookmarks
for select
using (auth.uid() = user_id);

create policy "Users can insert their own bookmarks"
on public.bookmarks
for insert
with check (auth.uid() = user_id);

create policy "Users can delete their own bookmarks"
on public.bookmarks
for delete
using (auth.uid() = user_id);
```

### Realtime
If the Realtime toggle isn’t visible in the UI, run:
```sql
alter publication supabase_realtime add table public.bookmarks;
```

### Google OAuth
1) Supabase → Auth → Providers → Google → Enable.
2) Create OAuth client in Google Cloud Console.
3) Add Supabase callback URL as an authorized redirect URI.
4) Paste Client ID + Client Secret into Supabase.
5) Supabase → Auth → URL Configuration:
   - Site URL: `http://localhost:3000`
   - Redirect URLs: `http://localhost:3000`

## Deployment (Vercel)
1) Push repo to GitHub.
2) Import into Vercel.
3) Add env vars in Vercel:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
4) Update Supabase Auth → URL Configuration with your Vercel URL.

## Problems Faced + Solutions
- **Supabase Google provider save failed (CORS / network)**: resolved by using incognito/no-extensions or a different network.
- **Realtime toggle missing**: enabled realtime using SQL `alter publication supabase_realtime add table ...`.


