const path = require("path");
const express = require("express");
const session = require("express-session");
const helmet = require("helmet");
const crypto = require("crypto");

require("dotenv").config({ path: path.resolve(__dirname, "..", ".env") });

const { csrf } = require("./middlewares/csrf");
const { initializeDatabase, pool } = require("./config/database");
const api = require("./routes/api");

const app = express();
const port = Number(process.env.PORT || 3000);
if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error("PORT deve ser uma porta TCP valida entre 1 e 65535.");
}
const sessionSecret = process.env.SESSION_SECRET || crypto.randomBytes(32).toString("hex");

app.use(helmet({
  contentSecurityPolicy: false
}));
if (process.env.NODE_ENV === "production") app.set("trust proxy", 1);
app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

app.use(session({
  name: "sanquim.sid",
  secret: sessionSecret,
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: 8 * 60 * 60 * 1000
  }
}));

app.use((req, res, next) => {
  req.session.csrfToken = req.session.csrfToken || crypto.randomBytes(32).toString("hex");
  next();
});
app.use(csrf);
app.use("/api", api);

app.use("/api", (req, res) => {
  res.status(404).json({ error: "Endpoint nao encontrado." });
});

app.use((req, res, next) => {
  if (req.method !== "GET") return next();
  res.sendFile(path.join(__dirname, "public", "index.html"));
});

app.use((err, req, res, next) => {
  console.error(err);
  const status = err.status || (err.name === "MulterError" ? 400 : 500);
  if (req.path.startsWith("/api")) {
    return res.status(status).json({ error: status < 500 ? err.message : "Erro interno. Tente novamente." });
  }
  res.status(status).send(status === 404 ? "Pagina nao encontrada." : "Erro interno.");
});

async function start() {
  try {
    await initializeDatabase();
    app.listen(port, "127.0.0.1", () => {
      console.log(`Colegio Sanquim em http://127.0.0.1:${port}`);
    });
  } catch (error) {
    console.error("Nao foi possivel inicializar o MySQL. Confira as credenciais e crie o schema configurado.", error);
    await pool.end();
    process.exitCode = 1;
  }
}

start();
