# KAI Invoice Manager

A React Native (Expo) app with a front page, local login, sidebar and the KAI invoice format
(Invoice A, Tax Invoice B, Delivery Challan). It runs on your computer in the browser and keeps
all data on that computer. Nothing is sent to any server.

## Run it (no installation of packages needed)
1. Install Node.js (https://nodejs.org), once.
2. Windows: double-click `START.bat`.  Mac/Linux: run `./start.sh`.
3. The app opens at http://localhost:8081. Keep the black window open while you work.

Always open the app at the same address (http://localhost:8081) in the same browser.
Your data is saved against that address. A different address or browser starts empty.

## First use
1. Click Sign in on the front page, then create your login (first time only).
2. Settings: check company, bank, GST, numbering (next invoice and challan numbers).
3. Kits and items: check items and rates.
4. New invoice or Bulk upload.

## Backup (important)
Settings > Save backup file. Do this regularly and keep a copy on a pen drive.
Clearing the browser's site data deletes the invoice list unless you have a backup.

## For developers
    npm install
    npm start            # development server (opens the web version)
    npm run build:web    # rebuild the ready-to-run version into dist/
    npm run serve        # serve dist/ on http://localhost:4173

Source: `App.js`, `src/screens/*`, `src/components/*`, `src/store.js` (state and local storage),
`src/invoiceHtml.js` (printable invoice layout), `src/calc.js` (totals, round off, amount in words).
