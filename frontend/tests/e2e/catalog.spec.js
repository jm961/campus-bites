import { expect, test } from '@playwright/test';
import { apiOrigin, expectPhotoToLoad, signup } from './fixtures.js';

const brownie = 'Double Chocolate Brownie';

test('each library photo loads on its dish and all four filters show the right items', async ({ page }) => {
  // Use the page's snapshot so temporary staff dishes in parallel tests cannot change the expected list.
  const response = page.waitForResponse(`${apiOrigin}/api/menu`);
  await page.goto('./#/order');
  const { items, photos } = await (await response).json();
  const menu = page.getByRole('region', { name: 'Menu', exact: true });
  expect(new Set(photos.map(({ key }) => key)).size).toBe(17);
  for (const { key, label } of photos) {
    const card = menu.getByRole('listitem').filter({ has: page.getByRole('heading', { name: label, exact: true }) });
    await expectPhotoToLoad(card.locator(`img[src$="/${key}.webp"]`));
  }

  for (const category of ['Mains', 'Sides', 'Drinks', 'Desserts']) {
    const filter = menu.getByRole('button', { name: category, exact: true });
    await filter.click();
    await expect(filter).toHaveAttribute('aria-pressed', 'true');
    const names = items.filter((item) => item.category === category).map((item) => item.name);
    await expect(menu.getByRole('heading', { level: 3 })).toHaveText(names);
  }

  await menu.getByRole('button', { name: 'Mains', exact: true }).click();
  const shawarma = menu.getByRole('listitem').filter({ hasText: 'Beef Shawarma Wrap' });
  for (const width of [320, 390, 620, 960]) {
    await page.setViewportSize({ width, height: 844 });
    const actions = await Promise.all(['Favorite', 'Customize', 'Add'].map((action) =>
      shawarma.getByLabel(`${action} Beef Shawarma Wrap`, { exact: true }).boundingBox()
    ));
    expect(new Set(actions.map((box) => Math.round(box.y))).size).toBe(1);
    expect(actions[2].x + actions[2].width).toBeLessThanOrEqual(width);
  }
});

test('a failed photo leaves the dish orderable and recovers when revisiting the menu', async ({ page }) => {
  const url = '**/images/chocolate-brownie.webp';
  await page.route(url, (route) => route.abort());
  await page.goto('./#/order?category=Desserts');
  const card = page.getByRole('listitem').filter({ has: page.getByRole('heading', { name: brownie }) });
  await expect(card).toBeVisible();
  await card.scrollIntoViewIfNeeded();
  await expect(card.locator('[data-photo-fallback]')).toBeVisible();
  await card.getByRole('button', { name: `Add ${brownie}`, exact: true }).click();
  await expect(page.getByRole('banner').getByRole('link', { name: 'Cart', exact: true }))
    .toHaveAccessibleDescription('1 item in cart');
  await page.unroute(url);
  await page.reload();
  await expectPhotoToLoad(card.locator('img[src$="/chocolate-brownie.webp"]'));
  await expect(card.locator('[data-photo-fallback]')).toHaveCount(0);
});

test('a customer browses desserts from Home and buys a brownie without spending a swipe', async ({ page }) => {
  await page.goto('./#/signup');
  await signup(page, 'Dessert Customer');
  await expect(page.getByRole('heading', { name: 'My orders', level: 1 })).toBeVisible();
  await page.getByRole('banner').getByRole('link', { name: 'Campus Bites home' }).click();
  await page.getByRole('main').getByRole('link', { name: /Desserts/ }).click();
  await expect(page).toHaveURL(/#\/order\?category=Desserts$/);
  await expect(page.getByRole('button', { name: 'Desserts', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByRole('heading', { name: brownie })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Campus Smash Burger' })).toHaveCount(0);
  await page.getByRole('button', { name: `Add ${brownie}`, exact: true }).click();
  await page.getByRole('banner').getByRole('link', { name: 'Cart', exact: true }).click();
  const cart = page.getByRole('region', { name: 'Your cart' });
  await expectPhotoToLoad(cart.locator('img[src$="/chocolate-brownie.webp"]'));
  await cart.getByRole('button', { name: 'Continue to checkout' }).click();
  const summary = page.getByRole('region', { name: 'Order summary' });
  await expectPhotoToLoad(summary.locator('img[src$="/chocolate-brownie.webp"]'));
  const checkout = page.getByRole('form', { name: 'Order checkout' });
  await expect(checkout.getByRole('radio', { name: 'Meal swipe' })).toBeDisabled();
  await expect(checkout.getByRole('radio', { name: 'Demo payment' })).toBeChecked();
  await checkout.getByRole('button', { name: 'Place order' }).click();
  const receipt = page.getByRole('region', { name: 'Receipt', exact: true });
  await expect(receipt.getByText(`1× ${brownie}`, { exact: true })).toBeVisible();
  await expect(receipt.getByText('Order total', { exact: true }).locator('..')).toContainText('$3.90');
  await expect(receipt.getByText('Demo payment', { exact: true })).toBeVisible();
  await page.goto('./#/meal-plan');
  await expect(page.getByText('5 swipes remaining', { exact: true })).toBeVisible();
  const eligible = page.getByRole('region', { name: 'Eligible combo' });
  await expect(eligible.getByRole('heading', { level: 3 })).toHaveText(['Mains', 'Sides', 'Drinks']);
  await expect(eligible.getByText(brownie)).toHaveCount(0);
});
