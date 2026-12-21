import { randomUUID } from 'node:crypto';
import { expect, test } from '@playwright/test';
import { apiOrigin, openMobileMenu, signup, signInAsStaff } from './fixtures.js';

const chickenWrap = 'Harissa Chicken Wrap';
const lemonade = 'Mint Lemonade';
const orderReference = /^CB-[0-9A-F]{8}$/;

function cartRegion(page) {
  return page.getByRole('region', { name: 'Your cart' });
}

function trackingRegion(page) {
  return page.getByRole('region', { name: 'Order tracking' });
}

function receiptRegion(page) {
  return page.getByRole('region', { name: 'Receipt', exact: true });
}

async function openCart(page) {
  await page.getByRole('banner').getByRole('link', { name: 'Cart', exact: true }).click();
  await expect(page).toHaveURL(/#\/cart$/);
}

async function openOrderHistory(page) {
  await page.getByRole('button', { name: 'Profile menu' }).click();
  await page.getByRole('navigation', { name: 'Account navigation' })
    .getByRole('link', { name: 'My orders', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'My orders', level: 1 })).toBeVisible();
}

async function choosePickupSlot(page) {
  await page.getByRole('radio', { name: 'Schedule pickup', exact: true }).check();
  const date = page.getByRole('combobox', { name: 'Pickup date', exact: true });
  const time = page.getByRole('combobox', { name: 'Pickup time', exact: true });
  const nextDate = await date.locator('option[value]:not([value=""])').nth(1).getAttribute('value');
  await date.selectOption(nextDate);
  const pickupAt = await time.locator('option[value]:not([value=""])').first().getAttribute('value');
  await time.selectOption(pickupAt);
  return pickupAt;
}

