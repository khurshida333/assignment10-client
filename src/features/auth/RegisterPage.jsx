// client/src/features/auth/RegisterPage.jsx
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

function validateRegisterForm({ name, email, password }) {
  if (!name.trim()) {
    return "Please enter your full name.";
  }
  if (!email.trim()) {
    return "Please enter your email address.";
  }
  if (
    password.length < 6 ||
    password.length > 128 ||
    !/[A-Z]/.test(password) ||
    !/[a-z]/.test(password)
  ) {
    return "Password must be 6–128 characters and include at least one uppercase and one lowercase letter.";
  }
  return null;
}

export function RegisterPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const queryClient = useQueryClient();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [formError, setFormError] = useState(null);

  const onAuthSuccess = () => {
    queryClient.clear();
    navigate(safeReturnPath(location.state?.from), { replace: true });
  };

  const registerMutation = useMutation({
    mutationFn: () =>
      customerApi.register({
        name: name.trim(),
        email: email.trim(),
        password,
      }),
    onSuccess: onAuthSuccess,
  });

  const googleMutation = useMutation({
    mutationFn: (idToken) => customerApi.loginWithGoogle(idToken),
    onSuccess: onAuthSuccess,
  });

  const isSubmitting = registerMutation.isPending || googleMutation.isPending;

  function submit(event) {
    event.preventDefault();
    const validationMessage = validateRegisterForm({ name, email, password });
    if (validationMessage) {
      setFormError(validationMessage);
      return;
    }
    setFormError(null);
    registerMutation.mutate();
  }

  const errorState = formError
    ? { title: "Registration failed", message: formError }
    : registerMutation.isError
      ? {
          title: "Registration failed",
          message: registerMutation.error.message,
        }
      : googleMutation.isError
        ? {
            title: "Google sign-in failed",
            message: googleMutation.error.message,
          }
        : null;

  return (
    <main id="main-content" className="mx-auto max-w-lg px-4 py-12 sm:px-6">
      <h1 className="text-3xl font-bold text-slate-900">
        Create your GreenBasket account
      </h1>
      <p className="mt-2 text-sm text-slate-600">
        Register as a customer to save items to your cart, place checkouts, and
        track orders.
      </p>
      {errorState ? (
        <ErrorState
          className="mt-6"
          title={errorState.title}
          message={errorState.message}
        />
      ) : null}
      <form
        noValidate
        className="mt-6 space-y-4 rounded-2xl border border-emerald-100 bg-white p-6"
        onSubmit={submit}
      >
        <label className="block text-sm font-medium text-slate-800">
          Full name
          <input
            autoComplete="name"
            type="text"
            required
            value={name}
            onChange={(event) => setName(event.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2"
          />
        </label>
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
            autoComplete="new-password"
            type="password"
            required
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2"
          />
          <span className="mt-1 block text-xs text-slate-500">
            At least 6 characters with both uppercase and lowercase letters.
          </span>
        </label>
        <button
          type="submit"
          disabled={isSubmitting}
          className="w-full rounded-lg bg-emerald-700 px-4 py-2.5 font-semibold text-white hover:bg-emerald-800 disabled:opacity-60"
        >
          {registerMutation.isPending
            ? "Creating account…"
            : googleMutation.isPending
              ? "Signing in with Google…"
              : "Create account"}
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
        Already have an account?{" "}
        <Link
          to="/login"
          state={{ from: location.state?.from }}
          className="font-semibold text-emerald-800 hover:underline"
        >
          Sign in
        </Link>
      </p>
    </main>
  );
}
