import React, { useState, useEffect } from 'react';
import { eventModelService } from '../services/api';
import ConfirmModal from './ConfirmModal';
import AlertModal from './AlertModal';

const AssignedStaffModal = ({ isOpen, onClose, event }) => {
  const [activeTab, setActiveTab] = useState('list'); // 'list' | 'assign'
  const [assignedStaff, setAssignedStaff] = useState([]);
  const [allAttendanceStaff, setAllAttendanceStaff] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedStaffIds, setSelectedStaffIds] = useState([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  // Modal feedback config
  const [confirmConfig, setConfirmConfig] = useState({ isOpen: false, title: '', message: '', onConfirm: null });
  const [alertConfig, setAlertConfig] = useState({ isOpen: false, type: 'success', message: '' });

  const loadStaffData = async () => {
    if (!event?.id) return;
    try {
      setLoading(true);
      const data = await eventModelService.getStaffAssignments(event.id, searchQuery);
      setAssignedStaff(data.assignedStaff || []);
      setAllAttendanceStaff(data.allAttendanceStaff || []);
    } catch (err) {
      console.error('Failed to load event staff:', err);
      showAlert('error', err.message || 'Could not load staff data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen && event?.id) {
      loadStaffData();
      setActiveTab('list');
      setSearchQuery('');
      setSelectedStaffIds([]);
    }
  }, [isOpen, event, searchQuery]);

  if (!isOpen || !event) return null;

  const showAlert = (type, message) => {
    setAlertConfig({ isOpen: true, type, message });
  };

  const handleUnassign = (staff) => {
    setConfirmConfig({
      isOpen: true,
      title: 'Remove Staff Assignment',
      message: `Are you sure you want to remove ${staff.fullname || staff.username} from this event? They will immediately lose access to scan attendance.`,
      onConfirm: async () => {
        setConfirmConfig(prev => ({ ...prev, isOpen: false }));
        try {
          setLoading(true);
          await eventModelService.removeStaffAssignment(event.id, staff.id);
          showAlert('success', 'Staff assignment removed successfully.');
          loadStaffData();
        } catch (err) {
          showAlert('error', err.message || 'Failed to remove staff assignment');
        } finally {
          setLoading(false);
        }
      }
    });
  };

  const handleToggleSelect = (staffId) => {
    setSelectedStaffIds(prev => 
      prev.includes(staffId)
        ? prev.filter(id => id !== staffId)
        : [...prev, staffId]
    );
  };

  const handleAssignSelected = async () => {
    if (selectedStaffIds.length === 0) return;
    try {
      setSaving(true);
      await eventModelService.assignStaff(event.id, selectedStaffIds);
      showAlert('success', 'Staff assigned to event successfully.');
      setSelectedStaffIds([]);
      setActiveTab('list');
      loadStaffData();
    } catch (err) {
      showAlert('error', err.message || 'Failed to assign staff');
    } finally {
      setSaving(false);
    }
  };

  // Filter out staff members who are already assigned
  const availableStaff = allAttendanceStaff.filter(
    staff => !assignedStaff.some(assigned => assigned.id === staff.id)
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 lg:p-10 bg-slate-900/40 backdrop-blur-sm transition-all duration-300">
      <div className="bg-white dark:bg-slate-900 rounded-xl shadow-premium border border-slate-100 dark:border-slate-800 flex flex-col overflow-hidden animate-in zoom-in-95 duration-300 w-full max-w-4xl max-h-[85vh]">
        
        {/* Modal Header */}
        <div className="px-8 py-6 border-b border-slate-100 dark:border-slate-800 flex justify-between items-center bg-white dark:bg-slate-900">
          <div className="flex items-center space-x-4">
             <div className="w-1.5 h-10 bg-primary-600 rounded-full"></div>
             <div>
                <h2 className="text-xl font-bold text-slate-900 dark:text-white tracking-tight leading-none mb-1.5">
                  Event Attendance Staff
                </h2>
                <p className="text-[0.65rem] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-[0.2em]">
                  Event: {event.event_name}
                </p>
             </div>
          </div>
          <button 
            onClick={onClose}
            className="w-10 h-10 flex items-center justify-center rounded-xl bg-slate-50 dark:bg-slate-800 text-slate-400 hover:text-accent-600 hover:bg-accent-50 dark:hover:bg-accent-900/20 transition-all border border-transparent hover:border-accent-100"
          >
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Tab Navigation & Search */}
        <div className="px-8 py-4 bg-white dark:bg-slate-900 border-b border-slate-100 dark:border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex space-x-6">
            <button
              onClick={() => setActiveTab('list')}
              className={`text-sm font-bold uppercase tracking-widest transition-all pb-2 border-b-2 ${
                activeTab === 'list' 
                  ? 'text-primary-600 border-primary-600' 
                  : 'text-slate-400 border-transparent hover:text-slate-600 dark:hover:text-slate-300'
              }`}
            >
              📋 Assigned Staff ({assignedStaff.length})
            </button>
            <button
              onClick={() => setActiveTab('assign')}
              className={`text-sm font-bold uppercase tracking-widest transition-all pb-2 border-b-2 ${
                activeTab === 'assign' 
                  ? 'text-primary-600 border-primary-600' 
                  : 'text-slate-400 border-transparent hover:text-slate-600 dark:hover:text-slate-300'
              }`}
            >
              ➕ Assign Staff ({availableStaff.length})
            </button>
          </div>

          <div className="w-full md:w-72">
            <input
              type="text"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              placeholder="Search staff..."
              className="w-full px-4 py-2 text-xs font-bold bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg outline-none focus:border-primary-500 transition-colors"
            />
          </div>
        </div>

        {/* Content Area */}
        <div className="flex-1 overflow-y-auto p-8 custom-scrollbar">
          {loading && (
            <div className="h-64 flex flex-col items-center justify-center space-y-4">
              <div className="w-12 h-12 border-4 border-primary-600 border-t-transparent rounded-full animate-spin"></div>
              <span className="text-[0.7rem] font-bold text-slate-400 uppercase tracking-[0.3em]">Loading staff data...</span>
            </div>
          )}

          {!loading && activeTab === 'list' && (
            <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
              <div className="overflow-x-auto border border-slate-100 dark:border-slate-800 rounded-xl shadow-premium">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50/50 dark:bg-slate-800/50">
                      <th className="px-6 py-4 text-[0.65rem] font-bold text-slate-500 uppercase tracking-widest border-b border-slate-100 dark:border-slate-800">Staff Member</th>
                      <th className="px-6 py-4 text-[0.65rem] font-bold text-slate-500 uppercase tracking-widest border-b border-slate-100 dark:border-slate-800">Contact Details</th>
                      <th className="px-6 py-4 text-[0.65rem] font-bold text-slate-500 uppercase tracking-widest border-b border-slate-100 dark:border-slate-800 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-50 dark:divide-slate-800/50">
                    {assignedStaff.length === 0 ? (
                      <tr>
                        <td colSpan={3} className="px-6 py-16 text-center">
                          <div className="flex flex-col items-center space-y-2 opacity-40">
                            <svg className="w-10 h-10 text-slate-300" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a3 3 0 11-6 0 3 3 0 016 0z" />
                            </svg>
                            <span className="text-[0.65rem] font-bold text-slate-400 uppercase tracking-widest">No staff assigned to this event</span>
                          </div>
                        </td>
                      </tr>
                    ) : (
                      assignedStaff.map(staff => (
                        <tr key={staff.id} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-all group">
                          <td className="px-6 py-5">
                            <div className="flex items-center space-x-4">
                              <div className="w-10 h-10 bg-slate-100 dark:bg-slate-800 rounded-xl flex items-center justify-center text-slate-500 font-bold text-[0.7rem] uppercase">
                                {staff.fullname?.[0] || staff.username?.[0] || 'S'}
                              </div>
                              <div className="flex flex-col">
                                <span className="font-bold text-slate-900 dark:text-white tracking-tight text-sm uppercase">{staff.fullname || staff.username}</span>
                                <span className="text-[0.6rem] text-slate-400 font-bold tracking-widest uppercase">@{staff.username}</span>
                              </div>
                            </div>
                          </td>
                          <td className="px-6 py-5">
                            <div className="flex flex-col space-y-1">
                              <span className="text-[0.8rem] font-bold text-slate-700 dark:text-slate-200 leading-none">{staff.email || 'No email'}</span>
                              <span className="text-[0.6rem] font-black text-primary-600 dark:text-primary-400 uppercase tracking-[0.2em]">{staff.phone || 'No phone'}</span>
                            </div>
                          </td>
                          <td className="px-6 py-5 text-right">
                            <button
                              onClick={() => handleUnassign(staff)}
                              className="px-4 py-2 rounded-xl bg-accent-50 text-accent-600 border border-accent-100 hover:bg-accent-500 hover:text-white text-[0.65rem] font-bold uppercase tracking-widest transition-all active:scale-95 shadow-sm"
                            >
                              Remove
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {!loading && activeTab === 'assign' && (
            <div className="animate-in fade-in slide-in-from-bottom-4 duration-500 flex flex-col h-full">
              <div className="overflow-x-auto border border-slate-100 dark:border-slate-800 rounded-xl shadow-premium mb-6 flex-1">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50/50 dark:bg-slate-800/50">
                      <th className="px-6 py-4 w-12 text-center border-b border-slate-100 dark:border-slate-800">
                        Select
                      </th>
                      <th className="px-6 py-4 text-[0.65rem] font-bold text-slate-500 uppercase tracking-widest border-b border-slate-100 dark:border-slate-800">Staff Member</th>
                      <th className="px-6 py-4 text-[0.65rem] font-bold text-slate-500 uppercase tracking-widest border-b border-slate-100 dark:border-slate-800">Contact Details</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-50 dark:divide-slate-800/50">
                    {availableStaff.length === 0 ? (
                      <tr>
                        <td colSpan={3} className="px-6 py-16 text-center">
                          <div className="flex flex-col items-center space-y-2 opacity-40">
                            <svg className="w-10 h-10 text-slate-300" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z" />
                            </svg>
                            <span className="text-[0.65rem] font-bold text-slate-400 uppercase tracking-widest">No available attendance staff to assign</span>
                          </div>
                        </td>
                      </tr>
                    ) : (
                      availableStaff.map(staff => (
                        <tr key={staff.id} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-all group">
                          <td className="px-6 py-5 text-center">
                            <input
                              type="checkbox"
                              checked={selectedStaffIds.includes(staff.id)}
                              onChange={() => handleToggleSelect(staff.id)}
                              className="w-4 h-4 rounded text-primary-600 focus:ring-primary-500 border-slate-300 cursor-pointer"
                            />
                          </td>
                          <td className="px-6 py-5">
                            <div className="flex items-center space-x-4">
                              <div className="w-10 h-10 bg-slate-100 dark:bg-slate-800 rounded-xl flex items-center justify-center text-slate-500 font-bold text-[0.7rem] uppercase">
                                {staff.fullname?.[0] || staff.username?.[0] || 'S'}
                              </div>
                              <div className="flex flex-col">
                                <span className="font-bold text-slate-900 dark:text-white tracking-tight text-sm uppercase">{staff.fullname || staff.username}</span>
                                <span className="text-[0.6rem] text-slate-400 font-bold tracking-widest uppercase">@{staff.username}</span>
                              </div>
                            </div>
                          </td>
                          <td className="px-6 py-5">
                            <div className="flex flex-col space-y-1">
                              <span className="text-[0.8rem] font-bold text-slate-700 dark:text-slate-200 leading-none">{staff.email || 'No email'}</span>
                              <span className="text-[0.6rem] font-black text-primary-600 dark:text-primary-400 uppercase tracking-[0.2em]">{staff.phone || 'No phone'}</span>
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>

              {availableStaff.length > 0 && (
                <div className="flex justify-end gap-3">
                  <button
                    type="button"
                    disabled={saving || selectedStaffIds.length === 0}
                    onClick={handleAssignSelected}
                    className="px-6 py-3.5 rounded-lg bg-primary-600 hover:bg-primary-700 text-white font-bold text-[12px] uppercase tracking-wider disabled:opacity-50 transition-colors shadow-sm"
                  >
                    {saving ? 'Assigning...' : `Assign Selected (${selectedStaffIds.length})`}
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-8 py-4 bg-slate-50 dark:bg-slate-900 border-t border-slate-100 dark:border-slate-800 flex justify-center">
           <p className="text-[0.6rem] font-bold text-slate-300 dark:text-slate-600 uppercase tracking-[0.4em]">Official Ceremony staff directory</p>
        </div>
      </div>

      <ConfirmModal
        isOpen={confirmConfig.isOpen}
        title={confirmConfig.title}
        message={confirmConfig.message}
        type="danger"
        onClose={() => setConfirmConfig(prev => ({ ...prev, isOpen: false }))}
        onConfirm={confirmConfig.onConfirm}
      />

      <AlertModal
        isOpen={alertConfig.isOpen}
        type={alertConfig.type}
        message={alertConfig.message}
        onClose={() => setAlertConfig(prev => ({ ...prev, isOpen: false }))}
      />
    </div>
  );
};

export default AssignedStaffModal;
