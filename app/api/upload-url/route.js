import { supabaseAdmin } from "@/lib/supabaseAdmin";

const ROLL = /^[A-Z]{2}\d{2}-[A-Z]{3}-\d{3}$/;

export async function POST(req) {
  const { assignmentId, fullName, rollNo, size } = await req.json();
  const roll = String(rollNo || "").trim().toUpperCase();
  const name = String(fullName || "").trim();

  if (!name) return Response.json({ error: "Name required" }, { status: 400 });
  if (!ROLL.test(roll))
    return Response.json({ error: "Roll number format: SP26-BSE-053" }, { status: 400 });
  if (!size || size > 20 * 1024 * 1024)
    return Response.json({ error: "File must be under 20 MB" }, { status: 400 });

  const { data: a } = await supabaseAdmin
    .from("assignments").select("id").eq("id", assignmentId).single();
  if (!a) return Response.json({ error: "Invalid assignment" }, { status: 400 });

  const path = `${assignmentId}/${roll}.pdf`;
  const { data, error } = await supabaseAdmin.storage
    .from("submissions")
    .createSignedUploadUrl(path, { upsert: true });
  if (error) return Response.json({ error: error.message }, { status: 500 });

  return Response.json({ path, token: data.token });
}