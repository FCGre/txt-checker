import { expect, test } from '@playwright/test';

test.describe('تحلیلگر موازی متن — E2E', () => {
  test('renders sample analysis, filters by format & global word, and supports Ctrl+K search', async ({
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

    // Sortable column header check
    await page.getByRole('button', { name: 'خطوط' }).click();

    // Ctrl+K search focus shortcut
    await page.keyboard.press('Control+k');
    const searchInput = page.getByPlaceholder(/جستجو در نام فایل/);
    await expect(searchInput).toBeFocused();
    await searchInput.fill('meeting');
    await expect(page.getByText('meeting_transcript.trs').first()).toBeVisible();
  });

  test('keeps RTL mobile command buttons and format share percentages aligned without overflow', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');
    await expect(
      page.getByRole('heading', { name: 'تحلیلگر موازی فایل‌های متنی' })
    ).toBeVisible();

    // Ensure no horizontal page overflow on mobile RTL
    const hasOverflow = await page.evaluate(
      () =>
        document.documentElement.scrollWidth >
        document.documentElement.clientWidth
    );
    expect(hasOverflow).toBe(false);

    // Ensure primary command buttons share equal widths in 2-col grid
    const btnFolder = await page
      .getByRole('button', { name: 'انتخاب پوشه' })
      .boundingBox();
    const btnSingle = await page
      .getByRole('button', { name: 'انتخاب فایل تکی' })
      .boundingBox();
    expect(btnFolder).not.toBeNull();
    expect(btnSingle).not.toBeNull();
    if (btnFolder && btnSingle) {
      expect(Math.abs(btnFolder.width - btnSingle.width)).toBeLessThan(2);
      expect(Math.abs(btnFolder.y - btnSingle.y)).toBeLessThan(2);
    }

    // Ensure percentage and word count never collide in format share cards
    const txtCard = page.getByRole('button', { name: /\.TXT/i }).nth(1);
    const cardText = await txtCard.innerText();
    expect(cardText).not.toMatch(/\d+%\d+/);
  });
});
