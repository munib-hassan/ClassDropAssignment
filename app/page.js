"use client";
import { useEffect, useState } from "react";
import Link from "next/link";

export default function StudentSubmissionPage() {
  const [subjects, setSubjects] = useState([]);
  const [assignments, setAssignments] = useState([]);

  const [fullName, setFullName] = useState("");
  const [rollNumber, setRollNumber] = useState("");
  const [subjectId, setSubjectId] = useState("");
  const [assignmentId, setAssignmentId] = useState("");
  const [file, setFile] = useState(null);

  const [submitting, setSubmitting] = useState(false);
  const [statusMsg, setStatusMsg] = useState("");
  const [isError, setIsError] = useState(false);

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

  async function handleSubmit(e) {
    e.preventDefault();
    setStatusMsg("");
    setIsError(false);

    if (!file) {
      setIsError(true);
      setStatusMsg("Please select a PDF file.");
      return;
    }

    if (file.type !== "application/pdf" && !file.name.toLowerCase().endsWith(".pdf")) {
      setIsError(true);
      setStatusMsg("Only PDF files are allowed.");
      return;
    }

    if (file.size > 20 * 1024 * 1024) {
      setIsError(true);
      setStatusMsg("File size must be less than 20 MB.");
      return;
    }

    setSubmitting(true);
    try {
      const urlRes = await fetch("/api/upload-url", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: fullName.trim(),
          student_name: fullName.trim(),
          full_name: fullName.trim(),
          fileName: file.name,
          fileType: file.type || "application/pdf",
          rollNumber: rollNumber.trim(),
          roll_no: rollNumber.trim(),
          assignmentId,
          assignment_id: assignmentId,
        }),
      });
      const urlData = await urlRes.json();
      if (!urlRes.ok) {
        throw new Error(urlData.error || "Failed to generate upload URL.");
      }

      const uploadUrl = urlData.signedUrl || urlData.uploadUrl || urlData.url;
      const uploadRes = await fetch(uploadUrl, {
        method: "PUT",
        headers: {
          "Content-Type": "application/pdf",
        },
        body: file,
      });

      if (!uploadRes.ok) {
        throw new Error("File upload failed. Please try again.");
      }

      const compRes = await fetch("/api/complete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: fullName.trim(),
          student_name: fullName.trim(),
          full_name: fullName.trim(),
          roll_number: rollNumber.trim(),
          roll_no: rollNumber.trim(),
          rollNumber: rollNumber.trim(),
          subject_id: subjectId,
          assignment_id: assignmentId,
          assignmentId: assignmentId,
          file_path: urlData.path || urlData.filePath || urlData.file_path,
          filePath: urlData.path || urlData.filePath || urlData.file_path,
          file_size: file.size,
        }),
      });
      const compData = await compRes.json();
      if (!compRes.ok) {
        throw new Error(compData.error || "Failed to save submission record.");
      }

      setIsError(false);
      setStatusMsg("Assignment submitted successfully ✅");
      setFile(null);
    } catch (err) {
      setIsError(true);
      setStatusMsg(err.message || "Something went wrong during submission.");
    }
    setSubmitting(false);
  }

  function handleReset() {
    setFullName("");
    setRollNumber("");
    setSubjectId("");
    setAssignmentId("");
    setFile(null);
    setStatusMsg("");
    setIsError(false);
  }

  return (
    <main className="wrap">
      <header>
        <div>
          <h1>Submit your assignment</h1>
          <p className="muted" style={{ marginTop: 4 }}>
            Fill in your details and attach your PDF.
          </p>
        </div>
        <Link href="/cr" className="muted" style={{ fontSize: 13 }}>
          CR Login →
        </Link>
      </header>

      <form className="card" onSubmit={handleSubmit}>
        <label>Full name</label>
        <input
          type="text"
          placeholder="e.g. Ali Khan"
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
          required
        />

        <label style={{ marginTop: 12 }}>Roll number</label>
        <input
          type="text"
          placeholder="e.g. SP26-BSE-053"
          value={rollNumber}
          onChange={(e) => setRollNumber(e.target.value)}
          required
        />

        <label style={{ marginTop: 12 }}>Subject</label>
        <select
          value={subjectId}
          onChange={(e) => {
            setSubjectId(e.target.value);
            setAssignmentId("");
          }}
          required
        >
          <option value="">Select your subject</option>
          {subjects.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>

        <label style={{ marginTop: 12 }}>Assignment</label>
        <select
          value={assignmentId}
          onChange={(e) => setAssignmentId(e.target.value)}
          disabled={!subjectId}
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
            border: "1px dashed rgba(255,255,255,0.25)",
            borderRadius: 10,
            padding: 20,
            textAlign: "center",
            cursor: "pointer",
          }}
        >
          <input
            type="file"
            accept="application/pdf,.pdf"
            style={{ display: "none" }}
            onChange={(e) => setFile(e.target.files?.[0] || null)}
          />
          <div style={{ fontWeight: 600 }}>
            {file ? `Selected: ${file.name}` : "⬆ Choose PDF file"}
          </div>
          <div className="muted" style={{ fontSize: 12, marginTop: 4 }}>
            PDF only · Maximum 20 MB
          </div>
        </label>

        {statusMsg && (
          <p
            style={{
              marginTop: 12,
              fontWeight: 600,
              color: isError ? "#f87171" : "#4ade80",
            }}
          >
            {statusMsg}
          </p>
        )}

        <div className="row" style={{ marginTop: 16, display: "flex", gap: 10 }}>
          <button type="submit" disabled={submitting} style={{ flex: 1 }}>
            {submitting ? "Submitting..." : "Submit assignment"}
          </button>
          <button type="button" className="ghost" onClick={handleReset}>
            Reset
          </button>
        </div>
      </form>
    </main>
  );
}