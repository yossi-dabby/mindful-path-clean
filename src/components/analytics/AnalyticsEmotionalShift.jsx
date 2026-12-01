import React from 'react';

export default function AnalyticsEmotionalShift({ shift, copy }) {
  if (!shift.count) return <p className="text-muted-foreground min-h-[180px] flex items-center justify-center text-center">{copy.insufficient}</p>;
  return <div className="space-y-4">
    {[{ label: copy.before, value: shift.before }, { label: copy.after, value: shift.after }].map(item => <div key={item.label}>
      <div className="flex justify-between gap-4 text-sm mb-2"><span>{item.label}</span><span dir="ltr">{item.value.toFixed(1)}/10</span></div>
      <div className="bg-muted rounded-full h-2"><div className="bg-primary rounded-full h-2" style={{ width: `${item.value * 10}%` }} /></div>
    </div>)}
    <p className="text-sm">{copy.change}: <span dir="ltr">{shift.change > 0 ? '+' : ''}{shift.change.toFixed(1)}</span></p>
    <p className="text-sm">{copy.pairs}: {shift.count}</p>
    <p className="text-sm text-muted-foreground">{copy.pairedNote}</p>
  </div>;
}
