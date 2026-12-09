"use client";

import { FormEvent, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import Topbar from "@/components/topbar";
import GoogleSignInButton from "@/components/google-sign-in-button";
import { createClient } from "@/lib/supabase/client";

export default function Login() {
  const router = useRouter();
  const params = useSearchParams();
  const [message, setMessage] = useState(
    params.get("error") === "email_confirmation"
      ? "No pudimos confirmar el correo. Puedes crear tu cuenta de nuevo para solicitar otro enlace."
      : "",
  );
  const [loading, setLoading] = useState(false);
  const next = params.get("next");
  const nextPath = next && next.startsWith("/") && !next.startsWith("//") && !next.includes("\\")
    ? next
    : "/dashboard";

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setMessage("");
    const data = new FormData(event.currentTarget);
    const { error } = await createClient().auth.signInWithPassword({
      email: String(data.get("email")),
      password: String(data.get("password")),
    });
    setLoading(false);
    if (error) {
      setMessage(error.message);
      return;
    }
    router.replace(nextPath);
    router.refresh();
  }

  return (
    <>
      <Topbar />
      <main className="shell formShell">
        <div className="card formCard">
          <span className="eyebrow">CHOPI · TU MERCADO LOCAL</span>
          <h1>Inicia sesión</h1>
          <p className="muted">Entra para seguir tiendas y gestionar tus anuncios.</p>
          <GoogleSignInButton nextPath={nextPath} />
          <div className="authDivider"><span>o entra con tu correo</span></div>
          <form className="formCard innerForm" onSubmit={submit}>
            <label>Correo electrónico<input name="email" type="email" autoComplete="email" required /></label>
            <label>Contraseña<input name="password" type="password" autoComplete="current-password" required /></label>
            <button className="lime full" disabled={loading}>{loading ? "Entrando…" : "Entrar a Chopi"}</button>
          </form>
          <p className="muted"><Link href="/recuperar-contrasena">¿Olvidaste tu contraseña?</Link></p>
          {message && <p className="formError" role="alert">{message}</p>}
          <p className="muted">¿No tienes cuenta? <Link href="/registro">Crea tu cuenta</Link></p>
        </div>
      </main>
    </>
  );
}
