// Explicit edits (including an empty string) always win over localized example text.
const keys = ['problem', 'date', 'a', 'b', 'p0', 'm0', 'p1', 'm1', 'action0', 'action1', 'check'];

export function answers(example, edits, copy) {
  return Object.fromEntries(keys.map((key, i) => [
    key, edits[key] ?? (example ? copy['example' + (i + 1)] : ''),
  ]));
}

export function editAnswer(edits, key, value) {
  const next = { ...edits, [key]: value };
  // Replacing a sample idea must not carry its pre-written pros, cons or action over.
  if (key === 'a' || key === 'b') {
    const i = key === 'a' ? 0 : 1;
    for (const field of ['p' + i, 'm' + i, 'action' + i, 'check']) next[field] ??= '';
  }
  if (key === 'date') {
    next.action0 ??= '';
    next.action1 ??= '';
  }
  if (key === 'problem' && !value.trim()) {
    for (const field of keys) next[field] ??= '';
  }
  return next;
}

export function validateStep(step, data, choice, locale) {
  const normalize = value => value.trim().replace(/\s+/g, ' ').toLocaleLowerCase(locale);
  if (step === 1 && !data.problem.trim()) return ['problem', 'targeterror'];
  if (step === 2) {
    if (!data.a.trim()) return ['a', 'different'];
    if (!data.b.trim() || normalize(data.a) === normalize(data.b)) return ['b', 'different'];
  }
  if (step === 3 && ![0, 1].includes(choice)) return ['choice0', 'missing'];
  if (step === 4 && !data['action' + choice]?.trim()) return ['action' + choice, 'acterror'];
  return null;
}

export function recap(copy, data, choice) {
  return [
    [copy.desired, data.problem], [copy.when, data.date],
    [copy.first, data.a], [copy.plus, data.p0], [copy.minus, data.m0],
    [copy.second, data.b], [copy.plus, data.p1], [copy.minus, data.m1],
    [copy.selected, choice === 0 ? data.a : data.b],
    [copy.action, data['action' + choice]], [copy.check, data.check],
  ].filter(([, value]) => value?.trim());
}

export function draftFor(kind, copy, data, choice) {
  const action = data['action' + choice].trim();
  if (kind === 'goal') return action;
  if (kind === 'chat') return copy.subtitle + '\n' + action;
  if (kind === 'journal') {
    return recap(copy, data, choice).map(([label, value]) => label + '\n' + value.trim()).join('\n\n');
  }
  throw new Error('Unsupported practice destination');
}
