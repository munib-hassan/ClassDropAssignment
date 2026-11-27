import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

function checkAuth(req) {
  const pass = req.headers.get("x-cr-password");
  return pass && pass === process.env.CR_PASSWORD;
}

export async function GET(req) {
  if (!checkAuth(req)) {
    return NextResponse.json({ error: "Incorrect password." }, { status: 401 });
  }

  const [subRes, assRes, submRes] = await Promise.all([
    supabase.from("subjects").select("*").order("created_at", { ascending: true }),
    supabase.from("assignments").select("*").order("created_at", { ascending: false }),
    supabase.from("submissions").select("*").order("created_at", { ascending: false }),
  ]);

  if (subRes.error || assRes.error || submRes.error) {
    return NextResponse.json(
      { error: subRes.error?.message || assRes.error?.message || submRes.error?.message },
      { status: 500 }
    );
  }

  const bucket = process.env.SUPABASE_STORAGE_BUCKET || "assignments";
  const baseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;

  const submissionsWithUrls = await Promise.all(
    (submRes.data || []).map(async (item) => {
      const path = item.file_path;
      if (!path) return { ...item, download_url: null };
      if (path.startsWith("http")) return { ...item, download_url: path };

      const { data } = await supabase.storage.from(bucket).createSignedUrl(path, 3600);
      const fallbackUrl = `${baseUrl}/storage/v1/object/public/${bucket}/${path}`;

      return {
        ...item,
        download_url: data?.signedUrl || fallbackUrl,
      };
    })
  );

  return NextResponse.json({
    subjects: subRes.data || [],
    assignments: assRes.data || [],
    submissions: submissionsWithUrls,
  });
}

export async function POST(req) {
  if (!checkAuth(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json();

  if (body.action === "add_subject") {
    const { data, error } = await supabase
      .from("subjects")
      .insert([{ name: body.name.trim() }])
      .select()
      .single();
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    return NextResponse.json({ data });
  }

  if (body.action === "add_assignment") {
    const { data, error } = await supabase
      .from("assignments")
      .insert([{ subject_id: body.subject_id, title: body.title.trim() }])
      .select()
      .single();
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    return NextResponse.json({ data });
  }

  if (body.action === "delete_assignment") {
    const { error } = await supabase.from("assignments").delete().eq("id", body.id);
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    return NextResponse.json({ ok: true });
  }

  return NextResponse.json({ error: "Invalid action" }, { status: 400 });
}