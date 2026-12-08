# Rowmora

**A simpler way to reconcile data and make sense of discrepancies.**

Rowmora is a responsive web application built with React and TypeScript that helps users identify, investigate, and track inconsistencies across data sources.

It supports CSV and Excel (`.xlsx`) files, with worksheet and header row selection, flexible record matching, column mapping, difference highlighting, review tracking, and export capabilities. Users can also save their work locally and resume investigations without starting over.

**[Live Demo](https://rowmora-csv-compare.vercel.app/)**

## Why Rowmora?

Business data is often spread across spreadsheets and exports from different systems. Related records may have different column names, inconsistent values, missing entries, or duplicate identifiers.

For example, a booking system and a finance export might show different fees for the same booking. Rowmora helps users find and review these discrepancies using shared identifiers, such as booking references or product IDs.

Rowmora highlights differences and matching issues, but does not decide which source is correct or automatically resolve business inconsistencies.

## Features

### File Upload and Data Preparation

- **CSV and Excel support** - Upload CSV or Excel (`.xlsx`) files.
- **Worksheet selection** - Choose a worksheet from an Excel workbook.
- **Header row selection** - Specify which row contains column headers.
- **Data preview** - Inspect parsed records before comparison.
- **Sample datasets** - Explore the application with example inventory files.

### Data Comparison

- **Record matching** - Choose a key in each source to identify corresponding records, even when the column names differ.
- **Column mapping** - Map fields with different names and skip fields that should not be compared.
- **Source swapping** - Reverse Source A and Source B to change the comparison direction.
- **Record classification** - Identify added, removed, changed, and unchanged records.
- **Field-level comparison** - Inspect values from both sources side by side.
- **Difference highlighting** - Highlight differing text segments or numeric values to make discrepancies easier to spot.
- **Summary and filtering** - Review counts by status and filter comparison details.

### Validation and Review

- **Duplicate key detection** - Identify duplicate matching identifiers.
- **Missing key detection** - Flag records with missing matching values.
- **Matching-key issues** - List records excluded from automatic matching because their keys are missing or duplicated.
- **Record review workflow** - Mark compared records as **Needs review**, **Reviewed**, or **Needs follow-up**.
- **Review notes** - Add notes to individual compared records to document findings and next steps.
- **Review progress** - Track completed reviews and filter records by review status.
- **Locally retained reviews** - Review decisions and notes are stored in browser local storage for the associated comparison; users can clear them.

### Save and Resume

- **Save workspace** - Save a comparison workspace in the browser for later use, with user confirmation.
- **Resume comparison** - Return to a saved workspace without uploading the same files again.
- **Local browser storage** - Saved workspace data uses IndexedDB; it is not an account-based or cross-device sync service.
- **Clear saved data** - Remove saved workspace data when it is no longer needed.

Saved workspaces and review notes are local to the browser and device. They may be lost if browser storage is cleared, and they should not be treated as a backup.

### Export

- **Excel workbook** - Export a summary, detailed comparison results (including review statuses and notes), and a separate sheet for matching-key issues.
- **Comparison CSV** - Export compared records, field-level differences, review statuses, and notes.
- **Matching-key issues CSV** - Export records with missing or duplicate matching keys for separate investigation.
- **Full result exports** - Exports include all applicable records, regardless of the active table filter.
- **Spreadsheet-safe text** - CSV and Excel exports prefix potentially formula-like text to reduce spreadsheet formula injection risks.

For records with multiple changed fields, the detailed export includes one row per difference. **Unchanged** records have a review status of **Not needed**. Matching-key issues are distinct from the review statuses assigned to compared records.

### User Interface

- **Responsive layout** - Adapted for desktop and smaller screens.
- **Light and dark themes** - Switch between appearance modes.
- **Accessible interaction patterns** - Include visible keyboard focus indicators and reduced-motion support.

## Screenshots

### Comparison Settings

Choose matching keys and map corresponding columns across two data sources.

![Comparison settings showing matching keys and column mapping](docs/images/comparison-settings.png)

### Results Overview

Explore comparison summaries, matching-key issues, and export options.

![Rowmora comparison results overview](docs/images/results-overview.png)

### Difference Highlighting

Inspect field-level differences and filter comparison results.

![Comparison table with highlighted field differences](docs/images/difference-highlighting.png)

## How It Works

Rowmora follows a two-step workflow: prepare the data sources, then configure and review the comparison.

### Step 1: Upload and Prepare

1. Upload CSV or Excel files, or select **Use CSV sample**.
2. For Excel files, choose the worksheet and header row.
3. Review the data previews to confirm that the files were parsed as expected.

### Step 2: Configure, Compare, and Review

1. Select the matching key for Source A and the corresponding key for Source B.
2. Review automatically suggested column mappings and adjust or skip fields as needed.
3. Run the comparison.
4. Review status counts, highlighted field differences, and matching-key issues.
5. Mark compared records as Reviewed or Needs follow-up, and add review notes where appropriate.
6. Filter the table, export the results, or save the workspace to resume later.

Matching keys should contain unique, non-empty values for reliable matching. Mapped columns should represent comparable information.

### Understanding Comparison Results

| Status | Description |
| --- | --- |
| **Added** | A record exists in Source B but not in Source A. |
| **Removed** | A record exists in Source A but not in Source B. |
| **Changed** | A matched record has one or more differing field values. |
| **Unchanged** | A matched record has no detected differences in the mapped fields. |

**Important:** Added and Removed are relative to Source A and Source B. They do not necessarily mean that records were created or deleted over time. Likewise, Changed indicates a difference between recorded values, not necessarily a business error.

### Reviewing Matching Issues

Records with missing or duplicate matching keys cannot always be matched safely. Rowmora lists them separately as **matching-key issues** and excludes them from automatic matching. Users should investigate these records before relying on the comparison.

This is different from the **Needs review** status in the record review workflow: that status applies to records that were included in the comparison but have not yet been marked Reviewed or Needs follow-up.

## Tech Stack

| Technology | Purpose |
| --- | --- |
| React | Component-based user interface |
| TypeScript | Type-safe application development |
| Vite | Development tooling and production builds |
| CSS Modules | Component-scoped styling |
| CSS Custom Properties | Shared design tokens and theme configuration |
| PapaParse | CSV parsing |
| ExcelJS | Excel workbook handling and export |
| Vitest | Automated unit testing |
| Playwright | End-to-end browser testing |
| GitHub Actions | Continuous integration |
| ESLint | Static code analysis |

The application uses a custom React hook for theme management and separates file parsing, comparison logic, export utilities, browser storage, and interface components. Browser localStorage and IndexedDB support local review persistence and workspace resume.

## Testing

Rowmora uses **Vitest** for unit testing and **Playwright** for end-to-end (E2E) browser testing. The latest local runs passed **29 unit tests** and **51 Playwright E2E executions** across Chromium, Firefox, and WebKit (17 E2E scenarios run on each browser).

### Unit Testing — Vitest

The unit suite includes **29 tests across 3 files**:

- `src/utils/compareRows.test.ts` — 11 tests covering record matching, classification, column mapping, validation, and matching-key edge cases.
- `src/utils/highlightDifferences.test.ts` — 7 tests covering difference-highlighting behaviour.
- `src/utils/exportComparison.test.ts` — 11 tests covering export-row preparation, review statuses and notes, and matching-key issue data.

Run once:

```bash
npm run test:run
```

Run in watch mode:

```bash
npm test
```

### End-to-End Testing - Playwright

The E2E suite includes **17 tests across 3 files**:

- `tests/upload.spec.ts` - 6 tests covering the upload workflow.
- `tests/comparison.spec.ts` - 7 tests covering comparison settings, matching keys and column mapping, sample-data comparison, status filtering, source swapping, CSV download, and downloaded CSV content validation.
- `tests/workspace.spec.ts` - 4 tests covering workspace saving to IndexedDB, resuming a saved comparison, persistence of review statuses and notes, and clearing saved workspace data.

The CSV content test parses the downloaded file and checks its headers, comparison statuses, field values, and source records against the sample data. This goes beyond verifying the download filename alone.

Run all 17 E2E scenarios across Chromium, Firefox, and WebKit (51 executions):

```bash
npx playwright test --workers=1 --reporter=line
```

Run on Chromium only:

```bash
npx playwright test --project=chromium --workers=1
```

Run only the comparison tests:

```bash
npx playwright test tests/comparison.spec.ts --project=chromium --workers=1
```

Run only the workspace persistence tests:

```bash
npx playwright test tests/workspace.spec.ts --project=chromium --workers=1
```

The latest local cross-browser run passed **17/17 scenarios on Chromium, 17/17 on Firefox, and 17/17 on WebKit**. These are 51 browser executions of 17 distinct scenarios, not 51 distinct test cases.

### Latest Local Validation

| Check | Result |
| --- | --- |
| Vitest unit tests | 29 passed |
| Playwright E2E tests (Chromium) | 17 passed |
| Playwright E2E tests (Firefox) | 17 passed |
| Playwright E2E tests (WebKit) | 17 passed |
| Playwright E2E executions (total) | 51 passed (4.1 minutes) |
| ESLint | Passed |
| TypeScript compilation and Vite production build | Passed (with a bundle-size warning) |

These results cover selected scenarios across three browser engines, not all application behaviour. They do not establish complete code coverage, universal cross-browser compatibility, or WCAG conformance.

### Continuous Integration

GitHub Actions is configured in `.github/workflows/ci.yml` to run on pushes to `main` and pull requests targeting `main`. The workflow runs on Ubuntu with Node.js 24 and performs:

- Dependency installation using `npm ci`.
- ESLint checks using `npm run lint`.
- Vitest unit tests using `npm run test:run`.
- TypeScript compilation and a production build using `npm run build`.
- Chromium installation and Playwright E2E tests.
- Upload of the Playwright HTML report and, when a job fails, available test artifacts for debugging.

In CI, Playwright is configured to retry a failed test once, capture a trace on its first retry, and treat flaky tests as failures. **This describes the configured workflow; a successful GitHub Actions run must still be verified after opening a pull request.**

## Getting Started

### Prerequisites

Install Node.js and npm.

### Installation

Clone the repository:

```bash
git clone https://github.com/quhtrang-cloud/rowmora-data-reconciliation.git
cd rowmora-data-reconciliation
```

Install dependencies:

```bash
npm install
```

Start the development server:

```bash
npm run dev
```

Open the local URL shown in the terminal.

### Code Quality

Run ESLint:

```bash
npm run lint
```

### Production Build

Create a production build:

```bash
npm run build
```

Preview it locally:

```bash
npm run preview
```

## Sample Data

Rowmora includes sample inventory datasets in `public/samples/`:

- `inventory-old.csv`
- `inventory-new.csv`
- `rowmora-reconciliation-sample.xlsx` - an Excel reconciliation sample workbook

The CSV examples include product identifiers, names, categories, stock quantities, prices, and suppliers. They demonstrate changed values, records found in only one source, and unchanged records.

To try them:

1. Select **Start a comparison**.
2. Choose **Use CSV sample**.
3. Continue to the comparison settings.
4. Select the matching identifiers and review the column mappings.
5. Run the comparison and inspect the results.

The sample data is illustrative and does not represent live inventory or verified market prices.

## Project Structure

```text
rowmora/
├── .github/
│   └── workflows/
│       └── ci.yml
├── docs/
│   └── images/
│       ├── comparison-settings.png
│       ├── difference-highlighting.png
│       └── results-overview.png
├── public/
│   ├── samples/
│   │   ├── inventory-old.csv
│   │   ├── inventory-new.csv
│   │   └── rowmora-reconciliation-sample.xlsx
│   ├── favicon.svg
│   └── rowmora-mark.svg
├── src/
│   ├── components/
│   │   └── ui/
│   │       └── Button/
│   │           ├── Button.tsx
│   │           └── Button.module.css
│   ├── features/
│   │   ├── comparison/
│   │   │   ├── ComparisonPage.tsx
│   │   │   └── ComparisonPage.module.css
│   │   └── upload/
│   │       ├── FileDropzone.tsx
│   │       ├── FileDropzone.module.css
│   │       ├── UploadPage.tsx
│   │       └── UploadPage.module.css
│   ├── hooks/
│   │   └── useTheme.ts
│   ├── styles/
│   │   └── tokens.css
│   ├── utils/
│   │   ├── compareRows.ts
│   │   ├── compareRows.test.ts
│   │   ├── exportComparison.ts
│   │   ├── exportComparison.test.ts
│   │   ├── highlightDifferences.ts
│   │   ├── highlightDifferences.test.ts
│   │   ├── parseCsv.ts
│   │   ├── parseExcel.ts
│   │   └── workspaceStorage.ts
│   ├── App.tsx
│   ├── App.css
│   ├── index.css
│   └── main.tsx
├── tests/
│   ├── comparison.spec.ts
│   ├── upload.spec.ts
│   └── workspace.spec.ts
├── index.html
├── playwright.config.ts
├── package.json
├── README.md
└── vite.config.ts
```

This is a simplified view of the project. Generated directories such as `node_modules/` and `dist/` are omitted.

## Design and Development

Rowmora uses a feature-based structure to separate file preparation, comparison screens, reusable UI components, and data-processing utilities.

The interface uses a cream-and-sage palette, Fraunces display typography, and Inter for body text. The design emphasizes readable data tables, clear status indicators, keyboard focus visibility, and a straightforward workflow.

The comparison logic is kept separate from presentation components to make it easier to test and maintain.

## Current Limitations

- Currently supports comparing two data sources per session.
- Requires suitable matching identifiers in both sources.
- Uses exact value comparison rather than semantic or approximate matching.
- Does not automatically determine which source is correct or whether a discrepancy is a business error.
- Does not automatically reconcile conflicting records.
- Records with missing or duplicate matching keys require manual review.
- Review data and saved workspaces are stored locally in the browser, not synchronized between devices.
- Clearing browser storage or using a different browser may make saved workspaces and reviews unavailable.
- Automated tests cover core upload, comparison, workspace save/resume, review persistence, workspace clearing, and downloaded comparison CSV content; Excel export content and storage-failure scenarios are not yet covered end to end.
- Performance with very large datasets has not yet been established.

## Planned Improvements

- Support reconciliation across multiple data sources within a single workspace.
- Expand E2E tests for Excel export content, storage failures, and unusual workspace data.
- Add automated accessibility audits and broaden cross-browser coverage for edge cases.
- Monitor E2E test reliability and investigate regressions if they occur.
- Search and sorting for comparison results.
- Performance improvements for larger datasets.
- Additional validation for unusual file structures, matching-key edge cases, and exported Excel workbook content.
- More advanced reconciliation rules for business datasets.

## Deployment

Rowmora is deployed on Vercel.

**Live application:** https://rowmora-csv-compare.vercel.app/

Vite generates the production build in the `dist/` directory.

## Author

**Trang Nguyen**

[Portfolio](https://my-portfolio-ivory-ten-46.vercel.app/)
