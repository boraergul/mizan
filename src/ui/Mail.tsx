import { useState } from 'react';
import { openMissions, rewardOf } from '../core/game';
import { useGame } from './context';

/** Oyun bitmediği için kutuda yalnızca son işler durur. */
const INBOX = 12;

export function Mail() {
  const { game, t, act } = useGame();
  const all = openMissions(game);
  const inbox = all.slice(-INBOX).reverse();
  const [chosen, setChosen] = useState(game.missionId);
  const mission = inbox.find((m) => m.id === chosen) ?? inbox[0]!;
  const done = game.completed.includes(mission.id);
  const active = game.missionId === mission.id;

  return (
    <div className="mail">
      <ul>
        {inbox.map((m) => (
          <li key={m.id}>
            <button type="button" aria-current={m === mission ? 'true' : undefined} onClick={() => setChosen(m.id)}>
              <span>{t(`mail.${m.textId}.from`, m.params)}</span>
              <strong>{t(`mail.${m.textId}.subject`, m.params)}</strong>
              <small>{t(game.completed.includes(m.id) ? 'mail.done' : m.id === game.missionId ? 'mail.active' : 'mail.new')}</small>
            </button>
          </li>
        ))}
      </ul>
      <article>
        <h3>{t(`mail.${mission.textId}.subject`, mission.params)}</h3>
        <p className="quiet">{t(`mail.${mission.textId}.from`, mission.params)}</p>
        <p className="mail-body">{t(`mail.${mission.textId}.body`, mission.params)}</p>
        <p className="pay">{t('mail.reward', { reward: rewardOf(game, mission) })}</p>
        <button
          type="button"
          className="main"
          disabled={active || game.session !== null || game.paused}
          onClick={() => act({ type: 'accept', mission: mission.id })}
        >
          {t(active ? 'mail.active' : done ? 'mail.replay' : 'mail.accept')}
        </button>
      </article>
    </div>
  );
}
