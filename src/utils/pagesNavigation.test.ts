import assert from 'node:assert/strict';
import test from 'node:test';
import {
  fetchGitHubPages,
  getCurrentGitHubPage,
  getGitHubPagesUrl,
} from './pagesNavigation';

test('GitHub Pages URLs prefer HTTPS homepages and fall back for other values', () => {
  assert.equal(
    getGitHubPagesUrl('project', 'https://example.com/custom/path'),
    'https://example.com/custom/path',
  );
  assert.equal(
    getGitHubPagesUrl('project', 'http://example.com'),
    'https://drlubszynski.github.io/project/',
  );
  assert.equal(
    getGitHubPagesUrl('drlubszynski.github.io'),
    'https://drlubszynski.github.io/',
  );
});

test('fetches all repository pages and includes only repositories with Pages enabled', async () => {
  const requestedUrls: URL[] = [];
  const fetcher: typeof fetch = async (input) => {
    const url = new URL(input.toString());
    requestedUrls.push(url);
    const repositories =
      url.searchParams.get('page') === '1'
        ? Array.from({ length: 100 }, (_, index) => ({
            name: `repo-${index}`,
            homepage: null,
            has_pages: index === 0,
          }))
        : [{ name: 'drlubszynski.github.io', has_pages: true }];
    return new Response(JSON.stringify(repositories), { status: 200 });
  };

  const pages = await fetchGitHubPages(fetcher);

  assert.deepEqual(requestedUrls.map((url) => url.searchParams.get('page')), ['1', '2']);
  assert.deepEqual(pages, [
    { name: 'repo-0', url: 'https://drlubszynski.github.io/repo-0/' },
    { name: 'drlubszynski.github.io', url: 'https://drlubszynski.github.io/' },
  ]);
});

test('reports API and invalid response errors instead of returning an empty list', async () => {
  await assert.rejects(
    fetchGitHubPages(async () => new Response('failure', { status: 503 })),
    /status 503/,
  );
  await assert.rejects(
    fetchGitHubPages(async () => new Response(JSON.stringify({ message: 'invalid' }))),
    /invalid repository list/,
  );
});

test('identifies the current page independent of a trailing slash', () => {
  const pages = [
    { name: 'project', url: 'https://drlubszynski.github.io/project/' },
  ];

  assert.equal(getCurrentGitHubPage(pages, 'https://drlubszynski.github.io/project'), 'project');
  assert.equal(getCurrentGitHubPage(pages, 'https://drlubszynski.github.io/other/'), null);
});
