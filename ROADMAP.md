# ROADMAP — SATORI: KELİME AVI

## Phase 1: Core Experience, Solo Mode & Local Analytics
- [x] Initialize repository with React, Vite, TypeScript, Tailwind CSS, and React Router
- [x] Create `AGENTS.md` and `ROADMAP.md` for seamless multi-session continuity
- [x] Configure theme tokens (deep navy `#0B132B`/`#111D3B`, champagne gold `#D4AF37`/`#E5C158`, ice-blue, duel purple) and Google Fonts (`Baloo 2`, `Nunito`)
- [x] Build mobile-first `9:16` responsive shell (`src/components/MobileShell.tsx`)
- [x] Build Home screen (`src/routes/Home.tsx`) with mascot slot (spectacled penguin with ice-blue scarf) and mode buttons (`Solo`, `Düello` with `WR-` room code input, `Kaşif`, `Günün Kelimesi`, `Antrenman`)
- [x] Create Turkish sample question bank (`src/game/questions.json`) with proper Turkish characters and 5-level difficulty
- [x] Build Core Solo Gameplay screen (`src/routes/SoloGame.tsx`): 14-question, 4-minute round, letter boxes, clue text, 5-segment difficulty indicator, timer, score counter, `-100 puan` Harf Al button, mascot hidden during gameplay
- [x] Implement `src/lib/analytics.ts` (localStorage tracking for iOS/Android/Desktop, X/Twitter in-app browser detection, session duration, completion rate, feedback notes)
- [x] Build PIN-protected `/admin` KPI dashboard (`src/routes/Admin.tsx`)
- [x] Verify clean `npm run build` and push all changes to `main`

## Phase 2: Supabase Backend, WR- Duels & Leaderboard
- [x] Design and apply Supabase SQL schema (`duel_rooms`, `duel_players`, `duel_answers`, `leaderboard_entries`) in `supabase/schema.sql`
- [x] Implement real-time `WR-` Duel rooms (matchmaking, live score sync, room state, active players) using Supabase Realtime
- [x] Build global Leaderboard (`Sıralama`)
- [ ] Implement full gameplay for `Kaşif`, `Günün Kelimesi`, and `Antrenman` modes

## Phase 3: Production Deployment & X/Twitter Beta Launch
- [x] Configure Vercel SPA rewrites (`vercel.json`) and push to `main` for auto-deploy
- [x] Add OpenGraph / Twitter Card meta tags in `index.html`
- [ ] Launch closed/open beta on X (Twitter) and monitor in-app browser KPIs via `/admin`
