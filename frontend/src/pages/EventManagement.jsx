import React, { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import AdminHeader from '../components/AdminHeader';
import EventModal from '../components/EventModal';
import AssignPeopleModal from '../components/AssignPeopleModal';
import AlertModal from '../components/AlertModal';
import ConfirmModal from '../components/ConfirmModal';
import ParticipantViewerModal from '../components/ParticipantViewerModal';
import ManagementModal from '../components/ManagementModal';
import AssignedStaffModal from '../components/AssignedStaffModal';
import { eventModelService } from '../services/api';


const EventManagement = ({ user, setIsSidebarOpen }) => {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isAssignModalOpen, setIsAssignModalOpen] = useState(false);
  const [isViewerModalOpen, setIsViewerModalOpen] = useState(false);
  const [isStaffModalOpen, setIsStaffModalOpen] = useState(false);
  const [selectedEvent, setSelectedEvent] = useState(null);
  const [assigningEvent, setAssigningEvent] = useState(null);
  const [viewingEvent, setViewingEvent] = useState(null);
  const [staffModalEvent, setStaffModalEvent] = useState(null);
  const [isManageModalOpen, setIsManageModalOpen] = useState(false);
  const [managingEvent, setManagingEvent] = useState(null);
  const [alertConfig, setAlertConfig] = useState({ isOpen: false, type: 'success', message: '' });
  const [confirmConfig, setConfirmConfig] = useState({ isOpen: false, type: 'primary', title: '', message: '', onConfirm: null });
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    fetchEvents();
  }, []);

  useEffect(() => {
    if (location.state?.openCreateEvent) {
      setSelectedEvent(null);
      setIsModalOpen(true);
      navigate('/admin/events', { replace: true, state: {} });
    }
  }, [location.state, navigate]);

  const fetchEvents = async () => {
    try {
      setLoading(true);
      const data = await eventModelService.getAll();
      setEvents(data || []);
    } catch (error) {
      console.error('Failed to fetch events:', error);
      showAlert('error', 'Could not refresh events');
    } finally {
      setLoading(false);
    }
  };

  const showAlert = (type, message) => {
    setAlertConfig({ isOpen: true, type, message });
  };

  const closeAlert = () => {
    setAlertConfig({ ...alertConfig, isOpen: false });
  };

  const closeConfirm = () => {
    setConfirmConfig({ ...confirmConfig, isOpen: false });
  };

  const handleCreateOrUpdate = async (formData) => {
    const executeAction = async () => {
      try {
        if (selectedEvent) {
          await eventModelService.update(selectedEvent.id, formData);
          showAlert('success', 'Event saved successfully.');
        } else {
          await eventModelService.create(formData);
          showAlert('success', 'Event saved successfully.');
        }
        setIsModalOpen(false);
        setSelectedEvent(null);
        closeConfirm();
        fetchEvents();
      } catch (error) {
        showAlert('error', error.message || 'Operation failed');
      }
    };

    if (selectedEvent) {
      setConfirmConfig({
        isOpen: true,
        type: 'primary',
        title: 'Update Event',
        message: 'Are you sure you want to update this event? Changes will be applied immediately.',
        onConfirm: executeAction
      });
    } else {
      executeAction();
    }
  };

  const handleDelete = (id) => {
    setConfirmConfig({
      isOpen: true,
      type: 'danger',
      title: 'Delete Event',
      message: 'Are you sure you want to delete this event? This action cannot be undone.',
      onConfirm: async () => {
        try {
          await eventModelService.delete(id);
          showAlert('success', 'Record deleted successfully.');
          closeConfirm();
          fetchEvents();
        } catch (error) {
          showAlert('error', error.message || 'Deletion failed');
        }
      }
    });
  };

  const handleAssignPeople = (selectedIds) => {
    showAlert('success', `Successfully assigned ${selectedIds.length} people to ${assigningEvent?.event_name}`);
    setIsAssignModalOpen(false);
    setAssigningEvent(null);
  };

  const stats = [
    { label: 'Total Events', value: events.length, icon: (
      <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
      </svg>
    )},
    { label: 'Active Events', value: events.filter(e => e.status === 'active').length, color: 'text-secondary', icon: (
      <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
      </svg>
    )},
    
    { label: 'Finished', value: events.filter(e => e.status === 'finished').length, color: 'text-primary', icon: (
      <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
      </svg>
    )},
    { label: 'Closed', value: events.filter(e => e.status === 'closed').length, color: 'text-zinc-500', icon: (
       <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
         <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 8h14M5 8a2 2 0 110-4h14a2 2 0 110 4M5 8v10a2 2 0 002 2h10a2 2 0 002-2V8m-9 4h4" />
       </svg>
    )},
  ];

  return (
    <div className="p-6 md:p-10 min-h-screen bg-zinc-50 dark:bg-zinc-950 transition-all duration-500">
      <AdminHeader 
        title="Events" 
        subtitle="Manage graduation events and ceremonies." 
        setIsOpen={setIsSidebarOpen} 
        user={user}
      >
        <button 
          onClick={() => {
            setSelectedEvent(null);
            setIsModalOpen(true);
          }}
          className="px-6 py-3.5 rounded-lg bg-primary text-white font-bold text-[12px] uppercase tracking-wider hover:bg-primary transition-colors shadow-sm flex items-center space-x-2"
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M12 4v16m8-8H4" />
          </svg>
          <span>Add Event</span>
        </button>
      </AdminHeader>

      {/* Stats Section */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-6 mb-12">
        {stats.map((s, i) => (
          <div key={i} className="group p-7 rounded-xl bg-white dark:bg-zinc-900 border border-zinc-100 dark:border-zinc-800 shadow-sm hover:shadow-sm-hover transition-all duration-500">
             <div className="flex justify-between items-start mb-6">
                <div className={`p-3 rounded-lg bg-zinc-50 dark:bg-zinc-800 transition-colors group-hover:scale-110 duration-300 ${s.color?.replace('text-', 'text-') || 'text-zinc-400'}`}>
                   {s.icon}
                </div>
                <div className="w-2 h-2 rounded-full bg-zinc-200 dark:bg-zinc-700"></div>
             </div>
             <div>
                <h4 className="text-[10px] font-black text-zinc-400 dark:text-zinc-500 uppercase tracking-[0.2em] mb-1">{s.label}</h4>
                <p className={`text-4xl font-black tracking-tighter text-zinc-900 dark:text-white ${s.color || ''}`}>
                   {loading ? <span className="animate-pulse opacity-20">••</span> : s.value}
                </p>
             </div>
          </div>
        ))}
      </section>

      {/* Table Section */}
      <section className="bg-white dark:bg-zinc-900 rounded-xl border border-zinc-100 dark:border-zinc-800 shadow-sm overflow-hidden">
        <div className="px-10 py-8 border-b border-zinc-50 dark:border-zinc-800/50 flex justify-between items-center">
          <div className="flex items-center space-x-4">
             <div className="w-2 h-8 bg-primary rounded-full animate-pulse"></div>
             <div>
                <h3 className="text-xl font-black text-zinc-900 dark:text-white tracking-tight uppercase">Event List</h3>
                <p className="text-[10px] font-black text-zinc-400 uppercase tracking-[0.2em] mt-0.5">Graduation event records</p>
             </div>
          </div>
          <div className="hidden sm:flex items-center space-x-2 bg-zinc-50 dark:bg-zinc-800/50 px-5 py-2.5 rounded-lg border border-zinc-100 dark:border-zinc-800">
            <span className="w-2 h-2 rounded-full bg-secondary animate-pulse"></span>
            <span className="text-[10px] font-black text-zinc-500 uppercase tracking-[0.2em]">Active</span>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-zinc-50 dark:bg-zinc-800/30">
                <th className="px-10 py-6 text-[10px] font-black text-zinc-400 uppercase tracking-[0.2em]">Event</th>
                <th className="px-10 py-6 text-[10px] font-black text-zinc-400 uppercase tracking-[0.2em]">Date / Place</th>
                <th className="px-10 py-6 text-[10px] font-black text-zinc-400 uppercase tracking-[0.2em]">Status</th>
                <th className="px-10 py-6 text-[10px] font-black text-zinc-400 uppercase tracking-[0.2em] text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-50 dark:divide-zinc-800/50">
              {loading ? (
                <tr>
                  <td colSpan="4" className="text-center py-32">
                    <div className="flex flex-col items-center space-y-6">
                      <div className="w-12 h-12 border-[3px] border-primary border-t-transparent rounded-full animate-spin"></div>
                      <span className="text-[11px] font-black text-zinc-400 uppercase tracking-[0.3em]">Loading events</span>
                    </div>
                  </td>
                </tr>
              ) : events.length === 0 ? (
                <tr>
                  <td colSpan="4" className="text-center py-32">
                    <div className="flex flex-col items-center justify-center text-zinc-400">
                       <div className="w-16 h-16 rounded-xl bg-zinc-50 dark:bg-zinc-800/60 flex items-center justify-center mb-4">
                         <svg className="w-8 h-8 text-zinc-300" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                           <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                         </svg>
                       </div>
                       <p className="font-semibold text-base mb-1">No events found.</p>
                       <p className="text-xs opacity-80">Click "Add Event" to create the first graduation ceremony.</p>
                    </div>
                  </td>
                </tr>
              ) : events.map((event) => (
                <tr key={event.id} className="hover:bg-zinc-50 dark:hover:bg-zinc-800/20 transition-all group">
                  <td className="px-10 py-8">
                    <div className="flex flex-col space-y-1.5">
                      <span className="font-black text-zinc-900 dark:text-white tracking-tight text-base group-hover:text-primary transition-colors uppercase">{event.event_name}</span>
                      <span className="text-[11px] font-bold text-zinc-400 dark:text-zinc-500 line-clamp-1 italic tracking-tight">
                        {event.description || 'Graduation event'}
                      </span>
                    </div>
                  </td>
                  <td className="px-10 py-8">
                    <div className="flex flex-col space-y-2">
                      <div className="flex items-center space-x-2 text-zinc-700 dark:text-zinc-200">
                        <svg className="w-4 h-4 text-primary" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                           <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                        </svg>
                        <span className="text-[13px] font-black tracking-tight">
                          {new Date(event.event_date).toLocaleDateString(undefined, { 
                            month: 'short', day: 'numeric', year: 'numeric' 
                          })}
                        </span>
                      </div>
                      <div className="text-[10px] text-zinc-400 dark:text-zinc-500 font-black uppercase tracking-widest flex items-center space-x-2">
                        <div className="w-1 h-1 bg-primary rounded-full animate-pulse"></div>
                        <span>{event.location}</span>
                      </div>
                    </div>
                  </td>
                  <td className="px-10 py-8">
                    <span className={`inline-flex items-center px-4 py-2 rounded-lg text-[10px] font-black uppercase tracking-widest border shadow-sm ${
                      event.status === 'active' ? 'bg-secondary/10 text-secondary border-secondary/20 dark:bg-secondary/30 dark:border-secondary/30' :
                      event.status === 'finished' ? 'bg-zinc-50 text-primary border-primary-100 dark:bg-zinc-950/30 dark:border-primary/30' :
                      'bg-zinc-50 text-zinc-400 border-zinc-100 dark:bg-zinc-800 dark:border-zinc-700'
                    }`}>
                      <span className={`w-2 h-2 rounded-full mr-2.5 ${
                        event.status === 'active' ? 'bg-secondary animate-pulse shadow-[0_0_10px_rgba(16,185,129,0.5)]' :
                        event.status === 'finished' ? 'bg-zinc-500' :
                        'bg-zinc-400'
                      }`}></span>
                      {event.status}
                    </span>
                  </td>
                  <td className="px-10 py-8">
                    <div className="flex items-center justify-end space-x-3">
                        <button 
                          onClick={() => {
                            setViewingEvent(event);
                            setIsViewerModalOpen(true);
                          }}
                          className="w-11 h-11 flex items-center justify-center rounded-lg bg-zinc-50 dark:bg-zinc-800 text-zinc-400 hover:text-secondary hover:bg-white dark:hover:bg-zinc-700 hover:shadow-sm transition-all duration-300"
                          title="View participants"
                        >
                          <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                          </svg>
                        </button>
                        {event.status !== 'finished' && (
                        <button 
                          onClick={() => {
                            setSelectedEvent(event);
                            setIsModalOpen(true);
                          }}
                          className="w-11 h-11 flex items-center justify-center rounded-lg bg-zinc-50 dark:bg-zinc-800 text-zinc-400 hover:text-primary hover:bg-white dark:hover:bg-zinc-700 hover:shadow-sm transition-all duration-300"
                          title="Edit event"
                        >
                          <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                          </svg>
                        </button>
                        )}
                        {event.status !== 'finished' && (
                        // <button 
                        //   onClick={() => {
                        //     setManagingEvent(event);
                        //     setIsManageModalOpen(true);
                        //   }}
                        //   className="w-11 h-11 flex items-center justify-center rounded-lg bg-zinc-50 dark:bg-zinc-800 text-zinc-400 hover:text-primary hover:bg-white dark:hover:bg-zinc-700 hover:shadow-sm transition-all duration-300"
                        //   title="Seat groups"
                        // >
                        //   <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        //     <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                        //   </svg>
                        // </button>
                        )}
                        {/* <button 
                          onClick={() => {
                            setStaffModalEvent(event);
                            setIsStaffModalOpen(true);
                          }}
                          className="w-11 h-11 flex items-center justify-center rounded-lg bg-zinc-50 dark:bg-zinc-800 text-zinc-400 hover:text-primary hover:bg-white dark:hover:bg-zinc-700 hover:shadow-sm transition-all duration-300"
                          title="Assigned staff"
                        >
                          <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a3 3 0 11-6 0 3 3 0 016 0z" />
                          </svg>
                        </button> */}
                        <button 
                          onClick={() => handleDelete(event.id)}
                          className="w-11 h-11 flex items-center justify-center rounded-lg bg-secondary/10 dark:bg-secondary/20 text-secondary hover:text-secondary hover:bg-white dark:hover:bg-secondary/30 hover:shadow-sm transition-all duration-300"
                          title="Delete event"
                        >
                          <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                          </svg>
                        </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <EventModal 
        isOpen={isModalOpen} 
        onClose={() => {
          setIsModalOpen(false);
          setSelectedEvent(null);
        }}
        onSave={handleCreateOrUpdate}
        event={selectedEvent}
      />

      <AssignPeopleModal
        isOpen={isAssignModalOpen}
        onClose={() => {
          setIsAssignModalOpen(false);
          setAssigningEvent(null);
        }}
        onAssign={handleAssignPeople}
        event={assigningEvent}
      />

      <ParticipantViewerModal 
        isOpen={isViewerModalOpen}
        onClose={() => {
          setIsViewerModalOpen(false);
          setViewingEvent(null);
        }}
        event={viewingEvent}
      />

      <ManagementModal
        isOpen={isManageModalOpen}
        onClose={() => {
          setIsManageModalOpen(false);
          setManagingEvent(null);
        }}
        event={managingEvent}
        onActionComplete={showAlert}
      />

      <AssignedStaffModal
        isOpen={isStaffModalOpen}
        onClose={() => {
          setIsStaffModalOpen(false);
          setStaffModalEvent(null);
        }}
        event={staffModalEvent}
      />

      <AlertModal
        isOpen={alertConfig.isOpen}
        type={alertConfig.type}
        message={alertConfig.message}
        onClose={closeAlert}
      />

      <ConfirmModal
        isOpen={confirmConfig.isOpen}
        title={confirmConfig.title}
        message={confirmConfig.message}
        type={confirmConfig.type}
        onClose={closeConfirm}
        onConfirm={confirmConfig.onConfirm}
      />
    </div>
  );
};

export default EventManagement;
