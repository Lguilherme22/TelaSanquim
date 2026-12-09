import React, { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import axios from "axios";
import "./style.css";

const api = axios.create({ baseURL: "/api", withCredentials: true });

function App() {
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(false);
  const [csrf, setCsrf] = useState("");
  const [view, setView] = useState("home");
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api.get("/session").then(({ data: session }) => {
      setUser(session.user);
      setCsrf(session.csrfToken);
      setReady(true);
    }).catch(() => setReady(true));
  }, []);

  useEffect(() => {
    if (csrf) api.defaults.headers.common["X-CSRF-Token"] = csrf;
  }, [csrf]);

  async function refresh() {
    if (!user) return;
    const endpoint = user.tipo === "admin" ? "/admin" : user.tipo === "professor" ? "/professor" : "/student";
    const response = await api.get(endpoint);
    setData(response.data);
  }

  useEffect(() => {
    if (user) refresh().catch(showError);
  }, [user]);

  function showError(err) {
    setError(err.response?.data?.error || err.message || "Falha na requisicao.");
    setNotice("");
  }

  async function action(callback, message = "Alteracoes salvas.") {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await callback();
      await refresh();
      setNotice(message);
    } catch (err) {
      showError(err);
    } finally {
      setBusy(false);
    }
  }

  async function login(event) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const form = Object.fromEntries(new FormData(event.currentTarget));
      const result = await api.post("/login", form);
      setCsrf(result.data.csrfToken);
      setUser(result.data.user);
      setView("home");
    } catch (err) {
      showError(err);
    } finally {
      setBusy(false);
    }
  }

  async function logout() {
    try {
      await api.post("/logout");
      setUser(null);
      setData(null);
      setView("home");
      setNotice("");
      const { data: session } = await api.get("/session");
      setCsrf(session.csrfToken);
    } catch (err) { showError(err); }
  }

  if (!ready) return <div className="loading">Carregando...</div>;
  if (!user) return <Login onSubmit={login} busy={busy} error={error} />;

  const links = user.tipo === "admin"
    ? [["home", "Visao geral"]]
    : user.tipo === "professor"
      ? [["home", "Minhas turmas"], ["grades", "Notas"], ["attendance", "Frequencia"]]
      : [["home", "Inicio"], ["grades", "Boletim"], ["attendance", "Frequencia"], ["enrollment", "Matricula"], ["profile", "Meus dados"]];

  return <div className="layout">
    <header className="topbar">
      <a className="brand" href="#" onClick={(event) => { event.preventDefault(); setView("home"); }}>
        <img src="/img/logo.png" alt="Gestricula" /><span>Colegio Sanquim</span>
      </a>
      <nav>{links.map(([key, label]) => <button key={key} className={view === key ? "active" : ""} onClick={() => setView(key)}>{label}</button>)}
        <span className="welcome">{user.nome}</span><button onClick={logout}>Sair</button>
      </nav>
    </header>
    <main className="shell">
      {error && <div className="alert error">{error}<button onClick={() => setError("")}>Fechar</button></div>}
      {notice && <div className="alert success">{notice}<button onClick={() => setNotice("")}>Fechar</button></div>}
      {busy && <div className="loading small">Processando...</div>}
      {user.tipo === "admin" && data && <Admin data={data} action={action} />}
      {user.tipo === "professor" && data && <Professor data={data} view={view} setView={setView} action={action} />}
      {user.tipo === "aluno" && data && <Student data={data} view={view} action={action} />}
    </main>
  </div>;
}

function Login({ onSubmit, busy, error }) {
  return <main className="login-page">
    <div className="wave"><i></i><i></i><i></i></div>
    <form className="login-card" onSubmit={onSubmit}>
      <img src="/img/logo.png" alt="Gestricula" />
      <h1>Bem-vindo</h1><p>Acesse o sistema academico</p>
      {error && <div className="alert error">{error}</div>}
      <Field label="Email"><input name="email" type="email" autoComplete="username" required /></Field>
      <Field label="Senha"><input name="password" type="password" autoComplete="current-password" required /></Field>
      <button className="primary full" disabled={busy}>{busy ? "Entrando..." : "Entrar"}</button>
    </form>
  </main>;
}

function Card({ title, children, className = "" }) {
  return <section className={`card ${className}`}><h2>{title}</h2>{children}</section>;
}

function Metric({ value, label }) {
  return <div className="metric"><strong>{value}</strong><span>{label}</span></div>;
}

function Field({ label, children }) {
  return <label className="field">{label}{children}</label>;
}

