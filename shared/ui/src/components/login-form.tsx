"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowRight, LockKeyhole, X } from "lucide-react";
import Topbar from "@chopi/shared/components/topbar";
import GoogleSignInButton from "@chopi/shared/components/google-sign-in-button";
import AuthBenefits from "@chopi/shared/components/auth-benefits";
import { createClient } from "@chopi/shared/lib/supabase/client";
import { getAppUrl } from "@chopi/shared/lib/app-urls";
import { getAuthErrorMessage } from "@chopi/shared/lib/auth-errors";

type LoginFormProps = {
  callbackError: boolean;
  nextPath?: string;
};

function getSafeDestination(value: string | undefined, fallback: string) {
  return value && value.startsWith("/") && !value.startsWith("//") && !value.includes("\\")
    ? value
    : fallback;
}

export default function LoginForm({ callbackError, nextPath }: LoginFormProps) {
  const router = useRouter();
  const [message, setMessage] = useState(
    callbackError
      ? "No pudimos confirmar el correo. Puedes crear tu cuenta de nuevo para solicitar otro enlace."
      : "",
  );
  const [loading, setLoading] = useState(false);
  const app = process.env.NEXT_PUBLIC_CHOPI_APP;
  const fallback = app === "admin" ? "/dashboard" : app === "control" ? "/admin" : "/";
  const destination = getSafeDestination(nextPath, fallback);
  const storeUrl = getAppUrl("store");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setMessage("");
    const data = new FormData(event.currentTarget);
    try {
      const { error } = await createClient().auth.signInWithPassword({
        email: String(data.get("email")),
        password: String(data.get("password")),
      });
      if (error) {
        setMessage(getAuthErrorMessage(error, "No pudimos iniciar sesión. Comprueba tus datos e inténtalo otra vez."));
        return;
      }
      router.replace(destination);
      router.refresh();
    } catch {
      setMessage("No pudimos iniciar sesión. Comprueba tu conexión e inténtalo otra vez.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <Topbar />
      <main className="shell formShell authPage">
        <section className="card formCard authPanel" aria-labelledby="authTitle">
          <Link className="authClose" href={storeUrl} aria-label="Cerrar e ir al inicio"><X size={21} /></Link>
          <header className="authPanelHeader">
            <h1 id="authTitle">Inicia sesión o regístrate</h1>
            <p><LockKeyhole size={15} /> Tu acceso a Chopi está protegido</p>
          </header>
          <AuthBenefits />
          <div className="authColumns">
            <form className="authFields" onSubmit={submit}>
              <p className="authColumnTitle">Entra con tu correo electrónico</p>
              <label>Correo electrónico<input name="email" type="email" autoComplete="email" required /></label>
              <label>Contraseña<input name="password" type="password" autoComplete="current-password" required /></label>
              <button className="authSubmit full" disabled={loading}>{loading ? "Entrando…" : "Iniciar sesión"}<ArrowRight size={17} /></button>
              <Link className="authHelpLink" href={`${storeUrl}/recuperar-contrasena`}>¿Olvidaste tu contraseña?</Link>
            </form>
            <div className="authOr" aria-hidden="true"><span>o</span></div>
            <aside className="authSocial">
              <p className="authColumnTitle">Continúa con una cuenta</p>
              <GoogleSignInButton nextPath={destination} />
              <p className="authSocialNote">Accede de forma rápida y segura con Google.</p>
            </aside>
          </div>
          {message && <p className="formError authMessage" role="alert">{message}</p>}
          <footer className="authPanelFooter"><span>¿Aún no tienes cuenta?</span> <Link href={`${storeUrl}/registro`}>Crea tu cuenta en Chopi</Link></footer>
        </section>
      </main>
    </>
  );
}
