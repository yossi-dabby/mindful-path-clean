import React from 'react';
import { ResponsiveContainer, LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend } from 'recharts';

export default function AnalyticsChart({ data, type = 'bar', moodLabel, energyLabel, empty, locale }) {
  if (!data.length) return <p className="min-h-[180px] flex items-center justify-center text-muted-foreground text-center p-4">{empty}</p>;
  return <div dir="ltr" className="min-w-0">
    <ResponsiveContainer width="100%" height={300}>
      {type === 'mood' ? <LineChart data={data}>
        <CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="date" tick={{ fontSize: 12 }} tickFormatter={date => new Date(`${date}T12:00:00Z`).toLocaleDateString(locale, { month: 'short', day: 'numeric', timeZone: 'UTC' })} />
        <YAxis domain={[1, 5]} /><Tooltip formatter={value => Number(value).toFixed(1)} /><Legend />
        <Line dataKey="mood" stroke="#F8744C" name={moodLabel} strokeWidth={2} connectNulls={false} />
        <Line dataKey="energy" stroke="#4B6B8C" name={energyLabel} strokeWidth={2} connectNulls={false} />
      </LineChart> : <BarChart data={data} layout="vertical" margin={{ left: 8, right: 12 }}>
        <CartesianGrid strokeDasharray="3 3" /><XAxis type="number" allowDecimals={false} />
        <YAxis dataKey="name" type="category" width={110} tick={{ fontSize: 11 }} /><Tooltip />
        <Bar dataKey="value" fill="#F8744C" />
      </BarChart>}
    </ResponsiveContainer>
  </div>;
}
