import { useSearchParams } from 'react-router-dom';
import { normalizeAppLocale, changeAppLocale } from '@/components/i18n/appLocale';
import BotanicalAccent from '@/components/brand/BotanicalAccent';
import React from "react";
import { ShieldCheck } from "lucide-react";
import { useTranslation } from "react-i18next";
import { AppWordmark, GrowingShieldMark } from "@/components/brand/AppBrand";
import AuthLanguageSwitcher from "@/components/AuthLanguageSwitcher";
import { getLegalCopy } from '@/components/legal/legalContent';
import { publicLegalUrl } from '@/lib/publicLegalUrls';

export function AuthLegalLinks() {
  const { i18n } = useTranslation();
  const { language, privacy, terms } = getLegalCopy(i18n.resolvedLanguage || i18n.language);
  const linkClass = "font-semibold text-primary underline underline-offset-4";
  return (
    <p className="mt-5 text-center text-xs leading-5 text-muted-foreground">
      <a href={publicLegalUrl('/privacy', language)} target="_blank" rel="noopener noreferrer" className={linkClass}>
        {privacy.title}
      </a>
      <span aria-hidden="true"> · </span>
      <a href={publicLegalUrl('/terms', language)} target="_blank" rel="noopener noreferrer" className={linkClass}>
        {terms.title}
      </a>
    </p>
  );
}

export default function AuthLayout({ icon: Icon, title, subtitle, footer, children }) {
  const { t, i18n } = useTranslation();
  const [params, setParams] = useSearchParams();
  const requested = normalizeAppLocale(params.get('lang'));
  React.useEffect(() => {
    if (requested) void changeAppLocale(i18n, requested);
  }, [requested, i18n]);
  const selectLanguage = code => {
    void changeAppLocale(i18n, code);
    if (params.has('lang')) {
      const next = new URLSearchParams(params);
      next.set('lang', code);
      setParams(next, { replace: true });
    }
  };
  const isRtl = i18n.dir() === "rtl";

  return (
    <main
      data-testid="auth-layout"
      className="botanical-theme garden-public-background relative min-h-[100dvh] overflow-x-clip bg-background [--auth-pad-block:1.25rem] sm:[--auth-pad-block:2rem]"
      style={{
        paddingTop: 'calc(var(--auth-pad-block) + var(--sat, 0px))',
        paddingBottom: 'calc(var(--auth-pad-block) + var(--sab, 0px))',
        paddingLeft: 'calc(1rem + var(--sal, 0px))',
        paddingRight: 'calc(1rem + var(--sar, 0px))',
      }}
      dir={isRtl ? "rtl" : "ltr"}
    >
      <div className="pointer-events-none absolute -start-24 -top-28 h-72 w-72 rounded-full bg-teal-300/25 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-32 -end-24 h-80 w-80 rounded-full bg-amber-200/30 blur-3xl" />

      <div className="relative mx-auto flex w-full max-w-md flex-col justify-center"
        style={{ minHeight: 'calc(100dvh - 2 * var(--auth-pad-block) - var(--sat, 0px) - var(--sab, 0px))' }}>
        <div className="mb-4 flex items-center justify-between gap-3">
          <div className="flex min-w-0 flex-1 items-center gap-2.5">
            <GrowingShieldMark size={44} />
            <AppWordmark name={t("global.app_name")} className="max-w-[170px]" />
          </div>
          <AuthLanguageSwitcher onSelect={selectLanguage} />
        </div>

        <section className="overflow-hidden rounded-[30px] border border-border/70 bg-card/95 shadow-[0_28px_80px_rgba(36,105,92,0.18)] backdrop-blur-xl">
          <div className="px-6 pb-4 pt-7 text-center sm:px-8">
            <div className="mx-auto mb-3 inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-lg shadow-teal-700/20">
              <Icon className="h-6 w-6" aria-hidden="true" />
            </div>
            <div className="botanical-title-row"><h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">{title}</h1><BotanicalAccent variant="leaves" className="botanical-title-art !hidden sm:!block" /></div>
            {subtitle && <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-muted-foreground">{subtitle}</p>}
          </div>

          <div className="px-6 pb-6 sm:px-8 sm:pb-8">{children}</div>
        </section>

        {footer && <p className="mt-4 text-center text-sm text-muted-foreground">{footer}</p>}

        <div className="mt-4 flex items-center justify-center gap-2 text-center text-xs leading-5 text-muted-foreground">
          <ShieldCheck className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
          <span>{t("onboarding.welcome.privacy_note")}</span>
        </div>
      </div>
    </main>
  );
}
