import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Lock } from 'lucide-react';

export default function AnalyticsPanel({ title, children, unlocked = true, onUnlock, unlockLabel, description }) {
  return <Card className="border-0 shadow-lg rounded-2xl min-w-0">
    <CardHeader><CardTitle className="text-lg md:text-xl">{title}</CardTitle></CardHeader>
    <CardContent className="min-w-0">
      {unlocked ? children : <div className="min-h-[180px] flex flex-col items-center justify-center gap-4 text-center">
        <Lock className="w-10 h-10 text-muted-foreground" />
        {description && <p className="text-sm text-muted-foreground">{description}</p>}
        <Button onClick={onUnlock} className="h-auto min-h-11 whitespace-normal">{unlockLabel}</Button>
      </div>}
    </CardContent>
  </Card>;
}
