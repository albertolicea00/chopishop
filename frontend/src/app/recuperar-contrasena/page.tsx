"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import Topbar from "@/components/topbar";
import { createClient } from "@/lib/supabase/client";

export default function RecoverPassword() {
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setMessage("");
    const data = new FormData(event.currentTarget);
    const email = String(data.get("email")).trim();
    const { error } = await createClient().auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/auth/callback?next=/restablecer-contrasena`,
    });
    setLoading(false);
    setMessage(error ? error.message : "Si existe una cuenta con ese correo, recibirás un enlace para cambiar la contraseña.");
  }

  return <>
    <Topbar />
    <main className="shell formShell">
      <div className="card formCard">
        <span className="eyebrow">RECUPERAR ACCESO</span>
        <h1>Restablece tu contraseña</h1>
        <p className="muted">Te enviaremos un enlace seguro al correo de tu cuenta.</p>
        <form className="formCard innerForm" onSubmit={submit}>
          <label>Correo electrónico<input name="email" type="email" autoComplete="email" required /></label>
          <button className="lime full" disabled={loading}>{loading ? "Enviando…" : "Enviar enlace"}</button>
        </form>
        {message && <p className="formNotice" role="status">{message}</p>}
        <p className="muted"><Link href="/login">Volver a iniciar sesión</Link></p>
      </div>
    </main>
  </>;
}
