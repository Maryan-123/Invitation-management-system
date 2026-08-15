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
    const hasGeneratedPassword = columns.has('generated_password');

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
    const generatedPasswordSelect = hasGeneratedPassword ? 'u.generated_password' : 'NULL AS generated_password';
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
        ${updatedAtSelect},
        ${generatedPasswordSelect}
      FROM users u
      ${roleJoin}
      WHERE LOWER(TRIM(u.username)) = LOWER(TRIM($1))
      ORDER BY u.created_at DESC NULLS LAST
      LIMIT 1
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

    /*
    if (role_id) {
      if (canJoinRoles) {
        query += ` AND u.role_id = $${paramIndex}`;
        params.push(role_id);
        paramIndex++;
      } else if (hasRoleText) {
        query += ` AND u.role ILIKE $${paramIndex}`;
        params.push(role_id);
        paramIndex++;
      } else if (hasRoleId) {
        // Fallback if no roles table but has role_id column
        // If role_id passed is a string like 'Admin', it might crash if role_id is int
        query += ` AND u.role_id = $${paramIndex}`;
        params.push(role_id);
        paramIndex++;
      }
    }
    */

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
    const columns = await getUsersColumns();
    const hasPasswordHash = columns.has('password_hash');
    const hasPassword = columns.has('password');
    const hasRoleText = columns.has('role');
    const hasRoleId = columns.has('role_id');
    const hasFullname = columns.has('fullname');
    const hasFullName = columns.has('full_name');
    const hasPhone = columns.has('phone');
    const hasEmail = columns.has('email');

    const insertColumns = [];
    const values = [];
    const placeholders = [];

    const addColumn = (column, value) => {
      insertColumns.push(column);
      values.push(value);
      placeholders.push(`$${values.length}`);
    };

    if (hasFullname) addColumn('fullname', fullname || username);
    if (hasFullName) addColumn('full_name', fullname || username);
    if (hasPhone) addColumn('phone', phone || null);
    if (hasEmail) addColumn('email', email || null);
    addColumn('username', username);
    if (hasPasswordHash) addColumn('password_hash', password);
    else if (hasPassword) addColumn('password', password);
    if (hasRoleText) {
      const role = await this.resolveRoleValue(role_id);
      addColumn('role', role);
    } else if (hasRoleId) {
      addColumn('role_id', role_id);
    }

    const query = `
      INSERT INTO users (${insertColumns.join(', ')})
      VALUES (${placeholders.join(', ')})
      RETURNING id, ${hasFullname ? 'fullname' : hasFullName ? 'full_name AS fullname' : 'username AS fullname'}, username, ${hasRoleId ? 'role_id' : 'NULL AS role_id'}, ${hasRoleText ? 'role' : 'NULL AS role'}
    `;
    const result = await db.query(query, values);
    return result.rows[0];
  },

  async update(id, userData) {
    const { fullname, phone, email, username, role_id, is_active } = userData;
    const columns = await getUsersColumns();
    const hasRoleText = columns.has('role');
    const hasRoleId = columns.has('role_id');
    const hasFullname = columns.has('fullname');
    const hasFullName = columns.has('full_name');
    const hasPhone = columns.has('phone');
    const hasEmail = columns.has('email');
    const hasUpdatedAt = columns.has('updated_at');

    const setClauses = [];
    const values = [];

    const addSet = (column, value) => {
      values.push(value);
      setClauses.push(`${column} = $${values.length}`);
    };

    if (hasFullname) addSet('fullname', fullname || username);
    if (hasFullName) addSet('full_name', fullname || username);
    if (hasPhone) addSet('phone', phone || null);
    if (hasEmail) addSet('email', email || null);
    addSet('username', username);
    if (hasRoleText) {
      const role = await this.resolveRoleValue(role_id);
      addSet('role', role);
    } else if (hasRoleId) {
      addSet('role_id', role_id);
    }
    if (typeof is_active === 'boolean') addSet('is_active', is_active);
    if (hasUpdatedAt) setClauses.push('updated_at = CURRENT_TIMESTAMP');
    values.push(id);

    const query = `
      UPDATE users 
      SET ${setClauses.join(', ')}
      WHERE id = $${values.length}
      RETURNING id, ${hasFullname ? 'fullname' : hasFullName ? 'full_name AS fullname' : 'username AS fullname'}, username, ${hasRoleId ? 'role_id' : 'NULL AS role_id'}, ${hasRoleText ? 'role' : 'NULL AS role'}, is_active
    `;
    const result = await db.query(query, values);
    return result.rows[0];
  },

  async updatePassword(id, hashedPassword) {
    const columns = await getUsersColumns();
    const passwordColumn = columns.has('password_hash') ? 'password_hash' : 'password';
    const updatedAtSet = columns.has('updated_at') ? ', updated_at = CURRENT_TIMESTAMP' : '';
    const query = `
      UPDATE users 
      SET ${passwordColumn} = $1${updatedAtSet}
      WHERE id = $2
    `;
    await db.query(query, [hashedPassword, id]);
  },

  async resolveRoleValue(roleIdOrName) {
    if (!roleIdOrName) return roleIdOrName;
    if (!await hasTable('roles')) return roleIdOrName;

    const result = await db.query('SELECT name FROM roles WHERE id::text = $1 OR name = $1 LIMIT 1', [String(roleIdOrName)]);
    return result.rows[0]?.name || roleIdOrName;
  },

  async getAssignments(userId) {
    const query = `
      SELECT event_id
      FROM event_staff_assignments
      WHERE user_id = $1 AND is_active = TRUE
    `;
    const result = await db.query(query, [userId]);
    return result.rows.map(row => row.event_id);
  },

  async syncAssignments(userId, eventIds = []) {
    // 1. Deactivate assignments not in eventIds
    if (eventIds.length === 0) {
      const query = `
        UPDATE event_staff_assignments
        SET is_active = FALSE, updated_at = CURRENT_TIMESTAMP
        WHERE user_id = $1 AND is_active = TRUE
      `;
      await db.query(query, [userId]);
    } else {
      const deactivateQuery = `
        UPDATE event_staff_assignments
        SET is_active = FALSE, updated_at = CURRENT_TIMESTAMP
        WHERE user_id = $1 AND event_id NOT IN (${eventIds.map((_, i) => `$${i + 2}`).join(', ')}) AND is_active = TRUE
      `;
      await db.query(deactivateQuery, [userId, ...eventIds]);

      // 2. Insert or reactivate assignments in eventIds
      for (const eventId of eventIds) {
        const checkQuery = `
          SELECT id, is_active FROM event_staff_assignments
          WHERE user_id = $1 AND event_id = $2
        `;
        const checkResult = await db.query(checkQuery, [userId, eventId]);
        if (checkResult.rowCount > 0) {
          if (!checkResult.rows[0].is_active) {
            const reactivateQuery = `
              UPDATE event_staff_assignments
              SET is_active = TRUE, updated_at = CURRENT_TIMESTAMP
              WHERE user_id = $1 AND event_id = $2
            `;
            await db.query(reactivateQuery, [userId, eventId]);
          }
        } else {
          const insertQuery = `
            INSERT INTO event_staff_assignments (user_id, event_id, is_active)
            VALUES ($1, $2, TRUE)
          `;
          await db.query(insertQuery, [userId, eventId]);
        }
      }
    }
  },

  async delete(id) {
    const query = `DELETE FROM users WHERE id = $1`;
    await db.query(query, [id]);
  }
};

module.exports = UserModel;
