import { useState } from 'react';
import { appDef, appDefs, type AppId } from '../core/content';
import { versionEffect } from '../core/effects';
import { levelOf } from '../core/game';
import { appRam, leastRam, nextVersion, powerAt, tooBig } from '../core/rules';
import { useGame } from './context';

/** Süs değil: ileride oyuncunun düzenleyeceği kodun ilk hâli. */
const source: Record<AppId, string> = {
  tunel: 'let kapi = hedef.port("duvar")\nwhile (kapi.kapali) {\n  paket.gonder(kapi, { guc })\n}\nacikKal()',
  kirici: 'for (let parola of sozluk) {\n  if (hedef.dene(parola, { guc })) {\n    return parola\n  }\n}',
  temizleyici: 'let kayitlar = hedef.oku("giris.log")\nfor (let satir of kayitlar) {\n  if (satir.kim == ben) sil(satir)\n}',
  susturucu: 'on("paket", p => {\n  p.gecikme = rastgele(20, 90)\n  p.gurultu *= 0.6\n})\nacikKal()',
  kilif: 'on("ajan", a => {\n  a.goster("yazici-hizmeti")\n})\nacikKal()',
  gozcu: 'let yol = zincir.dinle()\nwhile (yol.sessiz) bekle(1)\nuyar(yol.kalanSure)',
  dedektor: 'for (let dosya of hedef.liste()) {\n  if (dosya.sahibi == "guvenlik") isaretle(dosya)\n}\nacikKal()',
  cozucu: 'let blok = kanal.oku(16)\nwhile (!anahtar.uyar(blok)) {\n  anahtar = sonraki(anahtar, { guc })\n}\nkanal.ac(anahtar)',
  taklitci: 'let cihaz = ag.dinle().ilkTanidik()\nkimlik.kopyala(cihaz.seri, cihaz.surum)\nag.kaydol(kimlik)',
  cevirici: 'on("deneme", d => {\n  d.govde = bicimle(d.govde, secilen)\n})\nacikKal()',
  geciktirici: 'on("gecis", g => {\n  g.zamanDamgasi += rastgele(12, 40)\n})\nacikKal()',
  oyalayici: 'on("plan", p => {\n  for (let adim of p.adimlar) adim.onaySor()\n})\nacikKal()',
  dagitici: 'let kapilar = hedef.kapilar()\nfor (let i of islemciler) {\n  i.calistir(uygulama.kopya(), kapilar.siradaki())\n}\nhepsiniBekle()',
  cifthat: 'let hatlar = [ag.ac("fiber"), ag.ac("yedek")]\non("kesinti", h => {\n  hatlar.digeri(h).devral(h.kalan)\n})\nacikKal()',
  esleyici: 'on("toparlan", k => {\n  k.saat.geri(k.sure)\n  k.digerleri.bekle()\n})\nacikKal()',
  sessizkirici: '// Açık Kapı: bozma, yalnızca dene.\nfor (let parola of sozluk) {\n  bekle(sessizAn())\n  if (hedef.dene(parola, { guc })) return parola\n}',
  ikili: '// Gölge Pazar: bir fiyatına iki kapı.\nlet kapi = hedef.port("duvar")\nkapi.ac({ guc: guc - 1 })\nkapi.ardi.dene(sozluk, { guc: guc - 1 })\nacikKal()',
  fisilti: '// Sessiz Hat\non("an", a => a.iz /= 2)\nacikKal()',
  zincir: 'let yol = [sen]\nfor (let proxy of secilenler) {\n  yol.push(proxy.ac())\n}\nyol.push(hedef)',
  radyo: 'let yayin = ac("korfez-fm")\nhoparlor.cal(yayin)\nacikKal()',
};

export function AppsView() {
  const { game, t, act } = useGame();
  const [chosen, setChosen] = useState<AppId>('tunel');
  const level = game.apps[chosen];
  const offer = nextVersion(game.apps, chosen);
  const opensAt = appDef(chosen).level;
  const early = levelOf(game) < opensAt;
  const big = offer !== null && tooBig(game.machine, game.apps, chosen, offer.level);
  const change = versionEffect(game.machine, game.apps, chosen);
  const missing = offer ? offer.price - game.credits : 0;

  return (
    <div className="apps">
      <ul>
        {appDefs.filter((a) => !a.faction || game.apps[a.id] > 0).sort((a, b) => a.level - b.level).map(({ id, level }) => (
          <li key={id}>
            <button type="button" aria-current={id === chosen ? 'true' : undefined} onClick={() => setChosen(id)}>
              <i className={`tile c-${id}`} aria-hidden="true">
                {t(`app.${id}`).slice(0, 2)}
              </i>
              <strong>{t(`app.${id}`)}</strong>
              <small className="effect">{t(`apps.short.${id}`)}</small>
              <small>{game.apps[id] ? t('apps.version', { version: `${game.apps[id]}.0` }) : t(levelOf(game) < level ? 'apps.unlock' : 'apps.absent', { level })}</small>
            </button>
          </li>
        ))}
      </ul>
      <article>
        <h3>{t(`app.${chosen}`)}</h3>
        <p>{t(`apps.about.${chosen}`)}</p>
        <p className="quiet">{t(chosen === 'zincir' ? 'apps.perHop' : 'apps.ram', { ram: { gb: appRam(chosen, level) } })}</p>
        <h4>{t('apps.why')}</h4>
        <p>{t(`apps.why.${chosen}`)}</p>
        {offer ? (
          <div className="offer">
            {change && (
              <>
                <h4>{t('apps.upgrade')}</h4>
                <p>{t(change.key, change.params)}</p>
              </>
            )}
            <button
              type="button"
              className="main"
              disabled={early || big || missing > 0 || game.session !== null || game.paused}
              onClick={() => act({ type: 'develop', app: chosen })}
            >
              {t('apps.develop', { version: `${offer.level}.0`, price: offer.price })}
            </button>
            {early ? (
              <p className="quiet">{t('apps.unlock', { level: opensAt })}</p>
            ) : game.session ? (
              <p className="quiet">{t('machine.locked')}</p>
            ) : big ? (
              <p className="quiet">{t('apps.tooBig', { needs: { gb: leastRam({ ...game.apps, [chosen]: offer.level }) } })}</p>
            ) : (
              missing > 0 && <p className="quiet">{t('machine.short', { missing })}</p>
            )}
          </div>
        ) : (
          <p className="quiet">{t(appDef(chosen).versions.length > 1 ? 'apps.latest' : 'apps.single')}</p>
        )}
        <h4>{t('apps.source')}</h4>
        <pre>
          {`guc = ${powerAt(Math.max(1, level)).toFixed(0)}\n\n`}
          {source[chosen]}
        </pre>
      </article>
    </div>
  );
}
