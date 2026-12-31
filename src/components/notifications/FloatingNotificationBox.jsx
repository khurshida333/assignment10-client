// client/src/components/notifications/FloatingNotificationBox.jsx
import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { customerApi } from "../../lib/api-client.js";

function getDismissKey(userId) {
  return `gb_dismissed_popups_${userId}`;
}

function readDismissed(userId) {
  if (!userId) return [];
  try {
    const raw = sessionStorage.getItem(getDismissKey(userId));
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function FloatingNotificationBox() {
  const meQuery = useQuery({
    queryKey: ["auth", "me"],
    queryFn: ({ signal }) => customerApi.getCurrentUser({ signal }),
    retry: false,
    staleTime: 60_000,
  });

  const user = meQuery.data?.data?.user ?? null;
  const userId = user?.id ?? null;

  const [dismissedByUser, setDismissedByUser] = useState({});

  const dismissedIds = useMemo(() => {
    if (!userId) return [];
    return dismissedByUser[userId] ?? readDismissed(userId);
  }, [dismissedByUser, userId]);

  const notificationsQuery = useQuery({
    queryKey: ["notifications"],
    queryFn: ({ signal }) => customerApi.listNotifications({ signal }),
    enabled: Boolean(userId),
    refetchInterval: 30_000,
    retry: false,
  });

  const activeNotification = useMemo(() => {
    const items = notificationsQuery.data?.data?.items ?? [];
    return items.find((n) => !n.isRead && !dismissedIds.includes(n.id)) ?? null;
  }, [notificationsQuery.data, dismissedIds]);

  if (!userId || !activeNotification) {
    return null;
  }

  const dismissForSession = () => {
    const next = [...new Set([...dismissedIds, activeNotification.id])];
    setDismissedByUser((prev) => ({ ...prev, [userId]: next }));
    try {
      sessionStorage.setItem(getDismissKey(userId), JSON.stringify(next));
    } catch {
      // ignore storage errors
    }
  };

  return (
    <aside
      role="alert"
      aria-live="assertive"
      className="fixed bottom-5 right-5 z-50 w-80 max-w-[calc(100vw-2rem)] rounded-2xl border border-amber-300 bg-white p-4 shadow-2xl"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-amber-700">
            New Notification
          </p>
          <h3 className="mt-0.5 text-sm font-bold text-slate-900">
            {activeNotification.title}
          </h3>
        </div>
        <button
          type="button"
          onClick={dismissForSession}
          aria-label="Close notification popup"
          className="rounded-lg p-1 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
        >
          ×
        </button>
      </div>
      <p className="mt-2 text-xs leading-relaxed text-slate-700">
        {activeNotification.message}
      </p>
      <div className="mt-3 flex items-center gap-2">
        {activeNotification.actionUrl ? (
          <Link
            to={activeNotification.actionUrl}
            onClick={dismissForSession}
            className="rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800"
          >
            View Details
          </Link>
        ) : null}
        <Link
          to="/notifications"
          onClick={dismissForSession}
          className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
        >
          All Notifications
        </Link>
      </div>
    </aside>
  );
}