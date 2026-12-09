# Quper FinOps Arcade — "Spin the Cloud"

Exhibition lucky-draw game for the Quper booth. Visitors check in, spin a FinOps wheel, see a cloud-cost scenario, and are entered into the lucky draw. Built with Next.js (App Router) + TypeScript. Single screen, works on the booth display and on phones (down to 360px).

## Run

```bash
npm install
npm run dev     # http://localhost:3000
npm run build && npm start
```

## Where things are

| Path | What |
| --- | --- |
| `src/components/Game.tsx` | The whole screen and game flow (check-in → pass → spin → result → auto-reset) |
| `src/components/WheelX.tsx` | Canvas wheel (spin physics, motion blur, pegs, labels) |
| `src/components/Aurora.tsx` | Ordered-dither background from the Quper flyer |
| `src/components/Pass.tsx` | Tilting player pass |
| `src/lib/scenarios.ts` | The 8 wheel slices: copy, stats, "How Quper helps", tips |
| `src/lib/sfx.ts` | All sound (generated in the browser, no audio files) |
| `src/app/globals.css` | All styles |
| `src/lib/api.ts` | **The backend contract** (see below) |

## Backend contract (`src/lib/api.ts`)

The UI only talks to these endpoints. Today they run against a `localStorage` mock so the front end works standalone.

```
POST /api/check-in   { name, phone }
  200 { ok: true,  playerId }
  409 { ok: false, reason: "duplicate" }   // one entry per contact number
  422 { ok: false, reason: "invalid" }

POST /api/spin       { playerId }
  200 { segmentId: 0-7, entryNumber }      // server picks the slice and records the draw entry

GET  /api/stats      -> { playersToday }   // shown in the header
GET  /api/entries    -> { entries: [...] } // admin only (for a draw screen)
```

To go live: implement the routes, set `NEXT_PUBLIC_USE_MOCK_API=false`, and delete the mock at the bottom of `api.ts`.

## Notes

- The QR code in the header encodes the address the page is opened on. Open the app on the real hosted URL (or the machine's LAN address) so phones can reach it.
- Sound starts after the first tap (browser autoplay rules). Spin duration is `SPIN_MS` in `src/lib/sfx.ts`.
- Brand assets are in `public/brand` (Quper wordmark and Q mark).
