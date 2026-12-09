const bcrypt = require("bcryptjs");
const User = require("../models/User");
const Academic = require("../models/Academic");
const { positiveId } = require("../utils/validation");

async function dashboard(req, res) {
  const [users, courses, classes, disciplines, enrollments, documents, assignments] = await Promise.all([
    User.list(),
    Academic.courses(),
    Academic.classes(),
    Academic.disciplines(),
    Academic.enrollments(),
    Academic.allDocuments(),
    Academic.assignments()
  ]);
  res.json({ users, courses, classes, disciplines, enrollments, documents, assignments });
}

async function createUser(req, res) {
  const { nome, email, password, tipo, telefone, endereco } = req.body;
  if (!nome || !email || !password || password.length < 8 || !["admin", "professor", "aluno"].includes(tipo)) {
    return res.status(400).json({ error: "Informe nome, email, perfil e senha com pelo menos 8 caracteres." });
  }
  try {
    await User.create({ nome, email: String(email).toLowerCase(), tipo, telefone, endereco, senha: bcrypt.hashSync(password, 10) });
  } catch (error) {
    if (error.code === "ER_DUP_ENTRY") return res.status(409).json({ error: "Este email ja esta cadastrado." });
    throw error;
  }
  res.status(201).json({ ok: true });
}

async function updateUser(req, res) {
  const id = positiveId(req.params.id);
  const { nome, email, tipo, telefone, endereco, ativo } = req.body;
  if (!nome || !email || !["admin", "professor", "aluno"].includes(tipo)) {
    return res.status(400).json({ error: "Dados de usuario invalidos." });
  }
  await User.update(id, { nome, email, tipo, telefone, endereco, ativo: Boolean(ativo) });
  res.json({ ok: true });
}

async function createCourse(req, res) {
  if (!req.body.nomeCurso) return res.status(400).json({ error: "Informe o nome do curso." });
  await Academic.createCourse({ ...req.body, ativo: true });
  res.status(201).json({ ok: true });
}

async function createClass(req, res) {
  if (!req.body.codigo || !req.body.periodo) return res.status(400).json({ error: "Informe codigo e periodo." });
  await Academic.createClass({ ...req.body, idCurso: positiveId(req.body.idCurso), ativo: true });
  res.status(201).json({ ok: true });
}

async function createDiscipline(req, res) {
  if (!req.body.nomeDisciplina || !req.body.codigo) {
    return res.status(400).json({ error: "Informe nome e codigo." });
  }
  await Academic.createDiscipline({ ...req.body, ativo: true });
  res.status(201).json({ ok: true });
}

async function createAssignment(req, res) {
  const idProfessor = positiveId(req.body.idProfessor);
  const idTurma = positiveId(req.body.idTurma);
  const idDisciplina = positiveId(req.body.idDisciplina);
  const professor = await User.findById(idProfessor);
  if (!professor || professor.tipo !== "professor") {
    return res.status(400).json({ error: "Professor invalido." });
  }
  await Academic.createAssignment({ idProfessor, idTurma, idDisciplina });
  res.status(201).json({ ok: true });
}

async function deleteAssignment(req, res) {
  await Academic.deleteAssignment({
    idProfessor: positiveId(req.body.idProfessor),
    idTurma: positiveId(req.body.idTurma),
    idDisciplina: positiveId(req.body.idDisciplina)
  });
  res.json({ ok: true });
}

async function updateEnrollment(req, res) {
  const id = positiveId(req.params.id);
  const enrollment = await Academic.enrollmentById(id);
  if (!enrollment) return res.status(404).json({ error: "Matricula nao encontrada." });
  const status = req.body.status;
  if (!["pendente", "aprovada", "rejeitada"].includes(status)) {
    return res.status(400).json({ error: "Status invalido." });
  }
  if (status === "aprovada") {
    const docs = await Academic.documentsByEnrollment(id);
    if (!docs.length || docs.some(doc => doc.statusValidacao !== "validado")) {
      return res.status(400).json({ error: "Valide todos os documentos antes de aprovar a matricula." });
    }
  }
  await Academic.updateEnrollmentStatus(id, status);
  res.json({ ok: true });
}

async function updateDocumentStatus(req, res) {
  if (!["pendente", "validado", "rejeitado"].includes(req.body.statusValidacao)) {
    return res.status(400).json({ error: "Status de documento invalido." });
  }
  await Academic.validateDocument(positiveId(req.params.id), req.body.statusValidacao);
  res.json({ ok: true });
}

module.exports = {
  dashboard,
  createUser,
  updateUser,
  createCourse,
  createClass,
  createDiscipline,
  createAssignment,
  deleteAssignment,
  updateEnrollment,
  updateDocumentStatus
};
