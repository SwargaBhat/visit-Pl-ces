# Spec: Mini games at the top of the page

**Milestone:** Extra (not part of M0–M4) · **Status:** Approved

<!-- Sections 1–3 were drafted by the AI from your request. They're yours: edit them freely before approving. -->

## 1. Why
As a visitor, I want a few quick, classic games at the top of the page, so that the site is fun to come back to while I plan a trip.

## 2. Done when
- [ ] When I open the home page, I see a **Games** section at the top with 7 tabs. One game is shown at a time, and the trip form stays a short scroll away.
- [ ] **Turn-based games:** I can finish a round of each, see the result (win, lose or draw), and start again.
  - **Tic-tac-toe:** X against the computer.
  - **Memory match:** India-themed emoji pairs (🐘 🛺 🪔 🥭 🏏 🕌), with a move count.
  - **Rock, paper, scissors:** a running score with reset.
  - **Hangman:** guess an Indian city name, 6 wrong guesses allowed.
  - **Four in a row:** a 7×6 grid against the computer.
- [ ] **Action games:** I can play with the keyboard, mouse or touch, see my score, and restart after losing.
  - **Snake:** arrow keys or WASD, plus on-screen arrows for phones.
  - **Kite Flight:** Space, click or tap to lift the kite through gaps between rooftops.
- [ ] Action games only react to keys after I click into them, so typing in the trip form never moves the snake or the kite.
- [ ] All games work on a phone screen, and the page still loads fast.

## 3. Not now
- AI, API calls or the Gemini key: these games run only in the browser
- High scores saved between visits, accounts or leaderboards
- Sound, animation libraries or any new dependency
- Copies of specific branded games (their names, characters, art or look). Generic classics only, and Kite Flight is an original game in the tap-to-fly style.

---
<!-- Everything below is drafted by the AI and approved by you before any code. -->

## 4. Plan
- **Files** (all new ones in `components/games/`, all `"use client"`):
  - `games-section.tsx`: the **Games** heading and 7 tabs, showing one game at a time. The tabs scroll sideways on phones.
  - `tic-tac-toe.tsx`: a 3×3 grid. The computer takes a win, blocks yours, and otherwise picks the centre, a corner or a random square.
  - `memory-match.tsx`: 12 cards (6 pairs), shuffled after the page loads (never during server rendering). Unmatched cards flip back after about 0.8 seconds.
  - `rock-paper-scissors.tsx`: 3 buttons, the computer's random pick, the result, and a score with reset.
  - `hangman.tsx`: about 20 Indian city names (Jaipur, Mysuru, Varanasi…), A–Z letter buttons plus the physical keyboard while the game has focus, and a simple SVG figure drawn one piece per wrong guess.
  - `four-in-a-row.tsx`: a 7×6 grid with click-a-column to drop a disc. The computer takes a win, blocks yours, and otherwise prefers the middle columns.
  - `snake.tsx`: a 15×15 grid on a `<canvas>`, ticking every 120 ms. It speeds up a little with each piece of food. On-screen arrow buttons for touch. Pauses when you switch tabs.
  - `kite-flight.tsx`: an original tap-to-fly game drawn on a `<canvas>` with `requestAnimationFrame`. A diamond kite with a ribbon tail rises on each tap and falls with gravity, past pairs of rooftops with gaps. One point per gap.
  - `app/page.tsx` (changed): adds `<GamesSection />` at the very top, above the title, and a changelog entry.
  - `README.md` (changed): adds `components/games/` to the folder tour.
- **Keyboard safety:** the action games listen for keys only on their own focused game area, never on the whole window. Arrow keys and Space are blocked from scrolling the page only while the game area has focus.
- **Data shapes:** none. State lives in React `useState`/`useRef` in each game. No Zod is needed because there's no external input.
- **Model call:** none.

## 5. Tasks
<!-- One at a time. Run `npm run lint` and `npm run build` after each. -->
- [x] 1. Add `games-section.tsx` with the 7 tabs and placeholders, and put it at the top of `app/page.tsx`.
- [x] 2. Tic-tac-toe
- [x] 3. Memory match
- [x] 4. Rock, paper, scissors
- [x] 5. Hangman
- [x] 6. Four in a row
- [x] 7. Snake
- [x] 8. Kite Flight
- [x] 9. Add the changelog entry and README folder tour, then work through **Check**.

## 6. Check
- [ ] Every line in "Done when" is true
- [ ] `docs/critic-checklist.md` passes (the AI section doesn't apply: no model calls)
- [x] `npm run lint` and `npm run build` pass
