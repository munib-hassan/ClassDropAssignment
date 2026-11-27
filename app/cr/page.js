"use client";
import { useState } from "react";
import Link from "next/link";
import JSZip from "jszip";

export default function CRDashboard() {
  const [password, setPassword] = useState("");
  const [loggedIn, setLoggedIn] = useState(false);
  const [loading, setLoading] = useState(false);
  const [zipping, setZipping] = useState(false);
  const [error, setError] = useState("");

  const [subjects, setSubjects] = useState([]);
  const [assignments, setAssignments] = useState([]);
  const [submissions, setSubmissions] = useState([]);

  const [newSubject, setNewSubject] = useState("");
  const [selSubject, setSelSubject] = useState("");
  const [newTitle, setNewTitle] = useState("");
  const [filterAssignment, setFilterAssignment] = useState("all");

  async function fetchDashboard(pwd = password) {
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/cr", {
        headers: { "x-cr-password": pwd },
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Invalid password.");
        setLoggedIn(false);
      } else {
        setSubjects(json.subjects);
        setAssignments(json.assignments);
        setSubmissions(json.submissions);
        if (json.subjects.length > 0 && !selSubject) {
          setSelSubject(json.subjects[0].id);
        }
        setLoggedIn(true);
      }
    } catch {
      setError("Unable to connect to the server.");
    }
    setLoading(false);
  }

  async function handleAddSubject(e) {
    e.preventDefault();
    if (!newSubject.trim()) return;
    const res = await fetch("/api/cr", {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-cr-password": password },
      body: JSON.stringify({ action: "add_subject", name: newSubject }),
    });
    if (res.ok) {
      setNewSubject("");
      fetchDashboard();
    }
  }

  async function handleAddAssignment(e) {
    e.preventDefault();
    if (!selSubject || !newTitle.trim()) return;
    const res = await fetch("/api/cr", {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-cr-password": password },
      body: JSON.stringify({ action: "add_assignment", subject_id: selSubject, title: newTitle }),
    });
    if (res.ok) {
      setNewTitle("");
      fetchDashboard();
    }
  }

  async function handleDeleteAssignment(id) {
    if (!confirm("Are you sure you want to delete this assignment?")) return;
    await fetch("/api/cr", {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-cr-password": password },
      body: JSON.stringify({ action: "delete_assignment", id }),
    });
    fetchDashboard();
  }

  const subjectMap = Object.fromEntries(subjects.map((s) => [s.id, s.name]));
  const assignmentMap = Object.fromEntries(assignments.map((a) => [a.id, a]));

  const filteredSubmissions =
    filterAssignment === "all"
      ? submissions
      : submissions.filter((s) => s.assignment_id === filterAssignment);

  async function handleDownloadZip() {
    const validFiles = filteredSubmissions.filter((s) => s.download_url);
    if (validFiles.length === 0) {
      alert("No files available to download.");
      return;
    }

    setZipping(true);
    try {
      const zip = new JSZip();

      await Promise.all(
        validFiles.map(async (sub, index) => {
          const response = await fetch(sub.download_url);
          if (!response.ok) return;
          const blob = await response.blob();

          const roll = (sub.roll_number || sub.roll_no || `Student_${index + 1}`)
            .trim()
            .replace(/[^a-zA-Z0-9-_]/g, "_");
          const name = (sub.student_name || sub.full_name || "Submission")
            .trim()
            .replace(/[^a-zA-Z0-9-_ ]/g, "")
            .replace(/\s+/g, "_");

          const ass = assignmentMap[sub.assignment_id];
          const subName = ass ? (subjectMap[ass.subject_id] || "").replace(/\s+/g, "_") : "";
          const assTitle = ass ? ass.title.replace(/\s+/g, "_") : "";

          const fileName = `${roll}_${name}.pdf`;
          if (filterAssignment === "all" && subName && assTitle) {
            zip.folder(`${subName}_${assTitle}`).file(fileName, blob);
          } else {
            zip.file(fileName, blob);
          }
        })
      );

      const content = await zip.generateAsync({ type: "blob" });
      const selectedAss = assignmentMap[filterAssignment];
      const zipName = selectedAss
        ? `${(subjectMap[selectedAss.subject_id] || "ClassDrop").replace(/\s+/g, "_")}_${selectedAss.title.replace(/\s+/g, "_")}.zip`
        : "All_Assignments_Submissions.zip";

      const url = URL.createObjectURL(content);
      const a = document.createElement("a");
      a.href = url;
      a.download = zipName;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      alert("Failed to create ZIP file: " + err.message);
    }
    setZipping(false);
  }

  if (!loggedIn) {
    return (
      <main className="wrap">
        <header>
          <h1>ClassDrop — CR Login</h1>
          <Link href="/" className="muted">← Student Portal</Link>
        </header>
        <form
          className="card"
          onSubmit={(e) => {
            e.preventDefault();
            fetchDashboard();
          }}
        >
          <p className="muted">Enter the CR password to access the dashboard.</p>
          <label>CR Password</label>
          <input
            type="password"
            placeholder="Enter password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
          {error && <p style={{ color: "#f87171", marginTop: 10 }}>{error}</p>}
          <div className="row" style={{ marginTop: 14 }}>
            <button type="submit" disabled={loading}>
              {loading ? "Checking..." : "Login to Dashboard"}
            </button>
          </div>
        </form>
      </main>
    );
  }

  return (
    <main className="wrap" style={{ maxWidth: 820 }}>
      <header>
        <h1>CR Dashboard</h1>
        <div style={{ display: "flex", gap: 14, alignItems: "center" }}>
          <Link href="/" className="muted">Student Form</Link>
          <button
            className="ghost"
            onClick={() => {
              setLoggedIn(false);
              setPassword("");
            }}
          >
            Logout
          </button>
        </div>
      </header>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, marginBottom: 16 }}>
        <form className="card" onSubmit={handleAddSubject}>
          <h3 style={{ marginTop: 0 }}>+ Add Subject</h3>
          <input
            type="text"
            placeholder="e.g. Discrete Structures"
            value={newSubject}
            onChange={(e) => setNewSubject(e.target.value)}
            required
          />
          <div className="row" style={{ marginTop: 10 }}>
            <button type="submit">Add Subject</button>
          </div>
        </form>

        <form className="card" onSubmit={handleAddAssignment}>
          <h3 style={{ marginTop: 0 }}>+ Add Assignment</h3>
          <select value={selSubject} onChange={(e) => setSelSubject(e.target.value)} required>
            <option value="">Select Subject</option>
            {subjects.map((s) => (
              <option key={s.id} value={s.id}>{s.name}</option>
            ))}
          </select>
          <input
            style={{ marginTop: 8 }}
            type="text"
            placeholder="e.g. Assignment 2"
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            required
          />
          <div className="row" style={{ marginTop: 10 }}>
            <button type="submit">Create Assignment</button>
          </div>
        </form>
      </div>

      <div className="card" style={{ marginBottom: 16 }}>
        <h3 style={{ marginTop: 0 }}>Active Assignments ({assignments.length})</h3>
        {assignments.length === 0 ? (
          <p className="muted">No active assignments yet.</p>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {assignments.map((a) => (
              <div
                key={a.id}
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  padding: "8px 12px",
                  background: "rgba(255,255,255,0.04)",
                  borderRadius: 8,
                }}
              >
                <span>
                  <strong>{subjectMap[a.subject_id] || "Subject"}</strong> — {a.title}
                </span>
                <button
                  className="ghost"
                  style={{ color: "#f87171", padding: "4px 10px" }}
                  onClick={() => handleDeleteAssignment(a.id)}
                >
                  Delete
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="card">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10 }}>
          <h3 style={{ margin: 0 }}>Submissions ({filteredSubmissions.length})</h3>

          <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
            <select
              style={{ width: "auto", minWidth: 200 }}
              value={filterAssignment}
              onChange={(e) => setFilterAssignment(e.target.value)}
            >
              <option value="all">All Assignments</option>
              {assignments.map((a) => (
                <option key={a.id} value={a.id}>
                  {subjectMap[a.subject_id]} - {a.title}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={handleDownloadZip}
              disabled={zipping || filteredSubmissions.length === 0}
              style={{
                background: "#16a34a",
                color: "#fff",
                fontWeight: 600,
                padding: "8px 14px",
                borderRadius: 8,
                border: "none",
                cursor: "pointer",
              }}
            >
              {zipping ? "Creating ZIP..." : "Download ZIP 📦"}
            </button>
          </div>
        </div>

        <div style={{ overflowX: "auto", marginTop: 12 }}>
          <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left", fontSize: 14 }}>
            <thead>
              <tr style={{ borderBottom: "1px solid rgba(255,255,255,0.15)" }}>
                <th style={{ padding: 8 }}>Roll No</th>
                <th style={{ padding: 8 }}>Name</th>
                <th style={{ padding: 8 }}>Assignment</th>
                <th style={{ padding: 8 }}>File</th>
              </tr>
            </thead>
            <tbody>
              {filteredSubmissions.map((sub) => {
                const ass = assignmentMap[sub.assignment_id];
                return (
                  <tr key={sub.id} style={{ borderBottom: "1px solid rgba(255,255,255,0.07)" }}>
                    <td style={{ padding: 8, fontWeight: 600 }}>{sub.roll_number || sub.roll_no}</td>
                    <td style={{ padding: 8 }}>{sub.student_name || sub.full_name}</td>
                    <td style={{ padding: 8 }}>
                      {ass ? `${subjectMap[ass.subject_id] || ""} - ${ass.title}` : "—"}
                    </td>
                    <td style={{ padding: 8 }}>
                      {sub.download_url ? (
                        <a
                          href={sub.download_url}
                          target="_blank"
                          rel="noreferrer"
                          style={{ color: "#60a5fa", textDecoration: "underline" }}
                        >
                          Download PDF
                        </a>
                      ) : (
                        <span className="muted">No file</span>
                      )}
                    </td>
                  </tr>
                );
              })}
              {filteredSubmissions.length === 0 && (
                <tr>
                  <td colSpan={4} style={{ padding: 12 }} className="muted">
                    No submissions found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </main>
  );
}