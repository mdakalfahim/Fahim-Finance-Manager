# Fahim Finance Manager

A responsive personal finance web app built with Google Apps Script and Google Sheets.

## Included
- Dashboard: income, expenses, cash/accounts and estimated net worth
- Accounts and wallets
- Income and expense transactions
- Transfers between accounts (not counted as income or expense)
- Budgets, savings goals, assets, debts and bills
- Search, edit, archive and restore
- Manual exchange rates (AED base)
- Financial PDF reports
- JSON data backup
- Mobile-friendly dark purple interface

## Install in your Google account
1. Open https://script.google.com and create a new project.
2. Rename the project to **Fahim Finance Manager**.
3. Open the repository's `Code.gs`, copy all its content, and replace the default Apps Script code.
4. In Apps Script, click **+** next to Files → **HTML**. Name the file exactly `Index`.
5. Open the repository's `Index.html`, copy all its content into the new HTML file.
6. Select `setupDatabase` in the function dropdown and click **Run**. Approve the Google Sheets and Drive permissions.
7. Click **Deploy → New deployment → Web app**.
8. Set **Execute as: Me**. Choose the access level you want, then deploy.
9. Open the Web app URL.

## Important
- The app creates its database sheets in the active spreadsheet. For a clean setup, create a new Google Sheet first, then open **Extensions → Apps Script** from that sheet before adding the files.
- The app does not automatically import data from the older Vault Finance project.
- Exchange rates are manual. Update them in Settings when rates change.
- Reports are created as PDF files in the Google Drive account that authorizes the app.
- This is the first working foundation release. Test with sample records before relying on it for important financial records; keep regular JSON backups.

## Repository files
- `Code.gs` — Apps Script backend and database logic
- `Index.html` — responsive web interface
