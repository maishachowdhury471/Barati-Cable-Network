# Barati Cable Network — WiFi & Dish Line Digital Khata

A premium, installable web app (PWA) that digitizes the hand-written ledger of a
village WiFi and dish-line provider. The owner keeps every customer's 12-month
billing card, monthly collection, dues and router details in one place — no
server to run: Firestore is the database, Firebase Authentication is the login,
and Firebase Hosting serves the app.

Live app: https://bcn-barati-cable-network.web.app

## Business rules (fixed)

- Two services: **WiFi lines** and **dish (ডিশ) lines**, shown as two
  sections. A segmented switch at the top chooses the section; lists, search,
  filters, khata and home numbers all scope to the active section. **One
  customer record can hold WiFi, dish, or both** — the add/edit form marks
  what the home has with checkboxes, personal details are entered once, and
  each service keeps its own card, fee and line state. A customer with both
  appears in both sections. A service that has any payment history cannot be
  removed from a customer (the money record would be lost); removing a
  service with no payments asks for confirmation.
- Flat monthly fee per service: **WiFi 500 BDT/month**, **dish line
  150 BDT/month** (editable per customer in the form if ever needed). The
  one-time connection fee is also per service.
- **Partial payments are allowed**, like the printed member card's
  নগদ (cash) / বকেয়া (due) columns: a month can be paid in part, the
  remainder stays due, and later payments top the same month up. A month
  counts as paid only when the total reaches the monthly fee; every due
  total counts only the remaining amount, and collection totals count the
  actual money received. Overpaying a month is blocked in the UI and capped
  in the data layer.
- Each customer record mirrors the printed **member card (সদস্য কার্ড)**:
  name, father/husband (পিতা/স্বামী), mobile, address, village, para,
  reference (পরিচিতি), and an optional one-time **non-refundable connection
  fee** (সংযোগ ফি) written per customer. The card header carries the
  proprietor's name and mobile numbers, as printed.
- The 12-month card starts **on the day the line is given**, not in January.
- Billing periods follow the real calendar (30/31-day months, February 28/29).
  Periods are anchored to the connection day: a line given on 10 November has
  month 1 = 10 Nov – 9 Dec, month 2 = 10 Dec – 9 Jan. A line given on the 31st
  starts its February period on February's last day (28/29), then returns to
  the 31st in March. Adding 30 days is never used.

## Features

- **Owner-only login** (email + password). Customers never log in; nobody sees
  anything without signing in, and the login persists across restarts.
- **Two sections** — a WiFi / ডিশ লাইন switch under the header (last choice
  remembered), with per-section line counts. The notification bell counts due
  lines across both sections so nothing is missed.
- **Home** — the active section's current-cycle collection, dues, quick
  actions, due-customer cards and summary, plus one combined line with both
  sections' collection and dues. Each customer's "current month" is counted
  from their own connection date.
- **Customers** — search by name, father/husband, reference, mobile, village
  (গ্রাম) or para (পাড়া); filters for due / paid / line on / line off;
  separate village and para dropdown filters. Every card carries badge(s)
  for the services the home holds (both badges when both) and the active
  section's fee, due and line state; a partially paid current month shows as
  "আংশিক বাকি" with the remaining amount.
- **Add / edit** — service checkboxes (WiFi / ডিশ লাইন, at least one)
  reveal each service's own fields: connection date, monthly fee, connection
  fee, and for WiFi the package and router details. Adding a service to an
  existing customer later works; the active section is pre-checked.
- **Member card (সদস্য কার্ড)** — one digital card per customer, presented like
  the printed card: network name, proprietor and mobile numbers in the header,
  the customer's card fields (father/husband, address, village/para,
  reference), then — when the home has both services — a WiFi কার্ড /
  ডিশ কার্ড switch, each card with its own connection fee, monthly fee, line
  toggle and 12-month table in the printed card's
  columns — মাস (month, anchored cycle range) | তারিখ (paid date) | ভাড়া
  (rent) | নগদ (cash paid) | বকেয়া (due remaining) — with a totals row.
  Tap a month to record money: full amount by default, or a partial amount
  (Bangla digits accepted, capped at the remaining balance) with payment
  method (cash, bKash or bank). Tapping a partially paid month tops it up;
  unticking removes the month's payment after a confirmation. Every month
  shows its exact start and end dates.
- **Khata (ledger)** — due list sorted by period end date (remaining amounts,
  partial payments marked), plus recent collections, scoped to the active
  section.
