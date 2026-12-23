# Fahim Finance Manager

A personal, local-first finance manager published as a static GitHub Pages app.

## Open the app
After GitHub Pages deployment completes:
https://mdakalfahim.github.io/Fahim-Finance-Manager/

## Important privacy and storage notes
- Financial records are stored in the browser's local storage on the device where you use the app.
- Records are **not** sent to GitHub or any cloud database.
- This app has no online account/login and does not sync between devices.
- Clearing browser site data can erase records. Export encrypted backups regularly and keep them somewhere safe.
- Encrypted backups use a password you create. Losing that password means the backup cannot be restored.
- Do not enter highly sensitive information on a shared/public device.

## Current features
Dashboard, accounts, transactions, transfers, budgets, savings goals, assets, debts, bills, search, edit, recycle bin, encrypted backup/restore, responsive dark-purple interface.

## Publish
The GitHub Actions workflow in `.github/workflows/pages.yml` deploys the repository root to GitHub Pages on pushes to `main`. In repository Settings → Pages, select **GitHub Actions** as the build and deployment source if it is not already selected.

## Currency handling
AED is the default base currency. Currency fields support AED, BDT, USD and EUR. For non-AED records, enter the conversion rate to AED in the rate field (for example, the AED value of one unit of the selected currency).
