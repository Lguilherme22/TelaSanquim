function requireAuth(req, res, next) {
  if (!req.session.user) {
    return res.status(401).json({ error: "Sua sessao expirou. Entre novamente." });
  }
  next();
}

function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.session.user) {
      return res.status(401).json({ error: "Entre para continuar." });
    }
    if (!roles.includes(req.session.user.tipo)) {
      return res.status(403).json({ error: "Seu perfil nao permite esta acao." });
    }
    next();
  };
}

module.exports = { requireAuth, requireRole };