function Admin({ data, action }) {
  const { users, courses, classes, disciplines, enrollments, documents, assignments } = data;
  const formAction = (event, endpoint, message) => {
    event.preventDefault();
    const payload = Object.fromEntries(new FormData(event.currentTarget));
    action(() => api.post(endpoint, payload), message);
    event.currentTarget.reset();
  };
  return <>
    <h1>Painel administrativo</h1>
    <div className="metrics"><Metric value={users.length} label="Usuarios" /><Metric value={courses.length} label="Cursos" /><Metric value={classes.length} label="Turmas" /><Metric value={enrollments.length} label="Matriculas" /></div>
    <div className="columns">
      <Card title="Cadastrar usuario"><form onSubmit={e => formAction(e, "/admin/users", "Usuario criado.")}>
        <Field label="Nome"><input name="nome" required /></Field><Field label="Email"><input name="email" type="email" required /></Field>
        <Field label="Senha inicial"><input name="password" type="password" minLength="8" required /></Field>
        <Field label="Perfil"><select name="tipo"><option value="aluno">Aluno</option><option value="professor">Professor</option><option value="admin">Administrador</option></select></Field>
        <button className="primary">Cadastrar</button>
      </form></Card>
      <Card title="Novo curso"><form onSubmit={e => formAction(e, "/admin/courses", "Curso criado.")}>
        <Field label="Nome"><input name="nomeCurso" required /></Field><Field label="Descricao"><textarea name="descricao" /></Field><button className="primary">Cadastrar curso</button>
      </form></Card>
      <Card title="Nova turma"><form onSubmit={e => formAction(e, "/admin/classes", "Turma criada.")}>
        <Field label="Curso"><select name="idCurso" required>{courses.map(c => <option key={c.idCurso} value={c.idCurso}>{c.nomeCurso}</option>)}</select></Field>
        <Field label="Codigo"><input name="codigo" required /></Field><Field label="Periodo"><input name="periodo" required /></Field><button className="primary">Criar turma</button>
      </form></Card>
      <Card title="Nova disciplina"><form onSubmit={e => formAction(e, "/admin/disciplines", "Disciplina criada.")}>
        <Field label="Nome"><input name="nomeDisciplina" required /></Field><Field label="Codigo"><input name="codigo" required /></Field><button className="primary">Cadastrar disciplina</button>
      </form></Card>
    </div>
    <Card title="Usuarios"><DataTable heads={["Nome", "Email", "Perfil", "Status", "Acoes"]} rows={users.map(u => [
      u.nome, u.email, u.tipo, u.ativo ? "Ativo" : "Inativo",
      <button className="secondary" onClick={() => action(() => api.patch(`/admin/users/${u.id}`, { ...u, ativo: !u.ativo }), "Status atualizado.")}>{u.ativo ? "Desativar" : "Ativar"}</button>
    ])} /></Card>
    <Card title="Cursos e turmas"><DataTable heads={["Curso", "Turma", "Periodo", "Alunos"]} rows={classes.map(c => [c.nomeCurso, c.codigo, c.periodo, c.totalAlunos])} /></Card>
    <Card title="Atribuicao de professor"><form className="row-form" onSubmit={e => formAction(e, "/admin/assignments", "Atribuicao criada.")}>
      <Field label="Professor"><select name="idProfessor" required>{users.filter(u => u.tipo === "professor" && u.ativo).map(p => <option key={p.id} value={p.id}>{p.nome}</option>)}</select></Field>
      <Field label="Turma"><select name="idTurma" required>{classes.map(c => <option key={c.idTurma} value={c.idTurma}>{c.codigo}</option>)}</select></Field>
      <Field label="Disciplina"><select name="idDisciplina" required>{disciplines.map(d => <option key={d.idDisciplina} value={d.idDisciplina}>{d.nomeDisciplina}</option>)}</select></Field>
      <button className="primary">Atribuir</button>
    </form><DataTable heads={["Professor", "Turma", "Disciplina", ""]} rows={assignments.map(a => [a.professor, a.turma, a.nomeDisciplina,
      <button className="danger" onClick={() => action(() => api.delete("/admin/assignments", { data: { idProfessor: a.idProfessor, idTurma: a.idTurma, idDisciplina: a.idDisciplina } }), "Atribuicao removida.")}>Remover</button>
    ])} /></Card>
    <Card title="Matriculas"><DataTable heads={["Aluno", "Curso/turma", "Data", "Status", "Acao"]} rows={enrollments.map(m => [
      m.aluno, `${m.nomeCurso} / ${m.turma}`, m.data, m.status,
      <select aria-label="Status da matricula" value={m.status} onChange={e => action(() => api.patch(`/admin/enrollments/${m.idMatricula}`, { status: e.target.value }), "Status atualizado.")}>
        <option value="pendente">Pendente</option><option value="aprovada">Aprovada</option><option value="rejeitada">Rejeitada</option>
      </select>
    ])} /></Card>
    <Card title="Documentos recebidos"><DataTable heads={["Aluno", "Turma", "Documento", "Enviado", "Status", "Acao"]} rows={documents.map(d => [
      d.aluno, d.turma, d.caminhoArquivo.startsWith("seed/") ? `${d.nomeDocumento} (amostra sem arquivo)` : <a href={`/api/documents/${d.idDocumento}/download`} target="_blank" rel="noreferrer">{d.nomeDocumento}</a>, d.dataEnvio, d.statusValidacao,
      <select aria-label="Status do documento" value={d.statusValidacao} onChange={e => action(() => api.patch(`/admin/documents/${d.idDocumento}`, { statusValidacao: e.target.value }), "Documento atualizado.")}>
        <option value="pendente">Pendente</option><option value="validado">Validado</option><option value="rejeitado">Rejeitado</option>
      </select>
    ])} /></Card>
  </>;
}

