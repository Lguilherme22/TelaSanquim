const crypto = require("crypto");

function csrf(req, res, next) {
  if (!req.session.csrfToken) {
    req.session.csrfToken = crypto.randomBytes(32).toString("hex");
  }
  const isMultipart = req.is("multipart/form-data");
  if (!isMultipart && ["POST", "PUT", "PATCH", "DELETE"].includes(req.method)) {
    const supplied = req.body?.csrfToken || req.get("x-csrf-token");
    if (!supplied || supplied !== req.session.csrfToken) {
      const err = new Error("Token de seguranca invalido. Atualize a pagina e tente novamente.");
      err.status = 403;
      throw err;
    }
  }
  res.locals.csrfToken = req.session.csrfToken;
  next();
}

module.exports = { csrf };
