"use client";
import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import Topbar from "@chopi/shared/components/topbar";
import BottomNav from "@chopi/shared/components/bottom-nav";
import { CUBA_LOCATIONS, PROVINCES } from "@chopi/shared/lib/cuba-locations";
import { createClient } from "@chopi/shared/lib/supabase/client";

type Draft = { title: string; description: string; price: string; currency: "CUP" | "USD"; category_id: string; condition: "new" | "like_new" | "used"; province: keyof typeof CUBA_LOCATIONS; municipality: string; delivery_available: boolean; is_negotiable: boolean; stock: string };
type Category = { id: number; name: string };
const initial: Draft = { title: "", description: "", price: "", currency: "CUP", category_id: "", condition: "new", province: "La Habana", municipality: "Playa", delivery_available: false, is_negotiable: false, stock: "1" };

export default function EditListing() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [draft, setDraft] = useState(initial);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    async function load() {
      try {
        const supabase = createClient();
        const { data: { user }, error: authError } = await supabase.auth.getUser();
        if (authError) throw authError;
        if (!user) { router.replace(`/login?next=${encodeURIComponent(`/dashboard/listings/${id}/edit`)}`); return; }
        const [listingResult, categoryResult] = await Promise.all([
          supabase.from("listings").select("title,description,price,currency,category_id,condition,province,municipality,delivery_available,is_negotiable,stock").eq("id", id).eq("seller_id", user.id).maybeSingle(),
          supabase.from("categories").select("id,name").order("sort_order"),
        ]);
        if (listingResult.error || !listingResult.data) setError("No encontramos este anuncio en tu inventario.");
        else {
          const listing = listingResult.data;
          const province = listing.province in CUBA_LOCATIONS ? listing.province as keyof typeof CUBA_LOCATIONS : "La Habana";
          setDraft({ title: listing.title, description: listing.description ?? "", price: String(listing.price), currency: listing.currency, category_id: listing.category_id ? String(listing.category_id) : "", condition: listing.condition, province, municipality: (CUBA_LOCATIONS[province] as readonly string[]).includes(String(listing.municipality)) ? listing.municipality : CUBA_LOCATIONS[province][0], delivery_available: listing.delivery_available, is_negotiable: listing.is_negotiable, stock: String(listing.stock) });
        }
        if (categoryResult.error) setError("No pudimos cargar las categorías.");
        setCategories(categoryResult.data ?? []);
      } catch {
        setError("No pudimos cargar el anuncio. Comprueba tu conexión e inténtalo otra vez.");
      } finally {
        setLoading(false);
      }
    }
    void load();
  }, [id, router]);

  function update<K extends keyof Draft>(key: K, value: Draft[K]) { setDraft(current => ({ ...current, [key]: value })); }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setSaving(true); setError("");
    try {
      const price = Number(draft.price), stock = Number(draft.stock);
      if (!Number.isFinite(price) || price < 0 || !Number.isInteger(stock) || stock < 0) {
        setError("Revisa el precio y las unidades disponibles.");
        return;
      }
      const { error: updateError } = await createClient().from("listings").update({ title: draft.title.trim(), description: draft.description.trim(), price, currency: draft.currency, category_id: draft.category_id ? Number(draft.category_id) : null, condition: draft.condition, province: draft.province, municipality: draft.municipality, delivery_available: draft.delivery_available, is_negotiable: draft.is_negotiable, stock }).eq("id", id);
      if (updateError) throw updateError;
      router.replace("/dashboard/listings");
      router.refresh();
    } catch {
      setError("No pudimos guardar el anuncio. Comprueba tu conexión e inténtalo otra vez.");
    } finally {
      setSaving(false);
    }
  }

  return <><Topbar/><main className="shell formShell"><Link href="/dashboard/listings">← Volver al inventario</Link><span className="eyebrow">EDITA TU PUBLICACIÓN</span><h1>Actualiza el anuncio</h1>{loading ? <p>Cargando anuncio…</p> : error && !draft.title ? <p className="formError" role="alert">{error}</p> : <form className="card formCard" onSubmit={event => void save(event)}>
    <label>Nombre del producto<input required minLength={4} maxLength={90} value={draft.title} onChange={event => update("title", event.target.value)}/></label>
    <label>Descripción<textarea rows={5} maxLength={4000} value={draft.description} onChange={event => update("description", event.target.value)}/></label>
    <div className="formCols"><label>Precio<input required type="number" min="0" step="0.01" value={draft.price} onChange={event => update("price", event.target.value)}/></label><label>Moneda<select value={draft.currency} onChange={event => update("currency", event.target.value as Draft["currency"])}><option>CUP</option><option>USD</option></select></label></div>
    <div className="formCols"><label>Categoría<select value={draft.category_id} onChange={event => update("category_id", event.target.value)}><option value="">Sin categoría</option>{categories.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label><label>Estado<select value={draft.condition} onChange={event => update("condition", event.target.value as Draft["condition"])}><option value="new">Nuevo</option><option value="like_new">Como nuevo</option><option value="used">De uso</option></select></label></div>
    <div className="formCols"><label>Provincia<select value={draft.province} onChange={event => { const province = event.target.value as keyof typeof CUBA_LOCATIONS; update("province", province); update("municipality", CUBA_LOCATIONS[province][0]); }}>{PROVINCES.map(item => <option key={item}>{item}</option>)}</select></label><label>Municipio<select value={draft.municipality} onChange={event => update("municipality", event.target.value)}>{CUBA_LOCATIONS[draft.province].map(item => <option key={item}>{item}</option>)}</select></label></div>
    <label>Unidades disponibles<input type="number" min="0" step="1" value={draft.stock} onChange={event => update("stock", event.target.value)}/></label>
    <label className="check"><input type="checkbox" checked={draft.delivery_available} onChange={event => update("delivery_available", event.target.checked)}/> Ofrezco entrega a domicilio</label>
    <label className="check"><input type="checkbox" checked={draft.is_negotiable} onChange={event => update("is_negotiable", event.target.checked)}/> Precio negociable</label>
    {error && <p className="formError" role="alert">{error}</p>}<button className="lime full" disabled={saving}>{saving ? "Guardando…" : "Guardar cambios"}</button>
  </form>}</main><BottomNav/></>;
}
