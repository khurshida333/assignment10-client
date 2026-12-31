// client/src/features/auth/GoogleSignInButton.jsx
import { useEffect, useRef } from "react";

const GOOGLE_CLIENT_ID = import.meta.env?.VITE_GOOGLE_CLIENT_ID ?? "";
const GSI_SCRIPT_ID = "google-identity-services";

export function GoogleSignInButton({ onCredential, disabled = false }) {
  const containerRef = useRef(null);
  const onCredentialRef = useRef(onCredential);

  useEffect(() => {
    onCredentialRef.current = onCredential;
  }, [onCredential]);

  useEffect(() => {
    if (!GOOGLE_CLIENT_ID || !containerRef.current) return undefined;

    function renderButton() {
      const googleAccountsId = window.google?.accounts?.id;
      if (!googleAccountsId || !containerRef.current) return;

      googleAccountsId.initialize({
        client_id: GOOGLE_CLIENT_ID,
        callback: (response) => {
          if (response?.credential) {
            onCredentialRef.current?.(response.credential);
          }
        },
      });

      containerRef.current.innerHTML = "";
      googleAccountsId.renderButton(containerRef.current, {
        theme: "outline",
        size: "large",
        width: "100%",
        text: "continue_with",
      });
    }

    if (window.google?.accounts?.id) {
      renderButton();
      return undefined;
    }

    let script = document.getElementById(GSI_SCRIPT_ID);
    if (!script) {
      script = document.createElement("script");
      script.id = GSI_SCRIPT_ID;
      script.src = "https://accounts.google.com/gsi/client";
      script.async = true;
      script.defer = true;
      document.head.appendChild(script);
    }

    script.addEventListener("load", renderButton);
    return () => {
      script.removeEventListener("load", renderButton);
    };
  }, []);

  if (!GOOGLE_CLIENT_ID) {
    return null;
  }

  return (
    <div
      ref={containerRef}
      className={disabled ? "pointer-events-none opacity-60" : ""}
    />
  );
}
