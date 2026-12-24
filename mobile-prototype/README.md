# AgriFlow AI — Mobil Görsel Prototip

Android-first, Expo Go ile çalışan React Native görsel prototipi. Tüm veriler örnektir; gerçek sensör, IoT veya backend bağlantısı yoktur.

## Teknolojiler

- React Native (Expo SDK 58)
- Expo Router (dosya tabanlı navigasyon)
- TypeScript
- Lucide React Native (ikonlar)
- AsyncStorage (sera seçimi, AI öneri durumları, bildirimler, tarife saatleri)

## Kurulum

```bash
cd mobile-prototype
npm install
```

## Çalıştırma

```bash
npm start
```

Ardından:

- Terminalde **a** — Android emülatör (kuruluysa)
- Terminalde **w** — Web (hızlı önizleme)

### Expo Go ile telefonda açma

1. Telefona [Expo Go](https://expo.dev/go) uygulamasını yükleyin (Android).
2. Bilgisayar ve telefon **aynı Wi‑Fi** ağında olsun.
3. Proje klasöründe `npm start` çalıştırın.
4. Çıkan **QR kodu** Expo Go ile tarayın.
5. Uygulama yüklenir; alt sekmeler ve detay ekranları gezilebilir.

Ağ sorununda: `npx expo start --tunnel` (daha yavaş, farklı ağlarda işe yarar).

## Ekranlar

| Sekme / rota | İçerik |
|--------------|--------|
| Ana Sayfa | Özet metrikler, sera seçimi, AI özeti, aktiviteler |
| Seralar | Sera kartları → Sera detayı |
| AI Merkezi | Öneri listesi → Öneri detayı (onayla / ertele / reddet) |
| Analizler | Zaman çizelgesi, enerji, su, geçmiş, raporlar, sensörler |
| Profil | Kullanıcı, tarife saatleri, bildirim ayarları |
| Bildirimler | Okundu işaretleme |

## Tasarım renkleri

Ana: `#167C78` · Arka plan: `#F5F7F5` · Metin: `#24312D`

## Not

Web prototipi (`/` kök dizini) bu klasörden bağımsızdır; mobil proje kendi `package.json` dosyasını kullanır.