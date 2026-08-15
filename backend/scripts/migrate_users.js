const db = require('../src/config/database');

async function migrate() {
  const client = await db.pool.connect();
  try {
    await client.query('BEGIN');

    console.log('Creating roles table...');
    await client.query(`
      CREATE TABLE IF NOT EXISTS roles (
        id SERIAL PRIMARY KEY,
        name VARCHAR(50) UNIQUE NOT NULL,
        description TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);

    console.log('Inserting default roles...');
    await client.query(`
      INSERT INTO roles (name, description) VALUES
      ('Admin', 'Administrator with full access'),
      ('Staff/User', 'Standard staff or user'),
      ('Attendance Staff', 'Staff for attendance'),
      ('Finance Staff', 'Finance issues and clearance management'),
      ('Exam Staff', 'Exam issues and clearance management'),
      ('Event Staff', 'Event management staff'),
      ('Graduate', 'Graduate user'),
      ('Guest', 'Guest user'),
      ('Special Guest', 'Special VIP Guest')
      ON CONFLICT (name) DO NOTHING;
    `);

    console.log('Altering users table: Adding new columns...');
    await client.query(`
      ALTER TABLE users
      ADD COLUMN IF NOT EXISTS fullname VARCHAR(255),
      ADD COLUMN IF NOT EXISTS phone VARCHAR(50),
      ADD COLUMN IF NOT EXISTS email VARCHAR(255),
      ADD COLUMN IF NOT EXISTS role_id INT REFERENCES roles(id),
      ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP;
    `);

    // Handle fullname default for existing users
    await client.query(`
      UPDATE users SET fullname = username WHERE fullname IS NULL;
    `);
    
    // Set fullname to NOT NULL if needed (optional but good practice based on reqs)
    await client.query(`
      ALTER TABLE users ALTER COLUMN fullname SET NOT NULL;
    `);

    console.log('Migrating existing roles to role_id...');
    // Only migrate if 'role' column still exists
    const checkRoleColumn = await client.query(`
      SELECT column_name 
      FROM information_schema.columns 
      WHERE table_name='users' AND column_name='role';
    `);
    
    if (checkRoleColumn.rows.length > 0) {
      await client.query(`
        UPDATE users u
        SET role_id = r.id
        FROM roles r
        WHERE u.role = r.name;
      `);
      
      // For any user without a matching role_id, assign 'Staff/User' or 'Admin'
      const defaultRoleRes = await client.query(`SELECT id FROM roles WHERE name = 'Staff/User'`);
      const defaultRoleId = defaultRoleRes.rows[0].id;
      
      await client.query(`
        UPDATE users SET role_id = $1 WHERE role_id IS NULL;
      `, [defaultRoleId]);

      // Now drop the old role column
      console.log('Dropping old role column...');
      await client.query(`
        ALTER TABLE users DROP COLUMN role;
      `);
    }

    console.log('Renaming password_hash to password...');
    const checkPasswordHashColumn = await client.query(`
      SELECT column_name 
      FROM information_schema.columns 
      WHERE table_name='users' AND column_name='password_hash';
    `);
    
    if (checkPasswordHashColumn.rows.length > 0) {
      await client.query(`
        ALTER TABLE users RENAME COLUMN password_hash TO password;
      `);
    }

    await client.query('COMMIT');
    console.log('Migration successful!');
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Migration failed:', error);
  } finally {
    client.release();
    process.exit();
  }
}

migrate();
