// client/src/features/auth/ProfilePage.jsx
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useLocation } from "react-router-dom";
import {
  ErrorState,
  LoadingState,
} from "../../components/feedback/StateViews.jsx";
import { customerApi } from "../../lib/api-client.js";

function ProfileForm({ user, onSaved }) {
  const [name, setName] = useState(user.name ?? "");
  const [phone, setPhone] = useState(user.phone ?? "");
  const [photoURL, setPhotoURL] = useState(user.photoURL ?? "");
  const [savedMessage, setSavedMessage] = useState("");

  const updateMutation = useMutation({
    mutationFn: () =>
      customerApi.updateProfile({
        name: name.trim(),
        phone: phone.trim() || null,
        photoURL: photoURL.trim() || null,
      }),
    onSuccess: () => {
      setSavedMessage("Profile updated.");
      onSaved();
    },
  });

  function submit(event) {
    event.preventDefault();
    setSavedMessage("");
    updateMutation.mutate();
  }

  return (
    <>
      {savedMessage ? (
        <p
          role="status"
          className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-900"
        >
          {savedMessage}
        </p>
      ) : null}

      {updateMutation.isError ? (
        <ErrorState
          className="mt-6"
          title="Profile update failed"
          message={updateMutation.error.message}
        />
      ) : null}

      <form
        className="mt-6 space-y-4 rounded-2xl border border-emerald-100 bg-white p-6"
        onSubmit={submit}
      >
        <label className="block text-sm font-medium text-slate-800">
          Full name
          <input
            type="text"
            required
            value={name}
            onChange={(event) => {
              setSavedMessage("");
              setName(event.target.value);
            }}
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2"
          />
        </label>
        <label className="block text-sm font-medium text-slate-800">
          Phone number
          <input
            type="tel"
            value={phone}
            onChange={(event) => {
              setSavedMessage("");
              setPhone(event.target.value);
            }}
            placeholder="+8801XXXXXXXXX"
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2"
          />
        </label>
        <label className="block text-sm font-medium text-slate-800">
          Avatar photo URL
          <input
            type="url"
            value={photoURL}
            onChange={(event) => {
              setSavedMessage("");
              setPhotoURL(event.target.value);
            }}
            placeholder="https://example.com/avatar.png"
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2"
          />
        </label>
        <button
          type="submit"
          disabled={updateMutation.isPending}
          className="w-full rounded-lg bg-emerald-700 px-4 py-2.5 font-semibold text-white hover:bg-emerald-800 disabled:opacity-60"
        >
          {updateMutation.isPending ? "Saving…" : "Save changes"}
        </button>
      </form>
    </>
  );
}

export function ProfilePage() {
  const location = useLocation();
  const queryClient = useQueryClient();

  const profileQuery = useQuery({
    queryKey: ["users", "me"],
    queryFn: ({ signal }) => customerApi.getProfile({ signal }),
    retry: false,
  });

  const user = profileQuery.data?.data?.user ?? null;

  if (profileQuery.isPending) {
    return (
      <main id="main-content" className="mx-auto max-w-2xl px-4 py-12 sm:px-6">
        <LoadingState label="Loading profile…" />
      </main>
    );
  }

  if (profileQuery.isError) {
    if (profileQuery.error.status === 401) {
      return (
        <main
          id="main-content"
          className="mx-auto max-w-2xl px-4 py-12 sm:px-6"
        >
          <h1 className="text-3xl font-bold text-slate-900">Your profile</h1>
          <p className="mt-2 text-sm text-slate-600">
            Sign in to view and update your GreenBasket account details.
          </p>
          <Link
            to="/login"
            state={{ from: location.pathname }}
            className="mt-6 inline-flex rounded-lg bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800"
          >
            Sign in
          </Link>
        </main>
      );
    }

    return (
      <main id="main-content" className="mx-auto max-w-2xl px-4 py-12 sm:px-6">
        <ErrorState
          title="Could not load profile"
          message={profileQuery.error.message}
          onRetry={() => profileQuery.refetch()}
        />
      </main>
    );
  }

  const formKey = [
    user.id ?? user._id ?? user.email ?? "",
    user.name ?? "",
    user.phone ?? "",
    user.photoURL ?? "",
  ].join("|");

  return (
    <main id="main-content" className="mx-auto max-w-2xl px-4 py-12 sm:px-6">
      <h1 className="text-3xl font-bold text-slate-900">Your profile</h1>
      <p className="mt-2 text-sm text-slate-600">
        Account email: <span className="font-medium">{user.email}</span> ·
        Roles:{" "}
        <span className="font-medium">
          {(user.roles ?? []).join(", ") || "customer"}
        </span>
      </p>

      <ProfileForm
        key={formKey}
        user={user}
        onSaved={() => {
          queryClient.invalidateQueries({ queryKey: ["users", "me"] });
          queryClient.invalidateQueries({ queryKey: ["auth", "me"] });
        }}
      />
    </main>
  );
}
