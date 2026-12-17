import { useEffect, useState } from 'react';
import { ChevronDown, RotateCw } from 'lucide-react';
import { fetchGitHubPages, getCurrentGitHubPage, type GitHubPage } from '../utils/pagesNavigation';

type LoadState =
  | { status: 'loading' }
  | { status: 'success'; pages: GitHubPage[] }
  | { status: 'error' };

export function PagesNavigation() {
  const [loadState, setLoadState] = useState<LoadState>({ status: 'loading' });
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setLoadState({ status: 'loading' });

    fetchGitHubPages(fetch, controller.signal).then(
      (pages) => setLoadState({ status: 'success', pages }),
      (error: unknown) => {
        if (!controller.signal.aborted) {
          console.error('Unable to load GitHub Pages projects:', error);
          setLoadState({ status: 'error' });
        }
      },
    );

    return () => controller.abort();
  }, [retry]);

  const currentPage =
    loadState.status === 'success'
      ? getCurrentGitHubPage(loadState.pages, window.location.href)
      : null;

  return (
    <nav aria-label="Mes pages" className="mx-auto max-w-[1540px] px-3 pb-2 sm:px-6">
      <details className="group relative inline-block max-w-full">
        <summary className="inline-flex min-h-9 cursor-pointer list-none items-center gap-2 rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-semibold bsp-text hover:border-sky-400 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500 [&::-webkit-details-marker]:hidden">
          Mes pages
          {currentPage && (
            <span className="max-w-40 truncate text-xs font-normal bsp-text-muted">
              {currentPage}
            </span>
          )}
          <ChevronDown
            aria-hidden="true"
            className="h-4 w-4 shrink-0 transition-transform group-open:rotate-180"
          />
        </summary>
        <div className="absolute left-0 z-50 mt-1 max-h-[min(70vh,24rem)] w-[min(20rem,calc(100vw-1.5rem))] overflow-y-auto rounded-lg border border-slate-300 bg-white p-2 text-slate-900 shadow-lg">
          {loadState.status === 'loading' && (
            <p role="status" className="px-2 py-2 text-sm text-slate-600">
              Chargement des pages…
            </p>
          )}
          {loadState.status === 'error' && (
            <div className="flex items-center justify-between gap-3 px-2 py-2">
              <p role="alert" className="text-sm text-slate-700">
                Impossible de charger les pages.
              </p>
              <button
                type="button"
                onClick={() => setRetry((value) => value + 1)}
                className="inline-flex shrink-0 items-center gap-1 rounded px-2 py-1 text-sm font-medium text-sky-700 hover:bg-sky-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-sky-600"
              >
                <RotateCw aria-hidden="true" className="h-3.5 w-3.5" />
                Réessayer
              </button>
            </div>
          )}
          {loadState.status === 'success' &&
            (loadState.pages.length === 0 ? (
              <p className="px-2 py-2 text-sm text-slate-600">
                Aucune page publique disponible.
              </p>
            ) : (
              <ul className="space-y-0.5">
                {loadState.pages.map((page) => (
                  <li key={page.name}>
                    {page.name === currentPage ? (
                      <span
                        aria-current="page"
                        className="block rounded px-2 py-2 text-sm font-semibold text-sky-800"
                      >
                        {page.name}
                        <span className="ml-2 text-xs font-normal text-slate-500">
                          Page actuelle
                        </span>
                      </span>
                    ) : (
                      <a
                        href={page.url}
                        className="block rounded px-2 py-2 text-sm text-slate-800 hover:bg-sky-50 hover:text-sky-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-sky-600"
                      >
                        {page.name}
                      </a>
                    )}
                  </li>
                ))}
              </ul>
            ))}
        </div>
      </details>
    </nav>
  );
}
