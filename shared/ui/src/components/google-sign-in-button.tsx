"use client";

import { useState } from "react";
import { createClient } from "@chopi/shared/lib/supabase/client";
import { getAppUrl } from "@chopi/shared/lib/app-urls";

type GoogleSignInButtonProps = {
  nextPath?: string;
};

function getSafeDestination(value: string | undefined, fallback: string) {
  return value && value.startsWith("/") && !value.startsWith("//") && !value.includes("\\")
    ? value
    : fallback;
}

export default function GoogleSignInButton({ nextPath }: GoogleSignInButtonProps) {
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  async function signIn() {
    setLoading(true);
    setMessage("");
    try {
      const app = process.env.NEXT_PUBLIC_CHOPI_APP;
      const fallback = app === "admin" ? "/dashboard" : app === "control" ? "/admin" : "/";
      const destination = getSafeDestination(nextPath, fallback);
      const callbackOrigin = destination.startsWith("/dashboard") ? getAppUrl("admin") : window.location.origin;
      const redirectTo = new URL("/auth/callback", callbackOrigin);
      redirectTo.searchParams.set("next", destination);

      const { error } = await createClient().auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: redirectTo.toString(),
          queryParams: { prompt: "select_account" },
        },
      });

      if (error) setMessage("No se pudo iniciar sesión con Google. Inténtalo de nuevo.");
    } catch {
      setMessage("No se pudo iniciar sesión con Google. Comprueba tu conexión e inténtalo otra vez.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="googleSignIn">
      <button className="googleButton full" type="button" onClick={signIn} disabled={loading}>
        <svg aria-hidden="true" viewBox="0 0 48 48" width="20" height="20">
          <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5Z" transform="translate(0 4)" />
          <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.72 7.18l7.62 5.91c4.45-4.1 7.14-10.14 7.14-17.56Z" transform="translate(0 1)" />
          <path fill="#FBBC05" d="M10.53 28.59a14.4 14.4 0 0 1 0-9.18l-7.98-6.2a23.98 23.98 0 0 0 0 21.58l7.98-6.2Z" transform="translate(0 1)" />
          <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.91-5.79l-7.62-5.91c-2.12 1.42-4.84 2.25-8.29 2.25-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.2C6.51 42.62 14.62 48 24 48Z" />
        </svg>
        {loading ? "Conectando…" : "Continuar con Google"}
      </button>
      {message && <p className="formError" role="alert">{message}</p>}
    </div>
  );
}
