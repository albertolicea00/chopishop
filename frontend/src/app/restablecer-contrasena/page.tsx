"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Topbar from "@/components/topbar";
import { createClient } from "@/lib/supabase/client";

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
    const { error } = await createClient().auth.updateUser({ password });
    setLoading(false);
    if (error) {
      setMessage(error.message);
      return;
    }
    router.replace("/dashboard/settings");
    router.refresh();
  }

  return <>
    <Topbar />
    <main className="shell formShell">
      <div className="card formCard">
        <span className="eyebrow">NUEVA CONTRASEÑA</span>
        <h1>Recupera tu cuenta</h1>
        <p className="muted">Elige una contraseña de al menos 8 caracteres.</p>
        <form className="formCard innerForm" onSubmit={submit}>
          <label>Nueva contraseña<input name="password" type="password" minLength={8} autoComplete="new-password" required /></label>
          <label>Repite la contraseña<input name="confirmPassword" type="password" minLength={8} autoComplete="new-password" required /></label>
          <button className="lime full" disabled={loading}>{loading ? "Guardando…" : "Guardar contraseña"}</button>
        </form>
        {message && <p className="formError" role="alert">{message}</p>}
        <p className="muted"><Link href="/login">Volver a iniciar sesión</Link></p>
      </div>
    </main>
  </>;
}
