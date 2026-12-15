"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { ArrowRight, LockKeyhole, X } from "lucide-react";
import Topbar from "@chopi/shared/components/topbar";
import AuthBenefits from "@chopi/shared/components/auth-benefits";
import { createClient } from "@chopi/shared/lib/supabase/client";
import { getAuthErrorMessage } from "@chopi/shared/lib/auth-errors";

export default function RecoverPassword() {
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setMessage("");
    const data = new FormData(event.currentTarget);
    const email = String(data.get("email")).trim();
    try {
      const { error } = await createClient().auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/auth/callback?next=/restablecer-contrasena`,
      });
      setMessage(error
        ? getAuthErrorMessage(error, "No pudimos enviar el enlace. Comprueba tu conexión e inténtalo otra vez.")
        : "Si existe una cuenta con ese correo, recibirás un enlace para cambiar la contraseña.");
    } catch {
      setMessage("No pudimos enviar el enlace. Comprueba tu conexión e inténtalo otra vez.");
    } finally {
      setLoading(false);
    }
  }

  return <>
    <Topbar />
    <main className="shell formShell authPage">
      <section className="card formCard authPanel authSinglePanel" aria-labelledby="authTitle">
        <Link className="authClose" href="/" aria-label="Cerrar e ir al inicio"><X size={21} /></Link>
        <header className="authPanelHeader"><h1 id="authTitle">Restablece tu contraseña</h1><p><LockKeyhole size={15} /> Recupera el acceso a tu cuenta</p></header>
        <AuthBenefits />
        <form className="authFields authSingleFields" onSubmit={submit}>
          <p className="authColumnTitle">Escribe el correo de tu cuenta</p>
          <label>Correo electrónico<input name="email" type="email" autoComplete="email" required /></label>
          <button className="authSubmit full" disabled={loading}>{loading ? "Enviando…" : "Enviar enlace"}<ArrowRight size={17} /></button>
        </form>
        {message && <p className="formNotice" role="status">{message}</p>}
        <footer className="authPanelFooter"><Link href="/login">Volver a iniciar sesión</Link></footer>
      </section>
    </main>
  </>;
}