function DataTable({ heads, rows }) {
  return <div className="table-scroll"><table><thead><tr>{heads.map((h, i) => <th key={`${h}-${i}`}>{h}</th>)}</tr></thead>
    <tbody>{rows.length ? rows.map((row, i) => <tr key={i}>{row.map((cell, j) => <td key={j}>{cell}</td>)}</tr>) : <tr><td colSpan={heads.length} className="empty">Nenhum registro encontrado.</td></tr>}</tbody>
  </table></div>;
}

function Professor({ data, view, setView, action }) {
  const { assignments } = data;
  const [selected, setSelected] = useState(null);
  const [details, setDetails] = useState({ students: [], grades: [], history: [] });
  const [loading, setLoading] = useState(false);
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));

  async function loadDetails(assignment, type = view) {
    setSelected(assignment);
    setLoading(true);
    try {
      const endpoint = type === "grades" ? "/professor/grades" : "/professor/attendance";
      const { data: result } = await api.get(endpoint, { params: { idTurma: assignment.idTurma, idDisciplina: assignment.idDisciplina } });
      setDetails(result);
    } catch (err) { action(() => Promise.reject(err)); }
    finally { setLoading(false); }
  }
  if (view === "home") return <><h1>Minhas turmas</h1><div className="cards">
    {assignments.map(a => <Card title={`${a.turma} - ${a.nomeDisciplina}`} key={`${a.idTurma}-${a.idDisciplina}`}>
      <p>{a.nomeCurso}</p><div className="actions"><button className="primary" onClick={() => { setView("grades"); loadDetails(a, "grades"); }}>Notas</button><button className="secondary" onClick={() => { setView("attendance"); loadDetails(a, "attendance"); }}>Frequencia</button></div>
    </Card>)}
  </div></>;

  return <><h1>{view === "grades" ? "Registro de notas" : "Registro de frequencia"}</h1>
    <Card title="Selecione turma e disciplina"><div className="assignment-list">{assignments.map(a =>
      <button className={`assignment ${selected?.idTurma === a.idTurma && selected?.idDisciplina === a.idDisciplina ? "chosen" : ""}`} key={`${a.idTurma}-${a.idDisciplina}`} onClick={() => loadDetails(a)}>
        {a.turma} · {a.nomeDisciplina}
      </button>)}</div></Card>
    {loading && <p>Carregando...</p>}
    {selected && view === "grades" && <GradeBook assignment={selected} details={details} setDetails={setDetails} action={action} />}
    {selected && view === "attendance" && <Attendance assignment={selected} details={details} setDetails={setDetails} date={date} setDate={setDate} action={action} />}
  </>;
}

