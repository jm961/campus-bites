import { randomUUID } from 'node:crypto';
import { expect, test } from '@playwright/test';
import { signInAsStaff } from './fixtures.js';

test('recipe changes remove previous claims until reviewed, including on return to Nutrition', async ({ page, browser, baseURL }, testInfo) => {
  const id = `review-${randomUUID().slice(0, 8)}`;
  const name = `Harvest Bowl ${id}`;
  const { viewport, isMobile, hasTouch, userAgent, deviceScaleFactor } = testInfo.project.use;
  const staff = await browser.newPage({ baseURL, viewport, isMobile, hasTouch, userAgent, deviceScaleFactor });
  const menu = staff.getByRole('region', { name: 'Menu management' });
  const edit = menu.getByRole('button', { name: `Edit ${name}`, exact: true });
  const editor = staff.getByRole('form', { name: 'Edit menu item' });
  const publish = editor.getByRole('checkbox', { name: 'Publish reviewed nutrition' });
  async function saveRecipe() {
    await editor.getByRole('button', { name: 'Save changes' }).click();
    await expect(menu.getByRole('status').filter({ hasText: `${name} saved.` })).toBeVisible();
  }

  try {
    await signInAsStaff(staff);
    await menu.getByRole('button', { name: 'Add menu item' }).click();
    const form = menu.getByRole('form', { name: 'New menu item' });
    await form.getByLabel('Name', { exact: true }).fill(name);
    await form.getByLabel('Slug').fill(id);
    await form.getByLabel('Description').fill('A seasonal lunch bowl.');
    await form.getByLabel('Price (USD)').fill('6.50');
    await form.getByRole('button', { name: 'Create menu item' }).click();
    await edit.click();
    await editor.getByRole('textbox', { name: 'Ingredients', exact: true }).fill('Rice\nTahini');
    await publish.check();
    await editor.getByLabel('Serving').fill('1 bowl');
    await editor.getByLabel('Calories (kcal)').fill('510');
    await editor.getByLabel('Protein (g)').fill('16');
    await editor.getByLabel('Allergens').fill('Sesame');
    await editor.getByLabel('Dietary tags').fill('Plant-based');
    await saveRecipe();

    const footer = page.getByRole('contentinfo');
    const card = page.getByRole('article').filter({ has: page.getByRole('heading', { name, exact: true }) });
    const filter = page.getByLabel('Dietary tags');
    await page.goto('./#/nutrition');
    await filter.selectOption('Plant-based');
    await expect(card).toContainText('510 kcal');
    await expect(card).toContainText('Sesame');
    await footer.getByRole('link', { name: 'FAQ', exact: true }).click();

    await edit.click();
    await expect(publish).toBeChecked();
    await editor.getByRole('textbox', { name: 'Ingredients', exact: true }).fill('Rice\nChicken\nYogurt');
    await expect(publish).not.toBeChecked();
    await saveRecipe();
    await footer.getByRole('link', { name: 'Nutrition', exact: true }).click();
    await expect(card).toContainText('Rice, Chicken, Yogurt');
    await expect(card).toContainText('pending review');
    await expect(card).not.toContainText(/Plant-based|Sesame|510 kcal|16 g|1 bowl/);
    await filter.selectOption('Plant-based');
    await expect(card).toHaveCount(0);

    await edit.click();
    await publish.check();
    await expect(editor.getByLabel('Calories (kcal)')).toHaveValue('');
    await editor.getByLabel('Allergens').fill('Milk');
    await editor.getByLabel('Calories (kcal)').fill('590');
    await saveRecipe();
    await page.reload();
    await expect(card).toContainText('590 kcal');
    await expect(card).toContainText('Listed allergens: Milk');
    await expect(card).not.toContainText('pending review');
    await menu.getByRole('button', { name: `Delete ${name}`, exact: true }).click();
    await menu.getByRole('button', { name: `Confirm delete ${name}`, exact: true }).click();
    await expect(menu.getByRole('status').filter({ hasText: `${name} deleted.` })).toBeVisible();
  } finally {
    await staff.close();
  }
});

test('Nutrition hides cached claims during a failed refresh and allows a retry', async ({ page }) => {
  const bowl = page.getByRole('heading', { name: 'Crispy Falafel Bowl', exact: true });
  const footer = page.getByRole('contentinfo');
  await page.goto('./#/nutrition');
  await expect(bowl).toBeVisible();
  await footer.getByRole('link', { name: 'FAQ', exact: true }).click();
  const request = Promise.withResolvers();
  await page.route('**/api/menu', request.resolve, { times: 1 });
  await footer.getByRole('link', { name: 'Nutrition', exact: true }).click();
  const route = await request.promise;
  await expect(page.getByText('Loading nutrition information…')).toBeVisible();
  await expect(bowl).toHaveCount(0);
  await route.abort();
  const retry = page.getByRole('button', { name: 'Retry menu' });
  await expect(retry).toBeVisible();
  await expect(bowl).toHaveCount(0);
  await retry.click();
  await expect(bowl).toBeVisible();
});
