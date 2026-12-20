import { useEffect, useState } from "react";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api";
const EMPTY_FORM = {
  full_name: "",
  email: "",
  roll_no: "",
  track: "Full-Stack JS",
  status: "Active",
};

export default function App() {
  const [students, setStudents] = useState([]);
  const [query, setQuery] = useState("");
  const [form, setForm] = useState(EMPTY_FORM);
  const [editingId, setEditingId] = useState(null);
  const [statusMsg, setStatusMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  async function loadStudents(search = "") {
    setErrorMsg("");
    try {
      const url = search.trim()
        ? `${API_URL}/students?q=${encodeURIComponent(search.trim())}`
        : `${API_URL}/students`;
      const res = await fetch(url);
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to load students");
      setStudents(json.data || []);
    } catch (err) {
      setErrorMsg(err.message);
    }
  }

  useEffect(() => {
    loadStudents();
  }, []);

  async function handleSubmit(e) {
    e.preventDefault();
    setErrorMsg("");
    setStatusMsg("");
    const isEdit = Boolean(editingId);
    const endpoint = isEdit ? `${API_URL}/students/${editingId}` : `${API_URL}/students`;
    const method = isEdit ? "PUT" : "POST";

    try {
      const res = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || (json.errors && json.errors.join(", ")) || "Save failed");
      }
      setForm(EMPTY_FORM);
      setEditingId(null);
      setStatusMsg(isEdit ? "Student updated." : "Student registered.");
      await loadStudents(query);
    } catch (err) {
      setErrorMsg(err.message);
    }
  }

  function startEdit(student) {
    setEditingId(student.id);
    setForm({
      full_name: student.full_name,
      email: student.email,
      roll_no: student.roll_no,
      track: student.track,
      status: student.status,
    });
  }

  async function handleDelete(id) {
    setErrorMsg("");
    setStatusMsg("");
    try {
      const res = await fetch(`${API_URL}/students/${id}`, { method: "DELETE" });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Delete failed");
      setStatusMsg(`Student #${id} deleted.`);
      await loadStudents(query);
    } catch (err) {
      setErrorMsg(err.message);
    }
  }

  return (
    <main style={{ maxWidth: 920, margin: "2rem auto", fontFamily: "system-ui, sans-serif", padding: "0 1rem" }}>
      <h1>Student Management System (Week 4)</h1>
      {statusMsg && <p style={{ color: "green" }}>{statusMsg}</p>}
      {errorMsg && <p style={{ color: "crimson" }}>{errorMsg}</p>}

      <form onSubmit={handleSubmit} style={{ display: "grid", gap: 8, marginBottom: 24 }}>
        <input
          placeholder="Full Name"
          value={form.full_name}
          onChange={(e) => setForm({ ...form, full_name: e.target.value })}
          required
        />
        <input
          type="email"
          placeholder="Email"
          value={form.email}
          onChange={(e) => setForm({ ...form, email: e.target.value })}
          required
        />
        <input
          placeholder="Roll No (e.g. STU-101)"
          value={form.roll_no}
          onChange={(e) => setForm({ ...form, roll_no: e.target.value })}
          required
        />
        <input
          placeholder="Track"
          value={form.track}
          onChange={(e) => setForm({ ...form, track: e.target.value })}
          required
        />
        <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
          <option value="Active">Active</option>
          <option value="On Hold">On Hold</option>
          <option value="Completed">Completed</option>
        </select>
        <div style={{ display: "flex", gap: 8 }}>
          <button type="submit">{editingId ? "Update Student" : "Add Student"}</button>
          {editingId && (
            <button
              type="button"
              onClick={() => {
                setEditingId(null);
                setForm(EMPTY_FORM);
              }}
            >
              Cancel
            </button>
          )}
        </div>
      </form>

      <div style={{ display: "flex", gap: 8, marginBottom: 16 }}>
        <input
          placeholder="Search by name, email, roll no, or track..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          style={{ flex: 1 }}
        />
        <button type="button" onClick={() => loadStudents(query)}>Search</button>
        <button
          type="button"
          onClick={() => {
            setQuery("");
            loadStudents("");
          }}
        >
          Reset
        </button>
      </div>

      <table width="100%" border="1" cellPadding="8" style={{ borderCollapse: "collapse" }}>
        <thead>
          <tr>
            <th>ID</th>
            <th>Name</th>
            <th>Email</th>
            <th>Roll No</th>
            <th>Track</th>
            <th>Status</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          {students.map((s) => (
            <tr key={s.id}>
              <td>{s.id}</td>
              <td>{s.full_name}</td>
              <td>{s.email}</td>
              <td>{s.roll_no}</td>
              <td>{s.track}</td>
              <td>{s.status}</td>
              <td>
                <button type="button" onClick={() => startEdit(s)}>Edit</button>{" "}
                <button type="button" onClick={() => handleDelete(s.id)}>Delete</button>
              </td>
            </tr>
          ))}
          {!students.length && (
            <tr>
              <td colSpan="7" align="center">No student records found.</td>
            </tr>
          )}
        </tbody>
      </table>
    </main>
  );
}
