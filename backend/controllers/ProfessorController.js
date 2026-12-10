const bcrypt = require("bcryptjs");
const Academic = require("../models/Academic");
const User = require("../models/User");
const { positiveId } = require("../utils/validation");

async function dashboard(req, res) {
  res.json({ assignments: await Academic.professorAssignments(req.session.user.id) });
}

async function grades(req, res) {
  const idTurma = positiveId(req.query.idTurma);
  const idDisciplina = positiveId(req.query.idDisciplina);
  if (!await Academic.assignmentExists(req.session.user.id, idTurma, idDisciplina)) {
    return res.status(403).json({ error: "Turma ou disciplina fora da sua responsabilidade." });
  }
  res.json({
    students: await Academic.studentsInClass(idTurma),
    grades: await Academic.gradesByAssignment(idTurma, idDisciplina)
  });
}

async function createGrade(req, res) {
  const idTurma = positiveId(req.body.idTurma);
  const idDisciplina = positiveId(req.body.idDisciplina);
  const idMatricula = positiveId(req.body.idMatricula);
  const valor = Number(req.body.valor);
  const peso = Number(req.body.peso);
  if (!await Academic.assignmentExists(req.session.user.id, idTurma, idDisciplina)) {
    return res.status(403).json({ error: "Turma ou disciplina fora da sua responsabilidade." });
  }
  if (!await Academic.approvedEnrollmentExists(idMatricula, idTurma)) {
    return res.status(400).json({ error: "Aluno nao possui matricula aprovada nesta turma." });
  }
  if (!req.body.avaliacao || !Number.isFinite(valor) || valor < 0 || valor > 10 || !Number.isFinite(peso) || peso <= 0) {
    return res.status(400).json({ error: "Avaliacao invalida: nota entre 0 e 10 e peso positivo." });
  }
  await Academic.saveGrade({ idMatricula, idDisciplina, avaliacao: req.body.avaliacao, valor, peso });
  res.status(201).json({ ok: true });
}

async function updateGrade(req, res) {
  const gradeId = positiveId(req.params.id);
  const grade = await Academic.gradeWithClass(gradeId);
  if (!grade || !await Academic.assignmentExists(req.session.user.id, grade.idTurma, grade.idDisciplina)) {
    return res.status(403).json({ error: "Esta nota nao pertence as suas turmas." });
  }
  const professor = await User.findById(req.session.user.id);
  if (!bcrypt.compareSync(String(req.body.confirmPassword || ""), professor.senha)) {
    return res.status(401).json({ error: "Senha incorreta. A nota nao foi alterada." });
  }
  const valor = Number(req.body.valor);
  const peso = Number(req.body.peso);
  if (!req.body.avaliacao || !Number.isFinite(valor) || valor < 0 || valor > 10 || !Number.isFinite(peso) || peso <= 0) {
    return res.status(400).json({ error: "Nota deve estar entre 0 e 10 e o peso deve ser positivo." });
  }
  await Academic.updateGrade(gradeId, valor, peso, req.body.avaliacao);
  res.json({ ok: true });
}

async function attendance(req, res) {
  const idTurma = positiveId(req.query.idTurma);
  const idDisciplina = positiveId(req.query.idDisciplina);
  if (!await Academic.assignmentExists(req.session.user.id, idTurma, idDisciplina)) {
    return res.status(403).json({ error: "Turma ou disciplina fora da sua responsabilidade." });
  }
  res.json({
    students: await Academic.studentsInClass(idTurma),
    history: await Academic.attendanceByAssignment(idTurma, idDisciplina)
  });
}

async function saveAttendance(req, res) {
  const idTurma = positiveId(req.body.idTurma);
  const idDisciplina = positiveId(req.body.idDisciplina);
  if (!await Academic.assignmentExists(req.session.user.id, idTurma, idDisciplina)) {
    return res.status(403).json({ error: "Turma ou disciplina fora da sua responsabilidade." });
  }
  const dataAula = String(req.body.dataAula || "");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dataAula)) {
    return res.status(400).json({ error: "Informe uma data de aula valida." });
  }
  const students = await Academic.studentsInClass(idTurma);
  if (!students.length || !Array.isArray(req.body.presencas) || req.body.presencas.length !== students.length) {
    return res.status(400).json({ error: "Registre a frequencia de todos os alunos da turma." });
  }
  const attendanceByEnrollment = new Map(
    req.body.presencas.map(row => [Number(row.idMatricula), row.presente])
  );
  if (students.some(student => ![0, 1, false, true].includes(attendanceByEnrollment.get(student.idMatricula)))) {
    return res.status(400).json({ error: "Marque cada aluno como presente ou ausente." });
  }
  if (await Academic.attendanceExistsForDate(idTurma, idDisciplina, dataAula) && req.body.confirmCorrection !== true) {
    return res.status(409).json({ error: "Esta frequencia ja foi registrada. Confirme a correcao para substituir os registros." });
  }
  await Academic.saveAttendanceBatch(students.map(student => ({
    idMatricula: student.idMatricula,
    idDisciplina,
    dataAula,
    presente: attendanceByEnrollment.get(student.idMatricula) === 1 ||
      attendanceByEnrollment.get(student.idMatricula) === true ? 1 : 0
  })));
  res.json({ ok: true });
}

module.exports = { dashboard, grades, createGrade, updateGrade, attendance, saveAttendance };
