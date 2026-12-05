import { getCurrentUser } from "@/lib/users";

export async function GET() {
  const user = await getCurrentUser();

  return Response.json(
    { user: user ? { name: user.name, email: user.email } : null },
    { headers: { "Cache-Control": "no-store, max-age=0" } },
  );
}
