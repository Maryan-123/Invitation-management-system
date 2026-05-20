const db = require('../config/database');

const UserModel = {
  async findByUsername(username) {
    const query = `
      SELECT u.id, u.fullname, u.phone, u.email, u.username, u.password as password_hash, u.role_id, r.name as role, u.is_active, u.created_at, u.updated_at 
      FROM users u
      LEFT JOIN roles r ON u.role_id = r.id
      WHERE u.username = $1
    `;
    const result = await db.query(query, [username]);
    return result.rows[0];
  },

  async findById(id) {
    const query = `
      SELECT u.id, u.fullname, u.phone, u.email, u.username, u.role_id, r.name as role, u.is_active, u.created_at, u.updated_at 
      FROM users u
      LEFT JOIN roles r ON u.role_id = r.id
      WHERE u.id = $1
    `;
    const result = await db.query(query, [id]);
    return result.rows[0];
  },

  async findAll({ search, role_id }) {
    let query = `
      SELECT u.id, u.fullname, u.phone, u.email, u.username, u.role_id, r.name as role, u.is_active, u.created_at, u.updated_at 
      FROM users u
      LEFT JOIN roles r ON u.role_id = r.id
      WHERE 1=1
    `;
    const params = [];
    let paramIndex = 1;

    if (search) {
      query += ` AND (u.username ILIKE $${paramIndex} OR u.fullname ILIKE $${paramIndex})`;
      params.push(`%${search}%`);
      paramIndex++;
    }

    if (role_id) {
      query += ` AND u.role_id = $${paramIndex}`;
      params.push(role_id);
      paramIndex++;
    }

    query += ` ORDER BY u.created_at DESC`;

    const result = await db.query(query, params);
    return result.rows;
  },

  async create(userData) {
    const { fullname, phone, email, username, password, role_id } = userData;
    const query = `
      INSERT INTO users (fullname, phone, email, username, password, role_id)
      VALUES ($1, $2, $3, $4, $5, $6)
      RETURNING id, fullname, username, role_id
    `;
    const values = [fullname, phone || null, email || null, username, password, role_id];
    const result = await db.query(query, values);
    return result.rows[0];
  },

  async update(id, userData) {
    const { fullname, phone, email, username, role_id, is_active } = userData;
    const query = `
      UPDATE users 
      SET fullname = $1, phone = $2, email = $3, username = $4, role_id = $5, is_active = COALESCE($6, is_active), updated_at = CURRENT_TIMESTAMP
      WHERE id = $7
      RETURNING id, fullname, username, role_id, is_active
    `;
    const values = [fullname, phone || null, email || null, username, role_id, is_active, id];
    const result = await db.query(query, values);
    return result.rows[0];
  },

  async updatePassword(id, hashedPassword) {
    const query = `
      UPDATE users 
      SET password = $1, updated_at = CURRENT_TIMESTAMP
      WHERE id = $2
    `;
    await db.query(query, [hashedPassword, id]);
  },

  async delete(id) {
    const query = `DELETE FROM users WHERE id = $1`;
    await db.query(query, [id]);
  }
};

module.exports = UserModel;
