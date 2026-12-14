"use client";

import { FormEvent, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { createClient } from "@chopi/shared/lib/supabase/client";

type ReportButtonProps = {
  targetId: string;
  targetType: "listing" | "profile";
};

export default function ReportButton({ targetId, targetType }: ReportButtonProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSending(true);
    setMessage("");
    const form = new FormData(event.currentTarget);
    const reason = `${String(form.get("reason"))}: ${String(form.get("details") || "")}`.slice(0, 500);
    try {
      const supabase = createClient();
      const { data: { user }, error: authError } = await supabase.auth.getUser();
      if (authError) throw authError;
      if (!user) {
        router.push(`/login?next=${encodeURIComponent(pathname)}`);
        return;
      }

      const { error } = await supabase.from("reports").insert({
        reporter_id: user.id,
        target_type: targetType,
        target_id: targetId,
        reason,
      });
      if (error?.code === "23505") {
        setMessage("Ya reportaste este contenido. El equipo revisará tu aviso.");
      } else if (error) {
        setMessage("No pudimos enviar el reporte. Inténtalo de nuevo.");
      } else {
        setMessage("Gracias. El equipo de Chopi revisará el reporte.");
        setOpen(false);
      }
    } catch {
      setMessage("No pudimos enviar el reporte. Comprueba tu conexión e inténtalo de nuevo.");
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="reportControl">
      <button className="reportTrigger" type="button" onClick={() => setOpen(current => !current)}>
        {targetType === "listing" ? "Reportar anuncio" : "Reportar perfil"}
      </button>
      {open && (
        <form className="card formCard reportForm" onSubmit={event => void submit(event)}>
          <b>Cuéntanos qué debemos revisar</b>
          <label>Motivo
            <select name="reason" required>
              <option value="Posible fraude">Posible fraude</option>
              <option value="Información falsa">Información falsa</option>
              <option value="Contenido inapropiado">Contenido inapropiado</option>
              <option value="Otro">Otro motivo</option>
            </select>
          </label>
          <label>Detalles<textarea name="details" maxLength={400} rows={3} placeholder="Añade contexto (opcional)" /></label>
          <div className="row">
            <button className="chip" type="button" onClick={() => setOpen(false)}>Cancelar</button>
            <button className="lime" disabled={sending}>{sending ? "Enviando…" : "Enviar reporte"}</button>
          </div>
        </form>
      )}
      {message && <small className="reportStatus" role="status">{message}</small>}
    </div>
  );
}
