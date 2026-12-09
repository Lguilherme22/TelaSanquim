const fs = require("fs");
const path = require("path");
const bcrypt = require("bcryptjs");
const mysql = require("mysql2/promise");

const port = Number(process.env.MYSQL_PORT || 3306);
if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error("MYSQL_PORT deve ser uma porta valida entre 1 e 65535.");
}

const pool = mysql.createPool({
  host: process.env.MYSQL_HOST || "127.0.0.1",
  port,
  user: process.env.MYSQL_USER || "root",
  password: process.env.MYSQL_PASSWORD || "",
  database: process.env.MYSQL_DATABASE || "sanquim",
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  charset: "utf8mb4",
  dateStrings: true,
  decimalNumbers: true
});

async function seedDemoData(connection) {
  const [userRows] = await connection.query("SELECT COUNT(*) AS total FROM usuario");
  if (Number(userRows[0].total) !== 0) return;

  const [adminResult] = await connection.execute(
    "INSERT INTO usuario (tipo,nome,email,senha,ativo) VALUES ('admin',?,?,?,1)",
    ["Administrador Sanquim", "admin@sanquim.local", bcrypt.hashSync("Admin@2026", 10)]
  );
  const [professorResult] = await connection.execute(
    "INSERT INTO usuario (tipo,nome,email,senha,ativo) VALUES ('professor',?,?,?,1)",
    ["Carla Mendes", "professor@sanquim.local", bcrypt.hashSync("Professor@2026", 10)]
  );
  const [studentResult] = await connection.execute(
    "INSERT INTO usuario (tipo,nome,email,senha,ativo) VALUES ('aluno',?,?,?,1)",
    ["Lucas Almeida", "aluno@sanquim.local", bcrypt.hashSync("Aluno@2026", 10)]
  );

  const [courseResult] = await connection.execute(
    "INSERT INTO curso (nomeCurso,descricao,ativo) VALUES (?,?,1)",
    ["Ensino Medio", "Curso regular do Ensino Medio"]
  );
  const [classResult] = await connection.execute(
    "INSERT INTO turma (idCurso,codigo,periodo,ativo) VALUES (?,?,?,1)",
    [courseResult.insertId, "1A-MANHA", "2026"]
  );
  const [disciplineResult] = await connection.execute(
    "INSERT INTO disciplina (nomeDisciplina,codigo,ativo) VALUES (?,?,1)",
    ["Matematica", "MAT-101"]
  );
  await connection.execute(
    "INSERT INTO professor_turma_disciplina (idProfessor,idTurma,idDisciplina) VALUES (?,?,?)",
    [professorResult.insertId, classResult.insertId, disciplineResult.insertId]
  );
  const [enrollmentResult] = await connection.execute(
    "INSERT INTO matricula (idAluno,idTurma,data,status) VALUES (?,?,CURDATE(),'aprovada')",
    [studentResult.insertId, classResult.insertId]
  );
  await connection.execute(
    "INSERT INTO documento_matricula (idMatricula,nomeDocumento,caminhoArquivo,statusValidacao) VALUES (?,?,?,'validado')",
    [enrollmentResult.insertId, "Historico escolar", "seed/historico.pdf"]
  );
  await connection.execute(
    "INSERT INTO nota (idMatricula,idDisciplina,avaliacao,valor,peso) VALUES (?,?,?,?,?)",
    [enrollmentResult.insertId, disciplineResult.insertId, "Prova 1", 8.5, 3]
  );
  await connection.execute(
    "INSERT INTO frequencia (idMatricula,idDisciplina,dataAula,presente) VALUES (?,?,CURDATE(),1)",
    [enrollmentResult.insertId, disciplineResult.insertId]
  );
}

async function initializeDatabase() {
  const schemaPath = path.join(__dirname, "..", "database", "sanquim.sql");
  const statements = fs.readFileSync(schemaPath, "utf8")
    .split(";")
    .map(statement => statement.trim())
    .filter(Boolean);

  const connection = await pool.getConnection();
  try {
    for (const statement of statements) {
      await connection.query(statement);
    }
    await connection.beginTransaction();
    try {
      await seedDemoData(connection);
      await connection.commit();
    } catch (error) {
      await connection.rollback();
      throw error;
    }
  } finally {
    connection.release();
  }
}

module.exports = { pool, initializeDatabase };
