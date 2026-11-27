import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

export async function POST(req) {
  try {
    const formData = await req.formData();
    const studentName = (formData.get("name") || "").toString().trim();
    const rollNumber = (formData.get("rollNumber") || "").toString().trim();
    const assignmentId = (formData.get("assignmentId") || "").toString().trim();
    const file = formData.get("file");

    if (!studentName || !rollNumber || !assignmentId || !file) {
      return NextResponse.json({ error: "All fields and PDF file are required." }, { status: 400 });
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    const safeRoll = rollNumber.replace(/[^a-zA-Z0-9-_]/g, "_");
    const safeName = studentName.replace(/[^a-zA-Z0-9-_]/g, "_");
    const filePath = `${Date.now()}_${safeRoll}_${safeName}.pdf`;

    // 1. Upload PDF directly from server to Supabase Storage
    const { error: uploadError } = await supabaseAdmin.storage
      .from("assignments")
      .upload(filePath, buffer, {
        contentType: "application/pdf",
        upsert: false,
      });

    if (uploadError) {
      return NextResponse.json({ error: "Storage error: " + uploadError.message }, { status: 500 });
    }

    // 2. Save record in Supabase Database
    const { data, error: dbError } = await supabaseAdmin
      .from("submissions")
      .insert([
        {
          student_name: studentName,
          roll_number: rollNumber,
          assignment_id: assignmentId,
          file_path: filePath,
          file_size: file.size,
        },
      ])
      .select()
      .single();

    if (dbError) {
      return NextResponse.json({ error: "Database error: " + dbError.message }, { status: 500 });
    }

    return NextResponse.json({ success: true, submission: data });
  } catch (err) {
    return NextResponse.json({ error: err.message || "Upload failed" }, { status: 500 });
  }
}