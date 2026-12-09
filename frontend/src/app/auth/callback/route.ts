import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

function safeDestination(value: string | null) {
  return value && value.startsWith("/") && !value.startsWith("//") && !value.includes("\\")
    ? value
    : "/dashboard/settings";
}

export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get("code");
  const destination = safeDestination(request.nextUrl.searchParams.get("next"));

  if (!code) {
    return NextResponse.redirect(new URL("/login?error=email_confirmation", request.url));
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.exchangeCodeForSession(code);

  if (error) {
    return NextResponse.redirect(new URL("/login?error=email_confirmation", request.url));
  }

  const { data: { user } } = await supabase.auth.getUser();
  const metadata = user?.user_metadata;
  const displayName = metadata?.full_name ?? metadata?.name;
  const avatarUrl = metadata?.avatar_url ?? metadata?.picture;
  if (user && (displayName || avatarUrl)) {
    await supabase.from("profiles").update({
      ...(displayName ? { display_name: displayName } : {}),
      ...(avatarUrl ? { avatar_url: avatarUrl } : {}),
    }).eq("id", user.id).eq("display_name", "");
  }

  return NextResponse.redirect(new URL(destination, request.url));
}
