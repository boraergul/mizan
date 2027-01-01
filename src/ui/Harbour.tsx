import { useEffect, useRef } from 'react';
import { harbour } from '../story/radio';
import { useGame } from './context';
import { media } from './media';

/** Ses çalamıyorsa yazı, okunacak kadar ekranda kalır. */
const READING_MS = 16_000;

/** Liman telsizi: bölüm başında proxy'lerin yeni türlerini bir kez okur. Aynı bilgi haberlerde de durur. */
export function Harbour({ chapter, onDone }: { chapter: number; onDone: () => void }) {
  const { t, locale, settings } = useGame();
  const { id, text } = harbour[chapter]!;
  const audio = useRef<HTMLAudioElement>(null);
  const done = useRef(onDone);
  done.current = onDone;
  useEffect(() => {
    if (audio.current) audio.current.volume = settings.master * settings.speech;
  }, [settings]);
  useEffect(() => {
    const voice = audio.current!;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let open = true;
    voice.play().catch(() => open && (timer = setTimeout(() => done.current(), READING_MS)));
    return () => {
      open = false;
      clearTimeout(timer);
      voice.pause();
    };
  }, []);
  return (
    <section className="trace harbour" aria-label={t('harbour.title')}>
      <h2>{t('harbour.title')}</h2>
      {/* Dil anons sırasında değişirse söz baştan başlamaz; yalnızca yazı değişir. */}
      <audio ref={audio} src={useRef(media(`voice/${locale}/${id}.mp3`)).current} muted={!settings.sound} onEnded={onDone} />
      <p role="status" className={settings.captions ? undefined : 'sr'}>{text[locale === 'tr' ? 0 : 1].replace(/^[^.]+\. /, '')}</p>
      <button type="button" onClick={onDone}>
        {t('harbour.close')}
      </button>
    </section>
  );
}
