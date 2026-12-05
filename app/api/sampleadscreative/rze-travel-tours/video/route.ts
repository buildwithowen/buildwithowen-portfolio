import { get, head } from "@vercel/blob";
import { canView, getSession, videoPath } from "@/lib/rze-preview";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

async function video(request: Request, headersOnly = false) {
  try {
    if (!await canView(await getSession())) return new Response(null, { status: 401, headers: { "Cache-Control": "no-store" } });
    const metadata = await head(videoPath);
    const headers = new Headers({
      "Content-Type": "video/mp4", "Content-Length": String(metadata.size),
      "Cache-Control": "private, no-store", "Accept-Ranges": "bytes",
      "X-Content-Type-Options": "nosniff", "X-Robots-Tag": "noindex, nofollow, noarchive",
      "Cross-Origin-Resource-Policy": "same-origin",
    });
    const range = request.headers.get("range");
    let start = 0, end = metadata.size - 1;
    if (range) {
      const match = /^bytes=(\d*)-(\d*)$/.exec(range);
      if (!match || (!match[1] && !match[2])) return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${metadata.size}` } });
      if (!match[1]) {
        const suffix = Number(match[2]);
        start = Number.isSafeInteger(suffix) && suffix > 0 ? Math.max(0, metadata.size - suffix) : metadata.size;
      } else {
        start = Number(match[1]);
        end = match[2] ? Math.min(Number(match[2]), end) : end;
      }
      if (!Number.isSafeInteger(start) || !Number.isSafeInteger(end) || start < 0 || start > end || start >= metadata.size) return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${metadata.size}` } });
      headers.set("Content-Range", `bytes ${start}-${end}/${metadata.size}`);
      headers.set("Content-Length", String(end - start + 1));
    }
    if (headersOnly) return new Response(null, { status: range ? 206 : 200, headers });
    const result = await get(videoPath, { access: "private", headers: range ? { Range: `bytes=${start}-${end}` } : undefined, abortSignal: request.signal });
    if (!result || result.statusCode !== 200) return new Response(null, { status: 404 });
    if (range && !result.headers.has("content-range")) {
      await result.stream.cancel();
      return new Response(null, { status: 503, headers: { "Cache-Control": "no-store" } });
    }
    return new Response(result.stream, { status: range ? 206 : 200, headers });
  } catch {
    return new Response(null, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}
export async function GET(request: Request) { return video(request); }
export async function HEAD(request: Request) { return video(request, true); }
