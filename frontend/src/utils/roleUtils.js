const ROLE_ALIASES = new Map([
  ['admin', 'Admin'],
  ['graduate', 'Graduate'],
  ['student', 'Graduate'],
  ['guest', 'Guest'],
  ['special guest', 'Special Guest'],
  ['vip guest', 'Special Guest'],
  ['vip guests', 'Special Guest'],
  ['attendance staff', 'Attendance Staff'],
  ['attendance', 'Attendance Staff'],
  ['event staff', 'Event Staff'],
  ['finance staff', 'Finance Staff'],
  ['financial staff', 'Finance Staff'],
  ['finance', 'Finance Staff'],
  ['finnace staff', 'Finance Staff'],
  ['finnace', 'Finance Staff'],
  ['exam staff', 'Exam Staff'],
  ['examination staff', 'Exam Staff'],
  ['exam', 'Exam Staff']
]);

export const normalizeRole = (role) => {
  const value = String(role || '').trim();
  return ROLE_ALIASES.get(value.toLowerCase()) || value;
};

export const getRoleRedirectPath = (role) => {
  const paths = {
    Admin: '/admin',
    Graduate: '/graduate',
    Guest: '/guest',
    'Special Guest': '/vip',
    'Attendance Staff': '/attendance',
    'Event Staff': '/attendance',
    'Finance Staff': '/finance',
    'Exam Staff': '/exam'
  };
  return paths[normalizeRole(role)] || '/login';
};
