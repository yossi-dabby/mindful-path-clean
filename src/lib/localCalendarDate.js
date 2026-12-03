// A calendar date selected or displayed on this device is not a UTC instant.
export function localCalendarDate(value = new Date()) {
  if (!(value instanceof Date) || !Number.isFinite(value.getTime())) return '';
  return [String(value.getFullYear()).padStart(4, '0'), String(value.getMonth() + 1).padStart(2, '0'), String(value.getDate()).padStart(2, '0')].join('-');
}
