import React, { useRef, useState } from 'react';
import { creemTestCall } from './creemTest.js';
import { APP_LOCALE_TO_BCP47 } from '../i18n/appLocale.js';

const copy = {
  en: {
    test:'Test subscription · No real charges', cancel:'Turn off auto-renewal',
    ask:'Stop renewal and keep Premium until', keep:'Keep renewal', confirm:'Confirm cancellation',
    done:'Renewal is off. Premium ends on', checking:'Checking with Creem…',
    unknown:'Cancellation is unconfirmed. Check with support before trying again.',
    unavailable:'Unable to check your subscription. Contact support for help.',
  },
  he: {
    test:'מנוי בדיקה · ללא חיוב אמיתי', cancel:'ביטול החידוש האוטומטי',
    ask:'לבטל את החידוש ולהשאיר את הגישה ל־Premium עד', keep:'להשאיר את החידוש', confirm:'אישור הביטול',
    done:'החידוש בוטל. הגישה ל־Premium תסתיים ב־', checking:'הבקשה נבדקת מול Creem…',
    unknown:'הביטול טרם אושר. יש לפנות לתמיכה לפני ניסיון נוסף.',
    unavailable:'לא ניתן לבדוק את מצב המנוי. אפשר לפנות לתמיכה.',
  },
  es: {
    test:'Suscripción de prueba · Sin cargos reales', cancel:'Desactivar la renovación automática',
    ask:'¿Cancelar la renovación y mantener Premium hasta el', keep:'Mantener la renovación', confirm:'Confirmar cancelación',
    done:'Renovación cancelada. Premium termina el', checking:'Consultando a Creem…',
    unknown:'La cancelación no está confirmada. Contacta con soporte antes de volver a intentarlo.',
    unavailable:'No se pudo verificar tu suscripción. Contacta con soporte.',
  },
  fr: {
    test:'Abonnement de test · Aucun débit réel', cancel:'Désactiver le renouvellement automatique',
    ask:'Annuler le renouvellement et garder Premium jusqu’au', keep:'Garder le renouvellement', confirm:'Confirmer l’annulation',
    done:'Renouvellement annulé. Premium prendra fin le', checking:'Vérification auprès de Creem…',
    unknown:'Annulation non confirmée. Contactez le support avant de réessayer.',
    unavailable:'Vérification de l’abonnement impossible. Contactez le support.',
  },
  de: {
    test:'Testabo · Keine echten Abbuchungen', cancel:'Automatische Verlängerung deaktivieren',
    ask:'Verlängerung kündigen und Premium behalten bis', keep:'Weiter verlängern', confirm:'Kündigung bestätigen',
    done:'Verlängerung deaktiviert. Premium endet am', checking:'Status wird bei Creem geprüft…',
    unknown:'Kündigung noch nicht bestätigt. Bitte vor einem neuen Versuch den Support kontaktieren.',
    unavailable:'Das Abo konnte nicht geprüft werden. Bitte den Support kontaktieren.',
  },
  it: {
    test:'Abbonamento di prova · Nessun addebito reale', cancel:'Disattiva il rinnovo automatico',
    ask:'Disattivare il rinnovo e mantenere Premium fino al', keep:'Mantieni il rinnovo', confirm:'Conferma disdetta',
    done:'Rinnovo disattivato. Premium termina il', checking:'Verifica con Creem in corso…',
    unknown:'Disdetta non confermata. Contatta l’assistenza prima di riprovare.',
    unavailable:'Impossibile verificare l’abbonamento. Contatta l’assistenza.',
  },
  pt: {
    test:'Assinatura de teste · Sem cobranças reais', cancel:'Desativar a renovação automática',
    ask:'Cancelar a renovação e manter o Premium até', keep:'Manter renovação', confirm:'Confirmar cancelamento',
    done:'Renovação cancelada. O Premium termina em', checking:'Consultando a Creem…',
    unknown:'Cancelamento ainda não confirmado. Fale com o suporte antes de tentar novamente.',
    unavailable:'Não foi possível verificar a assinatura. Fale com o suporte.',
  },
};

const button = 'min-h-11 rounded-xl border border-border px-4 py-2 text-sm font-semibold hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring';

export function CreemTestStatus({ membership, locale }) {
  const labels = copy[locale] || copy.en;
  if (!membership.enabled) return null;
  if (membership.unavailable) return <p role="alert">{labels.unavailable}</p>;
  if (membership.checking) return <p role="status">{labels.checking}</p>;
  return null;
}

export default function CreemTestRenewal({ membership, locale }) {
  const [step, setStep] = useState('idle');
  const busy = useRef(false);
  const { enabled, active, expiresAt, state, refresh, unavailable } = membership;
  if (!enabled || (!active && !unavailable && !membership.checking)) return null;

  const labels = copy[locale] || copy.en;
  const date = active && <time dateTime={expiresAt}><bdi>{new Intl.DateTimeFormat(
    APP_LOCALE_TO_BCP47[locale] || 'en', { dateStyle:'long', timeStyle:'short' },
  ).format(new Date(expiresAt))}</bdi></time>;

  async function confirm() {
    if (busy.current || step !== 'confirm' || state !== 'active' || Date.parse(expiresAt) <= Date.now()) return;
    busy.current = true;
    setStep('sending');
    try {
      await creemTestCall('scheduleCancellation');
    } catch {
      // A lost response may still mean the provider received the request.
    }
    // Never use the mutation response to unlock access or announce success.
    try {
      await refresh({ cancelRefetch:true });
    } finally {
      busy.current = false;
      setStep('uncertain');
    }
  }

  return (
    <div className="mt-4 space-y-2 border-t border-border pt-4 text-sm">
      <p className="font-semibold">{labels.test}</p>
      <div aria-live="polite" aria-atomic="true">
        {unavailable || membership.checking ? <CreemTestStatus membership={membership} locale={locale} /> :
          state === 'scheduled_cancel' ? <p>{labels.done} {date}</p> :
          step === 'sending' ? <p>{labels.checking}</p> :
          state === 'cancel_pending' || step === 'uncertain' ? <p>{labels.unknown}</p> :
          step === 'confirm' ? (
            <div className="space-y-2">
              <p>{labels.ask} {date}?</p>
              <div className="flex flex-wrap gap-2">
                <button type="button" className={button} onClick={() => setStep('idle')}>{labels.keep}</button>
                <button type="button" className={button} onClick={confirm}>{labels.confirm}</button>
              </div>
            </div>
          ) : (
            <button type="button" className={button} onClick={() => setStep('confirm')}>{labels.cancel}</button>
          )}
      </div>
      <a className="inline-block break-all py-2 text-primary underline" dir="ltr"
        href="mailto:contact@mindful-path.me">contact@mindful-path.me</a>
    </div>
  );
}
