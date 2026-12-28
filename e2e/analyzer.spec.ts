import { expect, test } from '@playwright/test';

test.describe('تحلیلگر موازی متن — E2E', () => {
  test('renders sample analysis, filters by format, and supports Ctrl+K search', async ({
    page,
  }) => {
    await page.goto('/');
    await expect(
      page.getByRole('heading', { name: 'تحلیلگر موازی فایل‌های متنی' })
    ).toBeVisible();

    // Verify smart auto worker badge appears
    await expect(page.getByText('ورکر خودکار:')).toBeVisible();

    // Interactive format filter (.JSON)
    await page.getByRole('button', { name: /\.JSON/i }).first().click();
    await expect(page.getByText('articles_data.json').first()).toBeVisible();

    // Clear format filter
    await page.getByRole('button', { name: /فیلتر:\s*\.json/i }).click();

    // Ctrl+K search focus shortcut
    await page.keyboard.press('Control+k');
    const searchInput = page.getByPlaceholder(/جستجو در نام فایل/);
    await expect(searchInput).toBeFocused();
    await searchInput.fill('meeting');
    await expect(page.getByText('meeting_transcript.trs').first()).toBeVisible();
  });

  test('switches to JSON tab and displays serialized dataclass output', async ({
    page,
  }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'خروجی JSON' }).click();
    await expect(page.getByText('results.json').first()).toBeVisible();
    await expect(page.getByText('"ignore_stop_words"')).toBeVisible();
  });
});
