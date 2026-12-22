// Provider-owned names can be returned unchanged after an otherwise successful
// update. Prefer the member's verified in-app choice for private UI only.
export function displayName(profile) {
  const preferred = profile?.preferences?.displayName;
  return (typeof preferred === 'string' && preferred.trim()) || profile?.full_name?.trim() || '';
}

export async function saveDisplayName(auth, savePreferences, value, owner) {
  const name = value.trim();
  if (!name || !owner) throw new Error('Missing profile');
  await savePreferences({ displayName: name }, owner);
  const saved = await auth.me();
  if (saved?.id !== owner || displayName(saved) !== name) throw new Error('Profile not confirmed');
  return saved;
}
