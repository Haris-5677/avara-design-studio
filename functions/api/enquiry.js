// Only the Pages Function has access to the D1 database.
const services = [
  "architecture",
  "civil",
  "structure",
  "interiors",
  "budget",
  "site",
  "other",
];
const sql =
  "CREATE TABLE IF NOT EXISTS enquiries (id TEXT PRIMARY KEY, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, name TEXT NOT NULL, email TEXT NOT NULL, phone TEXT, service TEXT NOT NULL, message TEXT NOT NULL)";
const reply = (status, message) =>
  Response.json(
    { message },
    { status, headers: { "Cache-Control": "no-store" } },
  );
export async function onRequest({ request, env }) {
  if (request.method !== "POST") return reply(405, "Use the enquiry form.");
  const origin = request.headers.get("Origin");
  if (origin && origin !== new URL(request.url).origin)
    return reply(403, "Please submit from this site.");
  if (
    !request.headers
      .get("Content-Type")
      ?.startsWith("application/x-www-form-urlencoded")
  )
    return reply(415, "Unsupported form format.");
  if (Number(request.headers.get("Content-Length")) > 32000)
    return reply(413, "Please shorten your message.");
  const body = await request.text();
  if (body.length > 32000) return reply(413, "Please shorten your message.");
  const fields = new URLSearchParams(body);
  const [name, email, phone, service, message, website, consent] = [
    "name",
    "email",
    "phone",
    "service",
    "message",
    "website",
    "consent",
  ].map((k) => (fields.get(k) || "").trim());
  if (
    website ||
    consent !== "on" ||
    !name ||
    name.length > 90 ||
    message.length < 10 ||
    message.length > 2000 ||
    !services.includes(service)
  )
    return reply(
      400,
      "Check your name, service and consent. Enter 10–2,000 characters about your project.",
    );
  if (
    email.length > 200 ||
    !/^\S+@[^@\s]+\.[^@\s]+$/.test(email) ||
    email.split("@").length !== 2
  )
    return reply(400, "Enter a valid email address.");
  if (
    phone &&
    (!/^\+?[0-9() .-]{7,22}$/.test(phone) ||
      !/^\d{7,15}$/.test(phone.replace(/\D/g, "")))
  )
    return reply(400, "Check your phone number or leave it blank.");
  const id = fields.get("id") || crypto.randomUUID();
  if (!/^[0-9a-f-]{36}$/.test(id))
    return reply(400, "Reload the form and try again.");
  try {
    await env.DB.prepare(sql).run();
    await env.DB.prepare(
      "INSERT INTO enquiries (id,name,email,phone,service,message) VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT(id) DO NOTHING",
    )
      .bind(id, name, email, phone, service, message)
      .run();
    return reply(
      201,
      "Thank you. Your enquiry has been received. We’ll reply by email.",
    );
  } catch {
    return reply(
      503,
      "Unable to confirm receipt. Please retry or email the studio directly.",
    );
  }
}
