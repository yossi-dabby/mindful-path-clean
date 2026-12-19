const fields = ['task', 'action', 'prep', 'when', 'backup'];

export function answers(example, edits, copy) {
  return Object.fromEntries(fields.map((field, i) => [
    field, edits[field] ?? (example ? copy['example' + (i + 1)] : ''),
  ]));
}

export function editAnswer(edits, name, value) {
  const next = { ...edits, [name]: value };
  // Keep the user's own edits, including blanks. Don't combine a new task
  // or action with dependent details from the desk-tidying example.
  if (name === 'task' || name === 'action') {
    for (const field of fields.slice(fields.indexOf(name) + 1)) next[field] ??= '';
  }
  return next;
}

export function validateStep(step, data) {
  const field = fields[step - 1];
  return field && field !== 'prep' && !data[field].trim() ? [field, 'required'] : null;
}

export function recap(copy, data) {
  return fields.filter(name => data[name].trim()).map(name => [copy[name], data[name].trim()]);
}

export function draftFor(kind, copy, data) {
  const action = data.action.trim();
  const time = data.when.trim();
  if (kind === 'goal') return action.replace(/\.$/, '') + ' · ' + time;
  if (kind === 'chat') return [copy.subtitle, action, time].join('\n');
  if (kind === 'journal') {
    return recap(copy, data).map(row => row.join('\n')).join('\n\n');
  }
  throw new Error('Unsupported practice destination');
}
