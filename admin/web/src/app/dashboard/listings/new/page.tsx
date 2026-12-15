"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Topbar from "@chopi/shared/components/topbar";
import { createClient } from "@chopi/shared/lib/supabase/client";
import { compressImage, type ImageVariants } from "@chopi/shared/hooks/use-image-compressor";
import { CUBA_LOCATIONS, PROVINCES } from "@chopi/shared/lib/cuba-locations";
import { getListingLimitErrorMessage } from "@chopi/shared/lib/listing-limit-errors";

type Category = { id: number; name: string };

export default function NewListing() {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [price, setPrice] = useState("");
  const [currency, setCurrency] = useState<"CUP" | "USD">("CUP");
  const [description, setDescription] = useState("");
  const [categories, setCategories] = useState<Category[]>([]);
  const [categoryId, setCategoryId] = useState("");
  const [province, setProvince] = useState<keyof typeof CUBA_LOCATIONS>("La Habana");
  const [municipality, setMunicipality] = useState<string>("Playa");
  const [condition, setCondition] = useState("new");
  const [delivery, setDelivery] = useState(false);
  const [negotiable, setNegotiable] = useState(false);
  const [images, setImages] = useState<ImageVariants[]>([]);
  const [processing, setProcessing] = useState(false);
  const [categoriesLoading, setCategoriesLoading] = useState(true);
  const [error, setError] = useState("");
  const selectionInProgress = useRef(false);
  const previewUrls = useRef(new Set<string>());

  useEffect(() => {
    let active = true;
    async function loadCategories() {
      try {
        const { data, error: categoryError } = await createClient()
          .from("categories")
          .select("id,name")
          .order("sort_order");
        if (categoryError) throw categoryError;
        if (!active) return;
        const rows = data ?? [];
        setCategories(rows);
        setCategoryId(rows.length ? String(rows[0].id) : "");
      } catch {
        if (active) setError("No pudimos cargar las categorías. Recarga la página e inténtalo otra vez.");
      } finally {
        if (active) setCategoriesLoading(false);
      }
    }
    void loadCategories();
    return () => {
      active = false;
      previewUrls.current.forEach(url => URL.revokeObjectURL(url));
      previewUrls.current.clear();
    };
  }, []);

  async function select(files: FileList | null) {
    if (!files || selectionInProgress.current) return;
    selectionInProgress.current = true;
    setProcessing(true);
    setError("");
    const added: ImageVariants[] = [];
    try {
      const availableSlots = Math.max(0, 5 - images.length);
      for (const file of Array.from(files).slice(0, availableSlots)) {
        const image = await compressImage(file);
        added.push(image);
        previewUrls.current.add(image.preview);
      }
    } catch {
      setError("No se pudo procesar una de las fotos.");
    } finally {
      if (added.length) setImages(current => [...current, ...added]);
      selectionInProgress.current = false;
      setProcessing(false);
    }
  }

  function removeImage(index: number) {
    const image = images[index];
    if (image) {
      URL.revokeObjectURL(image.preview);
      previewUrls.current.delete(image.preview);
    }
    setImages(current => current.filter((_, position) => position !== index));
  }

  async function publish(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (processing) return;
    setProcessing(true);
    setError("");
    const supabase = createClient();
    let userId: string | null = null;
    try {
      const result = await supabase.auth.getUser();
      if (result.error) throw result.error;
      userId = result.data.user?.id ?? null;
    } catch {
      setError("No pudimos verificar tu sesión. Comprueba tu conexión e inténtalo otra vez.");
      setProcessing(false);
      return;
    }
    if (!userId) {
      router.push("/login?next=/dashboard/listings/new");
      setProcessing(false);
      return;
    }

    const category = categories.find(item => String(item.id) === categoryId);
    if (!category) {
      setError("Selecciona una categoría disponible.");
      setProcessing(false);
      return;
    }

    const listingId = crypto.randomUUID();
    const uploaded: { thumb_url: string; full_url: string }[] = [];
    const uploadedPaths: string[] = [];
    try {
      for (let index = 0; index < images.length; index += 1) {
        const image = images[index];
        const thumbPath = `${userId}/${listingId}/${index}-thumb.webp`;
        const fullPath = `${userId}/${listingId}/${index}-full.webp`;
        const [thumbResult, fullResult] = await Promise.allSettled([
          supabase.storage.from("chopi-media").upload(thumbPath, image.thumb, { contentType: "image/webp" }),
          supabase.storage.from("chopi-media").upload(fullPath, image.full, { contentType: "image/webp" }),
        ]);
        if (thumbResult.status === "fulfilled" && !thumbResult.value.error) uploadedPaths.push(thumbPath);
        if (fullResult.status === "fulfilled" && !fullResult.value.error) uploadedPaths.push(fullPath);
        if (thumbResult.status === "rejected") throw thumbResult.reason;
        if (fullResult.status === "rejected") throw fullResult.reason;
        if (thumbResult.value.error) throw thumbResult.value.error;
        if (fullResult.value.error) throw fullResult.value.error;
        uploaded.push({
          thumb_url: supabase.storage.from("chopi-media").getPublicUrl(thumbPath).data.publicUrl,
          full_url: supabase.storage.from("chopi-media").getPublicUrl(fullPath).data.publicUrl,
        });
      }

      const { error: insertError } = await supabase.from("listings").insert({
        id: listingId,
        seller_id: userId,
        category_id: category.id,
        title: title.trim(),
        description: description.trim(),
        price: Number(price),
        currency,
        is_negotiable: negotiable,
        condition,
        province,
        municipality,
        delivery_available: delivery,
        images: uploaded,
        stock: 1,
        status: "active",
      });
      if (insertError) throw insertError;

      previewUrls.current.forEach(url => URL.revokeObjectURL(url));
      previewUrls.current.clear();
      router.replace("/dashboard/listings");
      router.refresh();
    } catch (cause) {
      let cleanupFailed = false;
      if (uploadedPaths.length) {
        try {
          const { error: cleanupError } = await supabase.storage.from("chopi-media").remove(uploadedPaths);
          cleanupFailed = Boolean(cleanupError);
        } catch {
          cleanupFailed = true;
        }
      }
      const message = getListingLimitErrorMessage(cause, "No se pudo publicar el anuncio.");
      setError(cleanupFailed ? `${message} Algunas fotos temporales no pudieron limpiarse.` : message);
      setProcessing(false);
    }
  }

  return (
    <>
      <Topbar />
      <main className="shell formShell">
        <Link href="/dashboard/listings">← Volver al inventario</Link>
        <span className="eyebrow">PUBLICA EN CHOPI</span>
        <h1>Cuenta qué vendes</h1>
        <p className="muted">Tus anuncios aparecerán en el feed para compradores de toda Cuba.</p>
        <form className="card formCard" onSubmit={event => void publish(event)}>
          <label>Nombre del producto<input required minLength={4} maxLength={90} value={title} onChange={event => setTitle(event.target.value)} /></label>
          <label>Descripción<textarea rows={4} maxLength={4000} value={description} onChange={event => setDescription(event.target.value)} /></label>
          <div className="formCols">
            <label>Precio<input required type="number" min="0" step="0.01" value={price} onChange={event => setPrice(event.target.value)} /></label>
            <label>Moneda<select value={currency} onChange={event => setCurrency(event.target.value as "CUP" | "USD")}><option value="CUP">CUP</option><option value="USD">USD</option></select></label>
          </div>
          <label>Categoría<select required value={categoryId} disabled={categoriesLoading || !categories.length} onChange={event => setCategoryId(event.target.value)}>
            {categoriesLoading ? <option value="">Cargando categorías…</option> : !categories.length ? <option value="">No hay categorías disponibles</option> : categories.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
          </select></label>
          <div className="formCols">
            <label>Provincia<select value={province} onChange={event => { const value = event.target.value as keyof typeof CUBA_LOCATIONS; setProvince(value); setMunicipality(CUBA_LOCATIONS[value][0]); }}>{PROVINCES.map(value => <option key={value}>{value}</option>)}</select></label>
            <label>Municipio<select value={municipality} onChange={event => setMunicipality(event.target.value)}>{CUBA_LOCATIONS[province].map(value => <option key={value}>{value}</option>)}</select></label>
          </div>
          <label>Estado<select value={condition} onChange={event => setCondition(event.target.value)}><option value="new">Nuevo</option><option value="like_new">Como nuevo</option><option value="used">De uso</option></select></label>
          <label className="check"><input type="checkbox" checked={delivery} onChange={event => setDelivery(event.target.checked)} /> Ofrezco entrega a domicilio</label>
          <label className="check"><input type="checkbox" checked={negotiable} onChange={event => setNegotiable(event.target.checked)} /> Precio negociable</label>
          <label className="upload">📷<b>{processing ? "Procesando…" : "Añade fotos del producto"}</b><small>WebP comprimido · hasta cinco imágenes</small>
            <input type="file" accept="image/*" multiple disabled={processing || images.length >= 5} onChange={event => { void select(event.target.files); event.target.value = ""; }} />
          </label>
          <div className="previewRow">{images.map((image, index) => <div className="previewItem" key={image.preview}>
            <img src={image.preview} alt={`Vista previa ${index + 1}`} />
            <button type="button" aria-label={`Quitar imagen ${index + 1}`} onClick={() => removeImage(index)}>×</button>
          </div>)}</div>
          {error && <p className="formError" role="alert">{error}</p>}
          <button className="lime full" disabled={processing || categoriesLoading || !categories.length}>{processing ? "Publicando…" : "Publicar anuncio"}</button>
        </form>
      </main>
    </>
  );
}
