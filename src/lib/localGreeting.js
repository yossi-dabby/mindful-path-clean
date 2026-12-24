const night = { en: 'Good night', he: 'לילה טוב', es: 'Buenas noches', fr: 'Bonne nuit', de: 'Gute Nacht', it: 'Buonanotte', pt: 'Boa noite' };

export function localGreeting(hour, locale, t) {
  if (hour < 5 || hour >= 21) return night[locale?.split(/[-_]/)[0]] || night.en;
  if (hour < 12) return t('home.greeting.morning');
  if (hour < 17) return t('home.greeting.afternoon');
  return t('home.greeting.evening');
}
