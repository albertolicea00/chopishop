"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowRight, LockKeyhole, X } from "lucide-react";
import Topbar from "@chopi/shared/components/topbar";
import AuthBenefits from "@chopi/shared/components/auth-benefits";
import { createClient } from "@chopi/shared/lib/supabase/client";
import { getAuthErrorMessage } from "@chopi/shared/lib/auth-errors";

export default function ResetPassword() {
  const router = useRouter();
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setMessage("");
    const data = new FormData(event.currentTarget);
    const password = String(data.get("password"));
    if (password !== String(data.get("confirmPassword"))) {
      setLoading(false);
      setMessage("Las contraseñas no coinciden.");
      return;
    }
    try {
      const { error } = await createClient().auth.updateUser({ password });
      if (error) {
        setMessage(getAuthErrorMessage(error, "No pudimos cambiar la contraseña. Elige otra e inténtalo de nuevo."));
        return;
      }
      router.replace("/");
      router.refresh();
    } catch {
      setMessage("No pudimos cambiar la contraseña. Comprueba tu conexión e inténtalo otra vez.");
    } finally {
      setLoading(false);
    }
  }

  return <>
    <Topbar />
    <main className="shell formShell authPage">
      <section className="card formCard authPanel authSinglePanel" aria-labelledby="authTitle">
        <Link className="authClose" href="/" aria-label="Cerrar e ir al inicio"><X size={21} /></Link>
        <header className="authPanelHeader"><h1 id="authTitle">Crea una contraseña nueva</h1><p><LockKeyhole size={15} /> Elige una contraseña segura</p></header>
        <AuthBenefits />
        <form className="authFields authSingleFields" onSubmit={submit}>
          <p className="authColumnTitle">Actualiza la contraseña de tu cuenta</p>
          <label>Nueva contraseña<input name="password" type="password" minLength={8} autoComplete="new-password" required /></label>
          <label>Repite la contraseña<input name="confirmPassword" type="password" minLength={8} autoComplete="new-password" required /></label>
          <button className="authSubmit full" disabled={loading}>{loading ? "Guardando…" : "Guardar contraseña"}<ArrowRight size={17} /></button>
        </form>
        {message && <p className="formError" role="alert">{message}</p>}
        <footer className="authPanelFooter"><Link href="/login">Volver a iniciar sesión</Link></footer>
      </section>
    </main>
  </>;
}
