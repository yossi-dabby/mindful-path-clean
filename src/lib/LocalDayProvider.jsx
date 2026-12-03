import React, { createContext, useContext, useEffect, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { localCalendarDate } from './localCalendarDate.js';
import { DAY_QUERY_PREFIXES, watchLocalDay } from './localDayRollover.js';

const LocalDayContext = createContext(null);
export function useLocalDay() {
  return useContext(LocalDayContext) || localCalendarDate();
}
export function LocalDayProvider({ children }) {
  const [day, setDay] = useState(localCalendarDate);
  const client = useQueryClient();
  useEffect(() => watchLocalDay({
    windowTarget: window, documentTarget: document,
    onChange: next => setDay(next)
  }), []);
  useEffect(() => {
    // Refresh only day-sensitive queries. Never clear session drafts or
    // invalidate every query on a clock change.
    for (const prefix of DAY_QUERY_PREFIXES) client.invalidateQueries({ queryKey: [prefix] });
  }, [day, client]);
  return <LocalDayContext.Provider value={day}>{children}</LocalDayContext.Provider>;
}
