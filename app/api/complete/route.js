import { supabaseAdmin } from "@/lib/supabaseAdmin";

export async function POST(req) {
  const { assignmentId, fullName, rollNo, size } = await req.json();
  const roll = String(rollNo || "").trim().toUpperCase();
  const path = `${assignmentId}/${roll}.pdf`;

  const { data: files } = await supabaseAdmin.storage
    .from("submissions").list(assignmentId, { search: `${roll}.pdf` });
  if (!files?.length)
    return Response.json({ error: "Upload not found" }, { status: 400 });

  const { error } = await supabaseAdmin.from("submissions").upsert(
    {
      assignment_id: assignmentId,
      full_name: String(fullName).trim(),
      roll_no: roll,
      file_path: path,
      file_size: size,
    },
    { onConflict: "assignment_id,roll_no" }
  );
  if (error) return Response.json({ error: error.message }, { status: 500 });
  return Response.json({ ok: true });
}