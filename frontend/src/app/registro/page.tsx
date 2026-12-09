"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Topbar from "@/components/topbar";
import GoogleSignInButton from "@/components/google-sign-in-button";
import { createClient } from "@/lib/supabase/client";

export default function Register() {
  const router = useRouter();
  const [message, setMessage] = useState("");
  const [pendingEmail, setPendingEmail] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setMessage("");

    const data = new FormData(event.currentTarget);
    const email = String(data.get("email")).trim();
    const supabase = createClient();
    const { data: authData, error } = await supabase.auth.signUp({
      email,
      password: String(data.get("password")),
      options: {
        emailRedirectTo: `${window.location.origin}/auth/callback?next=/dashboard/settings`,
        data: {
          username: String(data.get("username")).toLowerCase(),
          display_name: String(data.get("name")),
        },
      },
    });

    setLoading(false);
    if (error) {
      setMessage(error.message);
      return;
    }
    if (!authData.session) {
      setPendingEmail(email);
      setMessage("Revisa tu correo para confirmar la cuenta y activar tu tienda.");
      return;
    }
    router.replace("/dashboard/settings");
    router.refresh();
  }

  async function resendConfirmation() {
    if (!pendingEmail || loading) return;
    setLoading(true);
    setMessage("");
    const { error } = await createClient().auth.resend({
      type: "signup",
      email: pendingEmail,
      options: { emailRedirectTo: `${window.location.origin}/auth/callback?next=/dashboard/settings` },
    });
    setLoading(false);
    setMessage(error ? error.message : "Si la cuenta necesita confirmación, enviaremos un nuevo enlace.");
  }

  return (
    <>
      <Topbar />
      <main className="shell formShell">
        <div className="card formCard">
          <span className="eyebrow">ÚNETE A CHOPI</span>
          <h1>Abre tu tienda</h1>
          <p className="muted">Crea una cuenta para publicar y conectar con compradores.</p>
          <GoogleSignInButton nextPath="/dashboard/settings" />
          <div className="authDivider"><span>o regístrate con correo</span></div>
          <form className="formCard innerForm" onSubmit={submit}>
            <label>Nombre de tienda<input required name="name" autoComplete="name" /></label>
            <label>Usuario<input required name="username" pattern="[a-zA-Z0-9_]{3,30}" autoComplete="username" /></label>
            <label>Correo electrónico<input required type="email" name="email" autoComplete="email" /></label>
            <label>Contraseña<input required type="password" minLength={8} name="password" autoComplete="new-password" /></label>
            <button className="lime full" disabled={loading}>{loading ? "Creando…" : "Crear cuenta"}</button>
          </form>
          {message && <p className="formNotice" role="status">{message}</p>}
          {pendingEmail && <button className="secondary full" onClick={resendConfirmation} disabled={loading}>
            {loading ? "Enviando…" : "Reenviar correo de confirmación"}
          </button>}
          <p className="muted">¿Ya tienes cuenta? <Link href="/login">Inicia sesión</Link></p>
        </div>
      </main>
    </>
  );
}
