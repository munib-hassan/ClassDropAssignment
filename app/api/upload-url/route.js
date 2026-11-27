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
    const fileName = body.fileName || body.file_name || "assignment.pdf";

    if (!studentName) {
      return NextResponse.json({ error: "Name required" }, { status: 400 });
    }
    if (!rollNumber) {
      return NextResponse.json({ error: "Roll number required" }, { status: 400 });
    }

    const safeRoll = rollNumber.replace(/[^a-zA-Z0-9-_]/g, "_");
    const safeName = studentName.replace(/[^a-zA-Z0-9-_]/g, "_");
    const filePath = `${Date.now()}_${safeRoll}_${safeName}.pdf`;

    const { data, error } = await supabaseAdmin.storage
      .from("assignments")
      .createSignedUploadUrl(filePath);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({
      signedUrl: data.signedUrl,
      uploadUrl: data.signedUrl,
      path: filePath,
      filePath,
    });
  } catch (err) {
    return NextResponse.json({ error: err.message || "Server error" }, { status: 500 });
  }
}