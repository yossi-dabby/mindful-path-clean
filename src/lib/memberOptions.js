export function memberOptions(preferences = {}) {
  return {
    ai: preferences?.aiEnabled !== false,
    personal: preferences?.personalizedRecommendations !== false,
    motion: preferences?.reduceMotion === true,
    daily: preferences?.notifications?.dailyReminders === true,
    time: validTime(preferences?.reminderTime) ? preferences.reminderTime : '09:00',
  };
}

export function validTime(value) {
  return typeof value === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(value);
}

export function reminderDue(options, date = new Date()) {
  if (!options.daily || !validTime(options.time)) return false;
  const [hour, minute] = options.time.split(':').map(Number);
  return hour * 60 + minute <= date.getHours() * 60 + date.getMinutes();
}

export function localPhotoKey(id) {
  return 'mp:profile-photo:v1:' + id;
}

export function readPhoto(id) {
  try {
    const value = id && localStorage.getItem(localPhotoKey(id));
    return value?.startsWith('data:image/jpeg;base64,') ? value : null;
  } catch { return null; }
}
