import { randomUUID } from 'node:crypto';
import { expect, test } from '@playwright/test';
import { signup } from './fixtures.js';

const button = (page, name) => page.getByRole('button', { name, exact: true });
const note = (page) => page.getByLabel('Order note', { exact: true });
const password = 'Playwright draft customer only';

async function signIn(page, email, register = false) {
  if (register) await page.getByLabel('Name', { exact: true }).fill('Draft customer');
  await page.getByLabel('Email', { exact: true }).fill(email);
  await page.getByLabel('Password', { exact: true }).fill(password);
  await button(page, register ? 'Create an account' : 'Sign in').click();
}

async function registerCustomer(page) {
  const email = `draft-${randomUUID()}@campus-bites.example`;
  await page.goto('./#/signup');
  await signIn(page, email, true);
  await expect(page).toHaveURL(/#\/my-orders$/);
  return email;
}

async function signOut(page) {
  await button(page, 'Profile menu').click();
  await button(page, 'Sign out').click();
  await expect(button(page, 'Profile menu')).toBeHidden();
}

async function startCheckout(page, dish, message) {
  await page.goto('./#/order');
  await button(page, `Add ${dish}`).click();
  await page.getByRole('banner').getByRole('link', { name: 'Cart', exact: true }).click();
  await button(page, 'Continue to checkout').click();
  await expect(note(page)).toHaveValue('');
  await note(page).fill(message);
}

test('switching customers isolates unfinished carts and notes, including a second open tab', async ({ page, context }) => {
  const email = await registerCustomer(page);
  await startCheckout(page, 'Mint Lemonade', 'First customer only');
  const secondTab = await context.newPage();
  await secondTab.goto('./#/checkout');
  await expect(note(secondTab)).toHaveValue('First customer only');
  await signOut(page);
  await expect(secondTab.getByRole('main')).toContainText('Add a dish to get started.');
  await secondTab.close();

  await page.reload();
  await registerCustomer(page);
  await page.goto('./#/cart');
  await expect(page.getByRole('main')).toContainText('Add a dish to start your order.');
  await startCheckout(page, 'Harissa Chicken Wrap', 'Second customer only');
  await signOut(page);
  await page.goto('./#/login');
  await signIn(page, email);
  await expect(page).toHaveURL(/#\/my-orders$/);
  await page.goto('./#/checkout');
  await expect(note(page)).toHaveValue('First customer only');
  await expect(page.getByRole('main')).not.toContainText('Harissa Chicken Wrap');
});

test('a returning customer can keep either cart without merging pickup details', async ({ page }) => {
  const email = await registerCustomer(page);
  await startCheckout(page, 'Mint Lemonade', 'Saved note');
  for (const keepSaved of [true, false]) {
    await signOut(page);
    await startCheckout(page, 'Harissa Chicken Wrap', 'Guest note');
    await button(page, 'Sign in to order').click();
    await signIn(page, email);
    await expect(page.getByRole('heading', { name: 'Choose your cart' })).toBeVisible();
    await button(page, keepSaved ? 'Keep saved cart' : 'Use guest cart').click();
    await expect(page).toHaveURL(/#\/checkout$/);
    await page.reload();
    await expect(note(page)).toHaveValue(keepSaved ? 'Saved note' : 'Guest note');
    await expect(page.getByRole('main')).toContainText(keepSaved ? 'Mint Lemonade' : 'Harissa Chicken Wrap');
    await expect(page.getByRole('main')).not.toContainText(keepSaved ? 'Harissa Chicken Wrap' : 'Mint Lemonade');
  }
});

test('guest checkout survives signup in memory when local storage is blocked', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', {
      get() { throw new DOMException('Browser storage blocked by test', 'SecurityError'); },
    });
  });
  await startCheckout(page, 'Mint Lemonade', 'Guest note');
  await button(page, 'Sign in to order').click();
  await page.getByRole('main').getByRole('link', { name: 'Create an account' }).click();
  await signup(page, 'Guest customer');
  await expect(button(page, 'Place order')).toBeEnabled();
  await expect(note(page)).toHaveValue('Guest note');
  await signOut(page);
  await expect(page.getByRole('main')).toContainText('Add a dish to get started.');
});
