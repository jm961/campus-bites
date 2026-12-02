export const frontendOrigin = 'http://localhost:4175';
export const apiOrigin = 'http://localhost:3001';

export const staff = Object.freeze({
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
