// Cloudflare Pages Functions Global Middleware
// Intercepts all incoming requests across the entire site
export async function onRequest(context) {
  const url = new URL(context.request.url);

  // 1. Force HTTP to HTTPS 301 Permanent Redirect
  const proto = context.request.headers.get("x-forwarded-proto") || url.protocol.replace(":", "");
  const cfVisitor = context.request.headers.get("cf-visitor");
  const isHttp = proto === "http" ||
                 url.protocol === "http:" ||
                 (cfVisitor && cfVisitor.includes('"scheme":"http"'));

  if (isHttp && url.hostname !== "localhost" && url.hostname !== "127.0.0.1") {
    url.protocol = "https:";
    return Response.redirect(url.toString(), 301);
  }

  // 2. Pass request to next handler / static asset
  const response = await context.next();

  // 3. Inject Strict-Transport-Security (HSTS) and Security Headers
  const newHeaders = new Headers(response.headers);
  newHeaders.set("Strict-Transport-Security", "max-age=31536000; includeSubDomains; preload");
  newHeaders.set("X-Content-Type-Options", "nosniff");
  newHeaders.set("X-Frame-Options", "SAMEORIGIN");
  newHeaders.set("Referrer-Policy", "strict-origin-when-cross-origin");

  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers: newHeaders,
  });
}
