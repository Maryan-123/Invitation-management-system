const db = require('./backend/src/config/database');
const UserModel = require('./backend/src/models/userModel');

(async () => {
  try {
    const users = await UserModel.findAll({ search: 'a', role_id: '', status: '' });
    console.log(users.length);
    process.exit(0);
  } catch (err) {
    console.error(err);
    process.exit(1);
  }
})();
