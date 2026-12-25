# Publish BharatPower on GitHub Pages

Use a computer for the first upload. The repository and site will be public. Review the data sources and attribution in README.md before publishing.

1. Extract the downloaded ZIP once. Open the folder containing README.md, archive and dist. Keep the subfolders intact.
2. Go to [github.com/new](https://github.com/new). Name the repository **BharatPower**, choose **Public**, leave the initial README, .gitignore and licence options empty, and create it.
3. Click **uploading an existing file**. Drag all the extracted contents into the browser together. Include **.github**. On Windows, enable View → Show → Hidden items. On Mac press Command + Shift + period. Click **Commit changes** on main.
4. Check that .github/workflows/grid.yml and README.md appear at the top level of the repository, alongside archive and dist. If the workflow is missing, see below.
5. In **Settings → Pages → Build and deployment → Source**, select **GitHub Actions**. The workflow is already included.
6. Go to **Actions → BharatPower reports and Pages → Run workflow**. Select main, leave the refresh box unchecked and click **Run workflow**. Wait for green checks on reports and deploy.
7. Open **Settings → Pages → Visit site**. Test the date picker and **Explore stations in 3D**. Add this URL to your GitHub About section.

## If the workflow is missing

Open the extracted .github/workflows/grid.yml in a text editor. Copy all its text. In GitHub choose Add file → Create new file. Enter the exact filename `.github/workflows/grid.yml`, paste the text and commit to main. If the repository contains only a ZIP or a single parent folder, upload the extracted contents at the repository root first.

## Daily reports

The first run publishes the saved archive. Daily runs are scheduled for 6 PM India time. GitHub may delay runs or suspend schedules after 60 days without repository activity. Check Actions if updates stop. No custom token, GRID_HOST variable or ChatGPT subscription is required. The workflow uses the standard GitHub runner in a public repository and needs permission to commit validated archive updates to main.

The updater checks [National Power Portal report 02](https://npp.gov.in/publishedReports). It checks the latest week and tries up to 14 older missing dates per scheduled run. Coverage depends on available and valid workbooks. If the latest workbook fails validation, the existing deployment stays online. Run manually with refresh checked to request the latest report. After editing source files, run the workflow manually to publish your changes.

The archive folder stores monthly JSON files. dist/data and dist/local.zip are built automatically by Actions. Uploading only dist will not work. The private site runs separately.
