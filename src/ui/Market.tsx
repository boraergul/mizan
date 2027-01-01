import { useState } from 'react';
import { balance, type AppId } from '../core/content';
import { MARKET_CHAPTER, buyProblem, chapterNow, developProblem, hopsOf, orderOf, orderReward, proxyPrice, saleOf, toolPower } from '../core/game';
import { proxyKinds } from '../core/proxies';
import { nextVersion } from '../core/rules';
import { useGame } from './context';

export function Market() {
  const { game, t, act, locale } = useGame();
  const { listing } = game;
  const [name, setName] = useState('');
  const [written, setWritten] = useState<AppId | null>(null);
  if (chapterNow(game) < MARKET_CHAPTER) return <div className="page"><p className="quiet">{t('market.locked')}</p></div>;

  const owned = hopsOf(game).filter((h) => h.bought);
  const noProxy = buyProblem(game, 'hizli');
  const order = orderOf(game);
  const met = order?.needs.filter((n) => game.apps[n.app] >= n.version).length ?? 0;
  const ready = met === order?.needs.length;
  const fresh = !listing || toolPower(game) > listing.power;
  const version = `${(listing?.version ?? 0) + 1}.0`;

  return (
    <div className="page split">
      <section>
        <h3>{listing ? `${listing.name} ${listing.version}.0` : t('market.tool')}</h3>
        <p className="quiet">{t('market.about')}</p>
        <dl className="facts">
          <div><dt>{t('market.power')}</dt><dd>{toolPower(game)}</dd></div>
          {listing && (
            <>
              <div><dt>{t('market.value')}</dt><dd>{listing.value.toLocaleString(locale, { style: 'percent' })}</dd></div>
              <div><dt>{t('market.next')}</dt><dd>{saleOf(game).toLocaleString(locale)} ₵</dd></div>
              <div><dt>{t('market.earned')}</dt><dd>{listing.earned.toLocaleString(locale)} ₵</dd></div>
            </>
          )}
        </dl>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            act({ type: 'release', name: name.trim() || (listing ? '' : t('market.namePlaceholder')) });
          }}
        >
          {!listing && (
            <label className="field">
              {t('market.name')}
              <input value={name} onChange={(e) => setName(e.target.value)} maxLength={20} placeholder={t('market.namePlaceholder')} autoComplete="off" />
            </label>
          )}
          <button type="submit" className="main" disabled={!fresh || game.paused}>
            {t(listing ? 'market.update' : 'market.release', { version })}
          </button>
          {listing && fresh && <p className="ok">{t('market.fresh')}</p>}
          {!fresh && <p className="quiet">{t('market.stale')}</p>}
        </form>
        <h3>{t('market.proxies')}</h3>
        <p className="quiet">{t('market.proxyText')}</p>
        <ul className="needs">
          {proxyKinds.map((kind) => {
            const problem = buyProblem(game, kind);
            const { seconds, speed } = balance.proxyKinds[kind];
            return (
              <li key={kind}>
                <strong>{t(`proxy.kind.${kind}`)}</strong>
                <span className="quiet">{t('market.proxyEffect', { seconds, slower: (1 - speed).toLocaleString(locale, { style: 'percent' }) })}</span>
                <button
                  type="button"
                  aria-label={t('market.proxyBuy', { kind: t(`proxy.kind.${kind}`), price: proxyPrice(game, kind) })}
                  disabled={game.paused || problem !== null}
                  onClick={() => act({ type: 'buyProxy', kind })}
                >
                  {t('market.buy', { price: proxyPrice(game, kind) })}
                </button>
              </li>
            );
          })}
        </ul>
        {owned.length > 0 && (
          <p className="ok" role="status">
            {t('market.proxyOwned', { list: owned.map((h) => t('market.proxyItem', { proxy: h.name, kind: t(`proxy.kind.${h.kind}`) })).join(', ') })}
          </p>
        )}
        {noProxy && <p className="quiet">{t(noProxy.key, noProxy.params)}</p>}
      </section>
      <section>
        <h3>{t('market.order')}</h3>
        {order ? (
          <>
            <p className="quiet">{t('market.orderText')}</p>
            <ul className="needs">
              {order.needs.map((n) => {
                const offer = game.apps[n.app] < n.version ? nextVersion(game.apps, n.app) : null;
                const problem = offer && developProblem(game, n.app);
                return (
                  <li key={n.app}>
                    <i className={`dot c-${n.app}`} aria-hidden="true" />
                    <strong>{t(`app.${n.app}`)} {n.version}.0</strong>
                    <span className={game.apps[n.app] >= n.version ? 'ok' : 'quiet'}>
                      {t('market.have', { version: game.apps[n.app] ? `${game.apps[n.app]}.0` : '—' })}
                    </span>
                    {offer && (
                      <button
                        type="button"
                        aria-label={t('market.develop', { app: t(`app.${n.app}`), version: `${offer.level}.0`, price: offer.price })}
                        disabled={game.paused || problem !== null}
                        onClick={() => {
                          act({ type: 'develop', app: n.app });
                          setWritten(n.app);
                        }}
                      >
                        {t('apps.develop', { version: `${offer.level}.0`, price: offer.price })}
                      </button>
                    )}
                    {problem && <p className="quiet">{t(problem.key, problem.params)}</p>}
                    {written === n.app && (
                      <p className="ok" role="status">
                        {t('market.written', { app: t(`app.${n.app}`), version: `${game.apps[n.app]}.0`, effect: t(`apps.short.${n.app}`) })}
                      </p>
                    )}
                  </li>
                );
              })}
            </ul>
            <p className={ready ? 'ok' : 'quiet'}>{t('market.progress', { met, total: order.needs.length })}</p>
            <button type="button" className="main" disabled={!ready || game.paused} onClick={() => act({ type: 'deliver' })}>
              {t('market.deliver', { reward: orderReward(order.chapter) })}
            </button>
          </>
        ) : (
          <p className="quiet">{t('market.noOrder')}</p>
        )}
      </section>
    </div>
  );
}
