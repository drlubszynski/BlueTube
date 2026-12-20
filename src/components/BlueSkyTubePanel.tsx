import { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown, Copy, RotateCcw } from 'lucide-react';
import {
  ComputedGeometry,
  DiagramElementFocus,
  getElementHighlightConfig,
} from '../utils/implantGeometry';
import { SmoothDrawer } from './SmoothDrawer';

interface BlueSkyTubePanelProps {
  geometry: ComputedGeometry;
  theme: 'light' | 'dark';
  highlightedElement?: DiagramElementFocus | null;
  hasModifiedTube?: boolean;
  onResetTubeParams: () => void;
}

type CopyFieldKey = 'diameter' | 'height' | 'offset' | 'all';
type CopyFeedback = { key: CopyFieldKey; success: boolean } | null;

export function BlueSkyTubePanel({
  geometry,
  theme,
  highlightedElement = null,
  hasModifiedTube = false,
  onResetTubeParams,
}: BlueSkyTubePanelProps) {
  const [isOpen, setIsOpen] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 1024 : true,
  );
  const [copyFeedback, setCopyFeedback] = useState<CopyFeedback>(null);
  const feedbackTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const { blueSkyPlan } = geometry;
  const highlightConfig = getElementHighlightConfig(highlightedElement);
  const isPanelHighlighted = Boolean(highlightConfig?.params.includes('bspPanel'));

  useEffect(
    () => () => {
      if (feedbackTimer.current !== null) clearTimeout(feedbackTimer.current);
    },
    [],
  );

  const showCopyFeedback = (key: CopyFieldKey, success: boolean) => {
    if (feedbackTimer.current !== null) clearTimeout(feedbackTimer.current);
    setCopyFeedback({ key, success });
    feedbackTimer.current = setTimeout(
      () => setCopyFeedback((current) => (current?.key === key ? null : current)),
      success ? 1800 : 6000,
    );
  };

  const copyWithFallback = (text: string) => {
    const textarea = document.createElement('textarea');
    const activeElement =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.top = '0';
    textarea.style.left = '0';
    textarea.style.width = '1px';
    textarea.style.height = '1px';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    try {
      textarea.select();
      return document.execCommand('copy');
    } finally {
      textarea.remove();
      activeElement?.focus();
    }
  };

  const copyText = async (text: string, key: CopyFieldKey) => {
    try {
      if (navigator.clipboard?.writeText) {
        try {
          await navigator.clipboard.writeText(text);
        } catch {
          if (!copyWithFallback(text)) throw new Error('Clipboard copy was rejected');
        }
      } else if (!copyWithFallback(text)) {
        throw new Error('Clipboard copy is unavailable');
      }
      showCopyFeedback(key, true);
    } catch (error: unknown) {
      console.error('Unable to copy Blue Sky Plan parameters to the clipboard:', error);
      showCopyFeedback(key, false);
    }
  };

  const holeStr = blueSkyPlan.guideHoleDiameterMm.toFixed(2);
  const heightStr = blueSkyPlan.sleeveHeightMm.toFixed(2);
  const offsetStr = blueSkyPlan.guideOffsetMm.toFixed(2);

  const handleCopyAll = () => {
    const summary = `Diamètre du trou de guidage: ${holeStr} mm | Hauteur du tube: ${heightStr} mm | Décalage du guide: ${offsetStr} mm`;
    void copyText(summary, 'all');
  };

  const isDark = theme === 'dark';

  return (
    <section
      aria-label="Blue Sky Plan — Tube de guidage logiciel"
      data-testid="bsp-tube-panel"
      className={`bsp-tube-panel w-full overflow-hidden rounded-xl border shadow-xs ${
        isPanelHighlighted ? 'param-highlight-ring' : ''
      }`}
    >
      {/* Results header */}
      <div
        className={`bsp-tube-header flex flex-wrap items-center justify-between gap-2 pr-3.5 ${
          isOpen ? 'border-b' : ''
        }`}
      >
        <button
          type="button"
          onClick={() => setIsOpen((o) => !o)}
          aria-expanded={isOpen}
          aria-controls="blue-sky-tube-values"
          aria-label="Afficher ou masquer le tube de guidage logiciel"
          data-testid="bsp-tube-toggle"
          className="flex min-w-0 flex-1 items-center justify-between gap-2 px-3.5 py-2 text-left"
        >
          <span className="flex min-w-0 items-center gap-2">
            <ChevronDown
              className={`h-4 w-4 shrink-0 transition-transform duration-200 ${
                isDark ? 'text-sky-300' : 'text-sky-700'
              } ${isOpen ? 'rotate-180' : ''}`}
              aria-hidden="true"
            />
            <span className="min-w-0 flex flex-wrap items-baseline gap-x-2">
              <span
                role="heading"
                aria-level={3}
                className="text-xs font-bold tracking-tight sm:text-sm"
              >
                Tube de guidage logiciel
              </span>
              <span
                className={`text-[10.5px] font-semibold ${
                  isDark ? 'text-sky-200/85' : 'text-sky-800/85'
                }`}
              >
                Blue Sky Plan
              </span>
            </span>
          </span>

          <span className="bsp-text-secondary hidden sm:inline shrink-0 text-[10.5px] font-medium">
            {blueSkyPlan.hasSleeve
              ? blueSkyPlan.sleeveSeating === 'above'
                ? `Douille (-${blueSkyPlan.sleeveLipThicknessMm.toFixed(1)} mm)`
                : 'Douille à fleur'
              : 'Sans douille (résine)'}
          </span>
        </button>

        <div className="flex items-center gap-1.5 shrink-0 py-1.5">
          <button
            type="button"
            onClick={onResetTubeParams}
            disabled={!hasModifiedTube}
            aria-hidden={!hasModifiedTube}
            tabIndex={hasModifiedTube ? 0 : -1}
            data-testid="bsp-reset-tube-btn"
            className={`bsp-tube-field inline-flex min-h-11 items-center justify-center gap-1 rounded-md border px-2.5 text-xs font-medium transition-opacity duration-150 ${
              hasModifiedTube ? 'hover:border-sky-600' : 'hidden'
            }`}
          >
            <RotateCcw className="h-3 w-3" aria-hidden="true" />
            Réinit.
          </button>

          <button
            type="button"
            onClick={handleCopyAll}
            data-testid="bsp-copy-all-btn"
            aria-label="Copier les trois paramètres Blue Sky Plan"
            className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-md border border-sky-700 bg-sky-700 px-3 text-xs font-semibold text-white transition-colors hover:bg-sky-800"
          >
            {copyFeedback?.key === 'all' && copyFeedback.success ? (
              <>
                <Check className="h-3 w-3" aria-hidden="true" />
                Valeurs copiées
              </>
            ) : copyFeedback?.key === 'all' ? (
              'Réessayer'
            ) : (
              <>
                <Copy className="h-3 w-3" aria-hidden="true" />
                Tout copier
              </>
            )}
          </button>
        </div>
      </div>

      {!isOpen && (
        <dl
          aria-label="Résumé des paramètres du tube de guidage"
          className="grid grid-cols-3 gap-2 border-t px-3 py-2.5 lg:hidden"
        >
          <div className="min-w-0">
            <dt className="text-xs font-medium leading-tight text-slate-600">Ø trou</dt>
            <dd className="font-mono-tabular mt-0.5 whitespace-nowrap text-sm font-semibold">
              {holeStr.replace('.', ',')} mm
            </dd>
          </div>
          <div className="min-w-0">
            <dt className="text-xs font-medium leading-tight text-slate-600">Hauteur</dt>
            <dd className="font-mono-tabular mt-0.5 whitespace-nowrap text-sm font-semibold">
              {heightStr.replace('.', ',')} mm
            </dd>
          </div>
          <div className="min-w-0">
            <dt className="text-xs font-medium leading-tight text-slate-600">Décalage</dt>
            <dd className="font-mono-tabular mt-0.5 whitespace-nowrap text-sm font-semibold">
              {offsetStr.replace('.', ',')} mm
            </dd>
          </div>
        </dl>
      )}

      {copyFeedback && (
        <div
          role={copyFeedback.success ? 'status' : 'alert'}
          aria-live={copyFeedback.success ? 'polite' : 'assertive'}
          className={`px-3.5 py-1 text-right text-xs font-semibold ${
            copyFeedback.success
              ? isDark
                ? 'text-emerald-300'
                : 'text-emerald-700'
              : isDark
                ? 'text-rose-300'
                : 'text-rose-700'
          }`}
        >
          {copyFeedback.success
            ? copyFeedback.key === 'all'
              ? 'Les trois valeurs ont été copiées.'
              : 'Valeur copiée.'
            : 'Copie impossible. Réessayez ou copiez la valeur manuellement.'}
        </div>
      )}

      {/* Responsive 3-Column Autonomous Blue Sky Plan Values Drawer */}
      <SmoothDrawer open={isOpen} id="blue-sky-tube-values">
        <div className="space-y-2 px-3.5 py-3">
          <div className="grid grid-cols-3 gap-2">
            {/* 1. Diamètre du trou de guidage */}
            <div className="flex min-w-0 flex-col gap-1.5">
              <div className="text-xs font-semibold leading-tight">
                Ø trou de guidage
              </div>
              <button
                type="button"
                onClick={() => void copyText(holeStr, 'diameter')}
                aria-label={`Copier le diamètre du trou de guidage : ${holeStr} mm`}
                title="Diamètre du trou de guidage — cliquer pour copier (mm)"
                className="bsp-tube-field group flex min-h-11 min-w-0 items-center justify-between gap-1 rounded-lg border px-1.5 text-[13px] transition-colors hover:border-sky-600 sm:px-2.5"
              >
                <span
                  data-testid="bsp-hole-diameter"
                  className="font-mono-tabular min-w-0 whitespace-nowrap font-semibold"
                >
                  {holeStr.replace('.', ',')} mm
                </span>
                {copyFeedback?.key === 'diameter' && copyFeedback.success ? (
                  <Check className="h-3.5 w-3.5 shrink-0 text-emerald-500" aria-hidden="true" />
                ) : (
                  <Copy
                    className="h-3.5 w-3.5 shrink-0 opacity-60 group-hover:text-sky-500 group-hover:opacity-100"
                    aria-hidden="true"
                  />
                )}
              </button>
            </div>

            {/* 2. Hauteur */}
            <div className="flex min-w-0 flex-col gap-1.5">
              <div className="text-xs font-semibold leading-tight">
                Hauteur du tube
              </div>
              <button
                type="button"
                onClick={() => void copyText(heightStr, 'height')}
                aria-label={`Copier la hauteur : ${heightStr} mm`}
                title="Hauteur — cliquer pour copier (mm)"
                className="bsp-tube-field group flex min-h-11 min-w-0 items-center justify-between gap-1 rounded-lg border px-1.5 text-[13px] transition-colors hover:border-sky-600 sm:px-2.5"
              >
                <span
                  data-testid="bsp-sleeve-height"
                  className="font-mono-tabular min-w-0 whitespace-nowrap font-semibold"
                >
                  {heightStr.replace('.', ',')} mm
                </span>
                {copyFeedback?.key === 'height' && copyFeedback.success ? (
                  <Check className="h-3.5 w-3.5 shrink-0 text-emerald-500" aria-hidden="true" />
                ) : (
                  <Copy
                    className="h-3.5 w-3.5 shrink-0 opacity-60 group-hover:text-sky-500 group-hover:opacity-100"
                    aria-hidden="true"
                  />
                )}
              </button>
            </div>

            {/* 3. Décalage */}
            <div className="flex min-w-0 flex-col gap-1.5">
              <div className="text-xs font-semibold leading-tight">
                Décalage du guide
              </div>
              <button
                type="button"
                onClick={() => void copyText(offsetStr, 'offset')}
                aria-label={`Copier le décalage : ${offsetStr} mm`}
                title="Décalage — cliquer pour copier (mm)"
                className="bsp-tube-field group flex min-h-11 min-w-0 items-center justify-between gap-1 rounded-lg border px-1.5 text-[13px] transition-colors hover:border-sky-600 sm:px-2.5"
              >
                <span
                  data-testid="bsp-guide-offset"
                  className={`font-mono-tabular min-w-0 whitespace-nowrap font-bold ${
                    isDark ? 'text-sky-300' : 'text-sky-700'
                  }`}
                >
                  {offsetStr.replace('.', ',')} mm
                </span>
                {copyFeedback?.key === 'offset' && copyFeedback.success ? (
                  <Check className="h-3.5 w-3.5 shrink-0 text-emerald-500" aria-hidden="true" />
                ) : (
                  <Copy
                    className="h-3.5 w-3.5 shrink-0 opacity-60 group-hover:text-sky-500 group-hover:opacity-100"
                    aria-hidden="true"
                  />
                )}
              </button>
            </div>
          </div>

        </div>
      </SmoothDrawer>
    </section>
  );
}
