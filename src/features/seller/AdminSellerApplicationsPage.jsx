import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  EmptyState,
  ErrorState,
  LoadingState,
} from "../../components/feedback/StateViews.jsx";
import { customerApi } from "../../lib/api-client.js";

export function AdminSellerApplicationsPage() {
  const queryClient = useQueryClient();
  const [notes, setNotes] = useState({});

  const queueQuery = useQuery({
    queryKey: ["admin", "seller-applications"],
    queryFn: ({ signal }) =>
      customerApi.listAdminSellerApplications({ signal }),
    retry: false,
  });

  const reviewMutation = useMutation({
    mutationFn: ({ applicationId, decision, note }) =>
      customerApi.reviewSellerApplication(applicationId, { decision, note }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: ["admin", "seller-applications"],
      });
    },
  });

  const items = queueQuery.data?.data?.items ?? [];

  return (
    <main
      id="main-content"
      className="mx-auto max-w-6xl space-y-6 px-4 py-10 sm:px-6"
    >
      <div>
        <h1 className="text-3xl font-bold text-slate-900">
          Seller Applications Review
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Request more info, approve with onboarding fee snapshot, or reject
          applications.
        </p>
      </div>

      {queueQuery.isPending ? (
        <LoadingState label="Loading seller review queue…" />
      ) : queueQuery.isError ? (
        <ErrorState
          title="Could not load seller applications"
          message={queueQuery.error.message}
        />
      ) : items.length === 0 ? (
        <EmptyState
          title="No seller applications"
          message="There are currently no seller applications to review."
        />
      ) : (
        <div className="space-y-4">
          {items.map((app) => {
            const note = notes[app.id] ?? "";
            return (
              <article
                key={app.id}
                className="space-y-3 rounded-2xl border border-emerald-100 bg-white p-5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-lg font-semibold text-slate-900">
                      {app.storeName} — {app.businessName}
                    </h2>
                    <p className="text-xs text-slate-600">
                      Phone: {app.phone} · City: {app.address?.city} · Status:{" "}
                      <strong className="uppercase">{app.status}</strong>
                    </p>
                  </div>
                </div>

                {app.documentUrl ? (
                  <p className="text-xs text-emerald-800">
                    Document:{" "}
                    <a
                      href={app.documentUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="underline"
                    >
                      {app.documentUrl}
                    </a>
                  </p>
                ) : null}

                <input
                  type="text"
                  value={note}
                  onChange={(e) =>
                    setNotes((prev) => ({ ...prev, [app.id]: e.target.value }))
                  }
                  placeholder="Reviewer note or rejection reason…"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />

                {app.status !== "activated" ? (
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      disabled={reviewMutation.isPending}
                      onClick={() =>
                        reviewMutation.mutate({
                          applicationId: app.id,
                          decision: "approve",
                          note,
                        })
                      }
                      className="rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-50"
                    >
                      Approve
                    </button>
                    <button
                      type="button"
                      disabled={reviewMutation.isPending}
                      onClick={() =>
                        reviewMutation.mutate({
                          applicationId: app.id,
                          decision: "needs_info",
                          note,
                        })
                      }
                      className="rounded-lg border border-amber-400 bg-amber-50 px-4 py-2 text-sm font-semibold text-amber-900 hover:bg-amber-100 disabled:opacity-50"
                    >
                      Request info
                    </button>
                    <button
                      type="button"
                      disabled={reviewMutation.isPending || !note.trim()}
                      onClick={() =>
                        reviewMutation.mutate({
                          applicationId: app.id,
                          decision: "reject",
                          note: note.trim(),
                        })
                      }
                      className="rounded-lg border border-rose-300 px-4 py-2 text-sm font-semibold text-rose-800 hover:bg-rose-50 disabled:opacity-50"
                    >
                      Reject
                    </button>
                  </div>
                ) : null}
              </article>
            );
          })}
        </div>
      )}
    </main>
  );
}
