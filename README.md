# Bill Splitter

Split a bill evenly or by item, with tax and tip shared in proportion to what each person ordered. Sign in with email and password to save splits to your history.

Built with Next.js and Supabase. Runs locally.

## Setup

1. **Create a Supabase project** at [supabase.com](https://supabase.com) (the free plan is fine).
2. **Turn off email confirmation:** Authentication → Sign In / Providers → Email → switch off **Confirm email** → Save.
3. **Create the table:** SQL Editor → New query → paste the contents of [`supabase/schema.sql`](supabase/schema.sql) → Run.
4. **Add your keys:** copy `.env.example` to `.env.local` and fill in:
   - `NEXT_PUBLIC_SUPABASE_URL`: Project Settings → Data API → Project URL
   - `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`: Project Settings → API Keys → publishable key (`sb_publishable_…`; a legacy `anon` key also works)
5. **Run it:**

   ```bash
   npm install
   npm run dev
   ```

   Open http://localhost:3000, create an account, and start splitting.

## How it works

- `/login`: sign in or create an account (email + password).
- `/`: the splitter. **Save to history** stores the bill and each person's share.
- `/history`: your saved splits, newest first. Reopen one in the splitter or delete it.

Row-level security in `supabase/schema.sql` means each user can only read, add and delete their own splits. The publishable key is safe to use in the browser; never put the `service_role` / secret key in `.env.local`.
