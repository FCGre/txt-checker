import { expect, test } from '@playwright/test';

test.describe('تحلیلگر موازی متن — E2E', () => {
  test('renders sample analysis, filters by format, supports Regex & Paste modal', async ({
    page,
  }) => {
    await page.goto('/');
    await expect(
      page.getByRole('heading', { name: 'تحلیلگر موازی فایل‌های متنی' })
    ).toBeVisible();

    // Verify smart auto worker badge appears
    await expect(page.getByText('ورکر خودکار:')).toBeVisible();

    // Interactive format filter (.JSON) — avoid matching the results.json download button
    await page.getByRole('button', { name: 'فیلتر .JSON', exact: true }).click();
    await expect(page.getByText('articles_data.json').first()).toBeVisible();

    // Clear all filters button
    await page.getByRole('button', { name: 'پاک کردن فیلترها' }).click();

    // Sortable column header check
    await page.getByRole('button', { name: 'خطوط' }).click();

    // Regex search toggle check
    await page.getByTitle('فعال/غیرفعال کردن جستجو با Regex').click();
    await page.keyboard.press('Control+k');
    const searchInput = page.getByPlaceholder(/عبارت منظم Regex/);
    await expect(searchInput).toBeFocused();
    await searchInput.fill('meeting.*\\.trs');
    await expect(page.getByText('meeting_transcript.trs').first()).toBeVisible();

    // Direct text paste modal check
    await page.getByRole('button', { name: 'متن مستقیم' }).click();
    await page.getByPlaceholder(/متن خام/).fill('سلام دنیا سلام');
    await page.getByRole('button', { name: 'تحلیل متن' }).click();
    await expect(page.getByText('direct_input.txt').first()).toBeVisible();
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
    const txtCard = page
      .getByRole('button', { name: /\.TXT/i })
      .filter({ hasText: 'کلمه' })
      .first();
    await expect(txtCard).toBeVisible();
    const cardText = await txtCard.innerText();
    expect(cardText).not.toMatch(/\d+%\d+/);
  });

  test('switches cleanly between Persian RTL and English LTR', async ({
    page,
  }) => {
    await page.goto('/');
    await expect(page.locator('html')).toHaveAttribute('lang', 'fa');
    await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');

    await page.getByRole('button', { name: 'تغییر زبان به انگلیسی' }).click();
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    await expect(page.locator('html')).toHaveAttribute('dir', 'ltr');
    await expect(
      page.getByRole('heading', { name: 'Parallel Text File Analyzer' })
    ).toBeVisible();

    await page
      .getByRole('button', { name: 'Switch language to Persian' })
      .click();
    await expect(page.locator('html')).toHaveAttribute('lang', 'fa');
    await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
    await expect(
      page.getByRole('heading', { name: 'تحلیلگر موازی فایل‌های متنی' })
    ).toBeVisible();
  });
});
