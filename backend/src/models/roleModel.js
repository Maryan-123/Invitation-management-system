const db = require('../config/database');

const RoleModel = {
  async findAll() {
    const query = `SELECT id, name, description FROM roles ORDER BY id ASC`;
    const result = await db.query(query);
    return result.rows;
  },

  async findById(id) {
    const query = `SELECT id, name, description FROM roles WHERE id = $1`;
    const result = await db.query(query, [id]);
    return result.rows[0];
  },

  async findByName(name) {
    const query = `SELECT id, name, description FROM roles WHERE name = $1`;
    const result = await db.query(query, [name]);
    return result.rows[0];
  }
};

module.exports = RoleModel;
