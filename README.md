# Investment Portfolio Tracker

## Folder layout

```
investment-portfolio/
├── frontend/          ← ready to use right now
│   ├── index.html
│   ├── css/style.css
│   └── js/script.js
├── backend/           ← empty, reserved for your Django project later
└── database/          ← empty, reserved for your database files/migrations later
```

Only `frontend/` has code in it. `backend/` and `database/` are empty placeholders
so you can drop your own Django app and database setup into them without anything
of mine being in the way.

## Running the frontend

No build step needed — just open `frontend/index.html` in a browser, or serve the
`frontend` folder with any static server.

## What it does

- 8 input boxes (Cash, Debt/Fixed, Equity-India, Equity-International, Gold,
  Silver, Crypto, Real Estate), all in ₹.
- Live allocation % per asset + a hand-drawn donut chart (no external chart library).
- Theme toggle: **Dark** = black surface + yellow accent, **Light** = white
  surface + yellow accent — text color flips automatically for contrast.
- Scroll **up** → an "insights" panel slides open (growth / stability / hard-asset
  split). Scroll **down** → it hides again.
- Subtle ledger-grid background pattern, fully responsive down to mobile.

When you wire up Django + a database later, the natural hook point is
`js/script.js`: replace the in-memory `state` object with fetch calls to your
API so the numbers persist server-side instead of resetting on reload.
