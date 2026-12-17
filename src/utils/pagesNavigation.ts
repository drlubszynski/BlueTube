export interface GitHubPage {
  name: string;
  url: string;
}

interface GitHubRepository {
  name?: unknown;
  homepage?: unknown;
  has_pages?: unknown;
}

const GITHUB_USERNAME = 'drlubszynski';
const GITHUB_API_PAGE_SIZE = 100;

export function getGitHubPagesUrl(repositoryName: string, homepage?: unknown): string {
  if (typeof homepage === 'string') {
    try {
      const homepageUrl = new URL(homepage);
      if (homepageUrl.protocol === 'https:') return homepageUrl.href;
    } catch {
      // Fall back to the standard GitHub Pages URL for invalid homepage values.
    }
  }

  if (repositoryName === `${GITHUB_USERNAME}.github.io`) {
    return `https://${repositoryName}/`;
  }

  return `https://${GITHUB_USERNAME}.github.io/${encodeURIComponent(repositoryName)}/`;
}

export async function fetchGitHubPages(
  fetcher: typeof fetch = fetch,
  signal?: AbortSignal,
): Promise<GitHubPage[]> {
  const pages: GitHubPage[] = [];

  for (let page = 1; ; page += 1) {
    const url = new URL(`https://api.github.com/users/${GITHUB_USERNAME}/repos`);
    url.searchParams.set('per_page', String(GITHUB_API_PAGE_SIZE));
    url.searchParams.set('page', String(page));

    const response = await fetcher(url, { signal });
    if (!response.ok) {
      throw new Error(`GitHub API request failed with status ${response.status}`);
    }

    const repositories: unknown = await response.json();
    if (!Array.isArray(repositories)) {
      throw new Error('GitHub API returned an invalid repository list');
    }

    for (const repository of repositories as GitHubRepository[]) {
      if (repository.has_pages !== true || typeof repository.name !== 'string') continue;
      pages.push({
        name: repository.name,
        url: getGitHubPagesUrl(repository.name, repository.homepage),
      });
    }

    if (repositories.length < GITHUB_API_PAGE_SIZE) return pages;
  }
}

export function getCurrentGitHubPage(pages: GitHubPage[], currentUrl: string): string | null {
  const current = new URL(currentUrl);
  const currentPath = current.pathname.replace(/\/+$/, '') || '/';
  const page = pages.find((candidate) => {
    const url = new URL(candidate.url);
    return url.origin === current.origin && (url.pathname.replace(/\/+$/, '') || '/') === currentPath;
  });
  return page?.name ?? null;
}
