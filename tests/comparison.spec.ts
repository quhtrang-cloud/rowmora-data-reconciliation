
import { test, expect, type Page } from '@playwright/test';
import Papa from 'papaparse';

async function openComparisonPage(page: Page) {
  await page.goto('/');

  await page
    .getByRole('button', { name: 'Start a comparison' })
    .click();

  await expect(
    page.getByRole('heading', {
      name: "Let's get your files in.",
    })
  ).toBeVisible();

  await page
    .getByRole('button', { name: 'Use CSV sample' })
    .click();

  const continueButton = page.getByRole('button', {
    name: 'Continue to comparison',
  });

  await expect(continueButton).toBeEnabled({
    timeout: 15000,
  });

  await continueButton.click();

  await expect(
    page.getByRole('heading', {
      name: 'See what changed.',
    })
  ).toBeVisible();
}

async function selectMatchingKey(page: Page) {
  const sourceAKey = page.locator('#matching-column');
  const sourceBKey = page.locator('#matching-column-b');

  const sourceAOptions = await sourceAKey
    .locator('option')
    .evaluateAll((elements) =>
      elements
        .map((element) => (element as HTMLOptionElement).value)
        .filter(Boolean)
    );

  const sourceBOptions = await sourceBKey
    .locator('option')
    .evaluateAll((elements) =>
      elements
        .map((element) => (element as HTMLOptionElement).value)
        .filter(Boolean)
    );

  const matchingKey = sourceAOptions.find((option) =>
    sourceBOptions.includes(option)
  );

  if (!matchingKey) {
    throw new Error(
      'No shared matching key found in the CSV sample files.'
    );
  }

  await sourceAKey.selectOption(matchingKey);
  await sourceBKey.selectOption(matchingKey);
}

async function runComparison(page: Page) {
  await selectMatchingKey(page);

  const compareButton = page.getByRole('button', {
    name: 'Compare sources',
  });

  await expect(compareButton).toBeEnabled();
  await compareButton.click();

  // The app makes its main layout inert while
  // the save dialog is open.
  // Dismiss it before interacting with the results.

  const saveDialog = page.getByRole('dialog', {
    name: 'Save this comparison?',
  });

  await expect(saveDialog).toBeVisible();

  await saveDialog
    .getByRole('button', { name: 'Not now' })
    .click();

  await expect(saveDialog).toBeHidden();

  await expect(
    page.getByRole('heading', {
      name: 'Comparison results',
      exact: true,
    })
  ).toBeVisible();

  await expect(
    page.getByText(
      'Comparison complete. Your results are ready.'
    )
  ).toBeVisible();
}

