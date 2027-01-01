import { useState } from 'react';
import type { Mission } from '../core/content';
import { openMissions, rewardOf } from '../core/game';
import { senderOf } from '../core/people';
import { useGame } from './context';

/** Oyun bitmediği için kutuda yalnızca son işler durur. */
const INBOX = 12;

export function Mail() {
  const { game, t, act, showPerson } = useGame();
  const all = openMissions(game);
  const done = (m: Mission) => game.completed.includes(m.id);
  // Önce yapılacaklar, hikâye en üstte; sonra en son biten.
  const inbox = [...all.filter((m) => !done(m)), ...all.filter(done).sort((a, b) => game.completed.indexOf(b.id) - game.completed.indexOf(a.id))].slice(0, INBOX);
  const tag = (m: Mission) => (m.faction ? ` · ${t(`faction.${m.faction}`)}` : m.kind === 'contract' ? ` · ${t('mail.contract')}` : '');
  const [chosen, setChosen] = useState(game.missionId);
  const mission = inbox.find((m) => m.id === chosen) ?? inbox[0]!;
  const active = game.missionId === mission.id;
  const sender = senderOf(mission.id);
  const from = t(`mail.${mission.textId}.from`, mission.params);

  return (
    <div className="mail">
      <ul>
        {inbox.map((m) => (
          <li key={m.id}>
            <button type="button" aria-current={m.id === mission.id ? 'true' : undefined} onClick={() => setChosen(m.id)}>
              <span>{t(`mail.${m.textId}.from`, m.params)}</span>
              <strong>{t(`mail.${m.textId}.subject`, m.params)}</strong>
              <small>{t(m.id === game.missionId ? 'mail.active' : done(m) ? 'mail.done' : 'mail.new')}{tag(m)}</small>
            </button>
          </li>
        ))}
      </ul>
      <article>
        <h3>{t(`mail.${mission.textId}.subject`, mission.params)}</h3>
        {sender ? (
          <button type="button" className="sender" aria-label={t('mail.who', { name: from })} title={t('mail.who', { name: from })} onClick={() => showPerson(sender.id)}>
            {from}
          </button>
        ) : (
          <p className="quiet">{from}</p>
        )}
        <p className="mail-body">{t(`mail.${mission.textId}.body`, mission.params)}</p>
        <p className="pay">{t('mail.reward', { reward: rewardOf(game, mission) })}</p>
        <button
          type="button"
          className="main"
          disabled={active || game.session !== null || game.paused}
          onClick={() => act({ type: 'accept', mission: mission.id })}
        >
          {t(active ? 'mail.active' : done(mission) ? 'mail.replay' : 'mail.accept')}
        </button>
      </article>
    </div>
  );
}
