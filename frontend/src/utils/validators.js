const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateName(value) {
  const trimmed = (value || '').trim();
  if (!trimmed) return 'Name is required.';
  if (trimmed.length < 20) return `Name must be at least 20 characters (${trimmed.length}/20).`;
  if (trimmed.length > 60) return `Name must not exceed 60 characters (${trimmed.length}/60).`;
  return '';
}

export function validateEmail(value) {
  const trimmed = (value || '').trim();
  if (!trimmed) return 'Email is required.';
  if (!EMAIL_REGEX.test(trimmed)) return 'Please enter a valid email address.';
  if (trimmed.length > 255) return 'Email must not exceed 255 characters.';
  return '';
}

export function validateAddress(value) {
  const trimmed = (value || '').trim();
  if (!trimmed) return 'Address is required.';
  if (trimmed.length > 400) return `Address must not exceed 400 characters (${trimmed.length}/400).`;
  return '';
}

export function validatePassword(value) {
  const str = value || '';
  if (!str) return 'Password is required.';
  if (str.length < 8) return 'Password must be at least 8 characters long.';
  if (str.length > 16) return 'Password must not exceed 16 characters.';
  if (!/[A-Z]/.test(str)) return 'Password must contain at least one uppercase letter.';
  if (!/[^A-Za-z0-9]/.test(str)) return 'Password must contain at least one special character.';
  return '';
}

export function getPasswordChecks(value = '') {
  return [
    { label: '8 to 16 characters', passed: value.length >= 8 && value.length <= 16 },
    { label: 'At least one uppercase letter', passed: /[A-Z]/.test(value) },
    { label: 'At least one special character', passed: /[^A-Za-z0-9]/.test(value) },
  ];
}
