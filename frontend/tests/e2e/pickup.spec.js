import { expect, test } from '@playwright/test';
import { signup, signInAsStaff } from './fixtures.js';

async function customer(page) {
  await page.goto('./#/signup');
  await signup(page, 'Pickup Student');
  await expect(page.getByRole('heading', { name: 'My orders', level: 1 })).toBeVisible();
}

async function openCheckout(page) {
  await customer(page);
  await page.goto('./#/order');
  await page.getByRole('button', { name: 'Add Mint Lemonade', exact: true }).click();
  await page.getByRole('banner').getByRole('link', { name: 'Cart', exact: true }).click();
  await page.getByRole('button', { name: 'Continue to checkout' }).click();
  return page.getByRole('form', { name: 'Order checkout' });
}

// Changing global pickup settings would also pause orders in other Playwright workers.
// The API suite exercises actual staff changes, capacity, closures and cancellation.
async function overrideSchedule(page, changes) {
  await page.route('**/api/pickup-slots', async (route) => {
    const response = await route.fetch();
    await route.fulfill({ response, json: { ...await response.json(), ...changes } });
  });
}

test('checkout blocks paused, full and failed pickup, then recovers without losing the order', async ({ page }) => {
  const changes = { isPaused: true, slots: [] };
  await overrideSchedule(page, changes);
  const form = await openCheckout(page);
  const refresh = form.getByRole('button', { name: 'Refresh pickup times' });
  const submit = form.getByRole('button', { name: 'Place order' });
  const asap = form.getByRole('radio', { name: 'As soon as possible' });
  const scheduled = form.getByRole('radio', { name: 'Schedule pickup' });
  await expect(form).toContainText('New orders are paused.');
  await expect(submit).toBeDisabled();
  await expect(asap).toBeDisabled();
  await expect(scheduled).toBeDisabled();
  await form.getByLabel('Order note').fill('Light ice');

  changes.isPaused = false;
  changes.fullyBooked = true;
  await refresh.click();
  await expect(form).toContainText('All pickup times are booked.');
  await expect(submit).toBeDisabled();
  await expect(asap).toBeDisabled();
  await page.route('**/api/pickup-slots', (route) => route.abort(), { times: 1 });
  await refresh.click();
  await expect(form.getByRole('alert')).toContainText('could not reach the server');
  await expect(submit).toBeDisabled();
  await page.unroute('**/api/pickup-slots');
  await refresh.click();
  await expect(form).toContainText('Estimated pickup');
  await expect(form.getByLabel('Order note')).toHaveValue('Light ice');
  await expect(submit).toBeEnabled();
  await scheduled.check();
  await expect(submit).toBeDisabled();
  await asap.check();
  await expect(submit).toBeEnabled();
});

test('Contact shows the saved schedule and a group host cannot submit while paused', async ({ page }) => {
  await overrideSchedule(page, {
    isPaused: true, slots: [], leadMinutes: 45, closedDates: ['2099-12-24'],
    weeklyHours: [{ day: 2, opensAt: '11:00', closesAt: '11:30' }],
  });
  await page.goto('./#/contact');
  const main = page.getByRole('main');
  await expect(main.getByText('Tuesday', { exact: true }).locator('..')).toContainText('11:00 AM – 11:30 AM');
  await expect(main.getByText('Monday', { exact: true }).locator('..')).toContainText('Closed');
  await expect(main.locator('time[datetime="2099-12-24"]')).toHaveText('Dec 24, 2099');
  await expect(main).toContainText('Allow at least 45 minutes before pickup.');
  await expect(main).toContainText('New orders are paused.');

  await customer(page);
  await page.goto('./#/group-orders');
  await page.getByLabel('Group name').fill('Afternoon break');
  await page.getByRole('button', { name: 'Create group' }).click();
  await page.getByRole('button', { name: 'Add Mint Lemonade', exact: true }).click();
  await expect(main).toContainText('New orders are paused.');
  const time = main.getByRole('combobox', { name: 'Pickup time' });
  const submit = main.getByRole('button', { name: 'Place group order' });
  await expect(time).toBeDisabled();
  await expect(submit).toBeDisabled();
  await page.unroute('**/api/pickup-slots');
  await main.getByRole('button', { name: 'Refresh pickup times' }).click();
  await time.selectOption({ index: 1 });
  await expect(submit).toBeEnabled();
});

test('ASAP timing follows a kitchen delay across receipt, order history and pickup pass', async ({ page, browser, baseURL }, testInfo) => {
  const form = await openCheckout(page);
  await expect(form).toContainText('Estimated pickup');
  await expect(form.locator('time')).toContainText('Beirut time');
  await form.getByRole('button', { name: 'Place order' }).click();
  const main = page.getByRole('main');
  const receipt = main.getByRole('region', { name: 'Receipt', exact: true });
  await expect(receipt).toContainText('Estimated pickup');
  const assigned = await receipt.locator('time').getAttribute('datetime');
  const delayed = new Date(Date.parse(assigned) + 10 * 60_000).toISOString();
  const reference = await main.getByText(/^CB-[0-9A-F]{8}$/).textContent();

  const { viewport, userAgent, isMobile, hasTouch, deviceScaleFactor } = testInfo.project.use;
  const staff = await browser.newPage({ baseURL, viewport, userAgent, isMobile, hasTouch, deviceScaleFactor });
  try {
    await signInAsStaff(staff);
    const ticket = staff.getByRole('article', { name: `Order ${reference}`, exact: true });
    await expect(ticket.locator(`time[datetime="${assigned}"]`)).toBeVisible();
    await staff.getByRole('navigation', { name: 'Staff navigation' }).getByRole('link', { name: 'Kitchen board' }).click();
    await ticket.getByRole('button', { name: 'Delay 10 minutes' }).click();
    await expect(ticket.locator(`time[datetime="${delayed}"]`)).toBeVisible();
  } finally {
    await staff.close();
  }

  await main.getByRole('button', { name: 'Refresh status' }).click();
  await expect(receipt).toContainText('Updated estimate');
  await expect(receipt.locator('time')).toHaveAttribute('datetime', delayed);
  await main.getByRole('link', { name: 'My orders' }).click();
  const history = main.getByRole('link', { name: `View order ${reference}` });
  await expect(history.locator('time')).toHaveAttribute('datetime', delayed);
  await history.click();
  await main.getByRole('link', { name: 'Pickup pass' }).click();
  await expect(main.locator('time')).toHaveAttribute('datetime', delayed);
  await main.getByRole('button', { name: 'Cancel order' }).click();
  await main.getByRole('button', { name: 'Confirm cancellation' }).click();
  await expect(main).toContainText('Cancelled');
});
