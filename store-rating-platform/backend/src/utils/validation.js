export const validEmail = (email) =>
  /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email || ''));

export const validPassword = (password) =>
  typeof password === 'string' &&
  password.length >= 8 &&
  password.length <= 16 &&
  /[A-Z]/.test(password) &&
  /[^A-Za-z0-9]/.test(password);

export const validName = (name) =>
  typeof name === 'string' && name.trim().length >= 20 && name.trim().length <= 60;

export const validAddress = (address) =>
  typeof address === 'string' && address.trim().length > 0 && address.trim().length <= 400;
