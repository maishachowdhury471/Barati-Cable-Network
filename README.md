# Barati Cable Network — WiFi + Dish Line Digital Khata

A premium, installable web app (PWA) that digitizes the hand-written ledger of a
village WiFi and dish-line provider in Bangladesh. The owner keeps every
customer's 12-month billing card, monthly collection, dues and router details
in one place, in two separate sections: **WiFi** and **Dish line**.

**Live app:** https://bcn-barati-cable-network.web.app

## Business rules (fixed)

- Two separate sections: WiFi lines and Dish lines. The same person may exist
  in both as separate records.
- Flat fees: **WiFi 500 BDT per month**, **Dish line 150 BDT per month**.
- The 12-month card starts **on the day the line is given**, not in January.
- Billing periods follow the real calendar, anchored to the connection day
  (line given 10 Nov → month 1 = 10 Nov–9 Dec; line given 31 Jan → the February
  period starts on February's last day, March returns to the 31st).
- Owner-only login. Customers never log in.
- Gram (village) and para (neighbourhood) are separate required fields, with
  search and filters for both.

## Repository layout

| Path | What it is |
| --- | --- |
| `firebase/` | The production PWA — Vite + React + TypeScript + Tailwind, Firebase Auth, Firestore and Hosting. No separate API server. |
| `client/`, `server/`, `drizzle/` | The Space build of the same app (React + Bun + Drizzle + SQLite), kept in sync with the production version. |

See [`firebase/README.md`](firebase/README.md) for features, tech stack, data
model, local development and deployment instructions.

## Design

Premium green/white interface: location-style header with the full name
**বরাটি কেবল নেটওয়ার্ক**, WiFi/Dish section switch, pill search, gradient hero
banner with collection summary, quick-action tile grid, premium cards, bottom
navigation with an active pill, skeleton loading and page transitions
everywhere, SVG line icons only, dark mode included. The app icon is a
six-antenna router in the app's green.

## Known limitation

The in-app line on/off switch changes the khata record only. Real remote
line control needs the upstream router/ISP details and API access, which are
not available yet.
