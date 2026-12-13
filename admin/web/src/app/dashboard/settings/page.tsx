"use client";

import { FormEvent, useEffect, useState } from "react";
import Topbar from "@chopi/shared/components/topbar";
import BottomNav from "@chopi/shared/components/bottom-nav";
import ProfileImageUpload from "@chopi/shared/components/profile-image-upload";
import { createClient } from "@chopi/shared/lib/supabase/client";
import { CUBA_LOCATIONS, PROVINCES } from "@chopi/shared/lib/cuba-locations";

type StoreForm = {
  display_name: string;
  username: string;
  bio: string;
  province: string;
  municipality: string;
  whatsapp: string;
  telegram: string;
  phone: string;
  avatar_url: string;
  cover_url: string;
};

const defaults: StoreForm = {
  display_name: "",
  username: "",
  bio: "",
  province: "La Habana",
  municipality: "Playa",
  whatsapp: "",
  telegram: "",
  phone: "",
  avatar_url: "",
  cover_url: "",
};

export default function Settings() {
  const [form, setForm] = useState(defaults);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const supabase = createClient();
        const { data: { user }, error: authError } = await supabase.auth.getUser();
        if (authError) throw authError;
        if (!user) {
          if (active) setMessage("Inicia sesión para editar tu tienda.");
          return;
        }
        const { data, error: profileError } = await supabase
          .from("profiles")
          .select("display_name,username,bio,province,municipality,whatsapp,telegram,phone,avatar_url,cover_url")
          .eq("id", user.id)
          .maybeSingle();
        if (profileError) throw profileError;
        if (active && data) setForm({ ...defaults, ...data });
      } catch {
        if (active) setMessage("No pudimos cargar tu perfil. Comprueba tu conexión e inténtalo otra vez.");
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => { active = false; };
  }, []);

  function updateField(key: keyof StoreForm, value: string) {
    setForm(current => ({
      ...current,
      [key]: value,
      ...(key === "province"
        ? { municipality: CUBA_LOCATIONS[value as keyof typeof CUBA_LOCATIONS][0] }
        : {}),
    }));
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setMessage("");
    const supabase = createClient();
    try {
      const { data: { user }, error: authError } = await supabase.auth.getUser();
      if (authError) throw authError;
      if (!user) {
        setMessage("Inicia sesión para editar tu tienda.");
        return;
      }
      const { error } = await supabase.from("profiles").update(form).eq("id", user.id);
      if (error) throw error;
      setMessage("Cambios guardados.");
    } catch {
      setMessage("No pudimos guardar los cambios. Revisa el usuario y vuelve a intentarlo.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <Topbar />
      <main className="shell formShell">
        <span className="eyebrow">TU PERFIL PÚBLICO</span>
        <h1>Configura tu tienda</h1>
        <p className="muted">Esta información aparece en tu perfil para que tus clientes puedan encontrarte.</p>
        {loading ? <p>Cargando tu perfil…</p> : (
          <form className="card formCard" onSubmit={save}>
            <div className="profileImageGrid">
              <ProfileImageUpload kind="avatar" value={form.avatar_url} onChange={value => updateField("avatar_url", value)} />
              <ProfileImageUpload kind="cover" value={form.cover_url} onChange={value => updateField("cover_url", value)} />
            </div>
            <label>Nombre de tienda<input required maxLength={80} value={form.display_name} onChange={event => updateField("display_name", event.target.value)} /></label>
            <label>Usuario<input required pattern="[a-z0-9_]{3,30}" value={form.username} onChange={event => updateField("username", event.target.value.toLowerCase())} /></label>
            <label>Presentación<textarea maxLength={500} value={form.bio} onChange={event => updateField("bio", event.target.value)} /></label>
            <div className="formCols">
              <label>Provincia<select value={form.province} onChange={event => updateField("province", event.target.value)}>{PROVINCES.map(value => <option key={value}>{value}</option>)}</select></label>
              <label>Municipio<select value={form.municipality} onChange={event => updateField("municipality", event.target.value)}>{CUBA_LOCATIONS[form.province as keyof typeof CUBA_LOCATIONS]?.map(value => <option key={value}>{value}</option>)}</select></label>
            </div>
            <label>WhatsApp<input type="tel" value={form.whatsapp} placeholder="+53…" onChange={event => updateField("whatsapp", event.target.value)} /></label>
            <label>Telegram<input value={form.telegram} placeholder="usuario sin @" onChange={event => updateField("telegram", event.target.value.replace(/^@/, ""))} /></label>
            <label>Teléfono<input type="tel" value={form.phone} onChange={event => updateField("phone", event.target.value)} /></label>
            <button className="lime" disabled={saving}>{saving ? "Guardando…" : "Guardar cambios"}</button>
            {message && <p role="status">{message}</p>}
          </form>
        )}
      </main>
      <BottomNav />
    </>
  );
}
