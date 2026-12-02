import { expect, test } from '@playwright/test';
import { signup, signInAsStaff } from './fixtures.js';

async function customer(page, name) {
  await page.goto('./#/signup');
  await signup(page, name);
  await expect(page.getByRole('heading', { name: 'My orders', level: 1 })).toBeVisible();
}

function peerContext(browser, baseURL, use) {
  const { viewport, isMobile, hasTouch, userAgent, deviceScaleFactor } = use;
  return browser.newContext({ baseURL, viewport, isMobile, hasTouch, userAgent, deviceScaleFactor });
}

async function continueToCheckout(page) {
  await page.getByRole('button', { name: 'Continue to checkout', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Checkout', level: 1 })).toBeVisible();
  return page.getByRole('form', { name: 'Order checkout' });
}

async function receiptReference(page) {
  await expect(page.getByRole('region', { name: 'Receipt', exact: true })).toBeVisible();
  return page.getByRole('main').getByText(/^CB-[0-9A-F]{8}$/).textContent();
}

test('customized lunch flows through kitchen, handoff, notifications, and order help', async ({ page, browser, baseURL }, testInfo) => {
  const profile = `Counter Demo ${testInfo.project.name}`;
  const orderNote = `Pickup note for ${testInfo.project.name}.`;
  await customer(page, profile);
  await page.goto('./#/order/smash-burger/customize');
  const add = page.getByRole('button', { name: 'Add to cart', exact: true });
  await expect(add).toBeDisabled();
  await page.getByRole('radio', { name: 'House sauce', exact: true }).check();
  await page.getByRole('checkbox', { name: /Extra cheese/ }).check();
  await expect(add).toContainText('$11.90');
  await add.click();
  const cart = page.getByRole('region', { name: 'Your cart' });
  await expect(cart).toContainText('Extra cheese');
  await cart.getByRole('link', { name: /Edit options for Campus Smash Burger/ }).click();
  await expect(page.getByRole('radio', { name: 'House sauce', exact: true })).toBeChecked();
  await page.getByRole('radio', { name: 'No sauce', exact: true }).check();
  await page.getByRole('button', { name: 'Save options', exact: true }).click();
  await expect(cart).toContainText('No sauce');
  const checkout = await continueToCheckout(page);
  await checkout.getByLabel('Order note').fill(orderNote);
  await checkout.getByRole('button', { name: 'Place order', exact: true }).click();
  const reference = await receiptReference(page);
  const orderUrl = page.url();
  await expect(page.getByRole('region', { name: 'Receipt' })).toContainText(orderNote);

  const staffContext = await peerContext(browser, baseURL, testInfo.project.use);
  try {
    const staffPage = await staffContext.newPage();
    await signInAsStaff(staffPage);
    await staffPage.getByRole('navigation', { name: 'Staff navigation' }).getByRole('link', { name: 'Kitchen board' }).click();
    const ticket = staffPage.getByRole('article', { name: `Order ${reference}`, exact: true });
    await expect(ticket).toContainText('Extra cheese');
    await expect(ticket).toContainText(orderNote);
    await ticket.getByRole('button', { name: 'Mark as preparing' }).click();
    await ticket.getByRole('button', { name: 'Mark as ready' }).click();
    await expect(ticket).toHaveCount(0);

    await page.goto('./#/notifications');
    await expect(page.getByText('Your order is ready for pickup.', { exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Mark all as read' }).click();
    await expect(page.getByRole('status').filter({ hasText: '0 unread' })).toBeVisible();
    await page.goto(orderUrl);
    await page.getByRole('link', { name: 'Pickup pass', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Pickup pass', level: 1 })).toBeVisible();
    const pickupCode = await page.getByText('Pickup code', { exact: true }).locator('..').locator('strong').textContent();
    await page.getByRole('button', { name: 'Check in', exact: true }).click();
    await expect(page.getByText(/You’re checked in/)).toBeVisible();

    await staffPage.getByRole('navigation', { name: 'Staff navigation' }).getByRole('link', { name: 'Pickup desk' }).click();
    const pickup = staffPage.getByRole('article', { name: `Order ${reference}`, exact: true });
    await expect(pickup.getByText('Checked in', { exact: true })).toBeVisible();
    await pickup.getByLabel('Pickup code').fill(pickupCode);
    await pickup.getByRole('button', { name: 'Confirm pickup' }).click();
    await expect(pickup.getByRole('status')).toHaveText('Collected');

    await page.goto(orderUrl);
    await page.getByRole('link', { name: 'Get order help' }).click();
    const issue = page.getByRole('form', { name: 'Report an issue' });
    await expect(issue.getByRole('combobox', { name: 'Order', exact: true }).locator('option:checked')).toHaveText(reference);
    await issue.getByRole('combobox', { name: 'Issue type', exact: true }).selectOption('missing-item');
    await issue.getByLabel('What happened?').fill(`Missing item for ${profile}.`);
    await issue.getByRole('button', { name: 'Send to café' }).click();
    await expect(issue.getByRole('status')).toHaveText('Issue sent to the café.');

    await staffPage.getByRole('navigation', { name: 'Staff navigation' }).getByRole('link', { name: 'Overview' }).click();
    const staffIssue = staffPage.getByRole('region', { name: 'Customer issues' }).getByRole('article').filter({ hasText: `Missing item for ${profile}.` });
    await staffIssue.getByLabel('Reply to customer').fill('We reviewed your pickup.');
    await staffIssue.getByRole('button', { name: 'Resolve issue' }).click();
    await expect(staffIssue.getByText('Resolved', { exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Refresh issues' }).click();
    await expect(page.getByText('We reviewed your pickup.', { exact: true })).toBeVisible();
  } finally {
    await staffContext.close();
  }
});

test('builds a meal, redeems one swipe, and refunds it on early cancellation', async ({ page }, testInfo) => {
  await customer(page, `Meal Plan ${testInfo.project.name}`);
  await page.goto('./#/meal-builder');
  await page.getByRole('combobox', { name: 'Main', exact: true }).selectOption('chicken-wrap');
  await page.getByRole('combobox', { name: 'Side', exact: true }).selectOption('zaatar-fries');
  await page.getByRole('combobox', { name: 'Drink', exact: true }).selectOption('mint-lemonade');
  await expect(page.getByRole('region', { name: 'Your lunch' })).toContainText('$16.90');
  await page.getByRole('button', { name: 'Add meal to cart' }).click();
  const checkout = await continueToCheckout(page);
  const swipe = checkout.getByRole('radio', { name: 'Meal swipe', exact: true });
  await expect(swipe).toBeEnabled();
  await swipe.check();
  await checkout.getByRole('button', { name: 'Place order', exact: true }).click();
  await expect(page.getByRole('region', { name: 'Receipt', exact: true })).toContainText('1 meal swipe');
  const orderUrl = page.url();

  await page.goto('./#/meal-plan');
  await expect(page.getByText('4 swipes remaining', { exact: true })).toBeVisible();
  await page.goto(orderUrl);
  await page.getByRole('link', { name: 'Pickup pass', exact: true }).click();
  await page.getByRole('button', { name: 'Cancel order', exact: true }).click();
  await page.getByRole('button', { name: 'Confirm cancellation', exact: true }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Cancelled' })).toBeVisible();

  await page.goto('./#/meal-plan');
  await expect(page.getByText('5 swipes remaining', { exact: true })).toBeVisible();
  await expect(page.getByText(/\+1 refunded/i)).toBeVisible();
});

test('two students use a shared group cart and the host places one scheduled order', async ({ page, browser, baseURL }, testInfo) => {
  const groupName = `Study Lunch ${testInfo.project.name}`;
  await customer(page, `Group Host ${testInfo.project.name}`);
  await page.goto('./#/group-orders');
  await page.getByLabel('Group name').fill(groupName);
  await page.getByRole('button', { name: 'Create group' }).click();
  await expect(page.getByRole('heading', { name: groupName, level: 1 })).toBeVisible();
  const sharedUrl = page.url();
  await page.getByRole('button', { name: 'Add Harissa Chicken Wrap', exact: true }).click();
  const partnerContext = await peerContext(browser, baseURL, testInfo.project.use);
  try {
    const partner = await partnerContext.newPage();
    await partner.goto(sharedUrl);
    await expect(partner.getByRole('heading', { name: 'Sign in', level: 1 })).toBeVisible();
    await partner.getByRole('main').getByRole('link', { name: 'Create an account', exact: true }).click();
    await signup(partner, `Group Guest ${testInfo.project.name}`);
    await partner.getByRole('button', { name: 'Join this group' }).click();
    await partner.getByRole('button', { name: 'Add Mint Lemonade', exact: true }).click();
    await expect(partner.getByRole('button', { name: 'Place group order' })).toHaveCount(0);

    await page.getByRole('button', { name: 'Refresh group', exact: true }).click();
    await expect(page.getByRole('region', { name: 'Group total' })).toContainText('$13.00');
    const time = page.getByRole('combobox', { name: 'Pickup time', exact: true });
    const nextSlot = await time.locator('option[value]:not([value=""])').nth(4).getAttribute('value');
    await time.selectOption(nextSlot);
    await page.getByRole('button', { name: 'Place group order' }).click();
    const receipt = page.getByRole('region', { name: 'Receipt', exact: true });
    await expect(receipt).toContainText('Harissa Chicken Wrap');
    await expect(receipt).toContainText('Mint Lemonade');
    await expect(receipt.locator(`time[datetime="${nextSlot}"]`)).toBeVisible();
    await partner.getByRole('button', { name: 'Refresh group', exact: true }).click();
    await expect(partner.getByText('The host placed this group order.')).toBeVisible();
  } finally {
    await partnerContext.close();
  }
});

test('filters nutrition data, saves account preferences, and opens staff reporting and settings', async ({ page, browser, baseURL }, testInfo) => {
  await page.goto('./#/nutrition');
  await page.getByLabel('Dietary tags').selectOption('Plant-based');
  await page.getByRole('searchbox', { name: 'Search ingredients' }).fill('tahini');
  await expect(page.getByRole('heading', { level: 2, name: 'Crispy Falafel Bowl' })).toBeVisible();
  await expect(page.getByRole('heading', { level: 2, name: 'Mint Lemonade' })).toHaveCount(0);
  await customer(page, `Settings Customer ${testInfo.project.name}`);
  await page.goto('./#/account');
  await page.getByLabel('Display name').fill(`Updated ${testInfo.project.name}`);
  const notificationToggle = page.getByRole('checkbox', { name: 'In-app order notifications' });
  await notificationToggle.uncheck();
  await page.getByRole('button', { name: 'Save account', exact: true }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Account saved.' })).toBeVisible();
  await page.reload();
  await expect(page.getByLabel('Display name')).toHaveValue(`Updated ${testInfo.project.name}`);
  await expect(notificationToggle).not.toBeChecked();
  await page.goto('./#/admin/reports');
  await expect(page.getByRole('heading', { name: 'Access unavailable' })).toBeVisible();

  const staffContext = await peerContext(browser, baseURL, testInfo.project.use);
  try {
    const staffPage = await staffContext.newPage();
    await signInAsStaff(staffPage);
    const staffNav = staffPage.getByRole('navigation', { name: 'Staff navigation' });
    await staffNav.getByRole('link', { name: 'Pickup settings' }).click();
    await expect(staffPage.getByLabel('Orders per 15-minute slot')).toHaveValue('8');
    await staffPage.getByRole('button', { name: 'Save pickup settings' }).click();
    await expect(staffPage.getByText('Pickup settings saved.')).toBeVisible();
    await staffNav.getByRole('link', { name: 'Reports', exact: true }).click();
    await staffPage.getByLabel('Report period').selectOption('30');
    await expect(staffPage.getByRole('region', { name: 'Top dishes' })).toBeVisible();
  } finally {
    await staffContext.close();
  }
});
