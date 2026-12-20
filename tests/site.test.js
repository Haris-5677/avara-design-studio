import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { onRequest } from "../functions/api/enquiry.js";
import { onRequestGet } from "../functions/sitemap.xml.js";

const pages = ["", "about", "services", "projects", "contact"];
const read = (slug) =>
  readFileSync("public/" + (slug || "index") + ".html", "utf8");
const origin = "https://example.com";
for (const page of pages) {
  test(
    (page || "home") +
      " has SEO metadata, reachable links, pictures and image descriptions",
    () => {
      const doc = read(page);
      assert.equal(doc.match(/<h1[ >]/g)?.length, 1);
      assert.match(doc, /<title>[^<]+<\/title>/);
      assert.match(doc, /name="description"/);
      assert.match(doc, /rel="canonical"/);
      const data = JSON.parse(
        doc.match(/<script type="application\/ld\+json">([^<]+)<\/script>/)[1],
      );
      assert.equal(data.email, "haris.digitlyz@gmail.com");
      assert.equal(data.telephone, "+918867540959");
      assert.ok(doc.includes("https://wa.me/918867540959?text="));
      for (const [, href] of doc.matchAll(/(?:href|src)="([^"]+)"/g)) {
        const target = new URL(href, origin + "/" + page);
        if (target.origin !== origin) continue;
        const slug = target.pathname.slice(1);
        if (pages.includes(slug)) {
          if (target.hash)
            assert.ok(
              read(slug).includes('id="' + target.hash.slice(1) + '"'),
              href,
            );
        } else assert.ok(existsSync("public/" + slug), href);
      }
      for (const [tag] of doc.matchAll(/<img\s[^>]+>/g)) {
        assert.match(tag, /alt="[^"]+"/);
        for (const [src] of tag.matchAll(/\/images\/[a-z-]+\.webp/g))
          assert.ok(existsSync("public" + src));
      }
    },
  );
}
test("sitemap follows the deployment domain", async () => {
  const xml = await onRequestGet({
    request: new Request(origin + "/sitemap.xml"),
  }).text();
  for (const page of pages)
    assert.ok(xml.includes("<loc>" + origin + "/" + page + "</loc>"));
});
const form = {
  name: "A. D'Souza",
  email: "studio@example.com",
  service: "architecture",
  phone: "+91 99999 99999",
  message: "We are considering a courtyard house.",
  consent: "on",
  id: crypto.randomUUID(),
};
function submit(DB, patch = {}, source = origin) {
  const request = new Request(origin + "/api/enquiry", {
    method: "POST",
    headers: { origin: source },
    body: new URLSearchParams({ ...form, ...patch }),
  });
  return onRequest({ request, env: { DB } });
}
test("enquiries are private and invalid or automated submissions rejected", async () => {
  assert.equal(
    (await onRequest({ request: new Request(origin + "/api/enquiry") })).status,
    405,
  );
  assert.equal(
    (await submit(null, {}, "https://external.example")).status,
    403,
  );
  for (const patch of [
    { website: "bot" },
    { message: "too short" },
    { email: "no@domain" },
    { phone: "abc" },
    { name: " " },
    { service: "invalid" },
    { consent: "" },
    { id: "bad" },
    { message: "x".repeat(2001) },
  ]) {
    assert.equal((await submit(null, patch)).status, 400);
  }
  assert.equal(
    (await submit(null, { message: "a".repeat(33000) })).status,
    413,
  );
  assert.equal((await submit(null)).status, 503);
});
test("SQLite statements safely store punctuation and avoid duplicate retries", async () => {
  const db = new DatabaseSync(":memory:");
  const DB = {
    prepare(sql) {
      const stmt = db.prepare(sql);
      return {
        run: () => stmt.run(),
        bind: (...values) => ({ run: () => stmt.run(...values) }),
      };
    },
  };
  try {
    for (let i = 0; i < 2; i++) assert.equal((await submit(DB)).status, 201);
    const rows = db.prepare("SELECT * FROM enquiries").all();
    assert.equal(rows.length, 1);
    assert.equal(rows[0].name, form.name);
    assert.equal(rows[0].service, "architecture");
  } finally {
    db.close();
  }
});