function GradeBook({ assignment, details, setDetails, action }) {
  const [editId, setEditId] = useState(null);
  function createGrade(event) {
    event.preventDefault();
    const payload = Object.fromEntries(new FormData(event.currentTarget));
    payload.idTurma = assignment.idTurma;
    payload.idDisciplina = assignment.idDisciplina;
    const form = event.currentTarget;
    action(async () => {
      await api.post("/professor/grades", payload);
      const result = await api.get("/professor/grades", { params: { idTurma: assignment.idTurma, idDisciplina: assignment.idDisciplina } });
      setDetails(result.data);
      form.reset();
    }, "Nota registrada.");
  }
  return <>
    <Card title="Nova avaliacao"><form className="row-form" onSubmit={createGrade}>
      <Field label="Aluno"><select name="idMatricula" required>{details.students.map(s => <option value={s.idMatricula} key={s.idMatricula}>{s.nome}</option>)}</select></Field>
      <Field label="Avaliacao"><input name="avaliacao" required /></Field><Field label="Nota (0-10)"><input name="valor" type="number" min="0" max="10" step=".01" required /></Field>
      <Field label="Peso"><input name="peso" type="number" min=".01" step=".01" required /></Field><button className="primary">Salvar nota</button>
    </form></Card>
    <Card title="Notas lancadas"><DataTable heads={["Aluno", "Avaliacao", "Nota", "Peso", ""]} rows={details.grades.map(g => [
      g.aluno, g.avaliacao, g.valor, g.peso,
      <div><button className="secondary" onClick={() => setEditId(editId === g.idNota ? null : g.idNota)}>Corrigir</button>
        {editId === g.idNota && <form onSubmit={e => {
          e.preventDefault(); const form = e.currentTarget; const payload = Object.fromEntries(new FormData(form));
          action(async () => {
            await api.patch(`/professor/grades/${g.idNota}`, payload);
            const result = await api.get("/professor/grades", { params: { idTurma: assignment.idTurma, idDisciplina: assignment.idDisciplina } });
            setDetails(result.data); setEditId(null);
          }, "Nota corrigida.");
        }}>
          <input name="avaliacao" defaultValue={g.avaliacao} required /><input name="valor" type="number" min="0" max="10" step=".01" defaultValue={g.valor} required />
          <input name="peso" type="number" min=".01" step=".01" defaultValue={g.peso} required /><input name="confirmPassword" type="password" placeholder="Confirme sua senha" required />
          <button className="primary">Confirmar correcao</button>
        </form>}
      </div>
    ])} /></Card>
  </>;
}

function Attendance({ assignment, details, setDetails, date, setDate, action }) {
  const [marks, setMarks] = useState({});
  useEffect(() => setMarks({}), [assignment.idTurma, assignment.idDisciplina, date]);
  function save(event) {
    event.preventDefault();
    if (details.students.some(s => typeof marks[s.idMatricula] === "undefined")) return;
    const correction = details.history.some(f => f.dataAula === date);
    if (correction && !window.confirm("Ja existe frequencia nesta data. Deseja corrigir os registros?")) return;
    action(async () => {
      await api.post("/professor/attendance", {
        idTurma: assignment.idTurma, idDisciplina: assignment.idDisciplina, dataAula: date,
        confirmCorrection: correction,
        presencas: details.students.map(s => ({ idMatricula: s.idMatricula, presente: marks[s.idMatricula] }))
      });
      const result = await api.get("/professor/attendance", { params: { idTurma: assignment.idTurma, idDisciplina: assignment.idDisciplina } });
      setDetails(result.data);
    }, "Frequencia salva.");
  }
  return <>
    <Card title="Chamada da turma"><form onSubmit={save}>
      <Field label="Data da aula"><input type="date" value={date} onChange={e => setDate(e.target.value)} required /></Field>
      <DataTable heads={["Aluno", "Presente", "Ausente"]} rows={details.students.map(s => [
        s.nome,
        <input aria-label={`Presente: ${s.nome}`} type="radio" name={`attendance-${s.idMatricula}`} checked={marks[s.idMatricula] === 1} onChange={() => setMarks({ ...marks, [s.idMatricula]: 1 })} />,
        <input aria-label={`Ausente: ${s.nome}`} type="radio" name={`attendance-${s.idMatricula}`} checked={marks[s.idMatricula] === 0} onChange={() => setMarks({ ...marks, [s.idMatricula]: 0 })} />
      ])} />
      <button className="primary" disabled={!details.students.length || details.students.some(s => typeof marks[s.idMatricula] === "undefined")}>Salvar frequencia</button>
    </form></Card>
    <Card title="Historico"><DataTable heads={["Data", "Aluno", "Situacao"]} rows={details.history.map(f => [f.dataAula, f.aluno, f.presente ? "Presente" : "Ausente"])} /></Card>
  </>;
}

