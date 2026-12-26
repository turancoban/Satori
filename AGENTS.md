# AGENTS.md — SATORI: KELİME AVI

This file defines the strict engineering, design, and localization rules for **SATORI: KELİME AVI**. Any future AI agent or developer resuming this repository must follow these rules without exception.

---

## 1. Localization & Language Rules
- **UI Text (100% Turkish):** Every visible string in the UI (headings, buttons, clues, answers, tooltips, placeholders, error messages, admin labels) MUST be written in flawless Turkish with proper Turkish characters: `İ`, `ı`, `Ş`, `ş`, `Ğ`, `ğ`, `Ü`, `ü`, `Ö`, `ö`, `Ç`, `ç`.
- **Turkish Case Conversion:** ALWAYS use `str.toLocaleUpperCase('tr-TR')` and `str.toLocaleLowerCase('tr-TR')` when normalizing or comparing Turkish letters (e.g., `i` -> `İ`, `ı` -> `I`). Never use `.toUpperCase()` / `.toLowerCase()`.
- **Code & Commits (100% English):** All TypeScript/JavaScript code, variable names, component names, types, file/folder names, code comments, and git commit messages MUST be in English.

## 2. Visual & UX Rules
- **Mobile-First 9:16 Shell:** Optimize for `9:16` portrait viewports (`100dvh` height, centered `max-w-[430px]` container on desktop with subtle ambient framing). Respect `env(safe-area-inset-*)` and keep interactive touch targets at least `44x44px`.
- **Mascot Visibility Rule:** The mascot (spectacled penguin with an ice-blue scarf) is displayed on the Home screen and non-gameplay surfaces. **Keep the mascot hidden during active gameplay** so the player's focus remains 100% on the clue, letter boxes, and timer.
- **Color Palette:**
  - Deep Navy Background: `#0B132B` (primary) / `#111D3B` (surface/card)
  - Champagne Gold Accents: `#D4AF37` (primary) / `#E5C158` (highlight)
  - Ice Blue Highlights: `#7DD3FC` / `#38BDF8`
  - Duel-Exclusive Purple Accent: `#9333EA` / `#A855F7`
- **Typography (Google Fonts):**
  - Headings, buttons, timers, score counters: `"Baloo 2"`
  - Body text, clues, labels: `"Nunito"`

## 3. Architecture & Folder Structure
- `src/routes/` — Route-level page components (`/`, `/play/solo`, `/admin`, etc.)
- `src/game/` — Game logic, types, Turkish string normalization, and JSON question banks
- `src/lib/` — Utilities, `analytics.ts` (localStorage KPI & device/in-app browser tracking)
- `src/components/` — Reusable UI components (MobileShell, MascotSlot, LetterBoxes, DifficultyMeter, etc.)

## 4. Verification & Workflow
- **Build Check:** Always run `npm run build` after major changes and ensure zero TypeScript or Vite bundling errors before committing.
- **Progress Tracking:** Update `ROADMAP.md` by marking completed tasks as `[x]`.
