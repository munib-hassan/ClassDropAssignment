"use client";
import { useEffect, useState } from "react";
import Link from "next/link";

const THEMES = {
  dark: {
    label: "Dark",
    dot: "#6366f1",
    bg: "#0b0f19",
    card: "#111827",
    text: "#f9fafb",
    muted: "#9ca3af",
    inputBg: "#0f172a",
    border: "rgba(255, 255, 255, 0.15)",
    accent: "#6366f1",
    accentText: "#ffffff",
  },
  green: {
    label: "Green",
    dot: "#10b981",
    bg: "#051b14",
    card: "#0a291f",
    text: "#ecfdf5",
    muted: "#6ee7b7",
    inputBg: "#041510",
    border: "rgba(16, 185, 129, 0.28)",
    accent: "#10b981",
    accentText: "#042f2e",
  },
  brown: {
    label: "Brown",
    dot: "#d97706",
    bg: "#1c1410",
    card: "#291e18",
    text: "#fef3c7",
    muted: "#d6bc9c",
    inputBg: "#17100c",
    border: "rgba(217, 119, 6, 0.28)",
    accent: "#d97706",
    accentText: "#ffffff",
  },
  light: {
    label: "Light",
    dot: "#2563eb",
    bg: "#f3f4f6",
    card: "#ffffff",
    text: "#111827",
    muted: "#4b5563",
    inputBg: "#f9fafb",
    border: "#d1d5db",
    accent: "#2563eb",
    accentText: "#ffffff",
  },
};

