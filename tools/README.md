# Video ve ses araçları

Oyunun `public/` altındaki videoları, sesleri ve müziği bu araçlarla üretildi. Oyunu çalıştırmak için gerekmezler; bir sahneyi değiştirmek istediğinde kullanırsın.

Gerekenler: Python 3.13, `pip install bpy numpy scipy opencv-python-headless OpenEXR pillow fonttools brotli sherpa-onnx faster-whisper`, `ffmpeg` (VP9, Opus, MP3), Node.js 22.

```sh
# 1. Oda, ağ merkezi ve çekirdek kareleri. Var olan kare yeniden çizilmez.
python tools/video/render.py /tmp/kare a2 a3 a5 a6 n1 n2 n3 i1 i2 d3 s1 s2 e2 b1 b2 b3 f1 g1 g2 g4 h1 h2 t1 t2
python tools/video/render.py /tmp/onizleme a2 --kare 0.6   # çekimin %60'ındaki tek kare
python tools/video/depth.py /tmp/derinlik                  # 24 kare/sn uzaklık haritası: ara kareler ve ekran yazıları buna oturur

# 2. Şehir ve sokak çekimleri: iki saniyede bir kare ve uzaklığı. Kare başına yaklaşık bir dakika.
python tools/city/signs.py
python tools/city/film.py /tmp/kare                        # a1 a4 d1 d2 e1 f2 f3 f4 g3 ve pencerelerden görünen şehir

# 3. Kurgu, müzik ve kodlama
python tools/video/compose.py /tmp/kare /tmp/derinlik public/video acilis songece imza dun satilik emir bekci finalsehir finaldeniz kapi teklif

# 3b. 6, 7 ve 8. bölümlerin videoları: oyunun makine sahneleri, tarayıcıda çizilir (video başına birkaç dakika)
node tools/machine/film.mjs public/video merkez
node tools/machine/film.mjs public/video omurga
node tools/machine/film.mjs public/video ayna
node tools/machine/film.mjs /tmp/onizleme ayna --kare 6,14   # yalnız bu saniyeler

# 4. Konuşmalar, radyo anonsları ve liman telsizi: yazılar src/story/videos.ts ve src/story/radio.ts dosyalarından gelir
node tools/audio/lines.mjs > /tmp/metinler.json
python tools/audio/voices.py /tmp/metinler.json public/voice <supertonic klasörü> <whisper klasörü>

# 5. Oyunun arkasındaki şehir (tabelalar 2. adımda üretildi)
python tools/city/city.py game /tmp/sehir.png 22
python tools/city/grade.py /tmp/sehir.png public/city

# 6. Oyun içi döngüler ve radyo parçaları (parça başına yaklaşık bir dakika)
python tools/audio/loops.py public/sound
python tools/audio/radio.py public/sound/radio            # hepsi
python tools/audio/radio.py public/sound/radio son-vapur  # yalnız bu parça
```

| Dosya | İşi |
| --- | --- |
| `video/sets.py` | Ağ merkezi, oda, çekirdek, eski merkezin kapısı, kurul odası, doğu hattındaki dam ve Kesinti gecesi eski çekirdek |
| `video/render.py` | Çekimler: süre, kare sayısı, kamera yolu, ışık değişimi |
| `video/depth.py` | Kameranın her karedeki yeri, uzaklık haritası, ekranların köşeleri |
| `video/screens.py` | Ekranlarda akan yazılar |
| `video/cityshot.py` | Şehir çekimlerinin ara kareleri, sönen ve dönen ışıklar, trafik, kepenkler |
| `video/compose.py` | Ara kareler, ışıma, yağmur, gren, kapak resmi, kodlama |
| `machine/film.ts`, `film.mjs` | Makine sahneli üç video: sahne ve kamera, kayıt ve müzik |
| `city/signs.py`, `city.py`, `grade.py` | Tabelalar, neon şehir ve sokak, oyunun sıcak ve soğuk şehir resimleri |
| `city/film.py` | Videoların şehir ve sokak kareleri |
| `audio/synth.py`, `score.py` | Ses üretimi ve videoların müziği |
| `audio/voices.py` | Konuşmalar: kim hangi sesle, nerede konuşur |
| `audio/radio.py` | Radyonun parçaları |

Çekim süresi değişirse `video/render_times.py` ile `src/story/videos.ts` de değişmelidir.

## Dış kayıt

Yağmur, npm'deki `game-sound-effects` paketinin `opengameart/rain-2` kaydıdır (CC0, atıf gerekmez); kopyası `audio/kaynak/yagmur-cam.mp3`. Süresine göre OpenGameArt'taki [Rain on Window Loop](https://opengameart.org/content/rain-on-window-loop) (alxl, CC0) ile aynı kayıt görünüyor, ama paket bunu yazmıyor. Başka dış ses kullanılmaz.

Yalnız bir videonun sesi değişecekse görüntü yeniden kodlanmaz: `score.py` içindeki `soundtrack` ile ses üretilir, `ffmpeg -c:v copy` ile videoya konur.

## Ses motoru

Konuşmaları [Supertonic 3](https://huggingface.co/Supertone/supertonic-3) söyler (kodu MIT, modeli OpenRAIL-M; sherpa-onnx biçiminde). Her cümle birkaç kez söyletilir, Whisper small dinler ve en doğru anlaşılan kayıt seçilir. Modeller depoda durmaz.

Yeni radyo parçası eklemek için parçayı `src/story/radio.ts` listesine, dosyasını `public/sound/radio/` içine koyman yeter; kendi MP3'ün de olur.

Gerçek seslendirme kaydedilince aynı adlarla `public/voice/tr` ve `public/voice/en` içine konması yeter.
