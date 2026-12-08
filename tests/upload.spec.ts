
import { test, expect, type Page } from '@playwright/test';

// Navigate from Landing page to Upload page
async function openUploadPage(page: Page) {
  await page.goto('/');

  await page
    .getByRole('button', { name: 'Start a comparison' })
    .click();

  await expect(
    page.getByRole('heading', {
      name: "Let's get your files in.",
    })
  ).toBeVisible();
}

test.describe('Rowmora upload workflow', () => {
  test.beforeEach(async ({ page }) => {
    await openUploadPage(page);
  });

  // ----------------------------------
  // CSV TESTS
  // ----------------------------------

  test('displays the upload page and sample options', async ({ page }) => {
    await expect(
      page.getByRole('button', { name: 'Use CSV sample' })
    ).toBeVisible();

    await expect(
      page.getByRole('button', { name: 'Use Excel sample' })
    ).toBeVisible();

    await expect(
      page.getByRole('button', { name: 'Continue to comparison' })
    ).toBeDisabled();
  });

  test('loads and previews CSV sample files', async ({ page }) => {
    await page
      .getByRole('button', { name: 'Use CSV sample' })
      .click();

    await expect(
      page.getByRole('region', { name: 'Selected sample' })
    ).toBeVisible();

    await expect(
      page.getByText('Files ready for review')
    ).toBeVisible();

    await expect(
      page.getByRole('heading', { name: 'Data preview' })
    ).toBeVisible();

    await expect(
      page.getByRole('region', {
        name: 'inventory-old.csv preview',
      })
    ).toBeVisible();

    await expect(
      page.getByRole('region', {
        name: 'inventory-new.csv preview',
      })
    ).toBeVisible();

    await expect(
      page.getByRole('button', { name: 'Continue to comparison' })
    ).toBeEnabled();
  });

  test('continues to comparison after loading CSV samples', async ({ page }) => {
    await page
      .getByRole('button', { name: 'Use CSV sample' })
      .click();

    const continueButton = page.getByRole('button', {
      name: 'Continue to comparison',
    });

    await expect(continueButton).toBeEnabled();
    await continueButton.click();

    await expect(
      page.getByRole('heading', {
        name: "Let's get your files in.",
      })
    ).not.toBeVisible();
  });

  // ----------------------------------
  // EXCEL TESTS
  // ----------------------------------

  test('loads the Excel sample workbook', async ({ page }) => {
    await page
      .getByRole('button', { name: 'Use Excel sample' })
      .click();

    await expect(
      page.getByRole('region', { name: 'Selected sample' })
    ).toBeVisible();

    await expect(
      page.getByText('Event reconciliation sample')
    ).toBeVisible();

    await expect(
      page.getByRole('heading', {
        name: 'Review your file settings',
      })
    ).toBeVisible();

    await expect(
      page.getByLabel('Worksheet')
    ).toHaveCount(2);
  });

  test('previews both Excel worksheets', async ({ page }) => {
    await page
      .getByRole('button', { name: 'Use Excel sample' })
      .click();

    await expect(
      page.getByText('Files ready for review')
    ).toBeVisible();

    await expect(
      page.getByRole('heading', { name: 'Data preview' })
    ).toBeVisible();

    // Scope the locator to the Data preview section.
    const dataPreview = page.locator(
      'section[aria-labelledby="preview-title"]'
    );

    await expect(dataPreview).toBeVisible();

    await expect(
      dataPreview.getByRole('region', {
        name: /preview$/,
      })
    ).toHaveCount(2);

    await expect(
      page.getByRole('button', {
        name: 'Continue to comparison',
      })
    ).toBeEnabled();
  });

  test('continues to comparison after loading Excel sample', async ({ page }) => {
    await page
      .getByRole('button', { name: 'Use Excel sample' })
      .click();

    const continueButton = page.getByRole('button', {
      name: 'Continue to comparison',
    });

    await expect(continueButton).toBeEnabled();
    await continueButton.click();

    await expect(
      page.getByRole('heading', {
        name: "Let's get your files in.",
      })
    ).not.toBeVisible();
  });
});
