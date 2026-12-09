const { pool } = require("../config/database");

async function all(sql, values = []) {
  const [rows] = await pool.execute(sql, values);
  return rows;
}

async function one(sql, values = []) {
  const rows = await all(sql, values);
  return rows[0] || null;
}

async function run(sql, values = []) {
  const [result] = await pool.execute(sql, values);
  return result;
}

const Academic = {
  courses: () => all("SELECT * FROM curso ORDER BY nomeCurso"),
  createCourse: (data) => run(
    "INSERT INTO curso (nomeCurso,descricao,ativo) VALUES (?,?,?)",
    [data.nomeCurso, data.descricao || "", data.ativo ? 1 : 0]
  ),
  updateCourse: (id, data) => run(
    "UPDATE curso SET nomeCurso=?,descricao=?,ativo=? WHERE idCurso=?",
    [data.nomeCurso, data.descricao || "", data.ativo ? 1 : 0, id]
  ),
  classes: () => all(`
    SELECT t.*, c.nomeCurso,
      (SELECT COUNT(*) FROM matricula m WHERE m.idTurma=t.idTurma AND m.status='aprovada') AS totalAlunos
    FROM turma t JOIN curso c ON c.idCurso=t.idCurso ORDER BY t.codigo
  `),
  createClass: (data) => run(
    "INSERT INTO turma (idCurso,codigo,periodo,ativo) VALUES (?,?,?,?)",
    [data.idCurso, data.codigo, data.periodo, data.ativo ? 1 : 0]
  ),
  updateClass: (id, data) => run(
    "UPDATE turma SET idCurso=?,codigo=?,periodo=?,ativo=? WHERE idTurma=?",
    [data.idCurso, data.codigo, data.periodo, data.ativo ? 1 : 0, id]
  ),
  disciplines: () => all("SELECT * FROM disciplina ORDER BY nomeDisciplina"),
  createDiscipline: (data) => run(
    "INSERT INTO disciplina (nomeDisciplina,codigo,ativo) VALUES (?,?,?)",
    [data.nomeDisciplina, data.codigo, data.ativo ? 1 : 0]
  ),
  updateDiscipline: (id, data) => run(
    "UPDATE disciplina SET nomeDisciplina=?,codigo=?,ativo=? WHERE idDisciplina=?",
    [data.nomeDisciplina, data.codigo, data.ativo ? 1 : 0, id]
  ),
  assignments: () => all(`
    SELECT ptd.*, u.nome AS professor, t.codigo AS turma, d.nomeDisciplina
    FROM professor_turma_disciplina ptd
    JOIN usuario u ON u.id=ptd.idProfessor
    JOIN turma t ON t.idTurma=ptd.idTurma
    JOIN disciplina d ON d.idDisciplina=ptd.idDisciplina
    ORDER BY t.codigo,u.nome,d.nomeDisciplina
  `),
  createAssignment: (data) => run(
    "INSERT IGNORE INTO professor_turma_disciplina (idProfessor,idTurma,idDisciplina) VALUES (?,?,?)",
    [data.idProfessor, data.idTurma, data.idDisciplina]
  ),
  deleteAssignment: (data) => run(
    "DELETE FROM professor_turma_disciplina WHERE idProfessor=? AND idTurma=? AND idDisciplina=?",
    [data.idProfessor, data.idTurma, data.idDisciplina]
  ),
  enrollments: () => all(`
    SELECT m.*, u.nome AS aluno,u.email,t.codigo AS turma,c.nomeCurso
    FROM matricula m
    JOIN usuario u ON u.id=m.idAluno
    JOIN turma t ON t.idTurma=m.idTurma
    JOIN curso c ON c.idCurso=t.idCurso
    ORDER BY m.data DESC,u.nome
  `),
  enrollmentById: (id) => one("SELECT * FROM matricula WHERE idMatricula=?", [id]),
  updateEnrollmentStatus: (id, status) => run(
    "UPDATE matricula SET status=? WHERE idMatricula=?", [status, id]
  ),
  documentsByEnrollment: (id) => all(
    "SELECT * FROM documento_matricula WHERE idMatricula=? ORDER BY dataEnvio DESC", [id]
  ),
  allDocuments: () => all(`
    SELECT d.*,u.nome AS aluno,m.idAluno,m.idMatricula,t.codigo AS turma
    FROM documento_matricula d
    JOIN matricula m ON m.idMatricula=d.idMatricula
    JOIN usuario u ON u.id=m.idAluno
    JOIN turma t ON t.idTurma=m.idTurma
    ORDER BY d.dataEnvio DESC
  `),
  documentsByStudent: (idAluno) => all(`
    SELECT d.*,m.idAluno FROM documento_matricula d
    JOIN matricula m ON m.idMatricula=d.idMatricula
    WHERE m.idAluno=? ORDER BY d.dataEnvio DESC
  `, [idAluno]),
  documentForDownload: (idDocumento) => one(`
    SELECT d.*,m.idAluno FROM documento_matricula d
    JOIN matricula m ON m.idMatricula=d.idMatricula WHERE d.idDocumento=?
  `, [idDocumento]),
  validateDocument: (id, status) => run(
    "UPDATE documento_matricula SET statusValidacao=? WHERE idDocumento=?", [status, id]
  ),
  createEnrollment: (idAluno, idTurma) => run(
    "INSERT INTO matricula (idAluno,idTurma,data,status) VALUES (?, ?, CURDATE(), 'pendente')",
    [idAluno, idTurma]
  ),
  uploadDocument: (idMatricula, name, file) => run(`
    INSERT INTO documento_matricula (idMatricula,nomeDocumento,caminhoArquivo,statusValidacao)
    VALUES (?,?,?,'pendente')
  `, [idMatricula, name, file]),
  availableEnrollmentsForStudent: (idAluno) => all(`
    SELECT t.*,c.nomeCurso,
      EXISTS(SELECT 1 FROM matricula m WHERE m.idTurma=t.idTurma AND m.idAluno=? ) AS solicitado
    FROM turma t JOIN curso c ON c.idCurso=t.idCurso
    WHERE t.ativo=1 ORDER BY t.codigo
  `, [idAluno]),
  studentEnrollments: (idAluno) => all(`
    SELECT m.*,t.codigo AS turma,c.nomeCurso
    FROM matricula m JOIN turma t ON t.idTurma=m.idTurma JOIN curso c ON c.idCurso=t.idCurso
    WHERE m.idAluno=? ORDER BY m.data DESC
  `, [idAluno]),
  professorAssignments: (idProfessor) => all(`
    SELECT ptd.*,t.codigo AS turma,c.nomeCurso,d.nomeDisciplina
    FROM professor_turma_disciplina ptd
    JOIN turma t ON t.idTurma=ptd.idTurma
    JOIN curso c ON c.idCurso=t.idCurso
    JOIN disciplina d ON d.idDisciplina=ptd.idDisciplina
    WHERE ptd.idProfessor=? ORDER BY t.codigo,d.nomeDisciplina
  `, [idProfessor]),
  assignmentExists: (idProfessor,idTurma,idDisciplina) => one(`
    SELECT 1 AS assigned FROM professor_turma_disciplina
    WHERE idProfessor=? AND idTurma=? AND idDisciplina=?
  `, [idProfessor,idTurma,idDisciplina]),
  approvedEnrollmentExists: (idMatricula,idTurma) => one(`
    SELECT idMatricula FROM matricula WHERE idMatricula=? AND idTurma=? AND status='aprovada'
  `, [idMatricula,idTurma]),
  gradeWithClass: (idNota) => one(`
    SELECT n.*,m.idTurma
    FROM nota n JOIN matricula m ON m.idMatricula=n.idMatricula
    WHERE n.idNota=?
  `, [idNota]),
  attendanceExistsForDate: (idTurma,idDisciplina,dataAula) => one(`
    SELECT f.idFrequencia FROM frequencia f JOIN matricula m ON m.idMatricula=f.idMatricula
    WHERE m.idTurma=? AND f.idDisciplina=? AND f.dataAula=? LIMIT 1
  `, [idTurma,idDisciplina,dataAula]),
  studentsInClass: (idTurma) => all(`
    SELECT m.idMatricula,u.id,u.nome,u.email
    FROM matricula m JOIN usuario u ON u.id=m.idAluno
    WHERE m.idTurma=? AND m.status='aprovada' ORDER BY u.nome
  `, [idTurma]),
  saveGrade: (data) => run(`
    INSERT INTO nota (idMatricula,idDisciplina,avaliacao,valor,peso)
    VALUES (?,?,?,?,?)
  `, [data.idMatricula,data.idDisciplina,data.avaliacao,data.valor,data.peso]),
  gradesByAssignment: (idTurma,idDisciplina) => all(`
    SELECT n.*,u.nome AS aluno,m.idMatricula
    FROM nota n JOIN matricula m ON m.idMatricula=n.idMatricula JOIN usuario u ON u.id=m.idAluno
    WHERE m.idTurma=? AND n.idDisciplina=? ORDER BY u.nome,n.criadoEm DESC
  `, [idTurma,idDisciplina]),
  updateGrade: (idNota,valor,peso,avaliacao) => run(
    "UPDATE nota SET valor=?,peso=?,avaliacao=? WHERE idNota=?",
    [valor,peso,avaliacao,idNota]
  ),
  saveAttendanceBatch: async (records) => {
    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();
      for (const record of records) {
        await connection.execute(`
          INSERT INTO frequencia (idMatricula,idDisciplina,dataAula,presente)
          VALUES (?,?,?,?)
          ON DUPLICATE KEY UPDATE presente=VALUES(presente)
        `, [record.idMatricula,record.idDisciplina,record.dataAula,record.presente]);
      }
      await connection.commit();
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  },
  attendanceByAssignment: (idTurma,idDisciplina) => all(`
    SELECT f.*,u.nome AS aluno
    FROM frequencia f JOIN matricula m ON m.idMatricula=f.idMatricula JOIN usuario u ON u.id=m.idAluno
    WHERE m.idTurma=? AND f.idDisciplina=? ORDER BY f.dataAula DESC,u.nome
  `, [idTurma,idDisciplina]),
  studentGrades: (idAluno) => all(`
    SELECT n.*,d.nomeDisciplina,d.codigo,m.idTurma,t.codigo AS turma
    FROM nota n JOIN matricula m ON m.idMatricula=n.idMatricula JOIN disciplina d ON d.idDisciplina=n.idDisciplina
    JOIN turma t ON t.idTurma=m.idTurma
    WHERE m.idAluno=? ORDER BY d.nomeDisciplina,n.criadoEm DESC
  `, [idAluno]),
  studentAttendance: (idAluno) => all(`
    SELECT f.*,d.nomeDisciplina,d.codigo
    FROM frequencia f JOIN matricula m ON m.idMatricula=f.idMatricula JOIN disciplina d ON d.idDisciplina=f.idDisciplina
    WHERE m.idAluno=? ORDER BY f.dataAula DESC
  `, [idAluno])
};

module.exports = Academic;
