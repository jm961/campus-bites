import { randomUUID } from 'node:crypto';
import { expect, test } from '@playwright/test';
import { apiOrigin, staff } from './fixtures.js';

const chickenWrap = 'Harissa Chicken Wrap';
const lemonade = 'Mint Lemonade';
const orderReference = /^CB-[0-9A-F]{8}$/;

function cartRegion(page) {
  return page.getByRole('region', { name: 'Your cart' });
}

function trackingRegion(page) {
  return page.getByRole('region', { name: 'Order tracking' });
}

async function signup(page, name) {
  await page.getByLabel('Name', { exact: true }).fill(name);
  await page.getByLabel('Email', { exact: true }).fill(`playwright-${randomUUID()}@campus-bites.example`);
  await page.getByLabel('Password', { exact: true }).fill('Playwright fixture customer only');
  await page.getByRole('button', { name: 'Create an account', exact: true }).click();
}

async function signInAsStaff(page) {
  await page.goto('./#/login');
  await page.getByLabel('Email', { exact: true }).fill(staff.email);
  await page.getByLabel('Password', { exact: true }).fill(staff.password);
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Staff', level: 1 })).toBeVisible();
}

async function openOrderHistory(page) {
  await page.getByRole('navigation', { name: 'Account navigation' })
    .getByRole('link', { name: 'My orders' }).click();
  await expect(page.getByRole('heading', { name: 'My orders', level: 1 })).toBeVisible();
}

test('registers, orders lunch, and sees staff pickup updates after refreshing', async ({ page, browser, baseURL }, testInfo) => {
  const customerName = `Order Customer ${testInfo.project.name}`;
  await page.goto('./#/order');
  await expect(page.getByRole('heading', { name: 'Order lunch', level: 1 })).toBeVisible();
  const cart = cartRegion(page);
  const loginForOrder = cart.getByRole('button', { name: 'Sign in to order' });

  await expect(loginForOrder).toBeDisabled();
  const addWrap = page.getByRole('button', { name: `Add ${chickenWrap}`, exact: true });
  await addWrap.click();
  await cart.getByRole('button', { name: `Increase quantity of ${chickenWrap}` }).click();
  const drinks = page.getByRole('button', { name: 'Drinks', exact: true });
  await drinks.click();
  await expect(drinks).toHaveAttribute('aria-pressed', 'true');
  await expect(addWrap).toHaveCount(0);
  await page.getByRole('button', { name: `Add ${lemonade}`, exact: true }).click();

  const total = cart.getByText('Total', { exact: true }).locator('..');
  await expect(total).toContainText('$22.50');
  await page.reload();
  await expect(total).toContainText('$22.50');
  await expect(cart.getByText(chickenWrap, { exact: true })).toBeVisible();
  await expect(cart.getByText(lemonade, { exact: true })).toBeVisible();

  await loginForOrder.click();
  await expect(page.getByRole('heading', { name: 'Sign in', level: 1 })).toBeVisible();
  await page.getByRole('link', { name: 'Create an account' }).click();
  await signup(page, customerName);
  await expect(page).toHaveURL(/#\/order$/);

  const [response] = await Promise.all([
    page.waitForResponse((entry) => entry.url() === `${apiOrigin}/api/orders` && entry.request().method() === 'POST'),
    cart.getByRole('button', { name: 'Place order' }).click(),
  ]);
  expect(response.status()).toBe(201);
  const { order } = await response.json();
  expect(order).toMatchObject({ status: 'received', totalCents: 2250, itemCount: 3 });
  const tracking = trackingRegion(page);
  await expect(tracking.getByText('Order received', { exact: true })).toBeVisible();
  await expect(tracking).toBeFocused();
  const receiptReference = await tracking.getByText(orderReference).textContent();
  await expect(cart.getByText(chickenWrap, { exact: true })).toHaveCount(0);

  await openOrderHistory(page);
  await page.reload();
  await expect(tracking.getByText(receiptReference, { exact: true })).toBeVisible();
  await expect(tracking.getByText('Order received', { exact: true })).toBeVisible();
  await tracking.getByText('Order details', { exact: true }).click();
  await expect(tracking.getByText(`2× ${chickenWrap}`, { exact: true })).toBeVisible();
  await expect(tracking.getByText(`1× ${lemonade}`, { exact: true })).toBeVisible();
  await expect(tracking.getByText('Order total', { exact: true }).locator('..')).toContainText('$22.50');

  const { viewport, userAgent, isMobile, hasTouch, deviceScaleFactor } = testInfo.project.use;
  const staffContext = await browser.newContext({ baseURL, viewport, userAgent, isMobile, hasTouch, deviceScaleFactor });
  try {
    const staffPage = await staffContext.newPage();
    await signInAsStaff(staffPage);
    const queue = staffPage.getByRole('region', { name: 'Pickup orders' });
    const row = queue.getByRole('article', { name: `Order ${receiptReference}`, exact: true });
    await expect(row).toContainText(customerName);
    await expect(row.getByRole('status')).toHaveText('Received');
    await row.getByRole('button', { name: 'Mark as preparing' }).click();
    await expect(row.getByRole('status')).toHaveText('Preparing');
    const refresh = tracking.getByRole('button', { name: 'Refresh status' });
    await refresh.click();
    await expect(tracking.getByText('Preparing your order', { exact: true })).toBeVisible();

    await row.getByRole('button', { name: 'Mark as ready' }).click();
    await expect(row.getByRole('status')).toHaveText('Ready');
    await refresh.click();
    await expect(tracking.getByText('Ready for pickup', { exact: true })).toBeVisible();
  } finally {
    await staffContext.close();
  }
});

test('places an order with blocked cart storage and finds the saved receipt after reload', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', {
      configurable: true,
      get() {
        throw new DOMException('Browser storage blocked by test', 'SecurityError');
      },
    });
  });
  await page.goto('./#/signup');
  await signup(page, 'Blocked Storage Customer');
  await expect(page.getByRole('heading', { name: 'My orders', level: 1 })).toBeVisible();
  await page.getByRole('banner').getByRole('link', { name: 'Order now', exact: true }).click();

  const cart = cartRegion(page);
  await page.getByRole('button', { name: `Add ${lemonade}`, exact: true }).click();
  await expect(cart.getByRole('status').filter({ hasText: 'Browser storage is unavailable' })).toBeVisible();
  await cart.getByRole('button', { name: 'Place order' }).click();

  const tracking = trackingRegion(page);
  const receiptReference = await tracking.getByText(orderReference).textContent();
  await openOrderHistory(page);
  await page.reload();
  await expect(tracking.getByText(receiptReference, { exact: true })).toBeVisible();
  await tracking.getByText('Order details', { exact: true }).click();
  await expect(tracking.getByText(`1× ${lemonade}`, { exact: true })).toBeVisible();
  await expect(tracking.getByText('Order total', { exact: true }).locator('..')).toContainText('$3.50');
});

