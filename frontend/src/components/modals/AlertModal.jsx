import React, { useEffect, useState } from 'react';

const icons = {
  Success: (
    <div className="w-12 h-12 rounded-full bg-accent-100 dark:bg-accent-500/20 flex items-center justify-center text-accent-600 dark:text-accent-400 mb-4 animate-in zoom-in duration-500 delay-150">
      <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7" />
      </svg>
    </div>
  ),
  Error: (
    <div className="w-12 h-12 rounded-full bg-accent-100 dark:bg-accent-500/20 flex items-center justify-center text-accent-600 dark:text-accent-400 mb-4 animate-in zoom-in duration-500 delay-150">
      <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
      </svg>
    </div>
  ),
  Warning: (
    <div className="w-12 h-12 rounded-full bg-accent-100 dark:bg-accent-500/20 flex items-center justify-center text-accent-600 dark:text-accent-400 mb-4 animate-in zoom-in duration-500 delay-150">
      <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
      </svg>
    </div>
  ),
  Confirmation: (
    <div className="w-12 h-12 rounded-full bg-primary-100 dark:bg-primary-500/20 flex items-center justify-center text-primary-600 dark:text-primary-400 mb-4 animate-in zoom-in duration-500 delay-150">
      <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
      </svg>
    </div>
  )
};

const AlertModal = ({ 
  isOpen, 
  onClose, 
  onConfirm, 
  type = 'Success', 
  title, 
  message, 
  confirmText = 'OK', 
  cancelText = 'Cancel' 
}) => {
  const [show, setShow] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setShow(true);
    } else {
      setTimeout(() => setShow(false), 300);
    }
  }, [isOpen]);

  if (!show && !isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center px-4 overflow-y-auto outline-none focus:outline-none">
      {/* Backdrop */}
      <div 
        className={`fixed inset-0 bg-slate-900/50 dark:bg-slate-900/80  transition-opacity duration-300 ${isOpen ? 'opacity-100' : 'opacity-0'}`}
        onClick={onClose}
      ></div>

      {/* Modal */}
      <div className={`relative w-full max-w-sm p-6 my-8 mx-auto bg-white dark:bg-slate-900 rounded-lg shadow-premium border border-slate-100 dark:border-slate-800 transition-all duration-300 transform ${isOpen ? 'opacity-100 scale-100 translate-y-0' : 'opacity-0 scale-95 translate-y-4'}`}>
        <div className="flex flex-col items-center text-center">
          {icons[type] || icons['Success']}
          
          <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-2">
            {title}
          </h3>
          
          <p className="text-sm text-slate-500 dark:text-slate-400 mb-6">
            {message}
          </p>
          
          <div className="flex w-full space-x-3">
            {(type === 'Confirmation' || type === 'Warning') && (
              <button
                onClick={onClose}
                className="flex-1 py-2.5 px-4 rounded-xl text-sm font-medium text-slate-700 dark:text-slate-300 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 transition-colors"
              >
                {cancelText}
              </button>
            )}
            
            <button
              onClick={onConfirm || onClose}
              className={`flex-1 py-2.5 px-4 rounded-xl text-sm font-medium text-white transition-colors
                ${type === 'Error' || type === 'Failure' ? 'bg-accent-600 hover:bg-accent-700' : 
                  type === 'Warning' ? 'bg-accent-600 hover:bg-accent-700' : 
                  type === 'Confirmation' ? 'bg-primary-600 hover:bg-primary-700' :
                  'bg-accent-600 hover:bg-accent-700'
                }
              `}
            >
              {confirmText}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AlertModal;
