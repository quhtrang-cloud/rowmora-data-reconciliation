import { expect, test, type Page } from '@playwright/test';

async function readSavedWorkspace(page: Page) {
  return page.evaluate(async () => {
    return new Promise<unknown>((resolve, reject) => {
      const request = indexedDB.open('rowmora', 1);
      request.onerror = () => reject(request.error);
      request.onsuccess = () => {
        const db = request.result;
        const transaction = db.transaction('workspaces', 'readonly');
        const getRequest = transaction.objectStore('workspaces').get('current');
        getRequest.onsuccess = () => resolve(getRequest.result ?? null);
        getRequest.onerror = () => reject(getRequest.error);
        transaction.oncomplete = () => db.close();
      };
    });
  });
}

async function prepareComparison(page: Page) {
  await page.goto('/');
  await page.getByRole('button', { name: 'Start a comparison' }).click();
  await page.getByRole('button', { name: 'Use CSV sample' }).click();
  await page.getByRole('button', { name: 'Continue to comparison' }).click();

  const sourceAKey = page.getByLabel('Source A key');
  const sourceBKey = page.getByLabel('Source B key');
  await expect(sourceAKey).toBeVisible();
  await expect(sourceBKey).toBeVisible();

  // Read dropdown options through locators for Firefox compatibility.
  const sourceAOptions = await sourceAKey.locator('option').all();
  const sourceBOptions = await sourceBKey.locator('option').all();
  const commonKeys = (await Promise.all(
    sourceAOptions.map((option) => option.getAttribute('value')),
  )).filter((value): value is string => Boolean(value));
  const availableBKeys = (await Promise.all(
    sourceBOptions.map((option) => option.getAttribute('value')),
  )).filter((value): value is string => Boolean(value));

  const key = commonKeys.find(
    (value) => availableBKeys.includes(value) && /^(product.?id|sku|id)$/i.test(value),
  ) ?? commonKeys.find((value) => availableBKeys.includes(value));

  if (!key) throw new Error('No common matching key in CSV sample');
  await sourceAKey.selectOption(key);
  await sourceBKey.selectOption(key);
  await expect(page.getByRole('button', { name: 'Compare sources' })).toBeEnabled();
  await page.getByRole('button', { name: 'Compare sources' }).click();
  await expect(page.getByRole('heading', { name: 'Save this comparison?' })).toBeVisible();
}

async function saveComparison(page: Page) {
  await prepareComparison(page);
  await page.getByRole('dialog', { name: 'Save this comparison?' })
    .getByRole('button', { name: 'Save comparison' }).click();
  await expect(page.getByRole('dialog', { name: 'Save this comparison?' })).toBeHidden();
  await expect.poll(async () => readSavedWorkspace(page)).not.toBeNull();
}

test.describe('Workspace persistence', () => {
  test('saves the sample data and comparison settings in IndexedDB', async ({ page }) => {
    await saveComparison(page);
    const saved = await readSavedWorkspace(page) as {
      version: number;
      savedAt: number;
      sources: { rows: unknown[] }[];
      settings: { matchingColumn: string; matchingColumnB: string; columnMappings: unknown[] };
    };
    expect(saved.version).toBe(1);
    expect(saved.savedAt).toBeGreaterThan(0);
    expect(saved.sources).toHaveLength(2);
    expect(saved.sources.every((source) => source.rows.length > 0)).toBe(true);
    expect(saved.settings.matchingColumn).toBeTruthy();
    expect(saved.settings.matchingColumnB).toBeTruthy();
    expect(saved.settings.columnMappings.length).toBeGreaterThan(0);
  });

  test('resumes a saved comparison after a full reload', async ({ page }) => {
    await saveComparison(page);
    await page.goto('/');
    await page.getByRole('button', { name: 'Resume previous comparison' }).click();
    await expect(page.getByRole('heading', { name: 'Comparison results' })).toBeVisible();
    await expect(page.getByLabel('Source A key')).not.toHaveValue('');
    await expect(page.getByLabel('Source B key')).not.toHaveValue('');
  });

  test('keeps review status and notes when resuming', async ({ page }) => {
    await saveComparison(page);
    const reviewButton = page.getByRole('button', { name: /^Review for / }).first();
    await expect(reviewButton).toBeVisible();
    await reviewButton.click();
    const editor = page.locator('[id^="record-review-"]').filter({ has: page.getByPlaceholder('Add a review note (optional)') });
    await editor.getByLabel('Status').selectOption('follow_up');
    await editor.getByLabel('Notes').fill('Check the inventory discrepancy with the supplier.');
    await expect.poll(() => page.evaluate(() =>
      Object.keys(localStorage).some((key) => key.startsWith('rowmora:reviews:v1:') &&
        (localStorage.getItem(key) ?? '').includes('Check the inventory discrepancy with the supplier.')),
    )).toBe(true);
    await page.goto('/');
    await page.getByRole('button', { name: 'Resume previous comparison' }).click();
    const editReviewButton = page.getByRole('button', { name: /^Edit review for / }).first();
    await expect(editReviewButton).toBeVisible();
    await editReviewButton.click();
    await expect(page.getByPlaceholder('Add a review note (optional)')).toHaveValue(
      'Check the inventory discrepancy with the supplier.',
    );
    await expect(page.locator('[id^="record-review-"] select').first()).toHaveValue('follow_up');
  });

  test('clears the saved workspace after confirmation', async ({ page }) => {
    await saveComparison(page);
    await page.goto('/');
    await expect(page.getByRole('button', { name: 'Resume previous comparison' })).toBeVisible();
    page.once('dialog', (dialog) => dialog.accept());
    await page.getByRole('button', { name: 'Clear saved comparison' }).click();
    await expect(page.getByRole('button', { name: 'Resume previous comparison' })).toBeHidden();
    await expect.poll(async () => readSavedWorkspace(page)).toBeNull();
    await page.reload();
    await expect(page.getByRole('button', { name: 'Resume previous comparison' })).toHaveCount(0);
  });
});
