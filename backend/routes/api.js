const express = require("express");
const { requireAuth, requireRole } = require("../middlewares/auth");
const { upload } = require("../config/uploads");
const AuthController = require("../controllers/AuthController");
const AdminController = require("../controllers/AdminController");
const ProfessorController = require("../controllers/ProfessorController");
const StudentController = require("../controllers/StudentController");
const DocumentsController = require("../controllers/DocumentsController");

const router = express.Router();
const adminOnly = requireRole("admin");
const professorOnly = requireRole("professor");
const studentOnly = requireRole("aluno");

router.get("/session", AuthController.session);
router.post("/login", AuthController.login);
router.post("/logout", requireAuth, AuthController.logout);

router.get("/admin", adminOnly, AdminController.dashboard);
router.post("/admin/users", adminOnly, AdminController.createUser);
router.patch("/admin/users/:id", adminOnly, AdminController.updateUser);
router.post("/admin/courses", adminOnly, AdminController.createCourse);
router.post("/admin/classes", adminOnly, AdminController.createClass);
router.post("/admin/disciplines", adminOnly, AdminController.createDiscipline);
router.post("/admin/assignments", adminOnly, AdminController.createAssignment);
router.delete("/admin/assignments", adminOnly, AdminController.deleteAssignment);
router.patch("/admin/enrollments/:id", adminOnly, AdminController.updateEnrollment);
router.patch("/admin/documents/:id", adminOnly, AdminController.updateDocumentStatus);

router.get("/professor", professorOnly, ProfessorController.dashboard);
router.get("/professor/grades", professorOnly, ProfessorController.grades);
router.post("/professor/grades", professorOnly, ProfessorController.createGrade);
router.patch("/professor/grades/:id", professorOnly, ProfessorController.updateGrade);
router.get("/professor/attendance", professorOnly, ProfessorController.attendance);
router.post("/professor/attendance", professorOnly, ProfessorController.saveAttendance);

router.get("/student", studentOnly, StudentController.dashboard);
router.patch("/student/profile", studentOnly, StudentController.updateProfile);
router.patch("/student/password", studentOnly, StudentController.updatePassword);
router.post("/student/enrollments", studentOnly, StudentController.createEnrollment);
router.post("/student/documents", studentOnly, upload.single("arquivo"), DocumentsController.upload);
router.get("/documents/:id/download", requireAuth, DocumentsController.download);

module.exports = router;
