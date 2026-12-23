// Branded transactional emails. Email clients ignore most CSS, so this uses
// tables, inline styles and system fonts only; no remote images to load.

export type EmailContent = { subject: string; html: string; text: string };

const GOLD = "#e5c47d";
const GOLD_SOFT = "#b99a5b";
const INK = "#0c0b09";
const CARD = "#16130e";
const LINE = "#3b372f";
const CREAM = "#f3ead6";
const MUTED = "#9a917f";
const SERIF = "Georgia, 'Times New Roman', serif";
const SANS = "-apple-system, 'Segoe UI', Helvetica, Arial, sans-serif";

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function layout(params: { preheader: string; body: string; siteUrl: string }): string {
  const { preheader, body, siteUrl } = params;
  return `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="dark light">
<meta name="supported-color-schemes" content="dark light">
<title>CYDEON</title>
</head>
<body style="margin:0;padding:0;background:${INK};">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent;">${escapeHtml(preheader)}&#8199;&#847;&#8199;&#847;&#8199;&#847;&#8199;&#847;&#8199;&#847;</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${INK};">
<tr><td align="center" style="padding:40px 16px;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;">
    <tr><td align="center" style="padding:0 0 28px;">
      <div style="font-family:${SERIF};font-size:26px;letter-spacing:12px;color:${GOLD};padding-left:12px;">CYDEON</div>
      <div style="width:56px;height:1px;background:${GOLD_SOFT};margin:16px auto 0;font-size:0;line-height:0;">&nbsp;</div>
    </td></tr>
    <tr><td style="background:${CARD};border:1px solid ${LINE};border-radius:16px;padding:40px 36px;">
      ${body}
    </td></tr>
    <tr><td align="center" style="padding:28px 12px 0;font-family:${SANS};font-size:12px;line-height:1.7;color:${MUTED};">
      Edición limitada de 100 piezas numeradas.<br>
      <a href="${escapeHtml(siteUrl)}" style="color:${GOLD_SOFT};text-decoration:none;">${escapeHtml(siteUrl.replace(/^https?:\/\//, ""))}</a>
      <div style="margin-top:12px;color:#6f6759;">Recibiste este correo porque alguien creó una cuenta con esta dirección.</div>
    </td></tr>
  </table>
</td></tr>
</table>
</body>
</html>`;
}

export function verificationEmail(params: { name?: string | null; url: string; siteUrl: string }): EmailContent {
  const firstName = params.name?.trim().split(/\s+/)[0];
  const greeting = firstName ? `Hola, ${firstName}` : "Hola";
  const url = escapeHtml(params.url);

  const body = `
      <p style="margin:0 0 8px;font-family:${SANS};font-size:12px;letter-spacing:3px;text-transform:uppercase;color:${GOLD_SOFT};">Verificación de cuenta</p>
      <h1 style="margin:0 0 20px;font-family:${SERIF};font-size:30px;line-height:1.2;font-weight:normal;color:${CREAM};">${escapeHtml(greeting)}, bienvenido a la legión</h1>
      <p style="margin:0 0 28px;font-family:${SANS};font-size:15px;line-height:1.7;color:#cfc6b2;">
        Confirma tu correo para activar tu cuenta y reclamar tu pieza numerada de la primera edición de CYDEON.
      </p>
      <table role="presentation" cellpadding="0" cellspacing="0" style="margin:0 0 28px;">
        <tr><td align="center" bgcolor="${GOLD}" style="border-radius:999px;">
          <a href="${url}" style="display:inline-block;padding:15px 34px;font-family:${SANS};font-size:13px;font-weight:bold;letter-spacing:2px;text-transform:uppercase;color:${INK};text-decoration:none;">Verificar mi correo</a>
        </td></tr>
      </table>
      <p style="margin:0 0 6px;font-family:${SANS};font-size:13px;line-height:1.6;color:${MUTED};">Este enlace vence en 24 horas. Si el botón no funciona, copia esta dirección en tu navegador:</p>
      <p style="margin:0 0 28px;font-family:${SANS};font-size:12px;line-height:1.6;word-break:break-all;"><a href="${url}" style="color:${GOLD_SOFT};">${url}</a></p>
      <div style="border-top:1px solid ${LINE};padding-top:20px;font-family:${SANS};font-size:13px;line-height:1.6;color:${MUTED};">
        ¿No creaste esta cuenta? Ignora este mensaje: no se activará nada y puedes borrarlo.
      </div>`;

  const text = [
    `${greeting}, bienvenido a CYDEON.`,
    "",
    "Confirma tu correo para activar tu cuenta:",
    params.url,
    "",
    "Este enlace vence en 24 horas.",
    "Si no creaste esta cuenta, ignora este mensaje.",
  ].join("\n");

  return {
    subject: "Verifica tu cuenta de CYDEON",
    html: layout({ preheader: "Confirma tu correo para activar tu cuenta de CYDEON.", body, siteUrl: params.siteUrl }),
    text,
  };
}
