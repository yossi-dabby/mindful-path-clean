import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { base44 } from '@/api/base44Client';

const labels = {
  en: ['Verified past activity', 'Games completed', 'Recorded exercise completions', 'Highest saved points'],
  he: ['פעילות קודמת שאומתה', 'משחקים שהושלמו', 'השלמות תרגילים שנרשמו', 'שיא נקודות שמור'],
  es: ['Actividad anterior verificada', 'Juegos completados', 'Ejercicios completados registrados', 'Puntuación máxima guardada'],
  fr: ['Activité passée vérifiée', 'Jeux terminés', 'Exercices terminés enregistrés', 'Meilleur score enregistré'],
  de: ['Bestätigte frühere Aktivität', 'Abgeschlossene Spiele', 'Erfasste Übungsabschlüsse', 'Höchster gespeicherter Punktestand'],
  it: ['Attività precedenti verificate', 'Giochi completati', 'Completamenti degli esercizi registrati', 'Punteggio massimo salvato'],
  pt: ['Atividade anterior verificada', 'Jogos concluídos', 'Conclusões de exercícios registradas', 'Maior pontuação salva'],
};

// No shared cache, no writes and no addition to current balances.
export default function VerifiedHistory({ userId }) {
  const { i18n } = useTranslation();
  const [snapshot, setSnapshot] = useState(null);
  useEffect(() => {
    if (!userId || import.meta.env.VITE_VERIFIED_HISTORY_ENABLED !== 'true') return;
    let active = true;
    const clear = () => setSnapshot(null);
    const read = async () => {
      try {
        const { data } = await base44.functions.invoke('verifiedHistory', {});
        if (!active) return;
        if (data?.available === true && data.expiresAt > Date.now() &&
            [data.games, data.completions, data.points].every(n => Number.isSafeInteger(n) && n >= 0)) {
          setSnapshot({ ...data, userId });
        } else clear();
      } catch { if (active) clear(); }
    };
    read();
    const interval = setInterval(read, 60000);
    return () => { active = false; clearInterval(interval); };
  }, [userId]);
  useEffect(() => {
    if (!snapshot) return;
    const timer = setTimeout(() => setSnapshot(null), Math.min(2147483647, Math.max(0, snapshot.expiresAt - Date.now())));
    return () => clearTimeout(timer);
  }, [snapshot]);
  if (!userId || snapshot?.userId !== userId || snapshot.expiresAt <= Date.now()) return null;
  const [title, ...fields] = labels[i18n.language.split('-')[0]] || labels.en;
  return <section className="my-4 rounded-xl border bg-card p-4">
    <h2 className="font-semibold">{title}</h2>
    <dl className="mt-3 grid gap-3 sm:grid-cols-3">
      {[snapshot.games, snapshot.completions, snapshot.points].map((n, i) =>
        <div key={i}><dt>{fields[i]}</dt><dd className="font-semibold">{n}</dd></div>)}
    </dl>
  </section>;
}
