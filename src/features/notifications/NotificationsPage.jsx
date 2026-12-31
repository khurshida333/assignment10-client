//client/src/features/notifications/NotificationsPage.jsx
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import {
  ErrorState,
  LoadingState,
} from "../../components/feedback/StateViews.jsx";
import { customerApi } from "../../lib/api-client.js";

export function NotificationsPage() {
  const [filter, setFilter] = useState("all");
  const queryClient = useQueryClient();

  const notificationsQuery = useQuery({
    queryKey: ["notifications"],
    queryFn: ({ signal }) => customerApi.listNotifications({ signal }),
    retry: false,
  });

  const markOneMutation = useMutation({
    mutationFn: (id) => customerApi.markNotificationRead(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["notifications"] });
    },
  });

  const markAllMutation = useMutation({
    mutationFn: () => customerApi.markAllNotificationsRead(),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["notifications"] });
    },
  });

  if (notificationsQuery.isPending) {
    return (
      <main id="main-content" className="mx-auto max-w-4xl px-4 py-10">
        <LoadingState label="Loading notifications…" />
      </main>
    );
  }

  if (notificationsQuery.isError) {
    return (
      <main id="main-content" className="mx-auto max-w-4xl px-4 py-10">
        <ErrorState
          title="Could not load notifications"
          message={notificationsQuery.error.message}
        />
      </main>
    );
  }

  const allItems = notificationsQuery.data?.data?.items ?? [];
  const unreadCount = notificationsQuery.data?.data?.unreadCount ?? 0;
  const items =
    filter === "unread" ? allItems.filter((n) => !n.isRead) : allItems;

  return (
    <main
      id="main-content"
      className="mx-auto max-w-4xl space-y-6 px-4 py-10 sm:px-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">Notifications</h1>
          <p className="mt-1 text-sm text-slate-600">
            {unreadCount} unread notification{unreadCount === 1 ? "" : "s"}
          </p>
        </div>
        {unreadCount > 0 ? (
          <button
            type="button"
            disabled={markAllMutation.isPending}
            onClick={() => markAllMutation.mutate()}
            className="rounded-lg border border-emerald-200 px-3 py-2 text-sm font-medium text-emerald-900 hover:bg-emerald-50 disabled:opacity-60"
          >
            Mark all as read
          </button>
        ) : null}
      </div>

      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => setFilter("all")}
          className={`rounded-lg px-3 py-1.5 text-sm font-medium ${
            filter === "all"
              ? "bg-emerald-700 text-white"
              : "border border-slate-200 text-slate-700 hover:bg-slate-50"
          }`}
        >
          All ({allItems.length})
        </button>
        <button
          type="button"
          onClick={() => setFilter("unread")}
          className={`rounded-lg px-3 py-1.5 text-sm font-medium ${
            filter === "unread"
              ? "bg-emerald-700 text-white"
              : "border border-slate-200 text-slate-700 hover:bg-slate-50"
          }`}
        >
          Unread ({unreadCount})
        </button>
      </div>

      {items.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-600">
          No notifications to show.
        </div>
      ) : (
        <div className="space-y-3">
          {items.map((item) => (
            <article
              key={item.id}
              className={`rounded-2xl border p-4 ${
                item.isRead
                  ? "border-slate-200 bg-white"
                  : "border-amber-300 bg-amber-50/60"
              }`}
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h2 className="text-base font-semibold text-slate-900">
                    {item.title}
                  </h2>
                  <p className="mt-1 text-sm text-slate-700">{item.message}</p>
                </div>
                {!item.isRead ? (
                  <button
                    type="button"
                    disabled={markOneMutation.isPending}
                    onClick={() => markOneMutation.mutate(item.id)}
                    className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                  >
                    Mark read
                  </button>
                ) : (
                  <span className="text-xs font-medium text-slate-400">
                    Read
                  </span>
                )}
              </div>
              {item.actionUrl ? (
                <Link
                  to={item.actionUrl}
                  className="mt-3 inline-block text-sm font-semibold text-emerald-800 hover:underline"
                >
                  Open →
                </Link>
              ) : null}
            </article>
          ))}
        </div>
      )}
    </main>
  );
}
