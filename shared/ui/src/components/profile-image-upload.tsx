"use client";

import { useState } from "react";
import { compressImage } from "@chopi/shared/hooks/use-image-compressor";
import { createClient } from "@chopi/shared/lib/supabase/client";

type ProfileImageKind = "avatar" | "cover";

type ProfileImageUploadProps = {
  kind: ProfileImageKind;
  value: string;
  onChange: (url: string) => void;
};

export default function ProfileImageUpload({ kind, value, onChange }: ProfileImageUploadProps) {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const label = kind === "avatar" ? "Foto de perfil" : "Portada de la tienda";

  async function upload(file?: File) {
    if (!file) return;
    setUploading(true);
    setError("");
    let previewUrl = "";
    let uploadedPath = "";
    try {
      const supabase = createClient();
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Inicia sesión para cambiar tu imagen.");

      const image = await compressImage(file);
      previewUrl = image.preview;
      uploadedPath = `${user.id}/profile/${kind}-${crypto.randomUUID()}.webp`;
      const blob = kind === "avatar" ? image.thumb : image.full;
      const { error: uploadError } = await supabase.storage
        .from("chopi-media")
        .upload(uploadedPath, blob, { contentType: "image/webp", upsert: false });
      if (uploadError) throw uploadError;

      const url = supabase.storage.from("chopi-media").getPublicUrl(uploadedPath).data.publicUrl;
      const column = kind === "avatar" ? "avatar_url" : "cover_url";
      const { error: profileError } = await supabase
        .from("profiles")
        .update({ [column]: url })
        .eq("id", user.id);
      if (profileError) throw profileError;

      onChange(url);
      const publicPrefix = `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/chopi-media/${user.id}/`;
      const previousUrl = value.split("?")[0];
      if (previousUrl.startsWith(publicPrefix)) {
        const previousPath = decodeURIComponent(previousUrl.slice(publicPrefix.length));
        if (previousPath && previousPath !== uploadedPath) {
          await supabase.storage.from("chopi-media").remove([previousPath]);
        }
      }
    } catch (cause) {
      if (uploadedPath) await createClient().storage.from("chopi-media").remove([uploadedPath]);
      setError(cause instanceof Error ? cause.message : "No se pudo subir la imagen.");
    } finally {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
      setUploading(false);
    }
  }

  return (
    <label className={`profileImageControl ${kind}`}>
      <span>{label}</span>
      {value ? <img src={value} alt={label} /> : <span className="profileImagePlaceholder">{kind === "avatar" ? "🐊" : "Añade una portada"}</span>}
      <span className="chip">{uploading ? "Subiendo…" : "Cambiar imagen"}</span>
      <input type="file" accept="image/*" disabled={uploading} onChange={event => void upload(event.target.files?.[0])} />
      {error && <small className="formError" role="alert">{error}</small>}
    </label>
  );
}
