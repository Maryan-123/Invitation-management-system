import React, { useEffect, useState } from 'react';
import AdminHeader from '../components/AdminHeader';
import AlertModal from '../components/modals/AlertModal';
import { userManagementService } from '../services/api';

const formatDate = (value) => value ? new Date(value).toLocaleDateString() : 'Not available';

const initialForm = {
  id: '',
  username: '',
  full_name: '',
  email: '',
  phone: '',
  role_id: '',
  is_active: true,
  password: ''
};

const UserModal = ({ mode, roles, user, onClose, onSaved }) => {
  const [form, setForm] = useState(user ? { 
    ...initialForm, 
    ...user, 
    role_id: user.role_id || roles.find(r => r.name === user.role)?.id || '' 
  } : initialForm);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [generatedPassword, setGeneratedPassword] = useState('');

  useEffect(() => {
    setForm(user ? { 
      ...initialForm, 
      ...user,
      role_id: user.role_id || roles.find(r => r.name === user.role)?.id || ''
    } : initialForm);
    setGeneratedPassword('');
  }, [user, roles]);

  const submit = async (event) => {
    event.preventDefault();
    try {
      setSaving(true);
      setError('');
      if (mode === 'create') {
        const result = await userManagementService.createUser({
          fullname: form.full_name,
          email: form.email,
          phone: form.phone,
          role_id: form.role_id,
          username: form.username,
          password: form.password
        });
        // We're handling auto-generate logic via the component or backend
        // Assume user provided password directly for now
        onSaved?.('User created successfully.');
      } else {
        await userManagementService.updateUser(form.id, {
          fullname: form.full_name,
          email: form.email,
          phone: form.phone,
          role_id: form.role_id,
          username: form.username,
          is_active: form.is_active
        });
        onSaved?.('User updated successfully.');
        onClose();
      }
    } catch (err) {
      setError(err.message || err.error || 'Could not save user');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center bg-slate-950/60 backdrop-blur-sm px-4">
      <div className="w-full max-w-2xl rounded-[2rem] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden animate-in zoom-in-95 duration-300">
        <div className="flex items-center justify-between px-6 md:px-8 py-5 border-b border-slate-100 dark:border-slate-800">
          <div>
            <h2 className="text-lg font-black uppercase tracking-tight">{mode === 'create' ? 'Create User' : 'Edit User'}</h2>
            <p className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">Database-backed role and access management</p>
          </div>
          <button type="button" onClick={onClose} className="w-10 h-10 rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-500 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors">X</button>
        </div>
        <form onSubmit={submit} className="p-6 md:p-8 space-y-5">
          {error && <div className="rounded-2xl bg-rose-50 border border-rose-100 px-5 py-3 text-sm font-bold text-rose-700">{error}</div>}
          {generatedPassword && (
            <div className="rounded-2xl bg-emerald-50 border border-emerald-100 px-5 py-3 text-sm font-bold text-emerald-700">
              Generated password: <span className="font-black">{generatedPassword}</span>
            </div>
          )}

          <div className="grid sm:grid-cols-2 gap-4">
            <label className="block">
              <span className="block text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 mb-2">Username</span>
              <input disabled={mode !== 'create'} required value={form.username || ''} onChange={e => setForm(current => ({ ...current, username: e.target.value }))} className="w-full px-5 py-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm font-bold outline-none disabled:opacity-60 focus:border-primary-500 transition-colors" />
            </label>
            <label className="block">
              <span className="block text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 mb-2">Full Name</span>
              <input value={form.full_name || ''} onChange={e => setForm(current => ({ ...current, full_name: e.target.value }))} className="w-full px-5 py-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm font-bold outline-none focus:border-primary-500 transition-colors" />
            </label>
            <label className="block">
              <span className="block text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 mb-2">Email</span>
              <input type="email" value={form.email || ''} onChange={e => setForm(current => ({ ...current, email: e.target.value }))} className="w-full px-5 py-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm font-bold outline-none focus:border-primary-500 transition-colors" />
            </label>
            <label className="block">
              <span className="block text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 mb-2">Phone</span>
              <input value={form.phone || ''} onChange={e => setForm(current => ({ ...current, phone: e.target.value }))} className="w-full px-5 py-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm font-bold outline-none focus:border-primary-500 transition-colors" />
            </label>
            <label className="block">
              <span className="block text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 mb-2">Role</span>
              <select required value={form.role_id || ''} onChange={e => setForm(current => ({ ...current, role_id: e.target.value }))} className="w-full px-5 py-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm font-bold outline-none focus:border-primary-500 transition-colors">
                <option value="">Select role</option>
                {roles.map(role => <option key={role.id} value={role.id}>{role.name}</option>)}
              </select>
            </label>
            {mode === 'create' && (
              <label className="block">
                <span className="block text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 mb-2">Password</span>
                <input required placeholder="Min 4 characters" type="password" value={form.password || ''} onChange={e => setForm(current => ({ ...current, password: e.target.value }))} className="w-full px-5 py-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm font-bold outline-none focus:border-primary-500 transition-colors" />
              </label>
            )}
          </div>

          <label className="flex items-center gap-3 mt-4">
            <input type="checkbox" checked={Boolean(form.is_active)} onChange={e => setForm(current => ({ ...current, is_active: e.target.checked }))} className="w-5 h-5 rounded text-primary-600 focus:ring-primary-500" />
            <span className="text-sm font-bold text-slate-600 dark:text-slate-300">Active account</span>
          </label>

          <div className="flex justify-end gap-3 pt-4">
            <button type="button" onClick={onClose} className="px-5 py-3 rounded-2xl bg-slate-100 dark:bg-slate-800 text-[11px] font-black uppercase tracking-widest hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors">Close</button>
            <button type="submit" disabled={saving} className="px-5 py-3 rounded-2xl bg-primary-600 hover:bg-primary-700 transition-colors text-white text-[11px] font-black uppercase tracking-widest disabled:opacity-50">{saving ? 'Saving...' : 'Save User'}</button>
          </div>
        </form>
      </div>
    </div>
  );
};

const UserManagement = ({ user, setIsSidebarOpen }) => {
  const [users, setUsers] = useState([]);
  const [roles, setRoles] = useState([]);
  const [filters, setFilters] = useState({ search: '', role_id: '', status: '' });
  const [modal, setModal] = useState(null);
  const [loading, setLoading] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  // Alert Modal State
  const [alertConfig, setAlertConfig] = useState({
    isOpen: false,
    type: 'Success',
    title: '',
    message: '',
    onConfirm: null,
    confirmText: 'OK',
    cancelText: 'Cancel'
  });

  const closeAlert = () => setAlertConfig(prev => ({ ...prev, isOpen: false }));
  
  const showAlert = (config) => {
    setAlertConfig({
      ...config,
      isOpen: true,
      onConfirm: config.onConfirm || closeAlert,
      confirmText: config.confirmText || 'OK',
      cancelText: config.cancelText || 'Cancel'
    });
  };

  useEffect(() => {
    let isMounted = true;
    const loadRoles = async () => {
      try {
        const data = await userManagementService.getRoles();
        if (isMounted) setRoles(data || []);
      } catch (err) {
        if (isMounted) showAlert({ type: 'Error', title: 'Error Loading Roles', message: err.message || 'Could not load roles' });
      }
    };
    loadRoles();
    return () => { isMounted = false; };
  }, []);

  useEffect(() => {
    let isMounted = true;
    const loadUsers = async () => {
      try {
        setLoading(true);
        const data = await userManagementService.getUsers(filters);
        if (isMounted) setUsers(data || []);
      } catch (err) {
        if (isMounted) showAlert({ type: 'Error', title: 'Error Loading Users', message: err.message || 'Could not load users' });
      } finally {
        if (isMounted) setLoading(false);
      }
    };
    const timeout = setTimeout(loadUsers, 250);
    return () => {
      isMounted = false;
      clearTimeout(timeout);
    };
  }, [filters, refreshKey]);

  const saveDone = (message) => {
    setModal(null);
    showAlert({ type: 'Success', title: 'Success', message });
    setRefreshKey(current => current + 1);
  };

  const confirmDelete = (targetUser) => {
    showAlert({
      type: 'Confirmation',
      title: 'Delete User?',
      message: `Are you sure you want to delete ${targetUser.username}? This action cannot be undone.`,
      confirmText: 'Yes, Delete',
      onConfirm: async () => {
        closeAlert();
        try {
          await userManagementService.deleteUser(targetUser.id);
          saveDone('User deleted successfully.');
        } catch (err) {
          showAlert({ type: 'Error', title: 'Delete Failed', message: err.message || 'Could not delete user' });
        }
      }
    });
  };

  const handleChangePassword = (targetUser) => {
    const newPassword = prompt(`Enter new password for ${targetUser.username} (min 4 chars):`);
    if (!newPassword) return;
    if (newPassword.length < 4) {
      showAlert({ type: 'Warning', title: 'Invalid Password', message: 'Password must be at least 4 characters long.' });
      return;
    }

    userManagementService.resetPassword(targetUser.id, newPassword).then(() => {
      showAlert({ type: 'Success', title: 'Password Changed', message: `Password for ${targetUser.username} was changed successfully.` });
    }).catch(err => {
      showAlert({ type: 'Error', title: 'Update Failed', message: err.message || 'Could not change password' });
    });
  };

  return (
    <div className="p-6 md:p-10 min-h-screen bg-slate-50 dark:bg-slate-950 transition-colors">
      <AdminHeader title="User Management" subtitle="Role-based system users and access control" setIsOpen={setIsSidebarOpen} user={user} />

      <AlertModal {...alertConfig} onClose={closeAlert} />

      <section className="bg-white dark:bg-slate-900 rounded-[2rem] border border-slate-100 dark:border-slate-800 shadow-premium overflow-hidden transition-all mt-6">
        <div className="p-6 md:p-8 border-b border-slate-100 dark:border-slate-800 flex flex-col xl:flex-row gap-4 xl:items-end xl:justify-between">
          <div className="grid sm:grid-cols-3 gap-4 flex-1">
            <label>
              <span className="block text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 mb-2">Search</span>
              <input value={filters.search} onChange={e => setFilters(current => ({ ...current, search: e.target.value }))} placeholder="Name, username, email" className="w-full px-5 py-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm font-bold outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 transition-all" />
            </label>
            <label>
              <span className="block text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 mb-2">Role</span>
              <select value={filters.role_id} onChange={e => setFilters(current => ({ ...current, role_id: e.target.value }))} className="w-full px-5 py-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm font-bold outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 transition-all">
                <option value="">All roles</option>
                {roles.map(role => <option key={role.id} value={role.id}>{role.name}</option>)}
              </select>
            </label>
            <label>
              <span className="block text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 mb-2">Status</span>
              <select value={filters.status} onChange={e => setFilters(current => ({ ...current, status: e.target.value }))} className="w-full px-5 py-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm font-bold outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 transition-all">
                <option value="">All statuses</option>
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>
            </label>
          </div>
          <button onClick={() => setModal({ mode: 'create', user: null })} className="px-5 py-3.5 rounded-2xl bg-primary-600 hover:bg-primary-700 transition-colors text-white text-[11px] font-black uppercase tracking-widest shadow-lg shadow-primary-500/20">Create User</button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead className="bg-slate-50 dark:bg-slate-800/40">
              <tr>
                {['Full Name', 'Username', 'Role', 'Status', 'Actions'].map(header => (
                  <th key={header} className="px-6 py-5 text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">{header}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {loading ? (
                <tr><td colSpan="5" className="py-20 text-center text-sm font-black text-slate-400 uppercase tracking-widest animate-pulse">Loading users...</td></tr>
              ) : users.length === 0 ? (
                <tr><td colSpan="5" className="py-20 text-center text-sm font-bold text-slate-400">No users match this query.</td></tr>
              ) : users.map(item => (
                <tr key={item.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/20 transition-colors">
                  <td className="px-6 py-5">
                    <div className="text-sm font-black text-slate-900 dark:text-white">{item.fullname || item.full_name || 'No Name'}</div>
                    <div className="text-[11px] font-bold text-slate-400 mt-1">{item.email || 'No email'} &bull; {item.phone || 'No phone'}</div>
                  </td>
                  <td className="px-6 py-5 text-sm font-bold text-slate-500 dark:text-slate-400">{item.username}</td>
                  <td className="px-6 py-5">
                    <span className="inline-flex items-center px-2.5 py-1 rounded-lg bg-indigo-50 dark:bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 text-[10px] font-black uppercase tracking-widest">
                      {item.role || 'No Role'}
                    </span>
                  </td>
                  <td className="px-6 py-5">
                    <span className={`inline-flex items-center px-2.5 py-1 rounded-lg text-[10px] font-black uppercase tracking-widest ${item.is_active ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-400' : 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400'}`}>
                      {item.is_active ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td className="px-6 py-5">
                    <div className="flex flex-wrap gap-2">
                      <button onClick={() => setModal({ mode: 'edit', user: item })} className="px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-[10px] font-black uppercase tracking-widest transition-colors">Edit</button>
                      <button onClick={() => handleChangePassword(item)} className="px-3 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 dark:bg-amber-500/10 dark:hover:bg-amber-500/20 text-amber-600 dark:text-amber-400 text-[10px] font-black uppercase tracking-widest transition-colors">Password</button>
                      <button onClick={() => confirmDelete(item)} className="px-3 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 dark:bg-rose-500/10 dark:hover:bg-rose-500/20 text-rose-600 dark:text-rose-400 text-[10px] font-black uppercase tracking-widest transition-colors">Delete</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {modal && (
        <UserModal
          mode={modal.mode}
          roles={roles}
          user={modal.user}
          onClose={() => setModal(null)}
          onSaved={saveDone}
        />
      )}
    </div>
  );
};

export default UserManagement;
