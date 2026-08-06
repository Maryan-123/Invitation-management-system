const db = require('./backend/src/config/database');
const fs = require('fs');

(async () => {
  try {
    const result = await db.query("SELECT column_name, data_type FROM information_schema.columns WHERE table_name = 'users'");
    fs.writeFileSync('./test_out.txt', JSON.stringify(result.rows, null, 2));
    process.exit(0);
  } catch (err) {
    fs.writeFileSync('./test_out.txt', err.toString());
    process.exit(1);
  }
})();
