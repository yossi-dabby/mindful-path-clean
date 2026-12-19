export const fields = ['focus', 'context', 'resource', 'action'];

export function answers(example, edits, copy) {
  return Object.fromEntries(fields.map((field, i) => [
    field, edits[field] ?? (example ? copy.prompts[i][1] : ''),
  ]));
}

export function editAnswer(edits, name, value) {
  const next = { ...edits, [name]: value };
  // An edited example must never silently contribute its remaining sample
  // answers to a personal plan. Keep anything the user has actually typed.
  for (const field of fields.slice(fields.indexOf(name) + 1)) next[field] ??= '';
  return next;
}

export function validateStep(step, data) {
  const field = fields[step - 1];
  return field && !data[field].trim() ? [field, 'required'] : null;
}

export function recap(copy, data) {
  return fields.map((field, i) => [copy.prompts[i][0], data[field].trim()]);
}

export function draftFor(kind, copy, data) {
  const action = data.action.trim();
  if (kind === 'goal') return action;
  if (kind === 'chat') return [copy.subtitle, action].join('\n');
  if (kind === 'journal') {
    return [copy.heading, ...recap(copy, data).map(row => row.join('\n'))].join('\n\n');
  }
  throw new Error('Unsupported practice destination');
}
