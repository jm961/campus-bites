import { expect, test } from '@playwright/test';
import { expectPhotoToLoad, openMobileMenu, signup } from './fixtures.js';

test('opens the profile dropdown without shifting the signed-in header or page', async ({ page, isMobile }) => {
  await page.goto('./#/signup');
  await signup(page, 'Navigation Customer');
  await expect(page.getByRole('heading', { name: 'My orders', level: 1 })).toBeVisible();

  const banner = page.getByRole('banner');
  const toggle = banner.getByRole('button', { name: 'Profile menu' });
  const account = banner.getByRole('navigation', { name: 'Account navigation' });
  const orders = account.getByRole('link', { name: 'My orders' });
  const profile = account.getByRole('link', { name: 'Account' });
  const signOut = account.getByRole('button', { name: 'Sign out' });
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  await expect(account).toBeHidden();
  await expectHeaderAlignment(page, banner, isMobile);

  const main = page.getByRole('main');
  const before = await main.boundingBox();
  await toggle.press('Enter');
  await expect(toggle).toHaveAttribute('aria-expanded', 'true');
  await expect(orders).toHaveAttribute('aria-current', 'page');
  await expect(profile).toBeVisible();
  await expect(signOut).toBeVisible();
  await expect(account).toBeInViewport({ ratio: 1 });
  expect((await main.boundingBox()).y).toBe(before.y);
  await expectPageToFit(page);
  await page.keyboard.press('Escape');
  await expect(account).toBeHidden();
  await expect(toggle).toBeFocused();

  await toggle.click();
  await expect(account).toBeVisible();
  await main.click({ position: { x: 2, y: 4 } });
  await expect(account).toBeHidden();
  await toggle.click();
  await profile.click();
  await expect(page).toHaveURL(/#\/account$/);
  await expect(account).toBeHidden();
  await toggle.click();
  await page.route('**/api/auth/logout', (route) => route.abort(), { times: 1 });
  await signOut.click();
  await expect(account.getByRole('alert')).toContainText('Please try again');
  await expect(signOut).toBeEnabled();
  await signOut.click();
  await expect(toggle).toBeHidden();
  await expect(page).toHaveURL(/#\/login$/);
});

async function expectHeaderAlignment(page, banner, isMobile) {
  const controls = [
    banner.getByRole('link', { name: 'Campus Bites home' }),
    ...(isMobile ? [] : [banner.getByRole('navigation', { name: 'Main navigation' })]),
    banner.getByRole('button', { name: 'Profile menu' }),
    banner.getByRole('link', { name: 'Cart' }),
    isMobile ? banner.getByRole('button', { name: 'Open menu' }) : banner.getByRole('link', { name: 'Order now' }),
  ];
  const widths = isMobile ? [390, 360, 320] : [1040, 1152, 1240, 1280, 1512];
  for (const width of widths) {
    await page.setViewportSize({ width, height: isMobile ? 640 : 900 });
    await expectPageToFit(page);
    const boxes = await Promise.all(controls.map((control) => control.boundingBox()));
    const center = boxes[0].y + boxes[0].height / 2;
    let right = 0;
    for (const box of boxes) {
      expect(box.y + box.height / 2, `Header alignment at ${width}px`).toBeCloseTo(center, 0);
      expect(box.x, `Header overlap at ${width}px`).toBeGreaterThanOrEqual(right);
      right = box.x + box.width;
    }
  }
}

test('navigates the public pages with a stable mobile drawer and complete footer', async ({ page, isMobile, browserName }) => {
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('./');

  const main = page.locator('main');
  const heading = main.getByRole('heading', { level: 1 });
  const banner = page.getByRole('banner');
  const drawer = page.getByRole('dialog', { name: 'Menu', exact: true });
  const navArea = isMobile ? drawer : banner;
  const navigation = navArea.getByRole('navigation', { name: 'Main navigation' });
  const account = navArea.getByRole('navigation', { name: 'Account navigation' });
  const openMenu = banner.getByRole('button', { name: 'Open menu', exact: true });
  const orderNow = navArea.getByRole('link', { name: 'Order now', exact: true });
  const headerCart = banner.getByRole('link', { name: 'Cart', exact: true });
  await expect(heading).toHaveText(/Campus\s*Bites\./);
  await expect(page).toHaveTitle('Campus Bites | Campus Café');
  await expectPhotoToLoad(main.locator('img[src$="/hero.webp"]'));
  await expectPageToFit(page);

  // WebKit on macOS uses Option-Tab to include links in keyboard navigation.
  const linkKey = browserName === 'webkit' && process.platform === 'darwin' ? 'Alt+Tab' : 'Tab';
  await page.keyboard.press(linkKey);
  await expect(page.getByRole('link', { name: 'Skip to content' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(main).toBeFocused();

  if (isMobile) {
    const viewport = page.viewportSize();
    await page.setViewportSize({ ...viewport, width: 320 });
    await expectClosedMobileMenu(banner);
    await expect(openMenu).toHaveAttribute('aria-controls', /\S+/);
    await expect(headerCart).toBeVisible();
    await expect(account).toBeHidden();
    await expect(orderNow).toBeHidden();
    await expectPageToFit(page);

    const readMainTop = () => main.evaluate((element) => element.getBoundingClientRect().top + window.scrollY);
    const closedMainTop = await readMainTop();
    await openMenu.press('Enter');
    await expect(drawer).toBeVisible();
    const { x, y, width, height } = await drawer.boundingBox();
    const viewportHeight = await page.evaluate(() => window.innerHeight);
    expect(x).toBeCloseTo(0, 0);
    expect(y).toBeCloseTo(0, 0);
    expect(width).toBeCloseTo(320, 0);
    expect(height).toBeCloseTo(viewportHeight, 0);
    await expect(drawer.getByRole('button', { name: 'Close menu', exact: true })).toBeVisible();
    await expect(navigation).toBeVisible();
    await expect(account).toBeVisible();
    await expect(orderNow).toBeVisible();
    expect(await readMainTop()).toBeCloseTo(closedMainTop, 0);
    await expectPageToFit(page);

    await navigation.getByRole('link', { name: 'About', exact: true }).focus();
    await page.keyboard.press('Escape');
    await expectClosedMobileMenu(banner);
    await expect(openMenu).toBeFocused();
    await page.setViewportSize(viewport);
  } else {
    await expect(openMenu).toBeHidden();
    await expect(navigation).toBeVisible();
    await expect(account).toBeVisible();
    await expect(orderNow).toBeVisible();
  }

  for (const [label, title, photo] of [
    ['About', 'About Campus Bites', 'cafe-counter'],
    ['Features', 'How ordering works', 'lunch-table'],
    ['Contact', 'Contact & pickup', 'pickup-counter'],
  ]) {
    await openMobileMenu(page);
    await navigation.getByRole('link', { name: label, exact: true }).click();
    await expect(heading).toHaveText(title);
    await expect(page).toHaveTitle(`${label} | Campus Bites`);
    await expect(main).toBeFocused();
    if (isMobile) await expectClosedMobileMenu(banner);
    await expectPhotoToLoad(main.locator(`img[src$="/${photo}.webp"]`));
    await expectPageToFit(page);
  }

  await openMobileMenu(page);
  await expect(orderNow).toHaveCSS('background-color', 'rgb(0, 0, 0)');
  expect((await orderNow.boundingBox()).height).toBeGreaterThanOrEqual(52);
  await orderNow.click();
  await expect(heading).toHaveText('Order lunch');
  await expect(main).toBeFocused();
  if (isMobile) await expectClosedMobileMenu(banner);
  await expectPhotoToLoad(main.getByRole('listitem').locator('img').first());
  await expectPageToFit(page);

  await headerCart.click();
  await expect(page).toHaveURL(/#\/cart$/);
  await expect(heading).toHaveText('Your cart');

  const footer = page.getByRole('contentinfo');
  const footerNavigation = footer.getByRole('navigation', { name: 'Footer navigation' });
  for (const [label, href] of [
    ['Home', '#/'],
    ['About', '#/about'],
    ['Features', '#/features'],
    ['Contact', '#/contact'],
    ['Order', '#/order'],
    ['Build a lunch', '#/meal-builder'],
    ['Nutrition', '#/nutrition'],
    ['Cart', '#/cart'],
    ['Checkout', '#/checkout'],
    ['Favorites', '#/favorites'],
    ['FAQ', '#/faq'],
  ]) {
    await expect(footerNavigation.getByRole('link', { name: label, exact: true })).toHaveAttribute('href', href);
  }
  const footerAccount = footer.getByRole('navigation', { name: 'Footer account' });
  await expect(footerAccount.getByRole('link', { name: 'Sign in', exact: true })).toHaveAttribute('href', '#/login');
  await expect(footerAccount.getByRole('link', { name: 'Create account', exact: true })).toHaveAttribute('href', '#/signup');

  const projectUrl = 'https://jm961.github.io/campus-bites/';
  const sharing = footer.getByRole('navigation', { name: 'Share Campus Bites' });
  const whatsappLink = sharing.getByRole('link', { name: 'Share on WhatsApp', exact: true });
  const facebookLink = sharing.getByRole('link', { name: 'Share on Facebook', exact: true });
  const whatsapp = new URL(await whatsappLink.getAttribute('href'));
  const facebook = new URL(await facebookLink.getAttribute('href'));
  await expect(whatsappLink.locator('svg, img').first()).toBeVisible();
  await expect(facebookLink.locator('svg, img').first()).toBeVisible();
  expect(whatsapp.origin).toBe('https://wa.me');
  expect(whatsapp.searchParams.get('text')).toBe(projectUrl);
  expect(facebook.origin).toBe('https://www.facebook.com');
  expect(facebook.searchParams.get('u')).toBe(projectUrl);

  for (const [label, title] of [['Contact', 'Contact & pickup'], ['Favorites', 'Favorites'], ['FAQ', 'Pickup FAQ'], ['Order', 'Order lunch']]) {
    const link = footerNavigation.getByRole('link', { name: label, exact: true });
    await expect(link).toBeVisible();
    if (isMobile) expect((await link.boundingBox()).height).toBeGreaterThanOrEqual(44);
    if (label === 'Order') await expect(link).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
    await link.click();
    await expect(heading).toHaveText(title);
    await expect(main).toBeFocused();
    await expectPageToFit(page);
  }

  await page.goto('./#/unknown-page');
  await expect(heading).toHaveText('Page unavailable');
  await expect(page).toHaveTitle('Page Unavailable | Campus Bites');
  if (isMobile) await expect(footer).toBeInViewport();
  await main.getByRole('link', { name: 'Back to home' }).click();
  await expect(heading).toHaveText(/Campus\s*Bites\./);
  await expect(main).toBeFocused();
  await openMobileMenu(page);
  const home = navigation.getByRole('link', { name: 'Home', exact: true });
  await expect(home).toHaveAttribute('aria-current', 'page');
  if (isMobile) {
    await home.click();
    await expectClosedMobileMenu(banner);
  }
  expect(errors).toEqual([]);
});

async function expectClosedMobileMenu(banner) {
  await expect(banner.getByRole('button', { name: 'Open menu', exact: true })).toHaveAttribute('aria-expanded', 'false');
  await expect(banner.getByRole('navigation', { name: 'Main navigation' })).toBeHidden();
}

async function expectPageToFit(page) {
  await page.evaluate(() => document.fonts.ready);
  const overflow = await page.evaluate(() => {
    const root = document.documentElement;
    return root.scrollWidth - root.clientWidth;
  });
  expect(overflow).toBeLessThanOrEqual(1);
}
