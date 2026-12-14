import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@chopi/shared/lib/supabase/server";

function safeDestination(value: string | null) {
  return value && value.startsWith("/") && !value.startsWith("//") && !value.includes("\\")
    ? value
    : "/";
}

export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get("code");
  const destination = safeDestination(request.nextUrl.searchParams.get("next"));

  if (!code) {
    return NextResponse.redirect(new URL("/login?error=email_confirmation", request.url));
  }

  const supabase = await createClient();
  try {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (error) return NextResponse.redirect(new URL("/login?error=email_confirmation", request.url));
  } catch {
    return NextResponse.redirect(new URL("/login?error=email_confirmation", request.url));
  }

  try {
    const { data: { user }, error: userError } = await supabase.auth.getUser();
    const metadata = user?.user_metadata;
    const displayName = metadata?.full_name ?? metadata?.name;
    const avatarUrl = metadata?.avatar_url ?? metadata?.picture;
    if (!userError && user && (displayName || avatarUrl)) {
      await supabase.from("profiles").update({
        ...(displayName ? { display_name: displayName } : {}),
        ...(avatarUrl ? { avatar_url: avatarUrl } : {}),
      }).eq("id", user.id).eq("display_name", "");
    }
  } catch {
    // Session exchange succeeded; profile enrichment is best-effort.
  }

  return NextResponse.redirect(new URL(destination, request.url));
}
