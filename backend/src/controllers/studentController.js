const pool = require("../config/db");

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validatePayload(body, isPartial = false) {
  const errors = [];
  const { full_name, email, roll_no, track, status } = body;

  if (!isPartial || full_name !== undefined) {
    if (!full_name || String(full_name).trim().length < 2) {
      errors.push("full_name must be at least 2 characters.");
    }
  }
  if (!isPartial || email !== undefined) {
    if (!email || !EMAIL_RE.test(String(email).trim())) {
      errors.push("Valid email is required.");
    }
  }
  if (!isPartial || roll_no !== undefined) {
    if (!roll_no || !String(roll_no).trim()) {
      errors.push("roll_no is required.");
    }
  }
  if (status !== undefined && !["Active", "On Hold", "Completed"].includes(status)) {
    errors.push("status must be Active, On Hold, or Completed.");
  }
  if (track !== undefined && !String(track).trim()) {
    errors.push("track cannot be empty.");
  }
  return errors;
}

exports.healthCheck = async (req, res) => {
  try {
    await pool.query("SELECT 1");
    res.json({ ok: true, db: "connected" });
  } catch (err) {
    res.status(500).json({ ok: false, error: "Database connection failed" });
  }
};

exports.createStudent = async (req, res) => {
  const errors = validatePayload(req.body, false);
  if (errors.length) return res.status(400).json({ errors });

  const fullName = String(req.body.full_name).trim();
  const email = String(req.body.email).trim().toLowerCase();
  const rollNo = String(req.body.roll_no).trim().toUpperCase();
  const track = String(req.body.track || "Full-Stack JS").trim();
  const status = req.body.status || "Active";

  try {
    const [result] = await pool.execute(
      `INSERT INTO students (full_name, email, roll_no, track, status)
       VALUES (?, ?, ?, ?, ?)`,
      [fullName, email, rollNo, track, status]
    );
    const [rows] = await pool.execute("SELECT * FROM students WHERE id = ?", [result.insertId]);
    return res.status(201).json({ data: rows[0] });
  } catch (err) {
    if (err.code === "ER_DUP_ENTRY") {
      return res.status(409).json({ error: "Duplicate email or roll_no." });
    }
    return res.status(500).json({ error: "Failed to register student." });
  }
};

exports.getStudents = async (req, res) => {
  const q = String(req.query.q || "").trim();
  try {
    if (q) {
      const like = `%${q}%`;
      const [rows] = await pool.execute(
        `SELECT * FROM students
         WHERE full_name LIKE ? OR email LIKE ? OR roll_no LIKE ? OR track LIKE ?
         ORDER BY id DESC`,
        [like, like, like, like]
      );
      return res.json({ data: rows });
    }
    const [rows] = await pool.execute("SELECT * FROM students ORDER BY id DESC");
    return res.json({ data: rows });
  } catch (err) {
    return res.status(500).json({ error: "Failed to fetch students." });
  }
};

exports.getStudentById = async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ error: "Invalid student id." });
  }
  try {
    const [rows] = await pool.execute("SELECT * FROM students WHERE id = ?", [id]);
    if (!rows.length) return res.status(404).json({ error: "Student not found." });
    return res.json({ data: rows[0] });
  } catch (err) {
    return res.status(500).json({ error: "Failed to fetch student." });
  }
};

exports.updateStudent = async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ error: "Invalid student id." });
  }
  const errors = validatePayload(req.body, true);
  if (errors.length) return res.status(400).json({ errors });

  const fields = [];
  const params = [];

  if (req.body.full_name !== undefined) {
    fields.push("full_name = ?");
    params.push(String(req.body.full_name).trim());
  }
  if (req.body.email !== undefined) {
    fields.push("email = ?");
    params.push(String(req.body.email).trim().toLowerCase());
  }
  if (req.body.roll_no !== undefined) {
    fields.push("roll_no = ?");
    params.push(String(req.body.roll_no).trim().toUpperCase());
  }
  if (req.body.track !== undefined) {
    fields.push("track = ?");
    params.push(String(req.body.track).trim());
  }
  if (req.body.status !== undefined) {
    fields.push("status = ?");
    params.push(req.body.status);
  }

  if (!fields.length) {
    return res.status(400).json({ error: "No valid fields provided for update." });
  }
  params.push(id);

  try {
    const [result] = await pool.execute(
      `UPDATE students SET ${fields.join(", ")} WHERE id = ?`,
      params
    );
    if (result.affectedRows === 0) {
      return res.status(404).json({ error: "Student not found." });
    }
    const [rows] = await pool.execute("SELECT * FROM students WHERE id = ?", [id]);
    return res.json({ data: rows[0] });
  } catch (err) {
    if (err.code === "ER_DUP_ENTRY") {
      return res.status(409).json({ error: "Duplicate email or roll_no." });
    }
    return res.status(500).json({ error: "Failed to update student." });
  }
};

exports.deleteStudent = async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ error: "Invalid student id." });
  }
  try {
    const [result] = await pool.execute("DELETE FROM students WHERE id = ?", [id]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ error: "Student not found." });
    }
    return res.json({ deleted: true, id });
  } catch (err) {
    return res.status(500).json({ error: "Failed to delete student." });
  }
};
