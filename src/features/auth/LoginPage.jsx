// client/src/features/auth/LoginPage.jsx
import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { ErrorState } from "../../components/feedback/StateViews.jsx";
import { customerApi } from "../../lib/api-client.js";
import { GoogleSignInButton } from "./GoogleSignInButton.jsx";

function safeReturnPath(value) {
  return typeof value === "string" &&
    value.startsWith("/") &&
    !value.startsWith("//")
    ? value
    : "/cart";
}

export function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const queryClient = useQueryClient();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const onAuthSuccess = () => {
    queryClient.clear();
    navigate(safeReturnPath(location.state?.from), { replace: true });
  };

  const loginMutation = useMutation({
    mutationFn: () => customerApi.login({ email, password }),
    onSuccess: onAuthSuccess,
  });

  const googleMutation = useMutation({
    mutationFn: (idToken) => customerApi.loginWithGoogle(idToken),
    onSuccess: onAuthSuccess,
  });

  const isSubmitting = loginMutation.isPending || googleMutation.isPending;
  const errorState = loginMutation.isError
    ? { title: "Sign-in failed", message: loginMutation.error.message }
    : googleMutation.isError
      ? {
          title: "Google sign-in failed",
          message: googleMutation.error.message,
        }
      : null;

  function submit(event) {
    event.preventDefault();
    loginMutation.mutate();
  }

  return (
    <main id="main-content" className="mx-auto max-w-lg px-4 py-12 sm:px-6">
      <h1 className="text-3xl font-bold text-slate-900">
        Sign in to GreenBasket
      </h1>
      <p className="mt-2 text-sm text-slate-600">
        Sign in to view your cart and create a checkout.
      </p>
      {errorState ? (
        <ErrorState
          className="mt-6"
          title={errorState.title}
          message={errorState.message}
        />
      ) : null}
      <form
        className="mt-6 space-y-4 rounded-2xl border border-emerald-100 bg-white p-6"
        onSubmit={submit}
      >
        <label className="block text-sm font-medium text-slate-800">
          Email
          <input
            autoComplete="email"
            type="email"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2"
          />
        </label>
        <label className="block text-sm font-medium text-slate-800">
          Password
          <input
            autoComplete="current-password"
            type="password"
            required
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2"
          />
        </label>
        <button
          type="submit"
          disabled={isSubmitting}
          className="w-full rounded-lg bg-emerald-700 px-4 py-2.5 font-semibold text-white hover:bg-emerald-800 disabled:opacity-60"
        >
          {loginMutation.isPending
            ? "Signing in…"
            : googleMutation.isPending
              ? "Signing in with Google…"
              : "Sign in"}
        </button>

        <div className="relative py-1">
          <div
            aria-hidden="true"
            className="absolute inset-0 flex items-center"
          >
            <div className="w-full border-t border-slate-200" />
          </div>
          <div className="relative flex justify-center text-xs uppercase">
            <span className="bg-white px-2 text-slate-500">or</span>
          </div>
        </div>

        <GoogleSignInButton
          disabled={isSubmitting}
          onCredential={(idToken) => googleMutation.mutate(idToken)}
        />
      </form>
      <p className="mt-5 text-sm text-slate-600">
        New to GreenBasket?{" "}
        <Link
          to="/register"
          state={{ from: location.state?.from }}
          className="font-semibold text-emerald-800 hover:underline"
        >
          Create an account
        </Link>
      </p>
      <Link
        to="/shop"
        className="mt-2 inline-block text-sm font-semibold text-emerald-800 hover:underline"
      >
        Continue browsing
      </Link>
    </main>
  );
}
