import { supabaseAdmin } from "@/lib/supabaseAdmin";
export const dynamic = "force-dynamic";

export async function GET() {
  const { data, error } = await supabaseAdmin
    .from("subjects")
    .select("id, name, assignments(id, title)")
    .order("name");
  if (error) return Response.json({ error: error.message }, { status: 500 });
  return Response.json(data);
}