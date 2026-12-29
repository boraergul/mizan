import { useEffect, useRef, useState } from 'react';
import { videos, type Cue } from '../story/videos';
import { useGame } from './context';
import { media } from './media';

const TYPE_SPEED = 28;

/**
 * Hikâye videosu. Görüntü iki dilde ortaktır; yazılar burada çizilir, sesler seçili dilden çalınır.
 * Video açılamazsa altyazılar yine kendi saatiyle akar, oyuncu hikâyeyi kaçırmaz.
 */
export function Player({ id, onDone }: { id: string; onDone: () => void }) {
  const { t, locale, settings, change } = useGame();
  const info = videos.find((v) => v.id === id);
  const video = useRef<HTMLVideoElement>(null);
  const voice = useRef<HTMLAudioElement>(null);
  const skip = useRef<HTMLButtonElement>(null);
  const [time, setTime] = useState(0);
  const [paused, setPaused] = useState(false);
  const [failed, setFailed] = useState(false);
  const done = useRef(onDone);
  done.current = onDone;
  const text = (cue: Cue) => cue.text[locale === 'tr' ? 0 : 1];

  useEffect(() => {
    if (!info) return done.current();
    skip.current?.focus();
    // Ses izni yoksa video sessiz oynar; oyuncu siyah ekranda beklemez.
    video.current?.play().catch(() => {
      if (!video.current || video.current.error) return;
      video.current.muted = true;
      video.current.play().catch(() => setPaused(true));
    });
  }, [info]);

  // Videonun kendi sesi müzik kanalını, konuşmalar konuşma kanalını izler.
  useEffect(() => {
    if (video.current) video.current.volume = settings.master * settings.music;
    if (voice.current) voice.current.volume = settings.master * settings.speech;
  }, [info, settings]);

  useEffect(() => {
    if (paused) return;
    const step = 50;
    const timer = setInterval(() => {
      if (failed) setTime((now) => now + step / 1000);
      else if (video.current) setTime(video.current.currentTime);
    }, step);
    return () => clearInterval(timer);
  }, [paused, failed]);

  useEffect(() => {
    if (failed && info && time >= info.seconds) done.current();
  }, [failed, info, time]);

  const now = info?.cues.filter((c) => time >= c.from && time < c.to) ?? [];
  const line = now.find((c) => c.voice)?.voice ?? null;
  useEffect(() => {
    const audio = voice.current;
    if (!audio || !line) return;
    audio.src = media(`voice/${locale}/${line}.mp3`);
    audio.play().catch(() => {});
    // Dil video sırasında değişirse söz baştan başlamaz; sıradaki sözden itibaren değişir.
  }, [line]);
  useEffect(() => {
    if (paused) voice.current?.pause();
    else if (voice.current?.src && !voice.current.ended) voice.current.play().catch(() => {});
  }, [paused]);

  if (!info) return null;
  const toggle = () => {
    if (!failed) {
      if (paused) video.current?.play().catch(() => {});
      else video.current?.pause();
    }
    setPaused(!paused);
  };

  return (
    <div
      className="player"
      role="dialog"
      aria-modal="true"
      aria-label={t('player.label', { title: info.title[locale === 'tr' ? 0 : 1] })}
      onKeyDown={(e) => {
        if (e.key === 'Escape') onDone();
      }}
    >
      <div className="frame">
        <video
          ref={video}
          src={media(`video/${id}.webm`)}
          muted={!settings.sound}
          playsInline
          preload="auto"
          onEnded={onDone}
          onError={() => setFailed(true)}
        />
        <audio ref={voice} muted={!settings.sound} />
        {now.map((c) => {
          if (c.kind === 'title') return <p key={c.from} className="cue-title" style={{ animationDuration: `${c.to - c.from}s` }}>{text(c)}</p>;
          if (c.kind === 'screen') {
            const shown = Math.floor((time - c.from) * TYPE_SPEED);
            return (
              <pre key={c.from} className={`cue-screen ${c.cold ? 'cold' : ''}`}>
                <span className="sr">{text(c)}</span>
                <span aria-hidden="true">{text(c).slice(0, shown)}</span>
              </pre>
            );
          }
          return settings.captions ? (
            <p key={c.from} className={`cue-say ${c.cold ? 'cold' : ''}`}>
              {c.who && <b>{t(`speaker.${id === 'bekci' && c.cold ? 'bekci' : c.who}`)}:</b>} {text(c)}
            </p>
          ) : null;
        })}
      </div>
      <div className="player-actions">
        <button type="button" onClick={() => change({ captions: !settings.captions })}>
          {t(settings.captions ? 'player.captionsOff' : 'player.captionsOn')}
        </button>
        <button type="button" onClick={toggle}>
          {t(paused ? 'player.play' : 'player.pause')}
        </button>
        <button ref={skip} type="button" onClick={onDone}>
          {t('player.skip')}
        </button>
      </div>
    </div>
  );
}
