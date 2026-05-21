const crypto = require('crypto');

function generateNumericPassword(length = 4) {
  const max = 10 ** length;
  return String(crypto.randomInt(0, max)).padStart(length, '0');
}

function isNumericPassword(password, length = 4) {
  return new RegExp(`^\\d{${length}}$`).test(String(password || ''));
}

module.exports = {
  generateNumericPassword,
  isNumericPassword,
};
