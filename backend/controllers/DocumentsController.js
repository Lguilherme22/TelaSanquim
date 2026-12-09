const fs = require("fs");
const path = require("path");
const Academic = require("../models/Academic");
const { uploadDir } = require("../config/uploads");
const { positiveId } = require("../utils/validation");

function removeFile(file) {
  if (file && fs.existsSync(file.path)) fs.unlinkSync(file.path);
}

async function upload(req, res) {
  if (req.get("x-csrf-token") !== req.session.csrfToken) {
    removeFile(req.file);
    return res.status(403).json({ error: "Token de seguranca invalido. Atualize a pagina." });
  }
  if (!req.file || !["application/pdf", "image/jpeg", "image/png"].includes(req.file.mimetype)) {
    removeFile(req.file);
    return res.status(400).json({ error: "Envie um arquivo PDF, JPG ou PNG." });
  }

  const fd = fs.openSync(req.file.path, "r");
  const signature = Buffer.alloc(8);
  fs.readSync(fd, signature, 0, signature.length, 0);
  fs.closeSync(fd);
  const signatures = {
    "application/pdf": signature.subarray(0, 5).toString() === "%PDF-",
    "image/jpeg": signature[0] === 0xff && signature[1] === 0xd8 && signature[2] === 0xff,
    "image/png": signature.equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))
  };
  if (!signatures[req.file.mimetype]) {
    removeFile(req.file);
    return res.status(400).json({ error: "O conteudo do arquivo nao corresponde ao tipo informado." });
  }

  let idMatricula;
  try {
    idMatricula = positiveId(req.body.idMatricula);
  } catch (error) {
    removeFile(req.file);
    throw error;
  }
  const enrollments = await Academic.studentEnrollments(req.session.user.id);
  const enrollment = enrollments
    .find(row => row.idMatricula === idMatricula);
  if (!enrollment) {
    removeFile(req.file);
    return res.status(403).json({ error: "Esta matricula nao pertence ao aluno." });
  }

  try {
    await Academic.uploadDocument(idMatricula, String(req.body.nomeDocumento || "Documento"), req.file.filename);
  } catch (error) {
    removeFile(req.file);
    throw error;
  }
  res.status(201).json({ ok: true });
}

async function download(req, res) {
  const document = await Academic.documentForDownload(positiveId(req.params.id));
  if (!document) return res.status(404).json({ error: "Documento nao encontrado." });
  if (req.session.user.tipo !== "admin" && req.session.user.id !== document.idAluno) {
    return res.status(403).json({ error: "Acesso negado." });
  }
  const filePath = path.join(uploadDir, path.basename(document.caminhoArquivo));
  res.download(filePath, document.nomeDocumento, (error) => {
    if (error && !res.headersSent) res.status(404).json({ error: "Arquivo nao encontrado." });
  });
}

module.exports = { upload, download };
