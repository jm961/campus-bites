import { expect, test } from '@playwright/test';

test('places a pickup order and keeps its progress after a refresh', async ({ page }) => {
  await page.clock.install();
  await page.goto('./#/order');

  await expect(page.getByRole('heading', { name: 'Order lunch', level: 1 })).toBeVisible();
  const cart = page.getByRole('region', { name: 'Your cart' });
  const placeOrder = cart.getByRole('button', { name: 'Place demo order' });
  const chickenWrap = 'Harissa Chicken Wrap';

  await expect(placeOrder).toBeDisabled();
  await page.getByRole('button', { name: `Add ${chickenWrap}`, exact: true }).click();
  await cart.getByRole('button', { name: `Increase quantity of ${chickenWrap}` }).click();
  await page.getByRole('button', { name: 'Drinks', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Drinks', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByRole('button', { name: `Add ${chickenWrap}`, exact: true })).toHaveCount(0);
  await page.getByRole('button', { name: 'Add Mint Lemonade', exact: true }).click();

  const total = cart.getByText('Total', { exact: true }).locator('..');
  await expect(total).toContainText('$22.50');
  await page.reload();
  await expect(total).toContainText('$22.50');
  await expect(cart.getByText(chickenWrap, { exact: true })).toBeVisible();
  await expect(cart.getByText('Mint Lemonade', { exact: true })).toBeVisible();

  await placeOrder.click();
  const tracking = page.getByRole('region', { name: 'Order tracking' });
  await expect(tracking.getByText('Order received', { exact: true })).toBeVisible();
  await expect(tracking).toBeFocused();
  const orderId = await tracking.getByText(/^CB-[A-Z0-9]+$/).textContent();
  await expect(cart.getByText(chickenWrap, { exact: true })).toHaveCount(0);

  await page.clock.fastForward(21_000);
  await expect(tracking.getByText('Preparing your order', { exact: true })).toBeVisible();
  await page.reload();
  await expect(tracking.getByText('Preparing your order', { exact: true })).toBeVisible();
  await expect(tracking.getByText(orderId, { exact: true })).toBeVisible();
  await tracking.getByText('Order details', { exact: true }).click();
  await expect(tracking.getByText(`2× ${chickenWrap}`, { exact: true })).toBeVisible();
  await expect(tracking.getByText('Order total', { exact: true }).locator('..')).toContainText('$22.50');

  await page.clock.fastForward(30_000);
  await expect(tracking.getByText('Ready for pickup', { exact: true })).toBeVisible();
});

test('continues ordering when browser storage is blocked', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', {
      configurable: true,
      get() {
        throw new DOMException('Browser storage blocked by test', 'SecurityError');
      },
    });
  });
  await page.goto('./#/order');

  const cart = page.getByRole('region', { name: 'Your cart' });
  const placeOrder = cart.getByRole('button', { name: 'Place demo order' });
  await page.getByRole('button', { name: 'Add Mint Lemonade', exact: true }).click();
  await expect(cart.getByRole('status').filter({ hasText: 'Browser storage is unavailable' })).toBeVisible();
  await expect(cart.getByText('Mint Lemonade', { exact: true })).toBeVisible();

  await placeOrder.click();
  const tracking = page.getByRole('region', { name: 'Order tracking' });
  await tracking.getByText('Order details', { exact: true }).click();
  await expect(tracking.getByText('1× Mint Lemonade', { exact: true })).toBeVisible();
  await expect(tracking.getByText('Order total', { exact: true }).locator('..')).toContainText('$3.50');

  await page.reload();
  await expect(placeOrder).toBeDisabled();
  await expect(tracking).toHaveCount(0);
});
