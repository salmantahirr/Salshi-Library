# Salshi Library 📚

A premium, responsive GitHub Pages PDF library. **Upload a PDF to `books/` and the library updates automatically.** No manual JSON editing, coding, or dashboard required after initial setup.

## One-time setup

1. Create a **public** GitHub repository named `Salshi-Library` (or any other name). Select the `main` branch.
2. Upload the **contents of this folder** to the repository root. Include the hidden `.github/workflows/deploy.yml` file. GitHub's web **Add file → Upload files** may not reliably upload dotfolders on all platforms; if needed, create the workflow using **Add file → Create new file** and paste its contents at `.github/workflows/deploy.yml`.
3. In the repository, go to **Settings → Pages → Build and deployment → Source: GitHub Actions**.
4. Open the **Actions** tab and let the “Publish Salshi Library” workflow complete (or run it manually). Your site will be available at `https://YOUR-USERNAME.github.io/Salshi-Library/`.

## Adding books (every time after setup)

1. Open the repository on GitHub.
2. Open **`books/`**, click **Add file → Upload files**.
3. Choose one or more PDF files, then **Commit changes** to `main`.
4. The GitHub Actions workflow automatically scans every PDF, rebuilds `catalog.json`, and republishes the site. Wait until the green check appears in **Actions**, then refresh your library.

You can organize categories with folders, e.g. `books/Science/Space Exploration.pdf` or `books/Stories/Short Stories.pdf`. The first folder under `books/` becomes the category, and the filename becomes the displayed book title. PDFs placed directly in `books/` are classified under **General**. Subfolders are optional.

**Important:** Do not upload books elsewhere; only PDFs under `books/` are scanned. GitHub's browser upload limit is **25 MiB per file**, and GitHub warns on Git files above **50 MiB** and blocks files above **100 MiB**. For larger books, GitHub is not a great PDF hosting solution. GitHub Pages has bandwidth/site limits. Upload only books that you have the legal right to distribute. Because GitHub Pages is public, **every uploaded PDF can be accessed publicly**; this is not a private library.

## How it works

- `index.html`, `styles.css`, `app.js`: responsive website with searchable book cards, category filters, favorites stored on the device, list/grid mode, and an in-page PDF reader.
- `scripts/build_catalog.py`: scans `books/` recursively and generates `catalog.json` from filenames and folder names.
- `.github/workflows/deploy.yml`: automatically generates the catalog and publishes GitHub Pages after every push to `main`.
- `catalog.json`: an initial empty catalog so the design preview works before books are uploaded.

No paid backend and no API tokens are needed. The initial library displays **clearly labeled sample covers** until you upload your first book. Sample covers are never published as real books. Cover art is generated from styled text instead of PDF cover thumbnails. Your existing source and PDF files are the only required inputs.

## Try it locally

Run `python3 scripts/build_catalog.py`, then `python3 -m http.server 8000` and visit `http://localhost:8000`.

## Notes

- For different case-sensitive filenames, keep PDF extensions `.pdf` or `.PDF`; both are supported.
- Search, favorites, and sorting are browser features. Favorites are stored only on that user's device.
- The PDF reader depends on the browser's built-in PDF support. If it does not render, use **Open in new tab** or **Download PDF**.
- If GitHub Pages deployment fails, confirm **Settings → Pages → Source: GitHub Actions** and that the workflow file is under `.github/workflows/` on `main`.
