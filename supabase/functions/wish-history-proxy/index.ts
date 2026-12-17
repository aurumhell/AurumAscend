const ALLOWED_ORIGIN = "https://aurumhell.github.io";
const PAGE_SIZE_MAX = 20;
const GACHA_TYPES = new Set(["100", "200", "301", "302", "400", "500"]);

const corsHeaders = {
  "Access-Control-Allow-Origin": ALLOWED_ORIGIN,
  "Access-Control-Allow-Headers": "authorization, apikey, x-client-info, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Max-Age": "86400",
  "Vary": "Origin",
};

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...corsHeaders,
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store, max-age=0",
      "Pragma": "no-cache",
    },
  });
}

Deno.serve(async (req: Request) => {
  const origin = req.headers.get("origin");
  if (origin && origin !== ALLOWED_ORIGIN) {
    return new Response("Forbidden", { status: 403, headers: { "Cache-Control": "no-store" } });
  }

  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }
  if (req.method !== "POST") {
    return jsonResponse({ error: "Method not allowed." }, 405);
  }

  try {
    const body = await req.json();
    const historyUrl = typeof body.historyUrl === "string" ? body.historyUrl : "";
    const server = typeof body.server === "string" ? body.server : "";
    const gachaType = String(body.gachaType ?? "");
    const page = Number(body.page);
    const endId = String(body.endId ?? "0");
    const size = Math.min(PAGE_SIZE_MAX, Math.max(1, Number(body.size) || PAGE_SIZE_MAX));
    const lang = typeof body.lang === "string" && /^[a-z-]{2,8}$/i.test(body.lang) ? body.lang : "ru-ru";

    if (!["Europe", "America", "Asia", "China"].includes(server)) {
      return jsonResponse({ error: "Unknown game server." }, 400);
    }
    if (!GACHA_TYPES.has(gachaType)) {
      return jsonResponse({ error: "Unsupported wish banner type." }, 400);
    }
    if (!Number.isInteger(page) || page < 1 || page > 500) {
      return jsonResponse({ error: "Invalid page number." }, 400);
    }
    if (!/^\d{1,32}$/.test(endId)) {
      return jsonResponse({ error: "Invalid pagination cursor." }, 400);
    }

    let input: URL;
    try {
      input = new URL(historyUrl);
    } catch {
      return jsonResponse({ error: "The history URL is invalid." }, 400);
    }
    if (input.protocol !== "https:" || input.username || input.password) {
      return jsonResponse({ error: "Only HTTPS history URLs are accepted." }, 400);
    }
    const authkey = input.searchParams.get("authkey");
    if (!authkey || authkey.length < 20 || authkey.length > 12000) {
      return jsonResponse({ error: "No valid authkey was found in the history URL." }, 400);
    }

    // Only the two official HoYoverse API hosts are used. The supplied URL is
    // parsed for its temporary authkey only; it is never fetched (SSRF guard).
    const host = server === "China"
      ? "public-operation-hk4e.mihoyo.com"
      : "public-operation-hk4e-sg.hoyoverse.com";
    const upstream = new URL("https://" + host + "/gacha_info/api/getGachaLog");
    upstream.searchParams.set("authkey_ver", input.searchParams.get("authkey_ver") || "1");
    upstream.searchParams.set("sign_type", "2");
    upstream.searchParams.set("auth_appid", "webview_gacha");
    upstream.searchParams.set("init_type", "301");
    upstream.searchParams.set("lang", lang);
    upstream.searchParams.set("authkey", authkey);
    upstream.searchParams.set("gacha_type", gachaType);
    upstream.searchParams.set("page", String(page));
    upstream.searchParams.set("size", String(size));
    upstream.searchParams.set("end_id", endId);

    const upstreamResponse = await fetch(upstream.toString(), {
      method: "GET",
      headers: {
        "Accept": "application/json",
        "User-Agent": "Mozilla/5.0 AurumAscendWishCompiler/1.0",
      },
      signal: req.signal,
    });

    const responseText = await upstreamResponse.text();
    if (responseText.length > 2_500_000) {
      return jsonResponse({ error: "HoYoverse response exceeded the size limit." }, 502);
    }
    let payload: any;
    try {
      payload = JSON.parse(responseText);
    } catch {
      return jsonResponse({ error: "HoYoverse returned a non-JSON response. The authkey may have expired." }, 502);
    }

    if (!upstreamResponse.ok) {
      return jsonResponse({
        error: "HoYoverse request failed.",
        upstreamStatus: upstreamResponse.status,
        retcode: payload?.retcode ?? null,
        message: payload?.message ?? "Unknown upstream error.",
      }, 502);
    }

    // Never return the input URL or authkey and never persist/log them.
    return jsonResponse({
      retcode: payload?.retcode ?? -1,
      message: payload?.message ?? "",
      data: {
        region: payload?.data?.region ?? "",
        list: Array.isArray(payload?.data?.list) ? payload.data.list : [],
      },
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") {
      return jsonResponse({ error: "The request was cancelled." }, 499);
    }
    return jsonResponse({ error: "Unable to contact HoYoverse right now." }, 502);
  }
});
