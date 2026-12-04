// The visitor's country, from the header Vercel adds to every request.
// Used only to suggest a default country; returns null locally and on other hosts.
export function GET(req: Request) {
  const code = req.headers.get("x-vercel-ip-country")?.toUpperCase() ?? "";
  return Response.json(
    { country: /^[A-Z]{2}$/.test(code) ? code : null },
    { headers: { "Cache-Control": "private, no-store" } },
  );
}