test('schedules pickup, preserves the slot through registration, and sees staff updates', async ({ page, browser, baseURL }, testInfo) => {
  const customerName = `Order Customer ${testInfo.project.name}`;
  await page.goto('./#/order');
  await expect(page.getByRole('heading', { name: 'Order lunch', level: 1 })).toBeVisible();
  const cart = cartRegion(page);
  const orderCheckout = page.getByRole('form', { name: 'Order checkout' });
  const loginForOrder = orderCheckout.getByRole('button', { name: 'Sign in to order' });
  const headerCart = page.getByRole('banner').getByRole('link', { name: 'Cart', exact: true });

  await expect(cart).toHaveCount(0);
  const addWrap = page.getByRole('button', { name: `Add ${chickenWrap}`, exact: true });
  await addWrap.click();
  const drinks = page.getByRole('button', { name: 'Drinks', exact: true });
  await drinks.click();
  await expect(drinks).toHaveAttribute('aria-pressed', 'true');
  await expect(addWrap).toHaveCount(0);
  await page.getByRole('button', { name: `Add ${lemonade}`, exact: true }).click();
  await expect(headerCart).toHaveAccessibleDescription('2 items in cart');
  await openCart(page);
  await cart.getByRole('button', { name: `Increase quantity of ${chickenWrap}` }).click();

  const total = cart.getByText('Total', { exact: true }).locator('..');
  await expect(total).toContainText('$22.50');
  await page.reload();
  await expect(total).toContainText('$22.50');
  await expect(cart.getByText(chickenWrap, { exact: true })).toBeVisible();
  await expect(cart.getByText(lemonade, { exact: true })).toBeVisible();
  await cart.getByRole('button', { name: 'Continue to checkout', exact: true }).click();
  const pickupAt = await choosePickupSlot(page);

  await loginForOrder.click();
  await expect(page.getByRole('heading', { name: 'Sign in', level: 1 })).toBeVisible();
  await page.getByRole('main').getByRole('link', { name: 'Create an account', exact: true }).click();
  await signup(page, customerName);
  await expect(page).toHaveURL(/#\/checkout$/);
  await expect(page.getByRole('combobox', { name: 'Pickup time', exact: true })).toHaveValue(pickupAt);
  const footerAccount = page.getByRole('contentinfo').getByRole('navigation', { name: 'Footer account' });
  await expect(footerAccount.getByRole('link', { name: 'My orders', exact: true })).toHaveAttribute('href', '#/my-orders');

  const [response] = await Promise.all([
    page.waitForResponse((entry) => entry.url() === `${apiOrigin}/api/orders` && entry.request().method() === 'POST'),
    orderCheckout.getByRole('button', { name: 'Place order' }).click(),
  ]);
  expect(response.status()).toBe(201);
  expect(response.request().postDataJSON().pickupAt).toBe(pickupAt);
  const { order } = await response.json();
  expect(order).toMatchObject({ status: 'received', totalCents: 2250, itemCount: 3, pickupAt });
  const tracking = trackingRegion(page);
  const receipt = receiptRegion(page);
  await expect(page).toHaveURL(new RegExp(`#/my-orders/${order.id}$`));
  await expect(tracking.getByText('Order received', { exact: true })).toBeVisible();
  await expect(page.locator(`main time[datetime="${pickupAt}"]`).first()).toBeVisible();
  await expect(page.getByRole('main')).toBeFocused();
  const receiptReference = await page.getByRole('main').getByText(orderReference).textContent();
  await expect(headerCart).toHaveAccessibleDescription('0 items in cart');

  await openOrderHistory(page);
  await page.reload();
  await page.getByRole('link', { name: `View order ${receiptReference}`, exact: true }).click();
  await expect(tracking.getByText('Order received', { exact: true })).toBeVisible();
  await expect(receipt.getByText(`2× ${chickenWrap}`, { exact: true })).toBeVisible();
  await expect(receipt.getByText(`1× ${lemonade}`, { exact: true })).toBeVisible();
  await expect(receipt.getByText('Order total', { exact: true }).locator('..')).toContainText('$22.50');

  const { viewport, userAgent, isMobile, hasTouch, deviceScaleFactor } = testInfo.project.use;
  const staffContext = await browser.newContext({ baseURL, viewport, userAgent, isMobile, hasTouch, deviceScaleFactor });
  try {
    const staffPage = await staffContext.newPage();
    await signInAsStaff(staffPage);
    const queue = staffPage.getByRole('region', { name: 'Pickup orders' });
    const row = queue.getByRole('article', { name: `Order ${receiptReference}`, exact: true });
    await expect(row).toContainText(customerName);
    await expect(row.locator(`time[datetime="${pickupAt}"]`)).toBeVisible();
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

  await receipt.getByRole('button', { name: 'Add to cart again' }).click();
  await expect(page).toHaveURL(/#\/cart$/);
  await expect(headerCart).toHaveAccessibleDescription('3 items in cart');
  await expect(total).toContainText('$22.50');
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
  await openMobileMenu(page);
  await page.getByRole('link', { name: 'Order now', exact: true }).click();

  const cart = cartRegion(page);
  await page.getByRole('button', { name: `Add ${lemonade}`, exact: true }).click();
  await openCart(page);
  await expect(cart.getByRole('status').filter({ hasText: 'Browser storage is unavailable' })).toBeVisible();
  await cart.getByRole('button', { name: 'Continue to checkout', exact: true }).click();
  await page.getByRole('form', { name: 'Order checkout' }).getByRole('button', { name: 'Place order' }).click();

  const receiptReference = await page.getByRole('main').getByText(orderReference).textContent();
  await openOrderHistory(page);
  await page.reload();
  await page.getByRole('link', { name: `View order ${receiptReference}`, exact: true }).click();
  await expect(receiptRegion(page).getByText(`1× ${lemonade}`, { exact: true })).toBeVisible();
  await expect(receiptRegion(page).getByText('Order total', { exact: true }).locator('..')).toContainText('$3.50');
});

test('saves favorites across reload and can add a saved dish to the cart', async ({ page }) => {
  await page.goto('./#/order');
  const favorite = page.getByRole('button', { name: `Favorite ${chickenWrap}` });
  await favorite.click();
  await expect(favorite).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('navigation', { name: 'Footer navigation' }).getByRole('link', { name: 'Favorites', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Favorites', exact: true })).toBeVisible();
  await page.reload();
  await expect(favorite).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('button', { name: `Add ${chickenWrap}`, exact: true }).click();
  await page.getByRole('main').getByRole('link', { name: 'View cart', exact: true }).click();
  await expect(cartRegion(page).getByText(chickenWrap, { exact: true })).toBeVisible();
  await page.goBack();
  await favorite.click();
  await expect(page.getByRole('heading', { name: 'No favorites yet' })).toBeVisible();
});

test('sorts and searches the menu, opens dish details, and preserves filters on return', async ({ page }) => {
  await page.goto('./#/order');
  const menu = page.getByRole('region', { name: 'Menu', exact: true });
  const search = menu.getByRole('searchbox', { name: 'Search menu' });
  const sorting = menu.getByRole('combobox', { name: 'Sort dishes' });
  const prices = menu.getByRole('listitem').getByText(/^\$[\d,]+\.\d{2}$/);
  await expect(menu.getByRole('link', { name: chickenWrap, exact: true })).toBeVisible();
  const originalPrices = await prices.allTextContents();
  expect(new Set(originalPrices).size).toBeGreaterThan(1);
  const amount = (price) => Number(price.replace(/[$,]/g, ''));
  await sorting.selectOption({ label: 'Price: high to low' });
  await expect(prices).toHaveText(originalPrices.toSorted((a, b) => amount(b) - amount(a)));

  await search.pressSequentially('harissa chicken');
  await expect(search).toHaveValue('harissa chicken');
  await expect(menu.getByRole('heading', { level: 3 })).toHaveCount(1);
  await menu.getByRole('link', { name: chickenWrap, exact: true }).click();
  await expect(page.getByRole('heading', { level: 1, name: chickenWrap, exact: true })).toBeVisible();
  await expect(page).toHaveURL(/#\/order\/chicken-wrap$/);
  await page.getByRole('button', { name: 'Increase quantity', exact: true }).click();
  await page.getByRole('button', { name: 'Add to cart', exact: true }).click();
  await expect(page.getByRole('banner').getByRole('link', { name: 'Cart', exact: true })).toHaveAccessibleDescription('2 items in cart');

  await page.getByRole('link', { name: 'Back to menu' }).click();
  await expect(search).toHaveValue('harissa chicken');
  await expect(sorting).toHaveValue('priceHigh');
  await page.reload();
  await expect(search).toHaveValue('harissa chicken');
  await search.fill('xyz nonmatching dish');
  await expect(menu.getByRole('status')).toHaveText('No dishes match these filters.');
  await menu.getByRole('button', { name: 'Clear filters' }).click();
  await expect(search).toHaveValue('');
});

test('staff can create, edit, mark sold out, restore, and delete a dish', async ({ page, context }, testInfo) => {
  const suffix = `${testInfo.project.name}-${randomUUID().slice(0, 8)}`;
  const slug = `playwright-bowl-${suffix}`;
  const name = `Playwright Bowl ${suffix}`;
  const updatedName = `Playwright Updated Bowl ${suffix}`;
  await signInAsStaff(page);
  await page.getByRole('button', { name: 'Profile menu' }).click();
  const account = page.getByRole('navigation', { name: 'Account navigation' });
  await expect(account.getByRole('link')).toHaveCount(1);
  await expect(account.getByRole('link', { name: 'Staff' })).toHaveAttribute('href', '#/admin');
  await expect(account.getByRole('button', { name: 'Sign out' })).toBeVisible();
  await page.keyboard.press('Escape');

  const menu = page.getByRole('region', { name: 'Menu management' });
  await menu.getByRole('button', { name: 'Add menu item' }).click();
  const add = menu.getByRole('form', { name: 'New menu item' });
  await add.getByLabel('Name', { exact: true }).fill(name);
  await add.getByLabel('Slug', { exact: true }).fill(slug);
  await add.getByLabel('Description', { exact: true }).fill('A temporary dish for browser verification.');
  await add.getByLabel('Price (USD)', { exact: true }).fill('5.25');
  const photos = page.getByRole('group', { name: 'Photo', exact: true });
  const searchPhotos = photos.getByRole('searchbox', { name: 'Search photos' });
  const preview = photos.getByRole('figure', { name: 'Selected photo' }).locator('img');
  const falafel = photos.getByRole('radio', { name: /falafel bowl/i });
  const burger = photos.getByRole('radio', { name: /smash burger/i });
  await expect(photos.getByRole('radio', { name: 'No photo' })).toBeChecked();
  await searchPhotos.fill('falafel');
  await expect(burger).toHaveCount(0);
  await falafel.check();
  await expect(preview).toHaveAttribute('src', /\/falafel-bowl\.webp$/);
  await searchPhotos.fill('burger');
  await expect(falafel).toHaveCount(0);
  await expect(preview).toBeVisible();
  await add.getByRole('button', { name: 'Create menu item' }).click();
  await expect(menu.getByRole('status').filter({ hasText: `${name} added.` })).toBeVisible();
  await menu.getByRole('searchbox', { name: 'Search menu items' }).fill(suffix);
  await expect(menu.getByRole('heading', { level: 3 })).toHaveText([name]);
  await expect(menu.getByRole('listitem').locator('img')).toHaveAttribute('src', /\/falafel-bowl\.webp$/);

  const catalog = await context.newPage();
  await catalog.goto('./#/order');
  const addedItem = catalog.getByRole('listitem').filter({ has: catalog.getByRole('heading', { name, exact: true }) });
  await expect(addedItem).toContainText('$5.25');
  await expect(addedItem.locator('img')).toHaveAttribute('src', /\/falafel-bowl\.webp$/);

  await menu.getByRole('button', { name: `Edit ${name}`, exact: true }).click();
  const edit = page.getByRole('form', { name: 'Edit menu item' });
  await expect(falafel).toBeChecked();
  await searchPhotos.fill('burger');
  await burger.check();
  await expect(preview).toHaveAttribute('src', /\/smash-burger\.webp$/);
  await edit.getByLabel('Name', { exact: true }).fill(updatedName);
  await edit.getByLabel('Price (USD)', { exact: true }).fill('6.50');
  await edit.getByRole('button', { name: 'Save changes' }).click();
  await expect(menu.getByRole('status').filter({ hasText: `${updatedName} saved.` })).toBeVisible();
  await catalog.reload();
  const editedItem = catalog.getByRole('listitem').filter({ has: catalog.getByRole('heading', { name: updatedName, exact: true }) });
  await expect(editedItem).toContainText('$6.50');
  await expect(editedItem.locator('img')).toHaveAttribute('src', /\/smash-burger\.webp$/);

  await editedItem.getByRole('button', { name: `Add ${updatedName}`, exact: true }).click();
  await menu.getByRole('button', { name: `Mark ${updatedName} sold out`, exact: true }).click();
  await expect(menu.getByRole('button', { name: `Restore ${updatedName}`, exact: true })).toBeVisible();
  await catalog.reload();
  await expect(editedItem.getByRole('button', { name: `Add ${updatedName}`, exact: true })).toBeDisabled();
  await expect(editedItem.getByText('Sold out', { exact: true })).toBeVisible();
  const availableOnly = catalog.getByRole('checkbox', { name: 'Available only', exact: true });
  await availableOnly.click();
  await expect(availableOnly).toBeChecked();
  await expect(editedItem).toHaveCount(0);
  await openCart(catalog);
  await cartRegion(catalog).getByRole('button', { name: `Remove ${updatedName}`, exact: true }).click();
  await expect(cartRegion(catalog).getByRole('button', { name: `Remove ${updatedName}`, exact: true })).toHaveCount(0);

  await menu.getByRole('button', { name: `Restore ${updatedName}`, exact: true }).click();
  await expect(menu.getByRole('button', { name: `Mark ${updatedName} sold out`, exact: true })).toBeVisible();
  await catalog.goto('./#/order');
  await expect(editedItem.getByRole('button', { name: `Add ${updatedName}`, exact: true })).toBeEnabled();

  await menu.getByRole('button', { name: `Delete ${updatedName}`, exact: true }).click();
  await menu.getByRole('button', { name: `Confirm delete ${updatedName}`, exact: true }).click();
  await expect(menu.getByRole('status').filter({ hasText: `${updatedName} deleted.` })).toBeVisible();
  await catalog.reload();
  await expect(catalog.getByRole('button', { name: `Add ${lemonade}`, exact: true })).toBeVisible();
  await expect(editedItem).toHaveCount(0);
});
