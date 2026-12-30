export function validateProfile(profile) {
  const errors = {};
  if (!profile.fullName.trim()) errors.fullName = 'Full name is required.';
  else if (profile.fullName.trim().length < 2)
    errors.fullName = 'Full name must contain at least 2 characters.';

  if (!/^[a-zA-Z0-9._]{3,20}$/.test(profile.username.trim())) {
    errors.username =
      'Username must be 3–20 characters and contain only letters, numbers, dots or underscores.';
  }
  if (!/^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/.test(profile.email.trim())) {
    errors.email = 'Please enter a valid email address.';
  }
  if (profile.phone.trim() && !/^\+?[1-9]\d{9,14}$/.test(profile.phone.replace(/[\s()-]/g, ''))) {
    errors.phone = 'Please enter a valid phone number.';
  }
  return errors;
}
