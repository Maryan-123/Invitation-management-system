import React, { useEffect, useState } from 'react';
import AdminHeader from '../components/AdminHeader';
import AlertModal from '../components/modals/AlertModal';
import { userManagementService, eventModelService } from '../services/api';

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

  // Assignments State
  const [events, setEvents] = useState([]);
  const [selectedEventIds, setSelectedEventIds] = useState([]);
  const [loadingEvents, setLoadingEvents] = useState(false);

  const selectedRole = roles.find(r => String(r.id) === String(form.role_id) || r.name === form.role_id);
  const isAttendanceStaff = selectedRole?.name === 'Attendance Staff';

  useEffect(() => {
    setForm(user ? { 
      ...initialForm, 
      ...user,
      role_id: user.role_id || roles.find(r => r.name === user.role)?.id || ''
    } : initialForm);
    setGeneratedPassword('');
    setSelectedEventIds([]);
  }, [user, roles]);

  useEffect(() => {
    let isMounted = true;
    if (isAttendanceStaff) {
      const loadData = async () => {
        try {
          setLoadingEvents(true);
          const allEvents = await eventModelService.getAll();
          if (!isMounted) return;
          setEvents(allEvents || []);

          if (mode === 'edit' && form.id) {
            const assignedIds = await userManagementService.getUserAssignments(form.id);
            if (!isMounted) return;
            setSelectedEventIds(assignedIds || []);
          }
        } catch (err) {
          console.error('Failed to load assignments:', err);
        } finally {
          if (isMounted) setLoadingEvents(false);
        }
      };
      loadData();
    }
    return () => { isMounted = false; };
  }, [isAttendanceStaff, form.id, mode]);

  const toggleEventSelection = (eventId) => {
    setSelectedEventIds(prev => 
      prev.includes(eventId) 
        ? prev.filter(id => id !== eventId) 
        : [...prev, eventId]
    );
  };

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
          password: form.password,
          event_ids: isAttendanceStaff ? selectedEventIds : undefined
        });
        onSaved?.('User saved successfully.');
      } else {
        await userManagementService.updateUser(form.id, {
          fullname: form.full_name,
          email: form.email,
          phone: form.phone,
          role_id: form.role_id,
          username: form.username,
          is_active: form.is_active,
          event_ids: isAttendanceStaff ? selectedEventIds : undefined
        });
        onSaved?.('User saved successfully.');
        onClose();
      }
    } catch (err) {
      setError(err.message || err.error || 'Could not save user');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center bg-slate-950/60  px-4">
      <div className="w-full max-w-2xl rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-premium overflow-hidden animate-in zoom-in-95 duration-300">
        <div className="flex items-center justify-between px-6 md:px-8 py-5 border-b border-slate-100 dark:border-slate-800">
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white tracking-tight">{mode === 'create' ? 'Add User' : 'Edit User'}</h2>
            <p className="text-sm font-medium text-slate-500 dark:text-slate-400 mt-0.5">Configure user account and role settings.</p>
          </div>
          <button type="button" onClick={onClose} className="w-10 h-10 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-500 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors">X</button>
        </div>
        <form onSubmit={submit} className="p-6 md:p-8 space-y-5">
          {error && <div className="rounded-lg bg-accent-50 border border-accent-100 px-5 py-3 text-sm font-bold text-accent-700">{error}</div>}
          {generatedPassword && (
            <div className="rounded-lg bg-accent-50 border border-accent-100 px-5 py-3 text-sm font-bold text-accent-700">
              Generated password: <span className="font-black">{generatedPassword}</span>
            </div>
          )}

          <div className="grid sm:grid-cols-2 gap-4">
            <label className="block">
              <span className="block text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 mb-2">Username</span>
              <input disabled={mode !== 'create'} required value={form.username || ''} onChange={e => setForm(current => ({ ...current, username: e.target.value }))} className="w-full px-5 py-3.5 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm font-bold outline-none disabled:opacity-60 focus:border-primary-500 transition-colors" />
            </label>
            <label className="block">
              <span className="block text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 mb-2">Full Name</span>
              <input value={form.full_name || ''} onChange={e => setForm(current => ({ ...current, full_name: e.target.value }))} className="w-full px-5 py-3.5 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm font-bold outline-none focus:border-primary-500 transition-colors" />
            </label>
            <label className="block">
              <span className="block text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 mb-2">Email</span>
              <input type="email" value={form.email || ''} onChange={e => setForm(current => ({ ...current, email: e.target.value }))} className="w-full px-5 py-3.5 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm font-bold outline-none focus:border-primary-500 transition-colors" />
            </label>
            <label className="block">
              <span className="block text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 mb-2">Phone</span>
              <input value={form.phone || ''} onChange={e => setForm(current => ({ ...current, phone: e.target.value }))} className="w-full px-5 py-3.5 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm font-bold outline-none focus:border-primary-500 transition-colors" />
            </label>
            <label className="block">
              <span className="block text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 mb-2">Role</span>
              <select required value={form.role_id || ''} onChange={e => setForm(current => ({ ...current, role_id: e.target.value }))} className="w-full px-5 py-3.5 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm font-bold outline-none focus:border-primary-500 transition-colors">
                <option value="">Select role</option>
                {roles.map(role => <option key={role.id} value={role.id}>{role.name}</option>)}
              </select>
            </label>
            {mode === 'create' && (
              <label className="block">
                <span className="block text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 mb-2">Password</span>
                <input required placeholder="Min 4 characters" type="password" value={form.password || ''} onChange={e => setForm(current => ({ ...current, password: e.target.value }))} className="w-full px-5 py-3.5 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm font-bold outline-none focus:border-primary-500 transition-colors" />
              </label>
            )}
          </div>

          {isAttendanceStaff && (
            <div className="border-t border-slate-100 dark:border-slate-800 pt-5 mt-5">
              <span className="block text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 mb-3">Event Assignments</span>
              {loadingEvents ? (
                <div className="text-xs text-slate-400 font-bold animate-pulse">Loading events and assignments...</div>
              ) : events.length === 0 ? (
                <div className="text-xs text-slate-400 font-bold">No events available in the system.</div>
              ) : (
                <div className="grid sm:grid-cols-2 gap-3 max-h-48 overflow-y-auto p-2 bg-slate-50 dark:bg-slate-800/50 rounded-lg border border-slate-100 dark:border-slate-800 custom-scrollbar">
                  {events.map(event => {
                    const isChecked = selectedEventIds.includes(event.id);
                    return (
                      <label key={event.id} className="flex items-start gap-3 p-2.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200/60 dark:border-slate-800 hover:border-primary-500/50 cursor-pointer select-none transition-all duration-300">
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => toggleEventSelection(event.id)}
                          className="w-4 h-4 mt-0.5 rounded text-primary-600 focus:ring-primary-500 border-slate-300"
                        />
                        <div className="flex flex-col">
                          <span className="text-xs font-black text-slate-900 dark:text-white uppercase leading-none">{event.event_name}</span>
                          <span className="text-[10px] text-slate-400 font-bold mt-1">
                            {new Date(event.event_date).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
                          </span>
                        </div>
                      </label>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          <label className="flex items-center gap-3 mt-4">
            <input type="checkbox" checked={Boolean(form.is_active)} onChange={e => setForm(current => ({ ...current, is_active: e.target.checked }))} className="w-5 h-5 rounded text-primary-600 focus:ring-primary-500" />
            <span className="text-sm font-bold text-slate-600 dark:text-slate-300">Active account</span>
          </label>

          <div className="flex justify-end gap-3 pt-4">
            <button type="submit" disabled={saving} className="px-6 py-3 rounded-lg bg-primary-600 hover:bg-primary-700 text-white font-bold text-[12px] uppercase tracking-wider disabled:opacity-50 transition-colors">{saving ? 'Saving...' : 'Save'}</button>
            <button type="button" onClick={onClose} className="px-6 py-3 rounded-lg bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 font-bold text-[12px] uppercase tracking-wider hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors">Cancel</button>
          </div>
        </form>
      </div>
    </div>
  );
};

const AssignEventsModal = ({ user, onClose, onSaved }) => {
  const [events, setEvents] = useState([]);
  const [selectedEventIds, setSelectedEventIds] = useState([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let isMounted = true;
    if (user?.id) {
      const loadData = async () => {
        try {
          setLoading(true);
          const allEvents = await eventModelService.getAll();
          if (!isMounted) return;
          setEvents(allEvents || []);

          const assignedIds = await userManagementService.getUserAssignments(user.id);
          if (!isMounted) return;
          setSelectedEventIds(assignedIds || []);
        } catch (err) {
          console.error('Failed to load assignments:', err);
          setError(err.message || 'Failed to load assignments');
        } finally {
          if (isMounted) setLoading(false);
        }
      };
      loadData();
    }
    return () => { isMounted = false; };
  }, [user]);

  const toggleEventSelection = (eventId) => {
    setSelectedEventIds(prev => 
      prev.includes(eventId) 
        ? prev.filter(id => id !== eventId) 
        : [...prev, eventId]
    );
  };

  const submit = async (event) => {
    event.preventDefault();
    try {
      setSaving(true);
      setError('');
      await userManagementService.updateUser(user.id, {
        fullname: user.fullname || user.full_name || user.username,
        email: user.email,
        phone: user.phone,
        role_id: user.role_id || user.role,
        username: user.username,
        is_active: user.is_active,
        event_ids: selectedEventIds
      });
      onSaved?.('Event assignments updated successfully.');
      onClose();
    } catch (err) {
      setError(err.message || err.error || 'Could not save assignments');
    } finally {
      setSaving(false);
    }
  };

  if (!user) return null;

  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center bg-slate-950/60 px-4">
      <div className="w-full max-w-2xl rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-premium overflow-hidden animate-in zoom-in-95 duration-300">
        <div className="flex items-center justify-between px-6 md:px-8 py-5 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center space-x-3">
            <div className="w-1.5 h-8 bg-primary-600 rounded-full"></div>
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white tracking-tight">Assign Events</h2>
              <p className="text-sm font-medium text-slate-500 dark:text-slate-400 mt-0.5">
                Assign ceremonies to <span className="font-bold text-primary-600 dark:text-primary-450 uppercase">{user.fullname || user.full_name || user.username}</span>
              </p>
            </div>
          </div>
          <button type="button" onClick={onClose} className="w-10 h-10 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-500 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors">X</button>
        </div>
        <form onSubmit={submit} className="p-6 md:p-8 space-y-5">
          {error && <div className="rounded-lg bg-accent-50 border border-accent-100 px-5 py-3 text-sm font-bold text-accent-700">{error}</div>}
          
          <div className="pt-2">
            <span className="block text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 mb-3">Event Assignments</span>
            {loading ? (
              <div className="py-10 flex flex-col items-center justify-center space-y-3">
                <div className="w-8 h-8 border-4 border-primary-600 border-t-transparent rounded-full animate-spin"></div>
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest animate-pulse">Loading events & assignments...</span>
              </div>
            ) : events.length === 0 ? (
              <div className="text-xs text-slate-400 font-bold p-4 bg-slate-50 dark:bg-slate-800/30 rounded-lg text-center border border-slate-150 dark:border-slate-800">
                No events available in the system.
              </div>
            ) : (
              <div className="grid sm:grid-cols-2 gap-3 max-h-64 overflow-y-auto p-2 bg-slate-50 dark:bg-slate-800/50 rounded-lg border border-slate-100 dark:border-slate-800 custom-scrollbar">
                {events.map(event => {
                  const isChecked = selectedEventIds.includes(event.id);
                  return (
                    <label key={event.id} className="flex items-start gap-3 p-3 rounded-lg bg-white dark:bg-slate-900 border border-slate-200/60 dark:border-slate-800 hover:border-primary-500/50 cursor-pointer select-none transition-all duration-300">
                      <input
                        type="checkbox"
                        checked={isChecked}
                        onChange={() => toggleEventSelection(event.id)}
                        className="w-4 h-4 mt-0.5 rounded text-primary-600 focus:ring-primary-500 border-slate-300"
                      />
                      <div className="flex flex-col">
                        <span className="text-xs font-black text-slate-900 dark:text-white uppercase leading-none">{event.event_name}</span>
                        <span className="text-[10px] text-slate-400 font-bold mt-1.5">
                          {new Date(event.event_date).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
                        </span>
                      </div>
                    </label>
                  );
                })}
              </div>
            )}
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-slate-100 dark:border-slate-800">
            <button type="submit" disabled={saving || loading} className="px-6 py-3 rounded-lg bg-primary-600 hover:bg-primary-700 text-white font-bold text-[12px] uppercase tracking-wider disabled:opacity-50 transition-colors">
              {saving ? 'Saving...' : 'Save Assignments'}
            </button>
            <button type="button" onClick={onClose} className="px-6 py-3 rounded-lg bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 font-bold text-[12px] uppercase tracking-wider hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors">
              Cancel
            </button>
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
  const [assignModalUser, setAssignModalUser] = useState(null);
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
    setAssignModalUser(null);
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
          saveDone('Record deleted successfully.');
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
      <AdminHeader 
        title="Users" 
        subtitle="Manage user accounts and permission roles." 
        setIsOpen={setIsSidebarOpen} 
        user={user}
      >
        <button 
          onClick={() => setModal({ mode: 'create', user: null })} 
          className="px-6 py-3.5 rounded-lg bg-primary-600 text-white font-bold text-[12px] uppercase tracking-wider hover:bg-primary-700 transition-colors shadow-sm flex items-center gap-2"
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M12 4v16m8-8H4" />
          </svg>
          <span>Add User</span>
        </button>
      </AdminHeader>

      <AlertModal {...alertConfig} onClose={closeAlert} />

      <section className="bg-white dark:bg-slate-900 rounded-xl border border-slate-100 dark:border-slate-800 shadow-premium overflow-hidden transition-all mt-6">
        <div className="p-6 md:p-8 border-b border-slate-100 dark:border-slate-800 flex flex-col xl:flex-row gap-4 xl:items-end xl:justify-between">
          <div className="grid sm:grid-cols-3 gap-4 flex-1">
            <label>
              <span className="block text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 mb-2">Search</span>
              <input value={filters.search} onChange={e => setFilters(current => ({ ...current, search: e.target.value }))} placeholder="Name, username, email" className="w-full px-5 py-3.5 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm font-bold outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 transition-all" />
            </label>
            <label>
              <span className="block text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 mb-2">Role</span>
              <select value={filters.role_id} onChange={e => setFilters(current => ({ ...current, role_id: e.target.value }))} className="w-full px-5 py-3.5 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm font-bold outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 transition-all">
                <option value="">All roles</option>
                {roles.map(role => <option key={role.id} value={role.id}>{role.name}</option>)}
              </select>
            </label>
            <label>
              <span className="block text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 mb-2">Status</span>
              <select value={filters.status} onChange={e => setFilters(current => ({ ...current, status: e.target.value }))} className="w-full px-5 py-3.5 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm font-bold outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 transition-all">
                <option value="">All statuses</option>
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>
            </label>
          </div>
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
                <tr>
                  <td colSpan="5" className="py-20 text-center text-sm text-slate-400">
                    <p className="font-semibold text-base mb-1">No users found.</p>
                    <p className="text-xs opacity-80">Click "Add User" to create the first user account.</p>
                  </td>
                </tr>
              ) : users.map(item => (
                <tr key={item.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/20 transition-colors">
                  <td className="px-6 py-5">
                    <div className="text-sm font-black text-slate-900 dark:text-white">{item.fullname || item.full_name || 'No Name'}</div>
                    <div className="text-[11px] font-bold text-slate-400 mt-1">{item.email || 'No email'} &bull; {item.phone || 'No phone'}</div>
                  </td>
                  <td className="px-6 py-5 text-sm font-bold text-slate-500 dark:text-slate-400">{item.username}</td>
                  <td className="px-6 py-5">
                    <span className="inline-flex items-center px-2.5 py-1 rounded-lg bg-primary-50 dark:bg-primary-500/10 text-primary-600 dark:text-primary-400 text-[10px] font-black uppercase tracking-widest">
                      {item.role || 'No Role'}
                    </span>
                  </td>
                  <td className="px-6 py-5">
                    <span className={`inline-flex items-center px-2.5 py-1 rounded-lg text-[10px] font-black uppercase tracking-widest ${item.is_active ? 'bg-accent-50 text-accent-600 dark:bg-accent-500/10 dark:text-accent-400' : 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400'}`}>
                      {item.is_active ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td className="px-6 py-5">
                    <div className="flex flex-wrap gap-2">
                      {item.role === 'Attendance Staff' && (
                        <button onClick={() => setAssignModalUser(item)} className="px-3 py-2 rounded-xl bg-primary-50 hover:bg-primary-100 dark:bg-primary-500/10 dark:hover:bg-primary-500/20 text-primary-600 dark:text-primary-400 text-[10px] font-black uppercase tracking-widest transition-colors">Events</button>
                      )}
                      <button onClick={() => setModal({ mode: 'edit', user: item })} className="px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-[10px] font-black uppercase tracking-widest transition-colors">Edit</button>
                      <button onClick={() => handleChangePassword(item)} className="px-3 py-2 rounded-xl bg-accent-50 hover:bg-accent-100 dark:bg-accent-500/10 dark:hover:bg-accent-500/20 text-accent-600 dark:text-accent-400 text-[10px] font-black uppercase tracking-widest transition-colors">Password</button>
                      <button onClick={() => confirmDelete(item)} className="px-3 py-2 rounded-xl bg-accent-50 hover:bg-accent-100 dark:bg-accent-500/10 dark:hover:bg-accent-500/20 text-accent-600 dark:text-accent-400 text-[10px] font-black uppercase tracking-widest transition-colors">Delete</button>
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

      {assignModalUser && (
        <AssignEventsModal
          user={assignModalUser}
          onClose={() => setAssignModalUser(null)}
          onSaved={saveDone}
        />
      )}
    </div>
  );
};

export default UserManagement;
