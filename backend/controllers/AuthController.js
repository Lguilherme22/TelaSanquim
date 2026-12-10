const crypto = require("crypto");
const bcrypt = require("bcryptjs");
const User = require("../models/User");

function session(req, res) {
  res.json({ user: req.session.user || null, csrfToken: req.session.csrfToken });
}

async function login(req, res) {
  const email = String(req.body.email || "").trim().toLowerCase();
  const password = String(req.body.password || "");
  const user = await User.findByEmail(email);
  if (!user || !user.ativo || !bcrypt.compareSync(password, user.senha)) {
    return res.status(401).json({ error: "Email ou senha invalidos." });
  }

  req.session.regenerate((error) => {
    if (error) return res.status(500).json({ error: "Nao foi possivel iniciar a sessao." });
    req.session.user = { id: user.id, tipo: user.tipo, nome: user.nome, email: user.email };
    req.session.csrfToken = crypto.randomBytes(32).toString("hex");
    res.json({ user: req.session.user, csrfToken: req.session.csrfToken });
  });
}

function logout(req, res) {
  req.session.destroy((error) => {
    if (error) return res.status(500).json({ error: "Nao foi possivel encerrar a sessao." });
    res.clearCookie("sanquim.sid");
    res.json({ ok: true });
  });
}

module.exports = { session, login, logout };
