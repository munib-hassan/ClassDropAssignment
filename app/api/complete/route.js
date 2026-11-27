import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

export async function POST(req) {
  try {
    const body = await req.json();
    const studentName = (body.name || body.fullName || body.student_name || body.full_name || "").trim();
    const rollNumber = (body.rollNumber || body.roll_number || body.roll_no || "").trim();
    const assignmentId = body.assignment_id || body.assignmentId;
    const filePath = body.file_path || body.filePath;

    if (!studentName) {
      return NextResponse.json({ error: "Name required" }, { status: 400 });
    }
    if (!rollNumber || !assignmentId || !filePath) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    const { data, error } = await supabaseAdmin
      .from("submissions")
      .insert([
        {
          student_name: studentName,
          roll_number: rollNumber,
          assignment_id: assignmentId,
          file_path: filePath,
          file_size: body.file_size || null,
        },
      ])
      .select()
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ success: true, submission: data });
  } catch (err) {
    return NextResponse.json({ error: err.message || "Server error" }, { status: 500 });
  }
}