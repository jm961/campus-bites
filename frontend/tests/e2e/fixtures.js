import { randomUUID } from 'node:crypto';
import { expect } from '@playwright/test';

export const frontendOrigin = 'http://localhost:4175';
export const apiOrigin = 'http://localhost:3001';

const staff = Object.freeze({
  name: 'Playwright Staff',
  email: 'playwright-staff@campus-bites.example',
  password: 'Playwright fixture staff only',
});

export const backendFixtureEnv = Object.freeze({
  CAMPUS_BITES_E2E_FRONTEND_ORIGIN: frontendOrigin,
  CAMPUS_BITES_E2E_API_ORIGIN: apiOrigin,
  CAMPUS_BITES_E2E_STAFF_NAME: staff.name,
  CAMPUS_BITES_E2E_STAFF_EMAIL: staff.email,
  CAMPUS_BITES_E2E_STAFF_PASSWORD: staff.password,
});

export async function openMobileMenu(page) {
  const toggle = page.getByRole('banner').getByRole('button', { name: 'Open menu', exact: true });
  if (await toggle.isVisible()) await toggle.click();
}

export async function expectPhotoToLoad(photo) {
  await expect(photo).toBeVisible();
  await photo.scrollIntoViewIfNeeded();
  await expect.poll(() => photo.evaluate((image) => image.naturalWidth)).toBeGreaterThan(0);
}

export async function signup(page, name) {
  await page.getByLabel('Name', { exact: true }).fill(name);
  await page.getByLabel('Email', { exact: true }).fill(`playwright-${randomUUID()}@campus-bites.example`);
  await page.getByLabel('Password', { exact: true }).fill('Playwright fixture customer only');
  await page.getByRole('button', { name: 'Create an account', exact: true }).click();
}

export async function signInAsStaff(page) {
  await page.goto('./#/login');
  await page.getByLabel('Email', { exact: true }).fill(staff.email);
  await page.getByLabel('Password', { exact: true }).fill(staff.password);
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Staff', level: 1 })).toBeVisible();
  const footerAccount = page.getByRole('contentinfo').getByRole('navigation', { name: 'Footer account' });
  await expect(footerAccount.getByRole('link', { name: 'Staff', exact: true })).toHaveAttribute('href', '#/admin');
}
