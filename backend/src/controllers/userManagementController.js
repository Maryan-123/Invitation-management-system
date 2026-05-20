const UserModel = require('../models/userModel');
const bcrypt = require('bcryptjs');

const RoleModel = require('../models/roleModel');

const UserManagementController = {
  async getRoles(req, res) {
    try {
      const roles = await RoleModel.findAll();
      res.json(roles);
    } catch (error) {
      console.error('Error fetching roles:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  },

  async getAllUsers(req, res) {
    try {
      const { search, role_id } = req.query;
      const users = await UserModel.findAll({ search, role_id });
      res.json(users);
    } catch (error) {
      console.error('Error fetching users:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  },

  async createUser(req, res) {
    try {
      const { fullname, phone, email, username, password, role_id } = req.body;
      
      if (!fullname || !username || !password || !role_id) {
        return res.status(400).json({ error: 'Missing required fields' });
      }

      if (password.length < 4) {
        return res.status(400).json({ error: 'Password must be at least 4 characters long' });
      }

      const existingUser = await UserModel.findByUsername(username);
      if (existingUser) {
        return res.status(400).json({ error: 'Username already exists' });
      }

      const salt = await bcrypt.genSalt(10);
      const hashedPassword = await bcrypt.hash(password, salt);

      const newUser = await UserModel.create({
        fullname, phone, email, username, password: hashedPassword, role_id
      });

      res.status(201).json(newUser);
    } catch (error) {
      console.error('Error creating user:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  },

  async updateUser(req, res) {
    try {
      const { id } = req.params;
      const { fullname, phone, email, username, role_id, is_active } = req.body;
      
      const updatedUser = await UserModel.update(id, {
        fullname, phone, email, username, role_id, is_active
      });

      res.json(updatedUser);
    } catch (error) {
      console.error('Error updating user:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  },

  async changePassword(req, res) {
    try {
      const { id } = req.params;
      const { password } = req.body;

      if (!password || password.length < 4) {
        return res.status(400).json({ error: 'Password must be at least 4 characters long' });
      }

      const salt = await bcrypt.genSalt(10);
      const hashedPassword = await bcrypt.hash(password, salt);

      await UserModel.updatePassword(id, hashedPassword);

      res.json({ message: 'Password updated successfully' });
    } catch (error) {
      console.error('Error changing password:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  },

  async deleteUser(req, res) {
    try {
      const { id } = req.params;
      await UserModel.delete(id);
      res.json({ message: 'User deleted successfully' });
    } catch (error) {
      console.error('Error deleting user:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }
};

module.exports = UserManagementController;
