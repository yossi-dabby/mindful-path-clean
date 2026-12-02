import React, { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { AlertCircle } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { startLoginAttempt } from '@/lib/loginAttempt';
import { getRuntimeRecoveryCopy } from '@/lib/runtimeRecoveryCopy';

export default function AuthErrorBanner({ onDismiss, inline = false, expectedUserId, onRecovered }) {
  const { t, i18n } = useTranslation();
  const copy = getRuntimeRecoveryCopy(i18n.resolvedLanguage || i18n.language);
  const [expanded, setExpanded] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const attemptRef = useRef(null);
  const bannerRef = useRef(null);
  useEffect(() => {
    if (inline) {
      bannerRef.current?.focus({ preventScroll: true });
      bannerRef.current?.scrollIntoView({ block: 'nearest' });
    }
  }, [inline]);
  useEffect(() => () => { attemptRef.current?.cancel(); attemptRef.current = null; }, []);
  const redirect = () => {
    const currentPath = window.location.pathname + window.location.search;
    base44.auth.redirectToLogin(currentPath);
  };
  const signIn = async event => {
    event.preventDefault();
    if (attemptRef.current) return;
    setError(''); setLoading(true);
    const attempt = startLoginAttempt(base44.auth, email.trim(), password, { expectedUserId });
    attemptRef.current = attempt;
    try {
      await attempt.promise;
      if (attemptRef.current !== attempt) return;
      setPassword('');
      onRecovered?.();
    } catch (failure) {
      if (attemptRef.current !== attempt || failure?.name === 'AbortError') return;
      setError(failure?.code === 'ACCOUNT_MISMATCH' ? copy.accountMismatch : failure?.code === 'PROMISE_TIMEOUT' ? copy.loginTimeout : t('auth.login.failed'));
    } finally {
      if (attemptRef.current === attempt) { attemptRef.current = null; setLoading(false); }
    }
  };
  return (
    <div ref={bannerRef} tabIndex={-1} className={inline ? 'mb-4 w-full' : 'fixed top-4 left-1/2 -translate-x-1/2 max-w-md w-full px-4'}
      style={inline ? undefined : { zIndex: 90 }} role="alert" aria-live="assertive">
      <div className="rounded-xl border border-red-300 bg-red-50 p-4 text-slate-900 dark:border-red-800 dark:bg-red-950 dark:text-red-50">
        <div className="flex items-start gap-3">
          <AlertCircle className="mt-1 h-5 w-5 shrink-0 text-red-600" aria-hidden="true" />
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold">{copy.sessionExpired}</p>
            <p className="my-2 text-sm">{copy.sessionMessage}</p>
            {!expanded && <Button type="button" size="sm" onClick={() => expectedUserId && onRecovered ? setExpanded(true) : redirect()}>{copy.signIn}</Button>}
            {onDismiss && <Button type="button" disabled={loading} size="sm" variant="ghost" onClick={onDismiss}>{copy.dismiss}</Button>}
          </div>
        </div>
        {expanded && <form onSubmit={signIn} className="mt-3 space-y-3">
          <p className="text-sm">{copy.accountMismatch}</p>
          <div><Label htmlFor="session-recovery-email">{t('auth.login.email')}</Label><Input id="session-recovery-email" type="email" autoComplete="email" autoFocus required disabled={loading} value={email} onChange={event => setEmail(event.target.value)} /></div>
          <div><Label htmlFor="session-recovery-password">{t('auth.login.password')}</Label><Input id="session-recovery-password" type="password" autoComplete="current-password" required disabled={loading} value={password} onChange={event => setPassword(event.target.value)} /></div>
          {error && <p role="alert" className="text-sm font-semibold">{error}</p>}
          <Button type="submit" disabled={loading}>{loading ? t('auth.login.loading') : copy.signIn}</Button>
          <p className="text-xs">{copy.leaveWarning}</p>
          <Button type="button" variant="link" disabled={loading} onClick={redirect}>{copy.otherSignIn}</Button>
        </form>}
      </div>
    </div>
  );
}
