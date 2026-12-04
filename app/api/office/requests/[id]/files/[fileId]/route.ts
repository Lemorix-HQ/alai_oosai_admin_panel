import { cookies } from "next/headers";
import { AUTH_COOKIE } from "@/src/session/cookie";

const API_BASE = process.env.API_URL || process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000";
const OBJECT_ID = /^[a-f0-9]{24}$/i;

/**
 * Streams a request's private file to the browser. The token stays on the server: the page
 * links here, this handler adds the Authorization header and passes the bytes through with the
 * backend's own Content-Type and Content-Disposition.
 */
export async function GET(_req: Request, ctx: { params: Promise<{ id: string; fileId: string }> }) {
  const { id, fileId } = await ctx.params;
  if (!OBJECT_ID.test(id) || !OBJECT_ID.test(fileId)) {
    return Response.json({ message: "Invalid file / தவறான கோப்பு" }, { status: 400 });
  }
  const token = (await cookies()).get(AUTH_COOKIE)?.value;
  if (!token) return Response.json({ message: "Not signed in" }, { status: 401 });

  let upstream: Response;
  try {
    upstream = await fetch(`${API_BASE}/service-requests/${id}/files/${fileId}`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
    });
  } catch {
    return Response.json({ message: "Cannot reach the API" }, { status: 502 });
  }

  if (!upstream.ok || !upstream.body) {
    const body = await upstream.json().catch(() => null);
    const message = typeof body?.message === "string" ? body.message : "Could not download the file";
    return Response.json({ message }, { status: upstream.status || 502 });
  }

  const headers = new Headers();
  for (const name of ["content-type", "content-disposition", "content-length", "x-content-type-options"]) {
    const v = upstream.headers.get(name);
    if (v) headers.set(name, v);
  }
  headers.set("Cache-Control", "private, no-store");
  return new Response(upstream.body, { status: 200, headers });
}
