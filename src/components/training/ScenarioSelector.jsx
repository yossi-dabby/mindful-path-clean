import { useTranslation } from 'react-i18next';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

import { trainingScenarios, trainingLanguage } from '../../../base44/functions/evaluateTherapistResponse/catalog.js';

const DIFFICULTY_COLORS = {
  Easy: 'bg-green-100 text-green-800 border-green-300',
  Medium: 'bg-amber-100 text-amber-800 border-amber-300',
  Hard: 'bg-red-100 text-red-800 border-red-300',
};

export default function ScenarioSelector({ onSelect }) {
  const { t, i18n } = useTranslation();
  const scenarios = trainingScenarios(trainingLanguage(i18n.resolvedLanguage || i18n.language));
  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-lg font-semibold text-foreground">{t('stage6.choose_scenario')}</h2>
        <p className="text-sm text-muted-foreground mt-0.5">{t('stage6.scenario_intro')}</p>
      </div>
      <div className="grid gap-3">
        {scenarios.map(scenario => (
          <Card
            key={scenario.id} data-testid={`training-case-${scenario.id}`}
            role="button" tabIndex={0}
            onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();onSelect(scenario);}}}
            className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring cursor-pointer hover:border-primary/60 transition-all hover:shadow-md"
            onClick={() => onSelect(scenario)}
          >
            <CardContent className="pt-4 pb-4">
              <div className="flex items-start justify-between gap-3">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap mb-1">
                    <span className="font-semibold text-sm text-foreground">{scenario.title}</span>
                    <Badge className={`text-xs border ${DIFFICULTY_COLORS[scenario.difficulty]}`}>{scenario.difficultyLabel}</Badge>
                  </div>
                  <p className="text-xs text-muted-foreground leading-relaxed">{scenario.description}</p>
                  <div className="flex flex-wrap gap-1 mt-2">
                    {scenario.tags.map(tag => (
                      <span key={tag} className="text-xs px-2 py-0.5 rounded-full bg-secondary text-secondary-foreground">{tag}</span>
                    ))}
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
