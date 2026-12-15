Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'

$projectRef = 'kdgwdqkkssltekrrtwhp'
$projectName = 'chopishop'
$confirmationText = "CONFIGURE $projectName"

function Convert-SecureValueToPlainText {
  param([Parameter(Mandatory)][Security.SecureString]$Value)

  $pointer = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($Value)
  try {
    return [Runtime.InteropServices.Marshal]::PtrToStringBSTR($pointer)
  }
  finally {
    [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($pointer)
  }
}

Write-Host "This configures Supabase Auth SMTP for production project '$projectName'."
Write-Host 'Before continuing, add and verify your sending domain in Resend.'

$verifiedDomain = (Read-Host 'Verified Resend domain (for example, auth.example.com)').Trim().ToLowerInvariant()
if ($verifiedDomain -notmatch '^(?=.{1,253}$)([a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$') {
  throw 'Enter a valid verified domain.'
}

$senderEmail = (Read-Host 'Sender email on that domain (for example, no-reply@auth.example.com)').Trim().ToLowerInvariant()
if ($senderEmail -notmatch '^[^\s@]+@[^\s@]+$' -or $senderEmail.Split('@')[1] -ne $verifiedDomain) {
  throw 'The sender email must use the exact verified Resend domain.'
}

$resendApiKeySecure = Read-Host 'Resend API key (hidden)' -AsSecureString
$resendApiKey = Convert-SecureValueToPlainText -Value $resendApiKeySecure
$supabaseTokenSecure = $null
$supabaseToken = $null

try {
  $domainConfirmation = Read-Host "Confirm Resend shows '$verifiedDomain' as Verified by typing 'VERIFIED $verifiedDomain'"
  if ($domainConfirmation -cne "VERIFIED $verifiedDomain") {
    throw 'Domain verification was not confirmed; Supabase was not changed.'
  }

  $confirmation = Read-Host "Type '$confirmationText' to update Supabase Auth on production"
  if ($confirmation -cne $confirmationText) {
    throw 'Configuration cancelled; Supabase was not changed.'
  }

  $supabaseTokenSecure = Read-Host 'Supabase personal access token with auth config write access (hidden)' -AsSecureString
  $supabaseToken = Convert-SecureValueToPlainText -Value $supabaseTokenSecure

  $payload = @{
    external_email_enabled = $true
    smtp_admin_email = $senderEmail
    smtp_host = 'smtp.resend.com'
    smtp_port = '465'
    smtp_user = 'resend'
    smtp_pass = $resendApiKey
    smtp_sender_name = 'Chopi'
    rate_limit_email_sent = 30
    mailer_subjects_confirmation = 'Confirma tu cuenta de Chopi'
    mailer_templates_confirmation_content = @'
<div style="background:#f5f7f4;padding:32px 16px;font-family:Arial,sans-serif;color:#17211b"><div style="max-width:520px;margin:0 auto;background:#fff;border-radius:16px;padding:32px"><p style="margin:0 0 24px;font-size:24px;font-weight:700;color:#176b45">Chopi</p><h1 style="font-size:22px">Confirma tu correo</h1><p>Gracias por registrarte en Chopi. Confirma tu dirección para activar tu cuenta y empezar a comprar y vender.</p><p style="margin:28px 0"><a href="{{ .ConfirmationURL }}" style="display:inline-block;background:#176b45;color:#fff;text-decoration:none;padding:14px 22px;border-radius:10px;font-weight:700">Confirmar mi correo</a></p><p style="font-size:13px;color:#526057">Si no creaste esta cuenta, puedes ignorar este mensaje.</p><p style="font-size:12px;color:#68736c;word-break:break-all">Si el botón no funciona, abre este enlace:<br>{{ .ConfirmationURL }}</p></div></div>
'@
    mailer_subjects_recovery = 'Recupera tu contraseña de Chopi'
    mailer_templates_recovery_content = @'
<div style="background:#f5f7f4;padding:32px 16px;font-family:Arial,sans-serif;color:#17211b"><div style="max-width:520px;margin:0 auto;background:#fff;border-radius:16px;padding:32px"><p style="margin:0 0 24px;font-size:24px;font-weight:700;color:#176b45">Chopi</p><h1 style="font-size:22px">Cambia tu contraseña</h1><p>Recibimos una solicitud para cambiar la contraseña de tu cuenta de Chopi.</p><p style="margin:28px 0"><a href="{{ .ConfirmationURL }}" style="display:inline-block;background:#176b45;color:#fff;text-decoration:none;padding:14px 22px;border-radius:10px;font-weight:700">Crear una contraseña nueva</a></p><p style="font-size:13px;color:#526057">Si no solicitaste este cambio, ignora este correo. Tu contraseña no cambiará.</p><p style="font-size:12px;color:#68736c;word-break:break-all">Si el botón no funciona, abre este enlace:<br>{{ .ConfirmationURL }}</p></div></div>
'@
  } | ConvertTo-Json -Depth 8

  $supabaseHeaders = @{
    Authorization = "Bearer $supabaseToken"
    'Content-Type' = 'application/json'
  }
  $null = Invoke-RestMethod -Method Patch -Uri "https://api.supabase.com/v1/projects/$projectRef/config/auth" -Headers $supabaseHeaders -Body $payload
  Write-Host 'Supabase Auth now uses Resend SMTP. Confirmation and password recovery templates are in Spanish.'
  Write-Host 'The Auth email limit is set to 30 per hour. No credential values were written to this repository.'
}
catch {
  $statusCode = $null
  if ($_.Exception.Response -and $_.Exception.Response.StatusCode) {
    $statusCode = [int]$_.Exception.Response.StatusCode
  }

  if ($_.Exception.Message -like 'Domain verification was not confirmed*' -or $_.Exception.Message -like 'Configuration cancelled*') {
    throw $_.Exception.Message
  }

  if ($statusCode) {
    throw "Email configuration failed with HTTP $statusCode. Check the Resend API key, Supabase token permissions, and domain verification status. Secret values and response bodies were not printed."
  }

  throw 'Email configuration failed before Supabase was updated. Check network access and the entered domain/email values. Secret values and response bodies were not printed.'
}
finally {
  $resendApiKey = $null
  $supabaseToken = $null
  $resendApiKeySecure = $null
  $supabaseTokenSecure = $null
  $supabaseHeaders = $null
  $payload = $null
}
