"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { ArrowRight, LockKeyhole, X } from "lucide-react";
import Topbar from "@chopi/shared/components/topbar";
import GoogleSignInButton from "@chopi/shared/components/google-sign-in-button";
import AuthBenefits from "@chopi/shared/components/auth-benefits";
import { createClient } from "@chopi/shared/lib/supabase/client";
import { getAppUrl } from "@chopi/shared/lib/app-urls";
import { getAuthErrorMessage } from "@chopi/shared/lib/auth-errors";

export default function Register() {
  const [message, setMessage] = useState("");
  const [pendingEmail, setPendingEmail] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setMessage("");

    const data = new FormData(event.currentTarget);
    const email = String(data.get("email")).trim();
    try {
      const { data: authData, error } = await createClient().auth.signUp({
        email,
        password: String(data.get("password")),
        options: {
          emailRedirectTo: `${getAppUrl("admin")}/auth/callback?next=/dashboard/settings`,
          data: {
            username: String(data.get("username")).toLowerCase(),
            display_name: String(data.get("name")),
          },
        },
      });
      if (error) {
        setMessage(getAuthErrorMessage(error, "No pudimos crear tu cuenta. Comprueba tus datos e inténtalo otra vez."));
        return;
      }
      if (!authData.session) {
        setPendingEmail(email);
        setMessage("Revisa tu correo para confirmar la cuenta y activar tu tienda.");
        return;
      }
      window.location.assign(`${getAppUrl("admin")}/login?next=${encodeURIComponent("/dashboard/settings")}`);
    } catch {
      setMessage("No pudimos crear la cuenta. Comprueba tu conexión e inténtalo otra vez.");
    } finally {
      setLoading(false);
    }
  }

  async function resendConfirmation() {
    if (!pendingEmail || loading) return;
    setLoading(true);
    setMessage("");
    try {
      const { error } = await createClient().auth.resend({
        type: "signup",
        email: pendingEmail,
        options: { emailRedirectTo: `${getAppUrl("admin")}/auth/callback?next=/dashboard/settings` },
      });
      setMessage(error
        ? getAuthErrorMessage(error, "No pudimos reenviar el correo. Inténtalo de nuevo más tarde.")
        : "Si la cuenta necesita confirmación, enviaremos un nuevo enlace.");
    } catch {
      setMessage("No pudimos reenviar el correo. Comprueba tu conexión e inténtalo otra vez.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <Topbar />
      <main className="shell formShell authPage">
        <section className="card formCard authPanel" aria-labelledby="authTitle">
          <Link className="authClose" href="/" aria-label="Cerrar e ir al inicio"><X size={21} /></Link>
          <header className="authPanelHeader"><h1 id="authTitle">Crea tu cuenta en Chopi</h1><p><LockKeyhole size={15} /> Empieza a comprar y vender en Cuba</p></header>
          <AuthBenefits />
          <div className="authColumns registerColumns">
            <form className="authFields" onSubmit={submit}>
              <p className="authColumnTitle">Regístrate con tu correo</p>
              <div className="authRegisterFields">
                <label>Nombre de tienda<input required name="name" autoComplete="name" /></label>
                <label>Usuario<input required name="username" pattern="[a-zA-Z0-9_]{3,30}" autoComplete="username" /></label>
                <label className="authRegisterEmail">Correo electrónico<input required type="email" name="email" autoComplete="email" /></label>
                <label className="authRegisterPassword">Contraseña<input required type="password" minLength={8} name="password" autoComplete="new-password" /></label>
              </div>
              <button className="authSubmit full" disabled={loading}>{loading ? "Creando…" : "Crear cuenta"}<ArrowRight size={17} /></button>
            </form>
            <div className="authOr" aria-hidden="true"><span>o</span></div>
            <aside className="authSocial"><p className="authColumnTitle">Regístrate con una cuenta</p>
              <GoogleSignInButton nextPath="/dashboard/settings" />
              <p className="authSocialNote">Crea tu cuenta de forma rápida con Google.</p>
            </aside>
          </div>
          {message && <p className="formNotice" role="status">{message}</p>}
          {pendingEmail && <button className="secondary full" onClick={resendConfirmation} disabled={loading}>
            {loading ? "Enviando…" : "Reenviar correo de confirmación"}
          </button>}
          <footer className="authPanelFooter"><span>¿Ya tienes cuenta?</span> <Link href="/login">Inicia sesión</Link></footer>
        </section>
      </main>
    </>
  );
}
