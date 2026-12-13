"use client";

export default function ErrorPage({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main className="shell emptyPage">
      <img src="/branding/chopi-mascot.svg" alt="Caimán Chopi" />
      <h1>Algo no salió como esperábamos</h1>
      <p className="muted">Vuelve a intentarlo. Tus anuncios siguen guardados en tu cuenta.</p>
      <button className="lime" onClick={() => reset()}>Intentar de nuevo</button>
    </main>
  );
}
