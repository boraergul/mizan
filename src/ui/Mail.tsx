import { useState } from 'react';
import { openMissions, rewardOf } from '../core/game';
import { useGame } from './context';

export function Mail() {
  const { game, t, act } = useGame();
  const inbox = [...openMissions(game)].reverse();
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
              <span>{t(`mail.${m.id}.from`)}</span>
              <strong>{t(`mail.${m.id}.subject`)}</strong>
              <small>{t(game.completed.includes(m.id) ? 'mail.done' : m.id === game.missionId ? 'mail.active' : 'mail.new')}</small>
            </button>
          </li>
        ))}
      </ul>
      <article>
        <h3>{t(`mail.${mission.id}.subject`)}</h3>
        <p className="quiet">{t(`mail.${mission.id}.from`)}</p>
        <p className="mail-body">{t(`mail.${mission.id}.body`)}</p>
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
