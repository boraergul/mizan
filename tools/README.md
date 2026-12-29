# Video ve ses araçları

Oyunun `public/` altındaki videoları, sesleri ve müziği bu araçlarla üretildi. Oyunu çalıştırmak için gerekmezler; bir sahneyi değiştirmek istediğinde kullanırsın.

Gerekenler: Python 3.13, `pip install bpy numpy opencv-python-headless`, `ffmpeg` (VP9, Opus, MP3), `espeak-ng`, Node.js 22.

```sh
# 1. Kareler. Bütün sahneler dört çekirdekte yaklaşık bir buçuk saat sürer; var olan kare yeniden çizilmez.
python tools/video/render.py /tmp/kare            # hepsi
python tools/video/render.py /tmp/kare a1 a2      # yalnız bu çekimler
python tools/video/render.py /tmp/onizleme a1 --kare 0.6   # çekimin %60'ındaki tek kare

# 2. Kurgu, müzik ve kodlama
python tools/video/compose.py /tmp/kare public/video acilis imza dun satilik emir bekci finalsehir finaldeniz

# 3. Konuşmalar: yazılar src/story/videos.ts dosyasından gelir
node tools/video/cues.mjs > /tmp/videolar.json
python tools/audio/voices.py /tmp/videolar.json public/voice

# 4. Oyun içi döngüler
python tools/audio/loops.py public/sound
```

| Dosya | İşi |
| --- | --- |
| `video/sets.py` | Şehir, ağ merkezi, oda, çekirdek ve sokak setleri |
| `video/render.py` | Çekimler: süre, kare sayısı, kamera yolu, ışık değişimi |
| `video/compose.py` | Ara kareler, ışıma, yağmur, gren, kapak resmi, kodlama |
| `audio/synth.py`, `score.py` | Ses üretimi ve videoların müziği |

Çekim süresi değişirse `video/render_times.py` ile `src/story/videos.ts` de değişmelidir.

Gerçek seslendirme kaydedilince aynı adlarla `public/voice/tr` ve `public/voice/en` içine konması yeter.