function Student({ data, view, action }) {
  const { profile, enrollments, grades, attendance, attendancePercent, available, documents } = data;
  const [success, setSuccess] = useState("");
  if (view === "home") return <>
    <h1>Ola, {profile.nome}</h1><div className="metrics"><Metric value={enrollments.filter(m => m.status === "aprovada").length} label="Matriculas aprovadas" />
      <Metric value={`${attendancePercent}%`} label="Frequencia" /><Metric value={grades.length} label="Avaliacoes" /></div>
    <div className="columns"><Card title="Meus dados"><p><b>Email:</b> {profile.email}</p><p><b>Telefone:</b> {profile.telefone || "Nao informado"}</p><p><b>Endereco:</b> {profile.endereco || "Nao informado"}</p></Card>
      <Card title="Minhas matriculas"><DataTable heads={["Curso", "Turma", "Status"]} rows={enrollments.map(m => [m.nomeCurso, m.turma, m.status])} /></Card></div>
  </>;
  if (view === "grades") return <><h1>Meu boletim</h1><Card title="Notas por disciplina"><DataTable heads={["Disciplina", "Avaliacao", "Nota", "Peso", "Data"]} rows={grades.map(g => [g.nomeDisciplina, g.avaliacao, g.valor, g.peso, g.criadoEm])} /></Card></>;
  if (view === "attendance") return <><h1>Minha frequencia</h1><div className="metrics"><Metric value={`${attendancePercent}%`} label="Presenca geral" /></div>
    <Card title="Historico por disciplina"><DataTable heads={["Disciplina", "Data", "Situacao"]} rows={attendance.map(f => [f.nomeDisciplina, f.dataAula, f.presente ? "Presente" : "Ausente"])} /></Card></>;
  if (view === "profile") return <><h1>Meus dados</h1>{success && <div className="alert success">{success}</div>}
    <div className="columns"><Card title="Dados cadastrais"><form onSubmit={e => { e.preventDefault(); const payload = Object.fromEntries(new FormData(e.currentTarget)); action(() => api.patch("/student/profile", payload), "Dados atualizados."); }}>
      <Field label="Nome"><input name="nome" defaultValue={profile.nome} required /></Field><Field label="Telefone"><input name="telefone" defaultValue={profile.telefone || ""} /></Field><Field label="Endereco"><input name="endereco" defaultValue={profile.endereco || ""} /></Field><button className="primary">Salvar dados</button>
    </form></Card><Card title="Alterar senha"><form onSubmit={e => { e.preventDefault(); const form = e.currentTarget; const payload = Object.fromEntries(new FormData(form)); action(async () => { await api.patch("/student/password", payload); form.reset(); }, "Senha alterada."); }}>
      <Field label="Senha atual"><input name="currentPassword" type="password" required /></Field><Field label="Nova senha (minimo 8 caracteres)"><input name="newPassword" type="password" minLength="8" required /></Field><button className="primary">Alterar senha</button>
    </form></Card></div></>;
  return <><h1>Solicitacoes de matricula</h1><div className="columns">
    <Card title="Turmas disponiveis">{available.map(t => <div className="enroll-option" key={t.idTurma}><div><b>{t.nomeCurso} · {t.codigo}</b><small>Periodo: {t.periodo}</small></div>
      <button className="primary" disabled={Boolean(t.solicitado)} onClick={() => action(() => api.post("/student/enrollments", { idTurma: t.idTurma }), "Solicitacao registrada.")}>{t.solicitado ? "Solicitada" : "Solicitar"}</button>
    </div>)}</Card>
    <Card title="Meus pedidos e documentos">{enrollments.map(m => <Enrollment key={m.idMatricula} enrollment={m} documents={documents.filter(d => d.idMatricula === m.idMatricula)} action={action} />)}</Card>
  </div></>;
}

function Enrollment({ enrollment, documents, action }) {
  const [file, setFile] = useState(null);
  const [name, setName] = useState("");
  return <div className="enroll-option vertical"><b>{enrollment.nomeCurso} · {enrollment.turma}</b><span>Status: {enrollment.status}</span>
    {documents.map(doc => <p key={doc.idDocumento} className="document-status">{doc.caminhoArquivo.startsWith("seed/") ? doc.nomeDocumento : <a href={`/api/documents/${doc.idDocumento}/download`} target="_blank" rel="noreferrer">{doc.nomeDocumento}</a>} — {doc.statusValidacao}</p>)}
    <form onSubmit={e => { e.preventDefault(); const body = new FormData(); body.append("idMatricula", enrollment.idMatricula); body.append("nomeDocumento", name || "Documento"); body.append("arquivo", file);
      action(() => api.post("/student/documents", body, { headers: { "Content-Type": "multipart/form-data" } }), "Documento enviado."); setFile(null); setName("");
    }}>
      <Field label="Nome do documento"><input value={name} onChange={e => setName(e.target.value)} required /></Field>
      <Field label="Arquivo (PDF, JPG ou PNG; ate 5 MB)"><input type="file" accept=".pdf,.jpg,.jpeg,.png" onChange={e => setFile(e.target.files[0])} required /></Field>
      <button className="primary" disabled={!file}>Enviar documento</button>
    </form>
  </div>;
}

createRoot(document.getElementById("root")).render(<App />);
