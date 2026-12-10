const bcrypt = require("bcryptjs");
const User = require("../models/User");
const Academic = require("../models/Academic");
const { positiveId } = require("../utils/validation");

async function dashboard(req, res) {
  const id = req.session.user.id;
  const [profile, enrollments, grades, attendance, documents, available] = await Promise.all([
    User.findById(id),
    Academic.studentEnrollments(id),
    Academic.studentGrades(id),
    Academic.studentAttendance(id),
    Academic.documentsByStudent(id),
    Academic.availableEnrollmentsForStudent(id)
  ]);
  const total = attendance.length;
  res.json({
    profile,
    enrollments,
    grades,
    attendance,
    documents,
    attendancePercent: total ? Math.round(attendance.filter(row => row.presente === 1).length * 100 / total) : 0,
    available
  });
}

async function updateProfile(req, res) {
  if (!req.body.nome) return res.status(400).json({ error: "Informe seu nome." });
  await User.updateProfile(req.session.user.id, req.body);
  req.session.user.nome = req.body.nome;
  res.json({ ok: true, user: req.session.user });
}

async function updatePassword(req, res) {
  const user = await User.findById(req.session.user.id);
  if (!bcrypt.compareSync(String(req.body.currentPassword || ""), user.senha)) {
    return res.status(401).json({ error: "Senha atual incorreta." });
  }
  if (String(req.body.newPassword || "").length < 8) {
    return res.status(400).json({ error: "A nova senha deve ter ao menos 8 caracteres." });
  }
  await User.updatePassword(user.id, bcrypt.hashSync(req.body.newPassword, 10));
  res.json({ ok: true });
}

async function createEnrollment(req, res) {
  const idTurma = positiveId(req.body.idTurma);
  const available = await Academic.availableEnrollmentsForStudent(req.session.user.id);
  if (!available.some(row => row.idTurma === idTurma)) {
    return res.status(400).json({ error: "Turma inexistente ou indisponivel." });
  }
  try {
    await Academic.createEnrollment(req.session.user.id, idTurma);
  } catch (error) {
    if (error.code === "ER_DUP_ENTRY") {
      return res.status(409).json({ error: "Voce ja solicitou matricula nesta turma." });
    }
    throw error;
  }
  res.status(201).json({ ok: true });
}

module.exports = { dashboard, updateProfile, updatePassword, createEnrollment };
