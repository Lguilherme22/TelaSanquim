const { pool } = require("../config/database");

class User {
  static async findByEmail(email) {
    const [rows] = await pool.execute("SELECT * FROM usuario WHERE email = ?", [email]);
    return rows[0] || null;
  }

  static async findById(id) {
    const [rows] = await pool.execute("SELECT * FROM usuario WHERE id = ?", [id]);
    return rows[0] || null;
  }

  static async list(tipo) {
    const query = "SELECT id,tipo,nome,email,telefone,endereco,ativo FROM usuario";
    const [rows] = tipo
      ? await pool.execute(`${query} WHERE tipo=? ORDER BY nome`, [tipo])
      : await pool.execute(`${query} ORDER BY nome`);
    return rows;
  }

  static async create(data) {
    const [result] = await pool.execute(
      "INSERT INTO usuario (tipo,nome,email,senha,telefone,endereco,ativo) VALUES (?,?,?,?,?,?,1)",
      [data.tipo, data.nome, data.email, data.senha, data.telefone || null, data.endereco || null]
    );
    return result;
  }

  static async update(id, data) {
    const [result] = await pool.execute(
      "UPDATE usuario SET nome=?,email=?,tipo=?,telefone=?,endereco=?,ativo=? WHERE id=?",
      [data.nome, data.email, data.tipo, data.telefone || null, data.endereco || null, data.ativo ? 1 : 0, id]
    );
    return result;
  }

  static async updateProfile(id, data) {
    const [result] = await pool.execute(
      "UPDATE usuario SET nome=?,telefone=?,endereco=? WHERE id=?",
      [data.nome, data.telefone || null, data.endereco || null, id]
    );
    return result;
  }

  static async updatePassword(id, hash) {
    const [result] = await pool.execute("UPDATE usuario SET senha=? WHERE id=?", [hash, id]);
    return result;
  }
}

module.exports = User;