test.describe('Rowmora comparison workflow', () => {
  test.beforeEach(async ({ page }) => {
    await openComparisonPage(page);
  });

  test('displays comparison settings', async ({ page }) => {
    await expect(
      page.getByRole('heading', {
        name: 'Comparison settings',
      })
    ).toBeVisible();

    await expect(
      page.getByLabel('Source A key')
    ).toBeVisible();

    await expect(
      page.getByLabel('Source B key')
    ).toBeVisible();

    await expect(
      page.getByRole('button', {
        name: 'Compare sources',
      })
    ).toBeDisabled();
  });

  test('allows selecting matching keys and mapping columns', async ({
    page,
  }) => {
    await selectMatchingKey(page);

    await expect(
      page.getByRole('heading', {
        name: 'Map columns',
      })
    ).toBeVisible();

    await expect(
      page.getByRole('button', {
        name: 'Compare sources',
      })
    ).toBeEnabled();
  });

  test('compares CSV sample files successfully', async ({
    page,
  }) => {
    await runComparison(page);

    await expect(
      page.getByRole('region', {
        name: 'Comparison details',
      })
    ).toBeVisible();

    await expect(
      page.getByRole('button', {
        name: 'Download comparison CSV',
      })
    ).toBeVisible();
  });

  test('filters comparison results by status', async ({
    page,
  }) => {
    await runComparison(page);

    const statusFilter = page.locator('#status-filter');

    await expect(statusFilter).toBeVisible();

    await statusFilter.selectOption('changed');

    await expect(statusFilter).toHaveValue('changed');

    await expect(
      page.getByRole('status').filter({
        hasText: /Showing \d+ of \d+ records/,
      })
    ).toContainText('changed');

    await statusFilter.selectOption('all');

    await expect(statusFilter).toHaveValue('all');
  });

  test('swaps the two data sources', async ({ page }) => {
    await selectMatchingKey(page);

    await page
      .getByRole('button', {
        name: 'Swap Source A and Source B',
      })
      .click();

    await expect(
      page.locator('#matching-column')
    ).toHaveValue('');

    await expect(
      page.locator('#matching-column-b')
    ).toHaveValue('');

    await expect(
      page.getByRole('button', {
        name: 'Compare sources',
      })
    ).toBeDisabled();
  });

  test('downloads comparison results as CSV', async ({
    page,
  }) => {
    await runComparison(page);

    const downloadButton = page.getByRole('button', {
      name: 'Download comparison CSV',
    });

    await expect(downloadButton).toBeEnabled();

    const downloadPromise = page.waitForEvent('download');

    await downloadButton.click();

    const download = await downloadPromise;

    expect(download.suggestedFilename()).toBe(
      'rowmora-comparison.csv'
    );

    const failure = await download.failure();

    expect(failure).toBeNull();

    const path = await download.path();

    expect(path).toBeTruthy();
  });

  test('exports CSV with correct headers and comparison data', async ({
    page,
  }) => {
    await runComparison(page);

    const downloadPromise = page.waitForEvent('download');

    await page
      .getByRole('button', {
        name: 'Download comparison CSV',
      })
      .click();

    const download = await downloadPromise;

    expect(download.suggestedFilename()).toBe(
      'rowmora-comparison.csv'
    );

    // Read the actual downloaded CSV file.
    const stream = await download.createReadStream();
    const chunks: Buffer[] = [];

    for await (const chunk of stream) {
      chunks.push(Buffer.from(chunk));
    }

    const content = Buffer.concat(chunks)
      .toString('utf8')
      .replace(/^\uFEFF/, '');

    // Parse CSV correctly, including quoted fields
    // containing commas or line breaks.
    const parsed = Papa.parse<Record<string, string>>(
      content,
      {
        header: true,
        skipEmptyLines: true,
      }
    );

    expect(parsed.errors).toEqual([]);

    const expectedHeaders = [
      'Matching key',
      'Status',
      'Column',
      'Source A value',
      'Source B value',
      'Source A record',
      'Source B record',
      'Review status',
      'Review notes',
    ];

    expect(parsed.meta.fields).toEqual(expectedHeaders);

    const rows = parsed.data;

    // The exported file should contain data.
    expect(rows.length).toBeGreaterThan(0);

    // The sample should contain all four statuses.
    const statuses = rows.map((row) => row.Status);

    expect(statuses).toContain('changed');
    expect(statuses).toContain('added');
    expect(statuses).toContain('removed');
    expect(statuses).toContain('unchanged');

    // Verify a real change in the inventory sample.
    // P002 quantity changes from 36 to 29.
    const changedRow = rows.find(
      (row) =>
        row['Matching key'] === 'P002' &&
        row.Status === 'changed' &&
        row.Column === 'quantity'
    );

    expect(changedRow).toBeDefined();

    expect(changedRow?.['Source A value']).toBe('36');
    expect(changedRow?.['Source B value']).toBe('29');

    expect(changedRow?.['Review status']).toBe(
      'Needs review'
    );

    // Verify the original source records are
    // valid JSON and contain the expected values.
    const sourceARecord = JSON.parse(
      changedRow!['Source A record']
    );

    const sourceBRecord = JSON.parse(
      changedRow!['Source B record']
    );

    expect(sourceARecord.sku).toBe('P002');
    expect(sourceARecord.quantity).toBe('36');

    expect(sourceBRecord.sku).toBe('P002');
    expect(sourceBRecord.quantity).toBe('29');
  });
});
