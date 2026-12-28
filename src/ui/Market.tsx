import { useState } from 'react';
import { appWord, commandWord } from '../core/commands';
import { MARKET_CHAPTER, chapterNow, orderOf, orderReward, saleOf, toolPower } from '../core/game';
import { useGame } from './context';

export function Market() {
  const { game, t, act, submit, locale } = useGame();
  const { listing } = game;
  const [name, setName] = useState('');
  if (chapterNow(game) < MARKET_CHAPTER) return <div className="page"><p className="quiet">{t('market.locked')}</p></div>;

  const order = orderOf(game);
  const ready = order?.needs.every((n) => game.apps[n.app] >= n.version);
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
          {!fresh && <p className="quiet">{t('market.stale')}</p>}
        </form>
      </section>
      <section>
        <h3>{t('market.order')}</h3>
        {order ? (
          <>
            <p className="quiet">{t('market.orderText')}</p>
            <ul className="needs">
              {order.needs.map((n) => (
                <li key={n.app}>
                  <i className={`dot c-${n.app}`} aria-hidden="true" />
                  <strong>{t(`app.${n.app}`)} {n.version}.0</strong>
                  <span className={game.apps[n.app] >= n.version ? 'ok' : 'quiet'}>
                    {t('market.have', { version: game.apps[n.app] ? `${game.apps[n.app]}.0` : '—' })}
                  </span>
                  {game.apps[n.app] < n.version && (
                    <button type="button" disabled={game.paused} onClick={() => submit(`${commandWord('develop', locale)} ${appWord(n.app, locale)}`)}>
                      {commandWord('develop', locale)}
                    </button>
                  )}
                </li>
              ))}
            </ul>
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
