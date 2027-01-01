//client/src/features/seller/SellerApplicationPage.jsx
import { useEffect, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
  EmptyState,
  ErrorState,
  LoadingState,
} from "../../components/feedback/StateViews.jsx";
import { customerApi } from "../../lib/api-client.js";
import { formatBdt } from "../../lib/currency.js";

const INITIAL_FORM = {
  businessName: "",
  storeName: "",
  phone: "",
  street: "",
  area: "",
  city: "",
  postalCode: "",
  documentUrl: "",
};

function getCallbackMessage(status) {
  if (status === "cancel") {
    return "Onboarding payment was cancelled. You can retry whenever you're ready.";
  }
  if (status === "fail") {
    return "Onboarding payment failed. Please try again.";
  }
  return null;
}

export function SellerApplicationPage() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [form, setForm] = useState(INITIAL_FORM);
  const [replyText, setReplyText] = useState({});
  const [stayAsCustomerChoice, setStayAsCustomerChoice] = useState({});
  const handledSuccessRef = useRef(false);

  const callbackStatus = searchParams.get("onboarding");
  const callbackAppId = searchParams.get("applicationId");
  const callbackNotice = getCallbackMessage(callbackStatus);

  const appsQuery = useQuery({
    queryKey: ["seller-applications", "mine"],
    queryFn: ({ signal }) => customerApi.listSellerApplications({ signal }),
    retry: false,
  });

  const submitMutation = useMutation({
    mutationFn: (payload) => customerApi.submitSellerApplication(payload),
    onSuccess: async () => {
      setForm(INITIAL_FORM);
      await queryClient.invalidateQueries({
        queryKey: ["seller-applications", "mine"],
      });
    },
  });

  const replyMutation = useMutation({
    mutationFn: ({ applicationId, message }) =>
      customerApi.replySellerApplication(applicationId, { message }),
    onSuccess: async (_res, { applicationId }) => {
      setReplyText((prev) => ({ ...prev, [applicationId]: "" }));
      await queryClient.invalidateQueries({
        queryKey: ["seller-applications", "mine"],
      });
    },
  });

  const completeCallbackMutation = useMutation({
    mutationFn: (applicationId) =>
      customerApi.completeSellerOnboardingPayment(applicationId),
    onSuccess: async () => {
      setSearchParams({}, { replace: true });
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: ["seller-applications", "mine"],
        }),
        queryClient.invalidateQueries({ queryKey: ["auth", "me"] }),
      ]);
      navigate("/manager", { replace: true });
    },
    onError: () => {
      handledSuccessRef.current = false;
      setSearchParams({}, { replace: true });
    },
  });

  const activateMutation = useMutation({
    mutationFn: async (applicationId) => {
      const initRes =
        await customerApi.initSellerOnboardingPayment(applicationId);
      const gatewayUrl = initRes?.data?.payment?.gatewayUrl;
      if (typeof gatewayUrl === "string" && /^https?:\/\//i.test(gatewayUrl)) {
        window.location.assign(gatewayUrl);
        return { redirected: true };
      }
      return customerApi.completeSellerOnboardingPayment(applicationId);
    },
    onSuccess: async (result) => {
      if (result?.redirected) return;
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: ["seller-applications", "mine"],
        }),
        queryClient.invalidateQueries({ queryKey: ["auth", "me"] }),
      ]);
      navigate("/manager", { replace: true });
    },
  });

  useEffect(() => {
    if (
      callbackStatus === "success" &&
      callbackAppId &&
      !handledSuccessRef.current &&
      !completeCallbackMutation.isPending &&
      !activateMutation.isPending
    ) {
      handledSuccessRef.current = true;
      completeCallbackMutation.mutate(callbackAppId);
    }
  }, [
    callbackStatus,
    callbackAppId,
    completeCallbackMutation,
    activateMutation.isPending,
  ]);

  const handleSubmit = (event) => {
    event.preventDefault();
    submitMutation.mutate({
      businessName: form.businessName,
      storeName: form.storeName,
      phone: form.phone,
      address: {
        street: form.street,
        area: form.area || null,
        city: form.city,
        postalCode: form.postalCode || null,
        country: "Bangladesh",
      },
      documentUrl: form.documentUrl || null,
    });
  };

  const applications = appsQuery.data?.data?.items ?? [];

  return (
    <main
      id="main-content"
      className="mx-auto max-w-5xl space-y-8 px-4 py-10 sm:px-6"
    >
      <div>
        <h1 className="text-3xl font-bold text-slate-900">Become a Seller</h1>
        <p className="mt-1 text-sm text-slate-600">
          Apply to open your store on GreenBasket, reply to review requests, and
          complete onboarding payment to activate your store manager access.
        </p>
      </div>

      {callbackNotice ? (
        <ErrorState
          title="Onboarding payment status"
          message={callbackNotice}
          actionLabel="Dismiss"
          onAction={() => setSearchParams({}, { replace: true })}
        />
      ) : null}

      {completeCallbackMutation.isError ? (
        <ErrorState
          title="Could not finalize seller activation"
          message={completeCallbackMutation.error.message}
        />
      ) : null}

      {submitMutation.isError ? (
        <ErrorState
          title="Could not submit application"
          message={submitMutation.error.message}
        />
      ) : null}

      <section className="rounded-2xl border border-emerald-100 bg-white p-6">
        <h2 className="text-xl font-semibold text-slate-900">
          New seller application
        </h2>
        <form
          className="mt-4 grid gap-4 sm:grid-cols-2"
          onSubmit={handleSubmit}
        >
          <label className="text-sm font-medium text-slate-800">
            Business name
            <input
              required
              value={form.businessName}
              onChange={(e) =>
                setForm((p) => ({ ...p, businessName: e.target.value }))
              }
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2"
            />
          </label>
          <label className="text-sm font-medium text-slate-800">
            Store name
            <input
              required
              value={form.storeName}
              onChange={(e) =>
                setForm((p) => ({ ...p, storeName: e.target.value }))
              }
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2"
            />
          </label>
          <label className="text-sm font-medium text-slate-800">
            Contact phone
            <input
              required
              value={form.phone}
              onChange={(e) =>
                setForm((p) => ({ ...p, phone: e.target.value }))
              }
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2"
            />
          </label>
          <label className="text-sm font-medium text-slate-800">
            Document URL (optional)
            <input
              type="url"
              value={form.documentUrl}
              onChange={(e) =>
                setForm((p) => ({ ...p, documentUrl: e.target.value }))
              }
              placeholder="https://..."
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2"
            />
          </label>
          <label className="text-sm font-medium text-slate-800 sm:col-span-2">
            Street address
            <input
              required
              value={form.street}
              onChange={(e) =>
                setForm((p) => ({ ...p, street: e.target.value }))
              }
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2"
            />
          </label>
          <label className="text-sm font-medium text-slate-800">
            Area
            <input
              value={form.area}
              onChange={(e) => setForm((p) => ({ ...p, area: e.target.value }))}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2"
            />
          </label>
          <label className="text-sm font-medium text-slate-800">
            City
            <input
              required
              value={form.city}
              onChange={(e) => setForm((p) => ({ ...p, city: e.target.value }))}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2"
            />
          </label>
          <div className="sm:col-span-2">
            <button
              type="submit"
              disabled={submitMutation.isPending}
              className="rounded-lg bg-emerald-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-60"
            >
              {submitMutation.isPending
                ? "Submitting…"
                : "Submit seller application"}
            </button>
          </div>
        </form>
      </section>

      <section className="space-y-4">
        <h2 className="text-xl font-bold text-slate-900">Your applications</h2>
        {appsQuery.isPending ? (
          <LoadingState label="Loading applications…" />
        ) : appsQuery.isError ? (
          <ErrorState
            title="Could not load applications"
            message={appsQuery.error.message}
          />
        ) : applications.length === 0 ? (
          <EmptyState
            title="No applications yet"
            message="Submit the form above to apply for store manager activation."
          />
        ) : (
          applications.map((app) => (
            <article
              key={app.id}
              className="space-y-3 rounded-2xl border border-emerald-100 bg-white p-5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-lg font-semibold text-slate-900">
                    {app.storeName} ({app.businessName})
                  </h3>
                  <p className="text-xs text-slate-600">
                    Status: <strong className="uppercase">{app.status}</strong>
                    {app.approvedFeeAmount != null
                      ? ` · Onboarding fee: ${formatBdt(app.approvedFeeAmount)}`
                      : ""}
                  </p>
                </div>
                {app.status === "approved" ? (
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={
                        activateMutation.isPending ||
                        completeCallbackMutation.isPending
                      }
                      onClick={() => activateMutation.mutate(app.id)}
                      className="rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-60"
                    >
                      {activateMutation.isPending ||
                      completeCallbackMutation.isPending
                        ? "Activating store…"
                        : "Pay onboarding fee & become seller"}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setStayAsCustomerChoice((prev) => ({
                          ...prev,
                          [app.id]: true,
                        }))
                      }
                      className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                    >
                      Remain as customer
                    </button>
                  </div>
                ) : null}
              </div>

              {stayAsCustomerChoice[app.id] && app.status === "approved" ? (
                <p className="text-xs text-slate-600">
                  Got it—you remain a customer for now. You can come back
                  anytime to pay the onboarding fee and open your Seller
                  Dashboard.
                </p>
              ) : null}

              {app.adminNote ? (
                <p className="rounded-xl bg-amber-50 p-3 text-sm text-amber-950">
                  Reviewer note: {app.adminNote}
                </p>
              ) : null}

              {app.messages?.length ? (
                <ul className="space-y-1.5 border-t border-slate-100 pt-3 text-sm">
                  {app.messages.map((m) => (
                    <li key={m.id} className="text-slate-700">
                      <span className="font-semibold capitalize">
                        {m.senderRole}:
                      </span>{" "}
                      {m.message}
                    </li>
                  ))}
                </ul>
              ) : null}

              {app.status === "needs_info" || app.status === "pending" ? (
                <div className="flex gap-2 pt-2">
                  <input
                    type="text"
                    value={replyText[app.id] ?? ""}
                    onChange={(e) =>
                      setReplyText((prev) => ({
                        ...prev,
                        [app.id]: e.target.value,
                      }))
                    }
                    placeholder="Reply with additional details…"
                    className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                  <button
                    type="button"
                    disabled={
                      replyMutation.isPending ||
                      !(replyText[app.id] ?? "").trim()
                    }
                    onClick={() =>
                      replyMutation.mutate({
                        applicationId: app.id,
                        message: replyText[app.id].trim(),
                      })
                    }
                    className="rounded-lg border border-emerald-700 px-4 py-2 text-sm font-semibold text-emerald-800 hover:bg-emerald-50 disabled:opacity-50"
                  >
                    Send reply
                  </button>
                </div>
              ) : null}
            </article>
          ))
        )}
      </section>
    </main>
  );
}