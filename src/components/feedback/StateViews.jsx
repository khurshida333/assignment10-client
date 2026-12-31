export function LoadingState({ label = "Loading…", className = "" }) {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-busy="true"
      className={`flex items-center justify-center gap-3 rounded-2xl border border-emerald-100 bg-white/80 p-8 text-emerald-900 ${className}`}
    >
      <span
        aria-hidden="true"
        className="inline-block h-5 w-5 animate-spin rounded-full border-2 border-emerald-600 border-t-transparent"
      />
      <span>{label}</span>
    </div>
  );
}

export function ErrorState({
  title = "Something went wrong",
  message,
  onRetry,
  className = "",
}) {
  return (
    <div
      role="alert"
      className={`rounded-2xl border border-rose-200 bg-rose-50 p-6 text-rose-950 ${className}`}
    >
      <h2 className="text-lg font-semibold">{title}</h2>
      <p className="mt-1 text-sm text-rose-800">
        {message ?? "We could not load this content. Please try again."}
      </p>
      {onRetry ? (
        <button
          type="button"
          onClick={onRetry}
          className="mt-4 rounded-lg bg-rose-700 px-4 py-2 text-sm font-medium text-white hover:bg-rose-800"
        >
          Try again
        </button>
      ) : null}
    </div>
  );
}

export function EmptyState({
  title = "Nothing here yet",
  message,
  action,
  className = "",
}) {
  return (
    <div
      className={`rounded-2xl border border-dashed border-emerald-200 bg-white/70 p-8 text-center ${className}`}
    >
      <h2 className="text-lg font-semibold text-slate-900">{title}</h2>
      <p className="mx-auto mt-1 max-w-md text-sm text-slate-600">
        {message ?? "Check back soon or try different filters."}
      </p>
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  );
}

export function NoticeBanner({ children, className = "" }) {
  return (
    <div
      role="note"
      className={`rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-950 ${className}`}
    >
      {children}
    </div>
  );
}
