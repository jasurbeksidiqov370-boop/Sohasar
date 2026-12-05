# Şohasar

A browser-based book social network: write stories chapter by chapter, read them, vote, comment, follow writers, and keep a library.

React + Vite on Netlify. Supabase for accounts, database, and cover images.

## Set up (about 15 minutes)

1. **Supabase.** Create a free project at supabase.com. Open SQL Editor, paste all of `supabase/schema.sql`, and run it.
2. **Keys.** In Supabase go to Project Settings → API. Copy the Project URL and the `anon` public key.
3. **Run locally (optional).** Copy `.env.example` to `.env`, fill in the two values, then `npm install` and `npm run dev`.
4. **Deploy.** Push this folder to a GitHub repository. In Netlify choose Add new site → Import an existing project, pick the repo. Build settings are read from `netlify.toml`. Under Site configuration → Environment variables add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`, then redeploy.
5. **Auth URLs.** In Supabase go to Authentication → URL Configuration and set the Site URL to your Netlify address (for example `https://sohasar.netlify.app`).

Tip: for quick testing, turn off "Confirm email" under Authentication → Providers → Email.

## Features

- Sign up, log in, profiles with follow
- Write stories with cover, genre, tags, drafts and published chapters
- Reader with chapter navigation, text size, and night mode
- Votes, comments (on stories and chapters), personal library
- Discover page with genre filter and title search

## Next steps

Notifications, a rich-text editor (TipTap), full-text search, reporting and moderation tools, profile editing and avatars.
