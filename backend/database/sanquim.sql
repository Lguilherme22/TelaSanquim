CREATE TABLE IF NOT EXISTS usuario (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  tipo ENUM('admin','professor','aluno') NOT NULL,
  nome VARCHAR(160) NOT NULL,
  email VARCHAR(255) NOT NULL,
  senha VARCHAR(255) NOT NULL,
  ativo TINYINT(1) NOT NULL DEFAULT 1,
  telefone VARCHAR(40) NULL,
  endereco VARCHAR(255) NULL,
  criadoEm TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_usuario_email (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS curso (
  idCurso INT UNSIGNED NOT NULL AUTO_INCREMENT,
  nomeCurso VARCHAR(160) NOT NULL,
  descricao TEXT NULL,
  ativo TINYINT(1) NOT NULL DEFAULT 1,
  PRIMARY KEY (idCurso)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS turma (
  idTurma INT UNSIGNED NOT NULL AUTO_INCREMENT,
  idCurso INT UNSIGNED NOT NULL,
  codigo VARCHAR(80) NOT NULL,
  periodo VARCHAR(80) NOT NULL,
  ativo TINYINT(1) NOT NULL DEFAULT 1,
  PRIMARY KEY (idTurma),
  UNIQUE KEY uq_turma_codigo (codigo),
  CONSTRAINT fk_turma_curso FOREIGN KEY (idCurso) REFERENCES curso(idCurso)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS disciplina (
  idDisciplina INT UNSIGNED NOT NULL AUTO_INCREMENT,
  nomeDisciplina VARCHAR(160) NOT NULL,
  codigo VARCHAR(80) NOT NULL,
  ativo TINYINT(1) NOT NULL DEFAULT 1,
  PRIMARY KEY (idDisciplina),
  UNIQUE KEY uq_disciplina_codigo (codigo)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS matricula (
  idMatricula INT UNSIGNED NOT NULL AUTO_INCREMENT,
  idAluno INT UNSIGNED NOT NULL,
  idTurma INT UNSIGNED NOT NULL,
  data DATE NOT NULL,
  status ENUM('pendente','aprovada','rejeitada') NOT NULL,
  PRIMARY KEY (idMatricula),
  UNIQUE KEY uq_matricula_aluno_turma (idAluno, idTurma),
  KEY ix_matricula_turma_status (idTurma, status),
  CONSTRAINT fk_matricula_aluno FOREIGN KEY (idAluno) REFERENCES usuario(id),
  CONSTRAINT fk_matricula_turma FOREIGN KEY (idTurma) REFERENCES turma(idTurma)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS documento_matricula (
  idDocumento INT UNSIGNED NOT NULL AUTO_INCREMENT,
  idMatricula INT UNSIGNED NOT NULL,
  nomeDocumento VARCHAR(160) NOT NULL,
  caminhoArquivo VARCHAR(255) NOT NULL,
  statusValidacao ENUM('pendente','validado','rejeitado') NOT NULL DEFAULT 'pendente',
  dataEnvio TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (idDocumento),
  KEY ix_documento_matricula (idMatricula),
  CONSTRAINT fk_documento_matricula FOREIGN KEY (idMatricula)
    REFERENCES matricula(idMatricula) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS professor_turma_disciplina (
  idProfessor INT UNSIGNED NOT NULL,
  idTurma INT UNSIGNED NOT NULL,
  idDisciplina INT UNSIGNED NOT NULL,
  PRIMARY KEY (idProfessor, idTurma, idDisciplina),
  CONSTRAINT fk_ptd_professor FOREIGN KEY (idProfessor) REFERENCES usuario(id),
  CONSTRAINT fk_ptd_turma FOREIGN KEY (idTurma) REFERENCES turma(idTurma),
  CONSTRAINT fk_ptd_disciplina FOREIGN KEY (idDisciplina) REFERENCES disciplina(idDisciplina)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS nota (
  idNota INT UNSIGNED NOT NULL AUTO_INCREMENT,
  idMatricula INT UNSIGNED NOT NULL,
  idDisciplina INT UNSIGNED NOT NULL,
  avaliacao VARCHAR(160) NOT NULL,
  valor DECIMAL(4,2) NOT NULL,
  peso DECIMAL(6,2) NOT NULL,
  criadoEm TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (idNota),
  KEY ix_nota_matricula_disciplina (idMatricula, idDisciplina),
  CONSTRAINT chk_nota_valor CHECK (valor >= 0 AND valor <= 10),
  CONSTRAINT chk_nota_peso CHECK (peso > 0),
  CONSTRAINT fk_nota_matricula FOREIGN KEY (idMatricula)
    REFERENCES matricula(idMatricula) ON DELETE CASCADE,
  CONSTRAINT fk_nota_disciplina FOREIGN KEY (idDisciplina) REFERENCES disciplina(idDisciplina)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS frequencia (
  idFrequencia INT UNSIGNED NOT NULL AUTO_INCREMENT,
  idMatricula INT UNSIGNED NOT NULL,
  idDisciplina INT UNSIGNED NOT NULL,
  dataAula DATE NOT NULL,
  presente TINYINT(1) NOT NULL,
  criadoEm TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (idFrequencia),
  UNIQUE KEY uq_frequencia_aluno_data (idMatricula, idDisciplina, dataAula),
  KEY ix_frequencia_disciplina_data (idDisciplina, dataAula),
  CONSTRAINT chk_frequencia_presente CHECK (presente IN (0,1)),
  CONSTRAINT fk_frequencia_matricula FOREIGN KEY (idMatricula)
    REFERENCES matricula(idMatricula) ON DELETE CASCADE,
  CONSTRAINT fk_frequencia_disciplina FOREIGN KEY (idDisciplina) REFERENCES disciplina(idDisciplina)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
