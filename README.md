# Smart Bookmark App

Private Google-only bookmark manager with realtime updates.

Live URL: https://smartbookmark-assignment.vercel.app/

GitHub Repo: https://github.com/SudarsanaG/smartbookmark-assignment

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
- **Supabase Google provider save failed (CORS / network)**: the Auth provider settings would not save due to a CORS error. Using an incognito window (no extensions) and switching networks allowed the request to reach `api.supabase.com`, after which the settings saved correctly.
- **OAuth redirect mismatch**: Google OAuth login failed until the Supabase callback URL was added to Google Cloud’s Authorized Redirect URIs and the Vercel domain was added to Supabase Auth → URL Configuration.
- **Realtime toggle missing in Supabase UI**: the Realtime tab wasn’t available in the dashboard, so realtime was enabled via SQL:
  `alter publication supabase_realtime add table public.bookmarks;`
- **Realtime delete not appearing across tabs**: delete events were not firing when the realtime subscription used a filtered `user_id` condition. Removing the filter and relying on RLS for data privacy fixed cross-tab updates.
- **Vercel build failed with missing env vars**: the production build failed until `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` were added in Vercel → Project Settings → Environment Variables and the deployment was redeployed.


