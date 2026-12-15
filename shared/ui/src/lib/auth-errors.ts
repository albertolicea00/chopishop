type AuthFailure = { code?: string; message?: string; status?: number };

export function getAuthErrorMessage(error: AuthFailure, fallback: string): string {
  const code = error.code?.toLowerCase() ?? "";
  const message = error.message?.toLowerCase() ?? "";

  if (error.status === 429 || code.includes("rate_limit") || message.includes("rate limit") || message.includes("too many requests")) {
    return "Has realizado demasiadas solicitudes. Espera unos minutos e inténtalo otra vez.";
  }
  if (code === "invalid_credentials" || message.includes("invalid login credentials") || message.includes("invalid credentials")) {
    return "El correo o la contraseña no son correctos.";
  }
  if (code === "email_not_confirmed" || message.includes("email not confirmed")) {
    return "Confirma tu correo antes de iniciar sesión. Revisa también la carpeta de correo no deseado.";
  }
  if (code.includes("user_already_exists") || message.includes("already registered") || message.includes("user already exists")) {
    return "No pudimos crear la cuenta con ese correo. Prueba iniciar sesión o restablecer tu contraseña.";
  }
  if (message.includes("password should be at least") || message.includes("password is too weak")) {
    return "La contraseña no cumple los requisitos de seguridad. Elige otra e inténtalo de nuevo.";
  }
  if (message.includes("email link is invalid") || message.includes("token has expired") || message.includes("otp_expired")) {
    return "El enlace ya venció o no es válido. Solicita uno nuevo e inténtalo otra vez.";
  }

  return fallback;
}
