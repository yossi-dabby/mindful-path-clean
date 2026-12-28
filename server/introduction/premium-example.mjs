// The same public, fictional sample for every visitor. Never request account data.
const copy = {
  en: {
    title: 'Sample Premium report',
    lead: 'The journal and check-ins capture individual entries. Premium brings them together in charts and summaries. This example uses fictional data only.',
    trend: 'Mood and energy over seven days', scale: 'Daily ratings on a scale of 1 to 5',
    mood: 'Mood', energy: 'Energy', insights: 'Day 4 had the lowest mood rating. Energy was lowest on day 3. The chart shows when the two differed, without explaining why.',
    journal: 'Patterns in five journal entries', either: 'All-or-nothing thinking', predict: 'Predicting the future',
    activity: 'Six completed exercises', breathing: 'Breathing', focus: 'Mindfulness',
  },
  he: {
    title: 'דוח Premium לדוגמה',
    lead: 'ביומן ובמעקב היומי מתעדים כל רשומה בנפרד. עם מנוי Premium אפשר לראות את הרשומות יחד בגרפים ובסיכומים. כל הנתונים בדוגמה בדיוניים.',
    trend: 'מצב הרוח והאנרגיה לאורך שבעה ימים', scale: 'דירוג יומי בסולם של 1 עד 5',
    mood: 'מצב רוח', energy: 'אנרגיה', insights: 'דירוג מצב הרוח היה הנמוך ביותר ביום הרביעי. דירוג האנרגיה היה הנמוך ביותר ביום השלישי. הגרף מראה מתי היה פער בין השניים, בלי לקבוע מה גרם לו.',
    journal: 'דפוסי חשיבה בחמש רשומות יומן', either: 'חשיבה של הכול או כלום', predict: 'ניבוי העתיד',
    activity: 'שישה תרגילים שהושלמו', breathing: 'נשימה', focus: 'קשיבות',
  },
  es: {
    title: 'Ejemplo de informe Premium',
    lead: 'En el diario y el registro diario guardas anotaciones individuales. Premium las reúne en gráficos y resúmenes. Todos los datos del ejemplo son ficticios.',
    trend: 'Ánimo y energía durante siete días', scale: 'Valoraciones diarias del 1 al 5',
    mood: 'Ánimo', energy: 'Energía', insights: 'El ánimo fue más bajo el día 4 y la energía el día 3. El gráfico muestra cuándo se diferenciaron sin explicar el motivo.',
    journal: 'Patrones en cinco entradas del diario', either: 'Pensamiento de todo o nada', predict: 'Adivinación del futuro',
    activity: 'Seis ejercicios completados', breathing: 'Respiración', focus: 'Atención plena',
  },
  fr: {
    title: 'Exemple de rapport Premium',
    lead: 'Le journal et le suivi quotidien permettent de consigner chaque observation. Premium les regroupe en graphiques et en bilans. Les données de cet exemple sont fictives.',
    trend: 'Humeur et énergie sur sept jours', scale: 'Évaluations quotidiennes de 1 à 5',
    mood: 'Humeur', energy: 'Énergie', insights: 'L’humeur était au plus bas le jour 4 et l’énergie le jour 3. Le graphique montre les écarts sans en expliquer la cause.',
    journal: 'Schémas relevés dans cinq notes du journal', either: 'Pensée en tout ou rien', predict: 'Prédiction de l’avenir',
    activity: 'Six exercices terminés', breathing: 'Respiration', focus: 'Pleine conscience',
  },
  de: {
    title: 'Beispiel für einen Premium-Bericht',
    lead: 'Im Tagebuch und beim täglichen Check-in halten Sie einzelne Beobachtungen fest. Premium fasst sie in Diagrammen und Übersichten zusammen. Alle Beispieldaten sind frei erfunden.',
    trend: 'Stimmung und Energie an sieben Tagen', scale: 'Tägliche Bewertungen von 1 bis 5',
    mood: 'Stimmung', energy: 'Energie', insights: 'Die Stimmung war an Tag 4 am niedrigsten, die Energie an Tag 3. Die Grafik zeigt Unterschiede, ohne deren Ursachen zu erklären.',
    journal: 'Denkmuster in fünf Tagebucheinträgen', either: 'Schwarz-Weiß-Denken', predict: 'Vorhersagen über die Zukunft',
    activity: 'Sechs abgeschlossene Übungen', breathing: 'Atmung', focus: 'Achtsamkeit',
  },
  it: {
    title: 'Esempio di report Premium',
    lead: 'Nel diario e nel monitoraggio quotidiano annoti le singole osservazioni. Premium le riunisce in grafici e riepiloghi. Tutti i dati di questo esempio sono inventati.',
    trend: 'Umore ed energia in sette giorni', scale: 'Valutazioni giornaliere da 1 a 5',
    mood: 'Umore', energy: 'Energia', insights: 'L’umore ha raggiunto il minimo il giorno 4 e l’energia il giorno 3. Il grafico mostra le differenze senza spiegarne il motivo.',
    journal: 'Schemi di pensiero in cinque voci del diario', either: 'Pensiero tutto o niente', predict: 'Previsione del futuro',
    activity: 'Sei esercizi completati', breathing: 'Respirazione', focus: 'Consapevolezza',
  },
  pt: {
    title: 'Exemplo de relatório Premium',
    lead: 'O diário e o acompanhamento diário permitem registar observações individuais. O Premium reúne esses registos em gráficos e resumos. Todos os dados deste exemplo são fictícios.',
    trend: 'Humor e energia ao longo de sete dias', scale: 'Avaliações diárias de 1 a 5',
    mood: 'Humor', energy: 'Energia', insights: 'O humor atingiu o valor mais baixo no dia 4 e a energia no dia 3. O gráfico mostra quando houve diferenças sem explicar a causa.',
    journal: 'Padrões em cinco registos do diário', either: 'Pensamento de tudo ou nada', predict: 'Previsão do futuro',
    activity: 'Seis exercícios concluídos', breathing: 'Respiração', focus: 'Atenção plena',
  },
};

