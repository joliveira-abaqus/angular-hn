import { expect, test } from '@playwright/test';

const makeStories = (prefix: string, count = 30) =>
  Array.from({ length: count }, (_, i) => ({
    id: 1000 + i,
    title: `${prefix} Story ${i + 1}`,
    points: 50 + i,
    user: 'hnuser',
    time: 1700000000,
    time_ago: '1 hour ago',
    type: prefix === 'Jobs' ? 'job' : 'story',
    url: `https://example.com/${prefix.toLowerCase()}-${i + 1}`,
    domain: 'example.com',
    comments: [],
    comments_count: i + 1,
  }));

test.beforeEach(async ({ page }) => {
  await page.route('https://node-hnapi.herokuapp.com/**', async (route) => {
    const url = new URL(route.request().url());

    if (url.pathname === '/news') {
      const pageNum = url.searchParams.get('page') || '1';
      await route.fulfill({ json: makeStories(`News P${pageNum}`) });
      return;
    }

    if (url.pathname === '/jobs') {
      await route.fulfill({ json: makeStories('Jobs', 5) });
      return;
    }

    if (url.pathname === '/item/1000') {
      await route.fulfill({
        json: {
          id: 1000,
          title: 'News P1 Story 1',
          points: 50,
          user: 'hnuser',
          time: 1700000000,
          time_ago: '1 hour ago',
          type: 'story',
          url: 'https://example.com/news-1',
          domain: 'example.com',
          comments_count: 2,
          comments: [
            {
              id: 5001,
              level: 0,
              user: 'commenter1',
              time: 1700000100,
              time_ago: '30 minutes ago',
              content: '<p>First comment</p>',
              comments: [
                {
                  id: 5002,
                  level: 1,
                  user: 'commenter2',
                  time: 1700000200,
                  time_ago: '10 minutes ago',
                  content: '<p>Child reply</p>',
                  comments: [],
                },
              ],
            },
          ],
        },
      });
      return;
    }

    if (url.pathname === '/user/hnuser') {
      await route.fulfill({
        json: {
          id: 'hnuser',
          created: '5 years ago',
          karma: 999,
          about: 'Hacker News enthusiast.',
        },
      });
      return;
    }

    await route.fulfill({ json: makeStories('Feed', 10) });
  });
});

test('redireciona raiz para /news/1 e pagina feeds', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveURL(/\/news\/1$/);
  await expect(page.getByText('News P1 Story 1', { exact: true })).toBeVisible();

  await page.getByRole('link', { name: 'More ›' }).click();
  await expect(page).toHaveURL(/\/news\/2$/);
  await expect(page.getByText('News P2 Story 1', { exact: true })).toBeVisible();

  await page.getByRole('link', { name: '‹ Prev' }).click();
  await expect(page).toHaveURL(/\/news\/1$/);
});

test('navega para jobs, item com comentários aninhados e perfil do usuário', async ({ page }) => {
  await page.goto('/news/1');
  await expect(page.getByText('News P1 Story 1', { exact: true })).toBeVisible();

  // Abre comentários do item 1000
  await page.locator('.subtext-laptop a[href="/item/1000"]').first().click();
  await expect(page).toHaveURL(/\/item\/1000$/);
  await expect(page.getByText('First comment')).toBeVisible();
  await expect(page.getByText('Child reply')).toBeVisible();

  // Colapsa comentário pai
  await page.locator('.comment-item .collapse').first().click();
  await expect(page.getByText('First comment')).toBeHidden();

  // Navega para perfil do usuário
  await page.locator('.laptop a[href="/user/hnuser"]').click();
  await expect(page).toHaveURL(/\/user\/hnuser$/);
  await expect(page.getByText('999 ★')).toBeVisible();

  // Navega para jobs pelo header
  await page.getByRole('link', { name: 'jobs' }).click();
  await expect(page).toHaveURL(/\/jobs\/1$/);
  await expect(page.getByText(/startups that were funded by Y Combinator/)).toBeVisible();
});

test('altera e persiste tema nas configurações', async ({ page }) => {
  await page.goto('/news/1');
  await expect(page.getByTestId('theme-wrapper')).toHaveClass(/default/);

  await page.getByAltText('Settings').click();
  await page.getByLabel('Night').check();
  await expect(page.getByTestId('theme-wrapper')).toHaveClass(/night/);

  await page.reload();
  await expect(page.getByTestId('theme-wrapper')).toHaveClass(/night/);
});

test('serve manifest e service worker PWA corretamente', async ({ request }) => {
  const manifestRes = await request.get('/manifest.webmanifest');
  expect(manifestRes.ok()).toBe(true);
  const manifest = await manifestRes.json();
  expect(manifest.name).toBe('React HN');

  const swRes = await request.get('/sw.js');
  expect(swRes.ok()).toBe(true);
});
