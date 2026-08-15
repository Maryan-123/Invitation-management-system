import React, { useState, useEffect } from 'react';

const EventModal = ({ isOpen, onClose, onSave, event = null }) => {
  const allowedStatuses = ['active', 'closed', 'finished'];
  const [formData, setFormData] = useState({
    event_name: '',
    description: '',
    event_date: '',
    location: '',
    status: 'active',
    max_capacity: ''
  });
  const [fieldErrors, setFieldErrors] = useState({});

  useEffect(() => {
    if (event) {
      setFormData({
        event_name: event.event_name || '',
        description: event.description || '',
        event_date: event.event_date ? new Date(event.event_date).toISOString().slice(0, 16) : '',
        location: event.location || '',
        status: event.status || 'active',
        max_capacity: event.max_capacity || ''
      });
    } else {
      setFormData({
        event_name: '',
        description: '',
        event_date: '',
        location: '',
        status: 'active',
        max_capacity: ''
      });
    }
    setFieldErrors({});
  }, [event, isOpen]);

  if (!isOpen) return null;

  const validateField = (field, value) => {
    const trimmedValue = String(value ?? '').trim();

    if (field === 'event_name') {
      if (!trimmedValue) return 'Event name is required.';
      if (!/^[A-Za-z]/.test(trimmedValue)) return 'Event name must start with a letter.';
    }

    if (field === 'location') {
      if (!trimmedValue) return 'Location is required.';
      if (!/^[A-Za-z]/.test(trimmedValue)) return 'Location must start with a letter.';
    }

    if (field === 'status' && !allowedStatuses.includes(trimmedValue)) {
      return 'Status must be Active, Closed, or Finished.';
    }

    if (field === 'max_capacity') {
      if (!trimmedValue) return 'Maximum capacity is required.';
      if (!/^[1-9]\d*$/.test(trimmedValue)) return 'Maximum capacity must be a positive number.';
    }

    return '';
  };

  const validateForm = () => {
    const errors = {
      event_name: validateField('event_name', formData.event_name),
      location: validateField('location', formData.location),
      status: validateField('status', formData.status),
      max_capacity: validateField('max_capacity', formData.max_capacity)
    };
    const activeErrors = Object.fromEntries(Object.entries(errors).filter(([, message]) => message));
    setFieldErrors(activeErrors);
    return Object.keys(activeErrors).length === 0;
  };

  const handleFieldChange = (field, value) => {
    setFormData({ ...formData, [field]: value });
    setFieldErrors((current) => ({
      ...current,
      [field]: validateField(field, value)
    }));
  };

  const handleFieldBlur = (field) => {
    setFieldErrors((current) => ({
      ...current,
      [field]: validateField(field, formData[field])
    }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    if (!validateForm()) return;
    
    // Strict Date Check: event_date >= today (Only on creation)
    if (!event) {
      const now = new Date();
      const selectedDate = new Date(formData.event_date);
      
      // Compare date parts (YYYY-MM-DD) to allow today
      const todayStr = now.toISOString().split('T')[0];
      const selectedStr = selectedDate.toISOString().split('T')[0];

      if (selectedStr < todayStr) {
        alert("Invalid event date. Event date must be today or a future date.");
        return;
      }
    }

    onSave({
      ...formData,
      event_name: formData.event_name.trim(),
      location: formData.location.trim(),
      status: String(formData.status).trim(),
      max_capacity: String(formData.max_capacity).trim()
    });
  };

  const minDate = event ? undefined : new Date().toISOString().slice(0, 16);

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-zinc-950/60  transition-all duration-500 animate-in fade-in">
      <div className="bg-white dark:bg-zinc-900 w-full max-w-2xl rounded-xl shadow-[0_32px_64px_-16px_rgba(0,0,0,0.2)] dark:shadow-none border border-zinc-100 dark:border-zinc-800 flex flex-col max-h-[90vh] animate-in zoom-in-95 duration-500 overflow-hidden">
        
        {/* Header */}
        <div className="px-10 py-8 border-b border-zinc-50 dark:border-zinc-800/50 flex justify-between items-center bg-white/50 dark:bg-zinc-900/50 ">
          <div className="flex items-center space-x-4">
             <div className="w-1.5 h-8 bg-primary rounded-full animate-pulse"></div>
             <div>
                <h2 className="text-xl font-black text-zinc-900 dark:text-white tracking-tighter uppercase">
                  {event ? 'Edit Event' : 'Add Event'}
                </h2>
                <p className="text-[10px] font-black text-zinc-400 dark:text-zinc-500 uppercase tracking-[0.2em] mt-0.5">
                  Event details
                </p>
             </div>
          </div>
          <button 
            onClick={onClose}
            className="p-3 rounded-lg bg-zinc-50 dark:bg-zinc-800 text-zinc-400 hover:text-secondary transition-all border border-zinc-100 dark:border-zinc-700 active:scale-95"
          >
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Content */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto custom-scrollbar p-10 space-y-10">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div className="space-y-3">
              <label className="text-[10px] font-black text-zinc-400 dark:text-zinc-500 uppercase tracking-[0.2em] ml-1">Event Name</label>
              <input
                type="text"
                required
                className="w-full px-6 py-4 bg-zinc-50 dark:bg-zinc-800/50 border border-zinc-100 dark:border-zinc-800 rounded-lg outline-none focus:ring-4 focus:ring-primary/10 focus:border-primary transition-all font-bold text-[13px] text-zinc-900 dark:text-white placeholder:text-zinc-400/50"
                value={formData.event_name}
                onChange={(e) => handleFieldChange('event_name', e.target.value)}
                onBlur={() => handleFieldBlur('event_name')}
                placeholder="Graduation ceremony"
              />
              {fieldErrors.event_name && <p className="text-red-500 text-[0.6rem] mt-1 font-bold italic">{fieldErrors.event_name}</p>}
            </div>
            <div className="space-y-3">
              <label className="text-[10px] font-black text-zinc-400 dark:text-zinc-500 uppercase tracking-[0.2em] ml-1">Date and Time</label>
              <input
                type="datetime-local"
                required
                min={minDate}
                className="w-full px-6 py-4 bg-zinc-50 dark:bg-zinc-800/50 border border-zinc-100 dark:border-zinc-800 rounded-lg outline-none focus:ring-4 focus:ring-primary/10 focus:border-primary transition-all font-bold text-[13px] text-zinc-900 dark:text-white cursor-pointer"
                value={formData.event_date}
                onChange={(e) => setFormData({...formData, event_date: e.target.value})}
              />
            </div>
          </div>

          <div className="space-y-3">
            <label className="text-[10px] font-black text-zinc-400 dark:text-zinc-500 uppercase tracking-[0.2em] ml-1">Location</label>
            <div className="relative group">
              <div className="absolute left-6 top-1/2 -translate-y-1/2 text-zinc-400 group-focus-within:text-primary transition-colors">
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                </svg>
              </div>
              <input
                type="text"
                required
                className="w-full pl-14 pr-6 py-4 bg-zinc-50 dark:bg-zinc-800/50 border border-zinc-100 dark:border-zinc-800 rounded-lg outline-none focus:ring-4 focus:ring-primary/10 focus:border-primary transition-all font-bold text-[13px] text-zinc-900 dark:text-white placeholder:text-zinc-400/50"
                value={formData.location}
                onChange={(e) => handleFieldChange('location', e.target.value)}
                onBlur={() => handleFieldBlur('location')}
                placeholder="Central Auditorium"
              />
            </div>
            {fieldErrors.location && <p className="text-red-500 text-[0.6rem] mt-1 font-bold italic">{fieldErrors.location}</p>}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div className="space-y-3">
              <label className="text-[10px] font-black text-zinc-400 dark:text-zinc-500 uppercase tracking-[0.2em] ml-1">Status</label>
              <div className="relative">
                <select
                  className="w-full px-6 py-4 bg-zinc-50 dark:bg-zinc-800/50 border border-zinc-100 dark:border-zinc-800 rounded-lg outline-none focus:ring-4 focus:ring-primary/10 focus:border-primary transition-all font-bold text-[13px] text-zinc-900 dark:text-white appearance-none cursor-pointer"
                  value={formData.status}
                  onChange={(e) => handleFieldChange('status', e.target.value)}
                  onBlur={() => handleFieldBlur('status')}
                >
                  <option value="active">Active</option>
                  <option value="closed">Closed</option>
                  <option value="finished">Finished</option>
                </select>
                <div className="absolute right-6 top-1/2 -translate-y-1/2 pointer-events-none text-zinc-400">
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M19 9l-7 7-7-7" />
                  </svg>
                </div>
              </div>
              {fieldErrors.status && <p className="text-red-500 text-[0.6rem] mt-1 font-bold italic">{fieldErrors.status}</p>}
            </div>
            <div className="space-y-3">
              <label className="text-[10px] font-black text-zinc-400 dark:text-zinc-500 uppercase tracking-[0.2em] ml-1">Maximum Capacity</label>
              <input
                type="number"
                required
                inputMode="numeric"
                pattern="[0-9]*"
                className="w-full px-6 py-4 bg-zinc-50 dark:bg-zinc-800/50 border border-zinc-100 dark:border-zinc-800 rounded-lg outline-none focus:ring-4 focus:ring-primary/10 focus:border-primary transition-all font-bold text-[13px] text-zinc-900 dark:text-white placeholder:text-zinc-400/50"
                value={formData.max_capacity}
                onChange={(e) => handleFieldChange('max_capacity', e.target.value)}
                onBlur={() => handleFieldBlur('max_capacity')}
                onKeyDown={(e) => {
                  if (['e', 'E', '+', '-', '.'].includes(e.key)) e.preventDefault();
                }}
                placeholder="Maximum number of people"
              />
              {fieldErrors.max_capacity && <p className="text-red-500 text-[0.6rem] mt-1 font-bold italic">{fieldErrors.max_capacity}</p>}
            </div>
          </div>

          <div className="space-y-3">
            <label className="text-[10px] font-black text-zinc-400 dark:text-zinc-500 uppercase tracking-[0.2em] ml-1">Description</label>
            <textarea
              className="w-full px-6 py-4 bg-zinc-50 dark:bg-zinc-800/50 border border-zinc-100 dark:border-zinc-800 rounded-lg outline-none focus:ring-4 focus:ring-primary/10 focus:border-primary transition-all font-bold text-[13px] text-zinc-900 dark:text-white h-32 resize-none placeholder:text-zinc-400/50 italic"
              value={formData.description}
              onChange={(e) => setFormData({...formData, description: e.target.value})}
              placeholder="Add a short event description..."
            />
          </div>
        </form>

        {/* Footer */}
        <div className="px-10 py-8 border-t border-zinc-50 dark:border-zinc-800/50 flex flex-col sm:flex-row items-center justify-end gap-3 bg-zinc-50 dark:bg-zinc-900/30">
          <button
            type="button"
            onClick={handleSubmit}
            className="w-full sm:w-auto px-8 py-3.5 rounded-lg bg-primary hover:bg-primary text-white font-bold text-[12px] uppercase tracking-wider transition-colors"
          >
            Save
          </button>
          <button
            type="button"
            onClick={onClose}
            className="w-full sm:w-auto px-8 py-3.5 rounded-lg bg-white dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 text-zinc-700 dark:text-zinc-200 font-bold text-[12px] uppercase tracking-wider hover:bg-zinc-50 dark:hover:bg-zinc-700 transition-colors"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
};

export default EventModal;