export const premiumExampleTitle = lang => copy[lang].title;

// Use the same week as the tour's mood example. Each column contains one daily rating.
export const exampleWeek = Object.freeze([3, 4, 3, 2, 4, 5, 3]);
const energy = [4, 3, 2, 3, 5, 4, 4];

function series(values, dashed) {
  const points = values.map((value, i) => [24 + 64 * i, 204 - value * 38]);
  const line = points.map(point => point.join(',')).join(' ');
  const dots = points.map(([x, y]) => dashed
    ? `<rect x="${x-5}" y="${y-5}" width="10" height="10"/>`
    : `<circle cx="${x}" cy="${y}" r="5"/>`).join('');
  return `<g fill="currentColor" color="${dashed ? '#984612' : '#08605b'}">
    <polyline points="${line}" stroke="currentColor" stroke-width="3" fill="none"${dashed ? ' stroke-dasharray="8 6"' : ''}/>${dots}</g>`;
}

function breakdown(title, first, second, a, b) {
  const bar = (label, count) => `<div class="report-bar">
    <span>${label}</span><bdi dir="ltr">${count}/${a+b}</bdi>
    <svg viewBox="0 0 ${a+b} 1" preserveAspectRatio="none" aria-hidden="true">
      <rect width="100%" height="1" fill="#e3ede8"/><rect width="${count}" height="1" fill="#296d61"/>
    </svg></div>`;
  return `<div class="report-card"><h3>${title}</h3>${bar(first,a)}${bar(second,b)}</div>`;
}

export function premiumExample(lang, day, pricing, esc) {
  const t = Object.fromEntries(Object.entries(copy[lang]).map(([key, value]) => [key, esc(value)]));
  return `<section class="section section-tight" id="premium-example" aria-labelledby="sample-title">
    <div class="wrap">
      <div class="section-heading"><h2 id="sample-title">${t.title}</h2><p class="lede">${t.lead}</p></div>
      <div class="report-grid">
        <div class="report-card">
          <h3>${t.trend}</h3>
          <div class="report-key" aria-hidden="true"><span>${t.mood}</span><span>${t.energy}</span></div>
          <div class="report-graph" dir="ltr" aria-hidden="true">
            <div class="report-scale"><span>5/5</span><span>3/5</span><span>1/5</span></div>
            <svg viewBox="0 0 432 182" class="report-plot">
              <path stroke="#c9dbd4" fill="none" d="M24 14H408 M24 52H408 M24 90H408 M24 128H408 M24 166H408"/>
              ${series(exampleWeek,false)}${series(energy,true)}
            </svg>
            <div class="report-days"><bdi>${esc(day)} 1</bdi><bdi>${esc(day)} 7</bdi></div>
          </div>
          <table><caption>${t.scale}</caption>
            <thead><tr><th scope="col">${esc(day)}</th><th scope="col">${t.mood}</th><th scope="col">${t.energy}</th></tr></thead>
            <tbody>${exampleWeek.map((value,i) => `<tr><th scope="row">${esc(day)} ${i+1}</th><td><bdi>${value}/5</bdi></td><td><bdi>${energy[i]}/5</bdi></td></tr>`).join('')}</tbody>
          </table>
        </div>
        <div class="report-stack">
          <p class="report-reading">${t.insights}</p>
          ${breakdown(t.journal, t.either, t.predict, 3, 2)}
          ${breakdown(t.activity, t.breathing, t.focus, 4, 2)}
          <a class="inline-link" href="/pricing?lang=${lang}">${esc(pricing)}</a>
        </div>
      </div>
    </div>
  </section>`;
}

export const PREMIUM_CSS = `
#premium-example{scroll-margin-top:100px;overflow-wrap:anywhere}
.report-grid,.report-stack{display:grid;gap:22px;align-content:start;min-width:0}
.report-grid{grid-template-columns:minmax(0,1.15fr) minmax(0,1fr)}
.report-card,.report-reading{border-radius:24px;padding:clamp(16px,2.3vw,30px);background:#fff;border:1px solid var(--line);min-width:0}
.report-card h3{margin:0 0 16px;font-size:21px;line-height:1.35}
.report-reading{background:#e6f3ed;color:var(--deep);margin:0;line-height:1.65}
.report-graph{display:grid;grid-template-columns:auto minmax(0,1fr);font-size:13px;color:#39594f}
.report-plot{display:block;width:100%;height:auto}
.report-scale{display:flex;flex-direction:column;align-items:center;justify-content:space-between;line-height:1.05}
.report-days{grid-column:2;display:flex;flex-wrap:wrap;justify-content:space-between}
.report-key{display:flex;gap:8px 18px;flex-wrap:wrap;margin-bottom:10px}
.report-key span{border-block-end:3px solid #08605b;padding-bottom:3px}
.report-key span+span{border-block-end:3px dashed #984612}
.report-card table{border-collapse:collapse;width:100%;table-layout:fixed;font-size:14px}
.report-card caption{text-align:start;color:var(--muted);padding:10px 0}
.report-card th,.report-card td{text-align:start;padding:5px 2px;border-block-start:1px solid var(--line)}
.report-bar{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:7px 12px;margin-top:15px}
.report-bar svg{grid-column:1/-1;display:block;width:100%;height:9px;border-radius:6px}
@media(max-width:780px){.report-grid{grid-template-columns:minmax(0,1fr)}}
`;
