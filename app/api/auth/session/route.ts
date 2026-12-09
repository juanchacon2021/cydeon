import { withSession } from "@/lib/users";

export async function GET() {
  const user = await withSession(async (u) =>
    u ? { name: u.name, email: u.email, role: u.role } : null,
  );

  return Response.json(
    { user },
    { headers: { "Cache-Control": "no-store, max-age=0" } },
  );
}
