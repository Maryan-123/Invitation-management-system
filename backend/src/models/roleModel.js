const db = require('../config/database');

let tableCache = null;

async function hasTable(tableName) {
  if (!tableCache) {
    const result = await db.query(`
      SELECT table_name
      FROM information_schema.tables
      WHERE table_schema = 'public'
    `);
    tableCache = new Set(result.rows.map((row) => row.table_name));
  }
  return tableCache.has(tableName);
}

const RoleModel = {
  async findAll() {
    if (await hasTable('roles')) {
      const query = `SELECT id, name, description FROM roles ORDER BY id ASC`;
      const result = await db.query(query);
      return result.rows;
    }

    const query = `
      SELECT role_name AS id, role_name AS name, description
      FROM system_roles
      ORDER BY role_name ASC
    `;
    const result = await db.query(query);
    return result.rows;
  },

  async findById(id) {
    if (await hasTable('roles')) {
      const query = `SELECT id, name, description FROM roles WHERE id = $1`;
      const result = await db.query(query, [id]);
      return result.rows[0];
    }

    const query = `SELECT role_name AS id, role_name AS name, description FROM system_roles WHERE role_name = $1`;
    const result = await db.query(query, [id]);
    return result.rows[0];
  },

  async findByName(name) {
    if (await hasTable('roles')) {
      const query = `SELECT id, name, description FROM roles WHERE name = $1`;
      const result = await db.query(query, [name]);
      return result.rows[0];
    }

    const query = `SELECT role_name AS id, role_name AS name, description FROM system_roles WHERE role_name = $1`;
    const result = await db.query(query, [name]);
    return result.rows[0];
  }
};

module.exports = RoleModel;
