import React, { useEffect, useRef, useState } from 'react';
import { Leaf, Sprout, Trees, Check, ShieldCheck, ArrowUpRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/lib/AuthContext';
import { GrowingShieldMark } from '../brand/AppBrand';
import { getCurrentAppLocale } from '../i18n/appLocale';
import { getLegalCopy } from '../legal/legalContent';
import { getCommercialCopy } from '../legal/commercialContent';
import { billingCopy, premiumCopy } from './copy';
import { callBilling, loadCheckout, openCheckout, paymentLink, previewPrices, supportedCatalog } from './paddleClient';
import './paddle.css';

const symbols = { Starter: Sprout, Pro: Leaf, Advanced: Trees };

function PremiumOffer({ c, locale, quote, busy, subscribe }) {
  const { period, renewal, features } = premiumCopy(locale);
  const { common } = getLegalCopy(locale);
  const { refunds, policies } = getCommercialCopy(locale);
  return <>
    <article className="mp-premium" data-plan="Premium">
      <div className="mp-offer">
        <h1><bdi>Mindful Path Premium</bdi></h1>
        <div className="mp-price" aria-live="polite" aria-busy={!quote}>
          <bdi dir="auto">{quote?.formattedTotal || '…'}</bdi> <small>{period}</small>
        </div>
        <section>
          <h2>{c.analytics}</h2>
          <ul>{features.map(feature =>
            <li key={feature}><Check size={17} aria-hidden/>{feature}</li>)}</ul>
        </section>
        <p>{renewal}</p>
        <button className="mp-action" disabled={!quote || busy} aria-label={c.subscribe + ' · Mindful Path Premium'}
          onClick={() => subscribe(quote)}>{c.subscribe}<ArrowUpRight size={18} aria-hidden /></button>
        <div className="mp-secure"><ShieldCheck size={17} aria-hidden/>{c.payments}</div>
      </div>
      <img src="/art/botanical/garden-path-v2.webp" alt="" />
    </article>
    <nav className="mp-policies" aria-label={policies}>
      {Object.entries({ terms: common.terms, privacy: common.privacy, refunds }).map(([path, title]) =>
        <a key={path} href={'https://mindful-path.me/' + path + '?lang=' + locale}>{title}</a>)}
    </nav>
  </>;
}

function Plans({ config, c, locale }) {
  const [interval, change] = useState('month');
  const [sdk, setSdk] = useState(null);
  const [quotes, setQuotes] = useState(null);
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(false);
  const lock = useRef(false);
  const release = () => { lock.current = false; setBusy(false); };
  useEffect(() => {
    let watching = true;
    loadCheckout(config, e => {
      if (!watching) return;
      if (['checkout.error', 'checkout.failed'].includes(e.name)) setFailed(true);
      if (['checkout.closed', 'checkout.error', 'checkout.failed'].includes(e.name)) release();
    }).then(p => { if (watching) setSdk(p); }).catch(() => { if (watching) setFailed(true); });
    return () => { watching = false; };
  }, [config]);
  useEffect(() => {
    if (!sdk) return;
    let watching = true;
    previewPrices(sdk, config, interval)
      .then(list => { if (watching) setQuotes(list); })
      .catch(() => { if (watching) setFailed(true); });
    return () => { watching = false; };
  }, [sdk, config, interval]);
  async function subscribe(quote) {
    if (lock.current || quote.interval !== interval) return;
    lock.current = true;
    setBusy(true);
    try { await openCheckout(sdk, quote); }
    catch { release(); setFailed(true); }
  }
  if (failed || !supportedCatalog(config)) return <Problem c={c} />;
  if (config.mode === 'premium') {
    return <PremiumOffer c={c} locale={locale} quote={quotes?.find(q => q.name === 'Premium' && q.interval === 'month')}
      busy={busy} subscribe={subscribe} />;
  }
  return <>
    <h1>{c.choose}</h1>
    <div className="mp-period" role="group" aria-label={c.choose}>
      {['month','year'].map(value => <button key={value} aria-pressed={interval === value}
        disabled={busy} onClick={() => { if (value !== interval) { setQuotes(null); change(value); } }}>{c[value]}</button>)}
    </div>
    <div className="mp-plans" aria-live="polite" aria-busy={!quotes}>
      {config.catalog.map(tier => {
        const Icon = symbols[tier.name];
        const quote = quotes?.find(q => q.name === tier.name && q.interval === interval);
        const features = [c.subscription, c.invoices, ...(tier.analytics ? [c.analytics] : [])];
        return <article key={tier.name} data-plan={tier.name}>
          <div className="mp-symbol"><Icon size={28} aria-hidden /></div>
          <h2>{tier.name}</h2>
          <div className="mp-price"><bdi>{quote?.formattedTotal || '…'}</bdi> <small>{c[interval]}</small></div>
          <ul>{features.map(f => <li key={f}><Check size={17} aria-hidden />{f}</li>)}</ul>
          <button className="mp-action" disabled={!quote || busy} aria-label={c.subscribe + ' · ' + tier.name}
            onClick={() => subscribe(quote)}>{c.subscribe} <ArrowUpRight size={18} aria-hidden /></button>
        </article>;
      })}
    </div>
    <p className="mp-secure"><ShieldCheck size={18} aria-hidden />{c.payments}</p>
  </>;
}

function Problem({ c }) {
  return <div role="alert"><p>{c.failed}</p><button className="mp-action" onClick={() => window.location.reload()}>{c.retry}</button></div>;
}

export default function PaddlePage({ view }) {
  const { user } = useAuth();
  const { i18n } = useTranslation();
  const locale = getCurrentAppLocale(i18n);
  const c = billingCopy(locale);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const welcome = view === 'welcome';
  const plans = view === 'plans';
  const { data, isPending, isError, isFetching } = useQuery({
    queryKey: ['paddle', view, user?.id, window.location.search.includes('_ptxn')], enabled: !!user?.id,
    queryFn: () => plans ? callBilling('config', { resume: paymentLink() }) : callBilling('status'),
    retry: false, gcTime: 0, refetchOnWindowFocus: false,
    refetchInterval: q => welcome && !q.state.data?.tiers?.length && q.state.dataUpdateCount < 10 ? 3000 : false,
  });
  async function portal() {
    setBusy(true);
    try {
      const { url } = await callBilling('portal');
      const to = new URL(url);
      if (!['https://customer-portal.paddle.com', 'https://sandbox-customer-portal.paddle.com'].includes(to.origin)) throw new Error();
      window.location.assign(url);
    } catch { setBusy(false); setFailed(true); }
  }
  return <main className="mp-billing" lang={locale} dir={locale === 'he' ? 'rtl' : 'ltr'}>
    <header><Link to="/"><GrowingShieldMark size={35}/>Mindful Path</Link><Link to="/Settings">{c.account}</Link></header>
    {isError || failed ? <Problem c={c}/> : isPending ? <p role="status">{c.checking}</p> :
      plans && !data.hasSubscription && !data.blocked ? <Plans config={data} c={c} locale={locale}/> :
        <section className="mp-status">
          <h1>{welcome ? c.welcome : c.account}</h1>
          <p role="status">{data.tiers.length ? c.active + ' · ' + data.tiers.join(', ') :
            data.blocked ? c.account : isFetching ? c.checking : c.pending}</p>
          {data.canManage && <button className="mp-action" onClick={portal} disabled={busy}>{c.manage}</button>}
          {!data.hasSubscription && !data.blocked && !plans && !welcome && <Link to="/plans">{c.view}</Link>}
          <Link to={welcome ? '/billing' : '/Settings'}>{c.profile}</Link>
        </section>}
  </main>;
}
