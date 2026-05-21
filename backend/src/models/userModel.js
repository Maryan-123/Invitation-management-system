const db = require('../config/database');

let usersColumnCache = null;
let tableCache = null;

async function getUsersColumns() {
  if (usersColumnCache) return usersColumnCache;

  const result = await db.query(`
    SELECT column_name
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'users'
  `);

  usersColumnCache = new Set(result.rows.map((row) => row.column_name));
  return usersColumnCache;
}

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

const UserModel = {
  async findByUsername(username) {
    const columns = await getUsersColumns();
    const hasPasswordHash = columns.has('password_hash');
    const hasPassword = columns.has('password');
    const hasRoleText = columns.has('role');
    const hasRoleId = columns.has('role_id');
    const hasFullname = columns.has('fullname');
    const hasFullName = columns.has('full_name');
    const hasPhone = columns.has('phone');
    const hasEmail = columns.has('email');
    const hasUpdatedAt = columns.has('updated_at');

    const nameSelect = hasFullname
      ? 'u.fullname'
      : hasFullName
        ? 'u.full_name AS fullname'
        : 'u.username AS fullname';
    const phoneSelect = hasPhone ? 'u.phone' : 'NULL AS phone';
    const emailSelect = hasEmail ? 'u.email' : 'NULL AS email';
    const passwordSelect = hasPasswordHash
      ? 'u.password_hash'
      : hasPassword
        ? 'u.password AS password_hash'
        : 'NULL AS password_hash';
    const roleSelect = hasRoleText
      ? 'u.role'
      : hasRoleId
        ? 'r.name AS role'
        : 'NULL AS role';
    const roleIdSelect = hasRoleId ? 'u.role_id' : 'NULL AS role_id';
    const updatedAtSelect = hasUpdatedAt ? 'u.updated_at' : 'NULL AS updated_at';
    const roleJoin = hasRoleId ? 'LEFT JOIN roles r ON u.role_id = r.id' : '';

    const query = `
      SELECT
        u.id,
        ${nameSelect},
        ${phoneSelect},
        ${emailSelect},
        u.username,
        ${passwordSelect},
        ${roleIdSelect},
        ${roleSelect},
        u.is_active,
        u.created_at,
        ${updatedAtSelect}
      FROM users u
      ${roleJoin}
      WHERE u.username = $1
    `;
    const result = await db.query(query, [username]);
    return result.rows[0];
  },

  async findById(id) {
    const columns = await getUsersColumns();
    const hasRoleText = columns.has('role');
    const hasRoleId = columns.has('role_id');
    const hasFullname = columns.has('fullname');
    const hasFullName = columns.has('full_name');
    const hasPhone = columns.has('phone');
    const hasEmail = columns.has('email');
    const hasUpdatedAt = columns.has('updated_at');
    const canJoinRoles = hasRoleId && await hasTable('roles');

    const nameSelect = hasFullname
      ? 'u.fullname'
      : hasFullName
        ? 'u.full_name AS fullname'
        : 'u.username AS fullname';
    const fullNameSelect = hasFullName
      ? 'u.full_name'
      : hasFullname
        ? 'u.fullname AS full_name'
        : 'u.username AS full_name';
    const phoneSelect = hasPhone ? 'u.phone' : 'NULL AS phone';
    const emailSelect = hasEmail ? 'u.email' : 'NULL AS email';
    const roleIdSelect = hasRoleId ? 'u.role_id' : 'NULL AS role_id';
    const roleSelect = canJoinRoles
      ? 'r.name AS role'
      : hasRoleText
        ? 'u.role'
        : 'NULL AS role';
    const updatedAtSelect = hasUpdatedAt ? 'u.updated_at' : 'NULL AS updated_at';
    const roleJoin = canJoinRoles ? 'LEFT JOIN roles r ON u.role_id = r.id' : '';

    const query = `
      SELECT
        u.id,
        ${nameSelect},
        ${fullNameSelect},
        ${phoneSelect},
        ${emailSelect},
        u.username,
        ${roleIdSelect},
        ${roleSelect},
        u.is_active,
        u.created_at,
        ${updatedAtSelect}
      FROM users u
      ${roleJoin}
      WHERE u.id = $1
    `;
    const result = await db.query(query, [id]);
    return result.rows[0];
  },

  async findAll({ search, role_id, status }) {
    const columns = await getUsersColumns();
    const hasRoleText = columns.has('role');
    const hasRoleId = columns.has('role_id');
    const hasFullname = columns.has('fullname');
    const hasFullName = columns.has('full_name');
    const hasPhone = columns.has('phone');
    const hasEmail = columns.has('email');
    const hasUpdatedAt = columns.has('updated_at');
    const canJoinRoles = hasRoleId && await hasTable('roles');

    const nameSelect = hasFullname
      ? 'u.fullname'
      : hasFullName
        ? 'u.full_name AS fullname'
        : 'u.username AS fullname';
    const fullNameSelect = hasFullName
      ? 'u.full_name'
      : hasFullname
        ? 'u.fullname AS full_name'
        : 'u.username AS full_name';
    const phoneSelect = hasPhone ? 'u.phone' : 'NULL AS phone';
    const emailSelect = hasEmail ? 'u.email' : 'NULL AS email';
    const roleIdSelect = hasRoleId ? 'u.role_id' : 'NULL AS role_id';
    const roleSelect = canJoinRoles
      ? 'r.name AS role'
      : hasRoleText
        ? 'u.role'
        : 'NULL AS role';
    const updatedAtSelect = hasUpdatedAt ? 'u.updated_at' : 'NULL AS updated_at';
    const roleJoin = canJoinRoles ? 'LEFT JOIN roles r ON u.role_id = r.id' : '';
    const searchColumns = [
      'u.username',
      hasFullname ? 'u.fullname' : null,
      hasFullName ? 'u.full_name' : null,
      hasEmail ? 'u.email' : null
    ].filter(Boolean);

    let query = `
      SELECT
        u.id,
        ${nameSelect},
        ${fullNameSelect},
        ${phoneSelect},
        ${emailSelect},
        u.username,
        ${roleIdSelect},
        ${roleSelect},
        u.is_active,
        u.created_at,
        ${updatedAtSelect}
      FROM users u
      ${roleJoin}
      WHERE 1=1
    `;
    const params = [];
    let paramIndex = 1;

    if (search) {
      query += ` AND (${searchColumns.map((column) => `${column} ILIKE $${paramIndex}`).join(' OR ')})`;
      params.push(`%${search}%`);
      paramIndex++;
    }

    if (role_id && hasRoleId) {
      query += ` AND u.role_id = $${paramIndex}`;
      params.push(role_id);
      paramIndex++;
    } else if (role_id && hasRoleText) {
      query += ` AND u.role = $${paramIndex}`;
      params.push(role_id);
      paramIndex++;
    }

    if (status === 'active' || status === 'inactive') {
      query += ` AND u.is_active = $${paramIndex}`;
      params.push(status === 'active');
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