export default function StudentSubmissionPage() {
  const [subjects, setSubjects] = useState([]);
  const [assignments, setAssignments] = useState([]);

  const [fullName, setFullName] = useState("");
  const [rollNumber, setRollNumber] = useState("");
  const [subjectId, setSubjectId] = useState("");
  const [assignmentId, setAssignmentId] = useState("");
  const [file, setFile] = useState(null);
  const [fileBytes, setFileBytes] = useState(null);

  const [submitting, setSubmitting] = useState(false);
  const [statusMsg, setStatusMsg] = useState("");
  const [isError, setIsError] = useState(false);
  const [themeKey, setThemeKey] = useState("dark");

  const t = THEMES[themeKey] || THEMES.dark;

  useEffect(() => {
    const saved = localStorage.getItem("classdrop_theme");
    if (saved && THEMES[saved]) {
      setThemeKey(saved);
    }
  }, []);

  useEffect(() => {
    document.body.style.backgroundColor = t.bg;
    document.body.style.color = t.text;
    document.body.style.transition = "background-color 0.25s ease, color 0.25s ease";
    localStorage.setItem("classdrop_theme", themeKey);
  }, [themeKey, t]);

  useEffect(() => {
    async function loadOptions() {
      try {
        const res = await fetch("/api/options");
        const data = await res.json();
        if (res.ok) {
          if (Array.isArray(data)) {
            setSubjects(data);
          } else {
            setSubjects(data.subjects || []);
            setAssignments(data.assignments || []);
          }
        }
      } catch (err) {
        console.error(err);
      }
    }
    loadOptions();
  }, []);

  const filteredAssignments =
    assignments.length > 0
      ? assignments.filter((a) => a.subject_id === subjectId)
      : subjects.find((s) => s.id === subjectId)?.assignments || [];

  async function handleFileChange(e) {
    const picked = e.target.files?.[0] || null;
    setStatusMsg("");
    setIsError(false);

    if (!picked) {
      setFile(null);
      setFileBytes(null);
      return;
    }

    if (picked.type !== "application/pdf" && !picked.name.toLowerCase().endsWith(".pdf")) {
      setIsError(true);
      setStatusMsg("Only PDF files are allowed.");
      setFile(null);
      setFileBytes(null);
      return;
    }

    if (picked.size > 4.5 * 1024 * 1024) {
      setIsError(true);
      setStatusMsg("File size must be less than 4.5 MB.");
      setFile(null);
      setFileBytes(null);
      return;
    }

    try {
      // Mobile Chrome fix: read file bytes immediately into memory
      const buffer = await picked.arrayBuffer();
      setFile(picked);
      setFileBytes(buffer);
    } catch (readErr) {
      setIsError(true);
      setStatusMsg("Could not read file on mobile. Please download the PDF to your phone storage first and try again.");
      setFile(null);
      setFileBytes(null);
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setStatusMsg("");
    setIsError(false);

    if (!file || !fileBytes) {
      setIsError(true);
      setStatusMsg("Please select a PDF file.");
      return;
    }

    setSubmitting(true);
    try {
      // Create a clean memory Blob so mobile browsers never fail mid-upload
      const cleanBlob = new Blob([fileBytes], { type: "application/pdf" });
      const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");

      const formData = new FormData();
      formData.append("name", fullName.trim());
      formData.append("rollNumber", rollNumber.trim());
      formData.append("assignmentId", assignmentId);
      formData.append("file", cleanBlob, safeName);

      const res = await fetch("/api/submit", {
        method: "POST",
        body: formData,
      });

      let data = {};
      try {
        data = await res.json();
      } catch {
        throw new Error(`Server error (${res.status}). Please try again.`);
      }

      if (!res.ok) {
        throw new Error(data.error || "Failed to submit assignment.");
      }

      setIsError(false);
      setStatusMsg("Assignment submitted successfully ✅");
      setFile(null);
      setFileBytes(null);
    } catch (err) {
      setIsError(true);
      if (err.message === "Failed to fetch") {
        setStatusMsg("Network error: Please check your internet connection and try again.");
      } else {
        setStatusMsg(err.message || "Something went wrong during submission.");
      }
    }
    setSubmitting(false);
  }

  function handleReset() {
    setFullName("");
    setRollNumber("");
    setSubjectId("");
    setAssignmentId("");
    setFile(null);
    setFileBytes(null);
    setStatusMsg("");
    setIsError(false);
  }

  const inputStyle = {
    backgroundColor: t.inputBg,
    color: t.text,
    border: `1px solid ${t.border}`,
  };

  return (
    <main className="wrap" style={{ color: t.text }}>
      {/* Theme Color Selector Bar */}
      <div
        style={{
          display: "flex",
          justifyContent: "flex-end",
          alignItems: "center",
          gap: 6,
          marginBottom: 14,
          flexWrap: "wrap",
        }}
      >
        <span style={{ fontSize: 12, color: t.muted, marginRight: 4 }}>
          Theme:
        </span>
        {Object.entries(THEMES).map(([key, item]) => {
          const active = themeKey === key;
          return (
            <button
              key={key}
              type="button"
              onClick={() => setThemeKey(key)}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 5,
                padding: "4px 10px",
                fontSize: 12,
                fontWeight: active ? 700 : 500,
                borderRadius: 999,
                cursor: "pointer",
                backgroundColor: active ? t.accent : t.card,
                color: active ? t.accentText : t.text,
                border: `1px solid ${active ? t.accent : t.border}`,
                width: "auto",
              }}
            >
              <span
                style={{
                  width: 8,
                  height: 8,
                  borderRadius: "50%",
                  backgroundColor: active ? t.accentText : item.dot,
                }}
              />
              {item.label}
            </button>
          );
        })}
      </div>

      <header>
        <div>
          <h1 style={{ color: t.text }}>Submit your assignment</h1>
          <p style={{ marginTop: 4, color: t.muted }}>
            Fill in your details and attach your PDF.
          </p>
        </div>
        <Link href="/cr" style={{ fontSize: 13, color: t.muted }}>
          CR Login →
        </Link>
      </header>

      <form
        className="card"
        onSubmit={handleSubmit}
        style={{
          backgroundColor: t.card,
          border: `1px solid ${t.border}`,
          color: t.text,
        }}
      >
        <label style={{ color: t.text }}>Full name</label>
        <input
          type="text"
          placeholder="e.g. Munib Hassan"
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
          style={inputStyle}
          required
        />

        <label style={{ marginTop: 12, color: t.text }}>Roll number</label>
        <input
          type="text"
          placeholder="e.g. SP26-BSE-069"
          value={rollNumber}
          onChange={(e) => setRollNumber(e.target.value)}
          style={inputStyle}
          required
        />

        <label style={{ marginTop: 12, color: t.text }}>Subject</label>
        <select
          value={subjectId}
          onChange={(e) => {
            setSubjectId(e.target.value);
            setAssignmentId("");
          }}
          style={inputStyle}
          required
        >
          <option value="">Select your subject</option>
          {subjects.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>

        <label style={{ marginTop: 12, color: t.text }}>Assignment</label>
        <select
          value={assignmentId}
          onChange={(e) => setAssignmentId(e.target.value)}
          disabled={!subjectId}
          style={inputStyle}
          required
        >
          <option value="">
            {subjectId ? "Select your assignment" : "Select a subject first"}
          </option>
          {filteredAssignments.map((a) => (
            <option key={a.id} value={a.id}>
              {a.title}
            </option>
          ))}
        </select>

        <label
          style={{
            marginTop: 16,
            display: "block",
            border: `1px dashed ${t.border}`,
            backgroundColor: t.inputBg,
            borderRadius: 10,
            padding: 20,
            textAlign: "center",
            cursor: "pointer",
            color: t.text,
          }}
        >
          <input
            type="file"
            accept="application/pdf,.pdf"
            style={{ display: "none" }}
            onChange={handleFileChange}
          />
          <div style={{ fontWeight: 600 }}>
            {file ? `Selected: ${file.name}` : "⬆ Choose PDF file"}
          </div>
          <div style={{ fontSize: 12, marginTop: 4, color: t.muted }}>
            PDF only · Maximum 4.5 MB
          </div>
        </label>

        {statusMsg && (
          <p
            style={{
              marginTop: 12,
              fontWeight: 600,
              color: isError ? "#ef4444" : "#22c55e",
            }}
          >
            {statusMsg}
          </p>
        )}

        <div className="row" style={{ marginTop: 16, display: "flex", gap: 10 }}>
          <button
            type="submit"
            disabled={submitting}
            style={{
              flex: 1,
              backgroundColor: t.accent,
              color: t.accentText,
              border: "none",
            }}
          >
            {submitting ? "Submitting..." : "Submit assignment"}
          </button>
          <button
            type="button"
            className="ghost"
            onClick={handleReset}
            style={{
              color: t.text,
              border: `1px solid ${t.border}`,
              backgroundColor: "transparent",
            }}
          >
            Reset
          </button>
        </div>
      </form>
    </main>
  );
}
