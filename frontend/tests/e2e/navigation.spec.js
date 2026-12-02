import { expect, test } from '@playwright/test';

test('navigates the five pages and recovers from an unknown route in the shared layout', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('./');

  const main = page.getByRole('main');
  const heading = main.getByRole('heading', { level: 1 });
  const navigation = page.getByRole('navigation', { name: 'Main navigation' });
  await expect(heading).toHaveText(/Campus\s*Bites\./);
  await expect(page).toHaveTitle('Campus Bites | Campus Café');
  await expectFirstPhotoToLoad(page);
  await expectPageToFit(page);

  await page.keyboard.press('Tab');
  await expect(page.getByRole('link', { name: 'Skip to content' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(main).toBeFocused();

  for (const [label, title] of [
    ['About', 'About Campus Bites'],
    ['Features', 'How ordering works'],
    ['Contact', 'Contact & pickup'],
  ]) {
    await navigation.getByRole('link', { name: label, exact: true }).click();
    await expect(heading).toHaveText(title);
    await expect(page).toHaveTitle(`${label} | Campus Bites`);
    await expect(main).toBeFocused();
    await expectPageToFit(page);
  }

  await page.getByRole('banner').getByRole('link', { name: 'Order now', exact: true }).click();
  await expect(heading).toHaveText('Order lunch');
  await expectFirstPhotoToLoad(page);
  await expectPageToFit(page);

  await page.goto('./#/unknown-page');
  await expect(heading).toHaveText('Page unavailable');
  await expect(page).toHaveTitle('Page Unavailable | Campus Bites');
  await expect(page.getByRole('contentinfo').getByRole('link', { name: 'See the menu' })).toBeVisible();
  await main.getByRole('link', { name: 'Back to home' }).click();
  await expect(heading).toHaveText(/Campus\s*Bites\./);
  await expect(navigation.getByRole('link', { name: 'Home' })).toHaveAttribute('aria-current', 'page');
  await expect(main).toBeFocused();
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