- **Routers** (WiFi section only) — WiFi name and password, brand/model, IP,
  PPPoE and ONU details in one place, line on/off switch, and an "open router"
  button that opens the router IP in the browser (works while connected to
  that home's WiFi). The dish section's bottom navigation has three tabs.
- **Offline first** — the app keeps working without a network; bill ticks are
  stored on the phone and sync to Firestore when the connection returns.
- **Premium interface** — green/white design system, SVG line icons, skeleton
  loading, page transitions and a dark-mode variant that follows the phone.

## Known limitation

The line on/off switch records the line state in the khata. Switching a line
off remotely on the physical router needs a MikroTik / router API integration,
which this version does not include.

## Tech stack

- React 19 + TypeScript + Vite
- Tailwind CSS v4 (theme tokens as CSS variables, light + dark)
- Firebase: Authentication (email/password), Cloud Firestore with offline
  persistence (IndexedDB), Hosting
- PWA: web app manifest + service worker, installable on the home screen

## Project structure

```
src/
  App.tsx                  App shell: auth gate, header, bottom nav, exit flow
  index.css                Theme tokens, shared component classes, motion
  components/
    icons.tsx              Inline SVG line-icon set
    ui.tsx                 Spinner, skeletons, section switch, search field, chips
    LoginScreen.tsx        Owner login (name, email, password, button only)
    ExitSheet.tsx          Back-button exit confirmation sheet
    HomeTab.tsx            Hero summary, quick actions, due cards, stats
    CustomersTab.tsx       Search, filters, customer cards
    KhataTab.tsx           Due list and recent collections
    RoutersTab.tsx         Router details and open-router action
    CustomerCardPage.tsx   Member card (সদস্য কার্ড) + 12-month payment table
    CustomerForm.tsx       Add / edit customer sheet
  lib/
    store.ts               Firestore data layer (customers, payments)
    customerView.ts        Billing-cycle view model and network summary
    bangla.ts              Bangla digits/dates and real-calendar period math
    firebase.ts            Firebase app + offline cache setup
    firebaseConfig.ts      Project configuration
public/
  manifest.webmanifest     PWA manifest
  sw.js                    Service worker
  icons/                   App icons (192, 512, maskable, apple-touch)
firestore.rules            Security rules (signed-in owner only)
firebase.json              Hosting configuration (serves dist/)
```

## Data model

Firestore collections:

- `customers` — shared personal fields (name, father/husband, mobile,
  address, village, para, reference, notes, created timestamp) plus one
  optional block per service the home holds: `wifi` (connection date,
  monthly fee, connection fee, line status, package, router brand/model/IP,
  WiFi name/password, PPPoE credentials, ONU info) and/or `dish` (connection
  date, monthly fee, connection fee, line status). At least one block is
  always present. Older flat documents (a single `service` field with the
  service details at top level, or no `service` at all for the oldest WiFi
  records at 500 BDT) are mapped into the matching block on read and never
  rewritten until edited; saving an edit writes the block shape and deletes
  the stale flat fields.
- `payments` — one document per service per month with a deterministic ID:
  WiFi keeps the original `<customerId>_<cycleIndex>` forever, dish uses
  `<customerId>_dish_<cycleIndex>`, and the document also stores `service`.
  The same month can never be ticked twice, even offline. `amount` is the
  **total paid so far for that cycle**: equal to the monthly fee means fully
  paid, less means partially paid with the remainder due; top-ups add to the
  same document. Paid date, method and period dates are stored (date/method
  from the latest payment). Dish payments recorded briefly under the old ID
  format (before the two services shared one record) are recognised on read
  while the customer has no WiFi, and are moved to dish IDs on the next dish
  payment write — or before WiFi is added to that customer — so dish money
  is never lost, double-counted, or credited to WiFi.

Reads are kept minimal: customers and payments are subscribed once after
login, and every screen computes from that local data.

## Local development

```bash
npm install
npm run dev
```

Open http://localhost:5173. The Firebase web API key is read from
`VITE_FIREBASE_API_KEY` in a local `.env` file (see `.env.example`); it is
never committed.

## Firebase project

- Project: `bcn-barati-cable-network` ("BCN Barati Cable Network" in the
  Firebase Console), under the owner's Google account.
- Firestore: Standard edition, location `asia-south1` (Mumbai).
- Spark (free) plan — 50,000 reads and 20,000 writes per day, 1 GB storage:
  far more than a few hundred customers need.

### First-time setup (once)

In the Firebase Console (console.firebase.google.com), signed in with the
project owner's Google account:

1. **Owner login** — Build → Authentication → Sign-in method: enable
   **Email/Password**. Then Users → Add user: the owner's email and a strong
   password. This is the only login the app accepts. Never send the password
   over chat.
2. **Firestore** — Build → Firestore Database. If no database exists, create
   one: Standard edition, location `asia-south1`, production mode.
3. **Security rules** — Firestore Database → Rules: paste the full contents of
   this repository's `firestore.rules` and Publish. Only the signed-in owner
   can read or write; signed-out visitors see nothing.

## Deployment

```bash
npm install
npm run build
npx firebase deploy --only hosting
```

The deploy prints the live URL (https://bcn-barati-cable-network.web.app).
After later code changes, `npm run build` plus the same deploy command is all
it takes.
