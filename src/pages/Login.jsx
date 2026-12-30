import { normalizeAppLocale } from '@/components/i18n/appLocale';
import { ux } from '@/lib/uxCopy';
import { publicLegalUrl } from '@/lib/publicLegalUrls';
import React, { useState, useRef, useEffect } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Mail, Lock, Loader2 } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import AuthLayout from "@/components/AuthLayout";
import SocialAuthButtons from "@/components/SocialAuthButtons";
import { safeReturnTo } from "@/lib/authReturnTo";
import { startLoginAttempt } from "@/lib/loginAttempt";
import { getRuntimeRecoveryCopy } from "@/lib/runtimeRecoveryCopy";

export default function Login() {
  const { t, i18n } = useTranslation();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const attemptRef = useRef(null);
  const copy = getRuntimeRecoveryCopy(i18n.resolvedLanguage || i18n.language);
  useEffect(() => () => { attemptRef.current?.cancel(); attemptRef.current = null; }, []);

  const handleSubmit = async (event) => {
    event.preventDefault();
    if(attemptRef.current) return;
    setError("");
    setLoading(true);
    const attempt = startLoginAttempt(base44.auth, email.trim(), password);
    attemptRef.current = attempt;
    try {
      await attempt.promise;
      if (attemptRef.current !== attempt) return;
      window.location.replace(safeReturnTo());
    } catch (loginError) {
      if (attemptRef.current !== attempt || loginError?.name === 'AbortError') return;
      setError(loginError?.code === 'PROMISE_TIMEOUT' ? copy.loginTimeout : loginError?.message === "incomplete" ? t("auth.login.incomplete") : t("auth.login.failed") + " " + ux(i18n.language, "loginError"));
      attemptRef.current = null;
      setLoading(false);
    }
  };

  const locale = normalizeAppLocale(i18n.language, 'en');
  const forgotTo = '/forgot-password?lang=' + locale + (email ? '&email=' + encodeURIComponent(email) : '');
  const registerTo = "/register" + (safeReturnTo() !== "/" ? `?returnTo=${encodeURIComponent(safeReturnTo())}` : "");

  return (
    <AuthLayout
      icon={Mail}
      title={t("auth.login.title")}
      subtitle={t("auth.login.subtitle")}
      footer={
        <>
          {t("auth.login.no_account")}{" "}
          <Link to={registerTo} className="font-semibold text-primary hover:underline">
            {t("auth.login.signup")}
          </Link>
        </>
      }
    >
      <p className="mb-4 text-center text-sm text-foreground">
        {ux(locale, 'invite')}{' '}
        <a className="font-semibold underline" href={'https://mindful-path.me/tour?lang=' + locale}>{ux(locale, 'tour')}</a>
      </p>
      <SocialAuthButtons />

      <div className="relative my-5">
        <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-slate-200" /></div>
        <div className="relative flex justify-center text-xs uppercase">
          <span className="bg-[hsl(var(--card)/0.97)] px-3 text-muted-foreground">{t("auth.or")}</span>
        </div>
      </div>

      {error && <div role="alert" className="mb-4 rounded-2xl bg-red-50 p-3 text-sm text-red-700">{error}</div>}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="email">{t("auth.login.email")}</Label>
          <div className="relative">
            <Mail className="absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
            <Input disabled={loading} id="email" type="email" inputMode="email" autoComplete="email" autoFocus placeholder="you@example.com" value={email} onChange={(event) => setEmail(event.target.value)} className="h-12 rounded-2xl ps-10" required />
          </div>
        </div>
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-3">
            <Label htmlFor="password">{t("auth.login.password")}</Label>
            <Link to={forgotTo} className="inline-flex items-center min-h-11 text-sm font-semibold text-foreground underline">{t("auth.login.forgot")}</Link>
          </div>
          <div className="relative">
            <Lock className="absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
            <Input disabled={loading} id="password" type="password" autoComplete="current-password" placeholder="••••••••" value={password} onChange={(event) => setPassword(event.target.value)} className="h-12 rounded-2xl ps-10" required />
          </div>
        </div>
        <Button type="submit" variant="outline" className="h-12 w-full rounded-2xl border-border font-semibold text-primary" disabled={loading}>
          {loading && <Loader2 className="me-2 h-4 w-4 animate-spin" />}
          {loading ? t("auth.login.loading") : t("auth.login.submit")}
        </Button>
      </form>

      <p className="mt-5 text-center text-xs leading-5 text-muted-foreground">
        <a href={publicLegalUrl('/privacy', i18n.language)} target="_blank" rel="noopener noreferrer" className="font-semibold text-primary underline underline-offset-4">{t("settings.data_privacy.privacy_policy")}</a>
        <span aria-hidden="true"> · </span>
        <a href={publicLegalUrl('/terms', i18n.language)} target="_blank" rel="noopener noreferrer" className="font-semibold text-primary underline underline-offset-4">{t("settings.data_privacy.terms_of_service")}</a>
      </p>
    </AuthLayout>
  );
}