test('staff can create, edit, and delete a dish in the public catalog', async ({ page, context }, testInfo) => {
  const suffix = `${testInfo.project.name}-${randomUUID().slice(0, 8)}`;
  const slug = `playwright-bowl-${suffix}`;
  const name = `Playwright Bowl ${suffix}`;
  const updatedName = `Playwright Updated Bowl ${suffix}`;
  await signInAsStaff(page);

  const menu = page.getByRole('region', { name: 'Menu management' });
  await menu.getByRole('button', { name: 'Add menu item' }).click();
  const add = menu.getByRole('form', { name: 'New menu item' });
  await add.getByLabel('Name', { exact: true }).fill(name);
  await add.getByLabel('Slug', { exact: true }).fill(slug);
  await add.getByLabel('Description', { exact: true }).fill('A temporary dish for browser verification.');
  await add.getByLabel('Price (USD)', { exact: true }).fill('5.25');
  await add.getByRole('button', { name: 'Create menu item' }).click();
  await expect(menu.getByRole('status')).toHaveText(`${name} added.`);

  const catalog = await context.newPage();
  await catalog.goto('./#/order');
  const addedItem = catalog.getByRole('listitem').filter({ has: catalog.getByRole('heading', { name, exact: true }) });
  await expect(addedItem).toContainText('$5.25');

  await menu.getByRole('button', { name: `Edit ${name}`, exact: true }).click();
  const edit = menu.getByRole('form', { name: 'Edit menu item' });
  await edit.getByLabel('Name', { exact: true }).fill(updatedName);
  await edit.getByLabel('Price (USD)', { exact: true }).fill('6.50');
  await edit.getByRole('button', { name: 'Save changes' }).click();
  await expect(menu.getByRole('status')).toHaveText(`${updatedName} saved.`);
  await catalog.reload();
  const editedItem = catalog.getByRole('listitem').filter({ has: catalog.getByRole('heading', { name: updatedName, exact: true }) });
  await expect(editedItem).toContainText('$6.50');

  await menu.getByRole('button', { name: `Delete ${updatedName}`, exact: true }).click();
  await menu.getByRole('button', { name: `Confirm delete ${updatedName}`, exact: true }).click();
  await expect(menu.getByRole('status')).toHaveText(`${updatedName} deleted.`);
  await catalog.reload();
  await expect(catalog.getByRole('button', { name: `Add ${lemonade}`, exact: true })).toBeVisible();
  await expect(editedItem).toHaveCount(0);
});
