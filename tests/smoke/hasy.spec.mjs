import { createHash } from 'node:crypto';
import { expect, test } from '@playwright/test';

const demoName = 'Демо Smoke';
const deckName = 'Тестовый набор Playwright';
const term = 'cloudberry';
const translation = 'морошка';

async function checkPagesDocument(response, site, expectedHash) {
  expect(response, 'Pages navigation response').not.toBeNull();
  expect(response.status(), 'Pages document status').toBe(200);
  expect(response.url(), 'Published HTTPS URL').toBe(site.href);
  if (expectedHash) {
    const hash = createHash('sha256').update(await response.body()).digest('hex');
    expect(hash, 'Pages is serving the HTML from the deployed build').toBe(expectedHash);
  }
}

test('published Hasy preserves a completed vocabulary exercise after reload', async ({ page, baseURL }) => {
  const site = new URL(baseURL);
  const expectedHash = process.env.PAGES_INDEX_SHA256;
  const pageErrors = [];
  const failedResources = [];
  const responses = new Map();
  const resourceTypes = new Set(['script', 'stylesheet', 'image', 'font']);
  const isSiteResource = request =>
    new URL(request.url()).origin === site.origin && resourceTypes.has(request.resourceType());

  page.on('pageerror', error => pageErrors.push(error.message));
  page.on('response', response => {
    if (!isSiteResource(response.request())) return;
    responses.set(response.url(), response);
    if (response.status() >= 400) failedResources.push(`${response.status()} ${response.url()}`);
  });
  page.on('requestfailed', request => {
    if (isSiteResource(request)) failedResources.push(`${request.failure().errorText} ${request.url()}`);
  });

  await test.step('Open published Pages over HTTPS and verify its assets', async () => {
    await expect(async () => {
      const response = await page.request.get(site.href, {
        timeout: 5_000,
        headers: { 'cache-control': 'no-cache' },
      });
      try {
        await checkPagesDocument(response, site, expectedHash);
      } finally {
        await response.dispose();
      }
    }).toPass({ timeout: 30_000, intervals: [1_000, 2_000, 4_000] });
    const response = await page.goto(site.href, { timeout: 15_000 });
    await checkPagesDocument(response, site, expectedHash);
    await expect(page.getByRole('heading', { name: 'Добро пожаловать!' })).toBeVisible();

    for (const [selector, attribute, contentType] of [
      ['script[type="module"][src]', 'src', /javascript/],
      ['link[rel="stylesheet"][href]', 'href', /text\/css/],
    ]) {
      const urls = await page.locator(selector).evaluateAll(
        (elements, key) => elements.map(element => element[key]), attribute,
      );
      expect(urls.length, selector).toBeGreaterThan(0);
      for (const url of urls) {
        expect(url.startsWith(new URL('assets/', site).href), url).toBe(true);
        const asset = responses.get(url);
        expect(asset?.ok(), url).toBe(true);
        expect(await asset.headerValue('content-type'), url).toMatch(contentType);
      }
    }

    for (const name of ['hasy-logo.png', 'hasy-cat.png', 'hasy-lily.png']) {
      const url = new URL(name, site);
      const image = page.locator(`img[src="${url.pathname}"]`);
      await expect(image).toHaveJSProperty('complete', true);
      expect(await image.evaluate(element => element.naturalWidth), name).toBeGreaterThan(0);
      expect(responses.get(url.href)?.ok(), url.href).toBe(true);
    }
  });

  await test.step('Sign in and create an English deck with one word', async () => {
    await page.getByLabel('Имя пользователя').fill(demoName);
    await page.getByRole('button', { name: 'Войти', exact: true }).click();
    await expect(page.getByRole('button', { name: `Профиль: ${demoName}` })).toBeVisible();
    await page.getByRole('button', { name: 'Создать набор' }).click();

    const deckDialog = page.getByRole('dialog', { name: 'Создать набор' });
    await deckDialog.getByLabel('Название набора').fill(deckName);
    await deckDialog.getByLabel('Язык слов').selectOption({ label: 'Английский' });
    await deckDialog.getByRole('button', { name: 'Сохранить' }).click();
    await expect(page.getByRole('heading', { name: deckName, level: 1 })).toBeVisible();

    await page.getByRole('button', { name: 'Добавить слово' }).click();
    const wordDialog = page.getByRole('dialog', { name: 'Добавить слово' });
    await wordDialog.getByLabel('Слово (английский)', { exact: true }).fill(term);
    await wordDialog.getByLabel('Перевод на русский', { exact: true }).fill(translation);
    await wordDialog.getByRole('button', { name: 'Сохранить' }).click();
    await expect(page.getByRole('heading', { name: term, exact: true })).toBeVisible();
    await expect(page.getByText('Новое', { exact: true })).toBeVisible();
  });

  await test.step('Reveal and rate the word, then check the training result', async () => {
    await page.getByRole('button', { name: 'Начать тренировку' }).click();
    await expect(page.getByRole('heading', { name: 'Карточка 1 из 1' })).toBeVisible();
    await expect(page.getByRole('heading', { name: term, exact: true })).toBeVisible();
    await expect(page.getByText(translation, { exact: true })).toBeHidden();
    await page.getByRole('button', { name: 'Показать перевод' }).click();
    await expect(page.getByText(translation, { exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Знаю', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Тренировка завершена!' })).toBeVisible();
    await expect(page.getByRole('region', { name: 'За эту тренировку' })).toContainText(/1\s*Знаю/);
    const progress = page.getByRole('region', { name: 'Общий прогресс набора' });
    await expect(progress.getByText('100%', { exact: true })).toBeVisible();
  });

  await test.step('Reload and verify the session, deck, word and rating', async () => {
    await page.reload();
    await expect(page.getByRole('button', { name: `Профиль: ${demoName}` })).toBeVisible();
    const deck = page.locator('[data-slot="card"]').filter({
      has: page.getByRole('heading', { name: deckName, exact: true }),
    });
    await deck.getByRole('button', { name: 'Открыть', exact: true }).click();
    await expect(page.getByRole('heading', { name: deckName, level: 1 })).toBeVisible();
    await expect(page.getByRole('heading', { name: term, exact: true })).toBeVisible();
    await expect(page.getByText(translation, { exact: true })).toBeVisible();
    await expect(page.getByText('Выучено', { exact: true })).toBeVisible();
    await expect(page.getByText('Выучено 1 из 1', { exact: true })).toBeVisible();
  });

  expect(pageErrors, 'Uncaught JavaScript errors').toEqual([]);
  expect(failedResources, 'Failed first-party assets').toEqual([]);
});
