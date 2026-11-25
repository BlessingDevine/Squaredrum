import { getNews, type Article } from "@/lib/news";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

/**
 * Off the Square morning email (Robert, 2026-11-25): every story the /news page gathered in the last 24 hours,
 * sent to info@squaredrum.com. Vercel Cron calls this once a day (vercel.json, 15:00 UTC = 7 AM Pacific in winter,
 * 8 AM in summer) with "Authorization: Bearer <CRON_SECRET>".
 *
 * Needs Vercel env vars: RESEND_API_KEY (already there) and CRON_SECRET (any long random string, set by Robert;
 * Vercel sends it with every cron call). Without CRON_SECRET the route refuses, so nobody else can trigger mail.
 * ?dry=1 (still needs the secret) returns the email as HTML instead of sending it.
 */

const TO = "info@squaredrum.com";
const FROM = "Off the Square <news@gosquare.app>";
const WINDOW = 24 * 3_600_000;

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
const when = (d: string) =>
  new Date(d).toLocaleString("en-US", { timeZone: "America/Los_Angeles", weekday: "short", hour: "numeric", minute: "2-digit" });

function story(a: Article) {
  return (
    `<tr><td style="padding:0 0 22px">` +
    `<div style="font:600 11px/1.4 Helvetica,Arial,sans-serif;letter-spacing:.06em;text-transform:uppercase;color:#8a6d1f">` +
    `${esc(a.category)} · ${esc(a.source)} · ${esc(when(a.date))} PT</div>` +
    `<a href="${esc(a.link)}" style="display:block;margin:4px 0 6px;font:700 18px/1.3 Georgia,serif;color:#111;text-decoration:none">${esc(a.title)}</a>` +
    (a.summary ? `<div style="font:15px/1.5 Helvetica,Arial,sans-serif;color:#444">${esc(a.summary)}</div>` : "") +
    `</td></tr>`
  );
}

function digestEmail(news: Article[], today: string) {
  const list = news.length
    ? news.map(story).join("")
    : `<tr><td style="font:15px/1.5 Helvetica,Arial,sans-serif;color:#444;padding:0 0 22px">No new AI-music stories in the last 24 hours.</td></tr>`;
  return (
    `<div style="background:#f4f2ec;padding:24px 12px">` +
    `<table role="presentation" width="100%" style="max-width:600px;margin:0 auto;background:#fff;border-collapse:collapse">` +
    `<tr><td style="padding:28px 28px 8px">` +
    `<div style="font:700 26px/1.1 Georgia,serif;color:#111">Off the Square</div>` +
    `<div style="font:13px/1.5 Helvetica,Arial,sans-serif;color:#777;margin:6px 0 22px">${esc(today)} · ${news.length} new ${news.length === 1 ? "story" : "stories"} where AI meets music</div>` +
    `</td></tr><tr><td style="padding:0 28px"><table role="presentation" width="100%" style="border-collapse:collapse">${list}</table></td></tr>` +
    `<tr><td style="padding:6px 28px 28px;font:13px/1.5 Helvetica,Arial,sans-serif;color:#777">` +
    `All stories: <a href="https://www.squaredrum.com/news" style="color:#8a6d1f">squaredrum.com/news</a></td></tr>` +
    `</table></div>`
  );
}

export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret) return new Response("Not configured", { status: 503 });
  if (req.headers.get("authorization") !== `Bearer ${secret}`) return new Response("Unauthorized", { status: 401 });

  const fresh = async () => (await getNews(60)).filter((a) => Date.now() - Date.parse(a.date) < WINDOW);
  // A cold start can find the feeds slow and come back empty; one more try before calling it a quiet day.
  let news = await fresh();
  if (!news.length) news = await new Promise((r) => setTimeout(r, 5000)).then(fresh);
  const today = new Date().toLocaleDateString("en-US", { timeZone: "America/Los_Angeles", weekday: "long", month: "long", day: "numeric" });
  const html = digestEmail(news, today);
  if (new URL(req.url).searchParams.get("dry")) return new Response(html, { headers: { "Content-Type": "text/html" } });
  if (!process.env.RESEND_API_KEY) return new Response("Not configured", { status: 503 });

  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: FROM,
      to: [TO],
      subject: news.length ? `Off the Square: ${news[0].title}${news.length > 1 ? ` (+${news.length - 1} more)` : ""}` : "Off the Square: a quiet day",
      html,
    }),
    cache: "no-store",
  });
  return Response.json({ sent: res.ok, status: res.status, stories: news.length }, { status: res.ok ? 200 : 502 });
}
