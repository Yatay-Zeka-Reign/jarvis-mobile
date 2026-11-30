# JARVIS Mobile (Android, tamamen yerel)

Qwen3.5 (llama.rn) · Whisper (whisper.rn, Türkçe) · Android yerleşik TTS · SQLite hafıza · React Native (Expo + özel derleme)

## Telefondan kurulum (bilgisayarsız)

### 1) Kodu GitHub'a yükle (Termux ile)
Termux'u F-Droid'den kur (Play Store sürümü eski). Sonra:

    pkg install git unzip -y
    termux-setup-storage
    cd ~ && unzip ~/storage/downloads/jarvis-mobile.zip && cd jarvis-mobile
    git init && git add . && git commit -m "ilk"
    git branch -M main
    git remote add origin https://github.com/KULLANICI/jarvis-mobile.git
    git push -u origin main

(GitHub'da önce boş bir repo oluştur. Parola yerine "Personal access token" iste.)

### 2) APK'yı bulutta derle
Push sonrası GitHub → repo → **Actions** → "JARVIS Android APK" otomatik çalışır (~15-25 dk).
Bitince **Releases** sayfasından `app-release.apk` dosyasını telefona indir ve kur
("bilinmeyen kaynaklardan yükleme"ye izin ver).

### 3) İlk açılış
- Uygulama RAM/işlemci/depolamayı ölçer, uygun Qwen3.5 kademesini seçer ve **bir kez** indirir
  (0.8B ≈ 0.5 GB … 4B ≈ 2.7 GB) + Whisper Türkçe modeli. Wi-Fi öneririz.
- Sonrası tamamen çevrimdışı çalışır.
- Türkçe sesli yanıt için: Ayarlar → Metin okuma → Türkçe ses verisini indir.

## Arayüz (v1.1)
Mavi HUD teması: ortada dönen küre + yörünge halkası + ses seviyesine tepki veren halkalar, üstte hava durumu ve saat/tarih kartları,
altta holografik platform üstünde mikrofon, klavye ve ses düğmeleri, 4 kısayol (Galeri, Kamera, Ayarlar, Sistem).
**Sistem** düğmesi: CPU/RAM/DEPO/PİL göstergeleri, model bilgisi, görevler ve işlem kayıtları.
Hava durumu Open-Meteo'dan (ücretsiz, anahtarsız) internet varken güncellenir, sonra önbellekten çevrimdışı gösterilir. Diğer her şey internetsiz çalışır.

## Komut örnekleri
"Saat 7'ye alarm kur" · "10 dakika sonra alarm kur" · "5 dakikalık zamanlayıcı" ·
"Yarın saat 9'da annemi aramayı hatırlat" · "Not al: süt ve ekmek" · "Notlarımı göster" ·
"YouTube'u aç" · "Galeriyi aç" · "Hava durumu nasıl" · "Pil kaç" · "Sistem durumu" — kalan her şey Qwen'e gider.

## Model seçimi (src/logic/modelSelect.ts)
| Cihazın bildirdiği RAM | Model |
|---|---|
| < 4.5 GB | 0.8B |
| 4.5–7 GB | 2B |
| 7–14 GB | 4B |
| ≥ 14 GB | 9B |
Yavaş işlemci → 1 kademe aşağı; arm64 değilse 0.8B; boş depolama yetmezse aşağı; yükleme hata verirse otomatik bir alt kademe.

## Testler
`npm test` (Node 22+). Model seçimi ve Türkçe komut ayrıştırma test edilir. Cihaz/native kısımlar gerçek telefonda denenmelidir.

## Bilinen sınırlar
- CPU göstergesi gerçek sistem CPU'su değil, JS iş parçacığı yükü tahminidir; RAM göstergesi uygulamanın kullandığı bellektir.
- Piper henüz yok (yerleşik Android TTS kullanılır). İleride sherpa-onnx ile eklenebilir.
- GGUF dosya adları `unsloth/Qwen3.5-<boyut>-GGUF` deposu adlandırmasına göre kuruldu; 0.8B doğrulandı, diğerleri doğrulanmadı. Hata olursa `modelSelect.ts` içindeki `llmSpec` düzeltilir.
- Paket sürümleri CI'da `expo install --fix` ile hizalanır; ilk derlemede sürüm uyuşmazlığı çıkabilir.
