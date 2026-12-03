import { AlertTriangle, BookOpen, RefreshCw } from 'lucide-react';

interface AiErrorBannerProps {
  error: string;
  onRetry: () => void;
  retrying?: boolean;
  onUseOfflineGuide?: () => void;
  offlineLabel?: string;
}

export function AiErrorBanner({
  error,
  onRetry,
  retrying = false,
  onUseOfflineGuide,
  offlineLabel = 'Load Offline Reference Guide (Non-AI)',
}: AiErrorBannerProps) {
  return (
    <div
      role="alert"
      className="rounded-xl border border-[#E5C7C7] bg-[#FDECEC] p-4 text-[#222222]"
    >
      <div className="flex items-start gap-3">
        <AlertTriangle
          className="h-5 w-5 shrink-0 text-[#B83B3B] mt-0.5"
          aria-hidden="true"
        />
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-[#8E2424]">
            Gemini AI Request Unavailable
          </p>
          <p className="mt-1 text-sm text-[#4A2626] leading-relaxed">{error}</p>
          <div className="mt-3 flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={onRetry}
              disabled={retrying}
              className="inline-flex items-center gap-2 rounded-lg bg-[#181818] px-3.5 py-2 text-xs font-medium text-white hover:bg-[#2E2E2E] disabled:opacity-50 whitespace-nowrap"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${retrying ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              {retrying ? 'Retrying Gemini...' : 'Retry with Gemini'}
            </button>

            {onUseOfflineGuide && (
              <button
                type="button"
                onClick={onUseOfflineGuide}
                className="inline-flex items-center gap-2 rounded-lg border border-[#D4CFC2] bg-white px-3.5 py-2 text-xs font-medium text-[#222222] hover:bg-[#F7F6F2] whitespace-nowrap"
              >
                <BookOpen className="h-3.5 w-3.5 text-[#777777]" aria-hidden="true" />
                {offlineLabel}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
