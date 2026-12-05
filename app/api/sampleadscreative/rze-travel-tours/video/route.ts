import { NextResponse } from "next/server";
import { issueSignedToken, presignUrl } from "@vercel/blob";
import { playbackSession, previewCookie, signSession, videoPath } from "@/lib/rze-preview";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

async function video(headersOnly = false, request?: Request) {
  if (request?.headers.get("sec-fetch-site") === "cross-site") return new Response(null, { status: 403 });
  try {
    // Do not start the viewing clock for availability/HEAD checks.
    const session = await playbackSession(!headersOnly);
    if (!session) return new Response(null, { status: headersOnly ? 401 : 410, headers: { "Cache-Control": "no-store" } });
    const validUntil = Math.min(session.expiresAt, Date.now() + 5 * 60 * 1000);
    if (validUntil <= Date.now()) return new Response(null, { status: 410 });
    const operation = headersOnly ? "head" : "get";
    const delegation = await issueSignedToken({ pathname: videoPath, operations: [operation], validUntil });
    const { presignedUrl } = await presignUrl(delegation, { access: "private", operation, pathname: videoPath, validUntil });
    // The private CDN handles video bytes and range requests directly instead of
    // relaying every byte through a Function and repeating storage metadata calls.
    const response = NextResponse.redirect(presignedUrl, 307);
    response.headers.set("Cache-Control", "private, no-store");
    response.headers.set("Referrer-Policy", "no-referrer");
    response.headers.set("X-Robots-Tag", "noindex, nofollow, noarchive");
    response.cookies.set(previewCookie, signSession(session), {
      httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "strict", path: "/", expires: new Date(session.expiresAt),
    });
    return response;
  } catch { return new Response(null, { status: 503, headers: { "Cache-Control": "no-store" } }); }
}
export async function GET(request: Request) { return video(false, request); }
export async function HEAD(request: Request) { return video(true, request); }
