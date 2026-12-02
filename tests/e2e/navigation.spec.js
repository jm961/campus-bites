import { expect, test } from '@playwright/test';

test('opens all five pages from the navigation without horizontal overflow', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('./');

  const heading = page.getByRole('main').getByRole('heading', { level: 1 });
  const navigation = page.getByRole('navigation', { name: 'Main navigation' });
  await expect(heading).toHaveText(/Campus\s*Bites\./);
  await expectFirstPhotoToLoad(page);
  await expectPageToFit(page);

  await page.keyboard.press('Tab');
  await expect(page.getByRole('link', { name: 'Skip to content' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('main')).toBeFocused();

  for (const [label, title] of [
    ['About', 'About Campus Bites'],
    ['Features', 'How ordering works'],
    ['Contact', 'Contact & pickup'],
  ]) {
    await navigation.getByRole('link', { name: label, exact: true }).click();
    await expect(heading).toHaveText(title);
    await expectPageToFit(page);
  }

  await page.getByRole('banner').getByRole('link', { name: 'Order now', exact: true }).click();
  await expect(heading).toHaveText('Order lunch');
  await expectFirstPhotoToLoad(page);
  await expectPageToFit(page);
  expect(errors).toEqual([]);
});

async function expectFirstPhotoToLoad(page) {
  const photo = page.getByRole('main').locator('img').first();
  await expect.poll(() => photo.evaluate((image) => image.naturalWidth)).toBeGreaterThan(0);
}

async function expectPageToFit(page) {
  await page.evaluate(() => document.fonts.ready);
  const overflow = await page.evaluate(() => {
    const root = document.documentElement;
    return root.scrollWidth - root.clientWidth;
  });
  expect(overflow).toBeLessThanOrEqual(1);
}
