# Video ve ses araçları

Oyunun `public/` altındaki videoları, sesleri ve müziği bu araçlarla üretildi. Oyunu çalıştırmak için gerekmezler; bir sahneyi değiştirmek istediğinde kullanırsın.

Gerekenler: Python 3.13, `pip install bpy numpy scipy opencv-python-headless OpenEXR pillow fonttools brotli sherpa-onnx faster-whisper`, `ffmpeg` (VP9, Opus, MP3), Node.js 22.

```sh
# 1. Kareler. Bütün sahneler dört çekirdekte yaklaşık bir buçuk saat sürer; var olan kare yeniden çizilmez.
python tools/video/render.py /tmp/kare            # hepsi
python tools/video/render.py /tmp/kare a1 a2      # yalnız bu çekimler
python tools/video/render.py /tmp/onizleme a1 --kare 0.6   # çekimin %60'ındaki tek kare

# 2. Uzaklık haritası, 24 kare/sn. Ara kareler ve ekran yazıları buna göre yerleşir; şehir ve sokak çekimlerinde gerekmez.
python tools/video/depth.py /tmp/derinlik

# 3. Kurgu, müzik ve kodlama
python tools/video/compose.py /tmp/kare /tmp/derinlik public/video acilis imza dun satilik emir bekci finalsehir finaldeniz

# 3b. 6, 7 ve 8. bölümlerin videoları: oyunun makine sahneleri, tarayıcıda çizilir (video başına birkaç dakika)
node tools/machine/film.mjs public/video merkez
node tools/machine/film.mjs public/video omurga
node tools/machine/film.mjs public/video ayna
node tools/machine/film.mjs /tmp/onizleme ayna --kare 6,14   # yalnız bu saniyeler

# 4. Konuşmalar ve radyo anonsları: yazılar src/story/videos.ts ve src/story/radio.ts dosyalarından gelir
node tools/audio/lines.mjs > /tmp/metinler.json
python tools/audio/voices.py /tmp/metinler.json public/voice <supertonic klasörü> <whisper klasörü>

# 5. Oyunun arkasındaki şehir
python tools/city/signs.py
python tools/city/city.py game /tmp/sehir.png 22
python tools/city/grade.py /tmp/sehir.png public/city

# 6. Oyun içi döngüler ve radyo parçaları (parça başına yaklaşık bir dakika)
python tools/audio/loops.py public/sound
python tools/audio/radio.py public/sound/radio            # hepsi
python tools/audio/radio.py public/sound/radio son-vapur  # yalnız bu parça
```

| Dosya | İşi |
| --- | --- |
| `video/sets.py` | Şehir, ağ merkezi, oda, çekirdek ve sokak setleri |
| `video/render.py` | Çekimler: süre, kare sayısı, kamera yolu, ışık değişimi |
| `video/depth.py` | Kameranın her karedeki yeri, uzaklık haritası, ekranların köşeleri |
| `video/screens.py` | Ekranlarda akan yazılar |
| `video/compose.py` | Ara kareler, ışıma, yağmur, gren, kapak resmi, kodlama |
| `machine/film.ts`, `film.mjs` | Makine sahneli üç video: sahne ve kamera, kayıt ve müzik |
| `city/signs.py`, `city.py`, `grade.py` | Tabelalar, neon şehir ve sokak, oyunun sıcak ve soğuk şehir resimleri |
| `audio/synth.py`, `score.py` | Ses üretimi ve videoların müziği |
| `audio/voices.py` | Konuşmalar: kim hangi sesle, nerede konuşur |
| `audio/radio.py` | Radyonun parçaları |

Çekim süresi değişirse `video/render_times.py` ile `src/story/videos.ts` de değişmelidir.

## Ses motoru

Konuşmaları [Supertonic 3](https://huggingface.co/Supertone/supertonic-3) söyler (kodu MIT, modeli OpenRAIL-M; sherpa-onnx biçiminde). Her cümle birkaç kez söyletilir, Whisper small dinler ve en doğru anlaşılan kayıt seçilir. Modeller depoda durmaz.

Yeni radyo parçası eklemek için parçayı `src/story/radio.ts` listesine, dosyasını `public/sound/radio/` içine koyman yeter; kendi MP3'ün de olur.

Gerçek seslendirme kaydedilince aynı adlarla `public/voice/tr` ve `public/voice/en` içine konması yeter.
