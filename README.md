# MARBA AUTO PARTS — tizim qo'llanmasi

Tizim 3 qismdan iborat:
1. **Supabase** — umumiy baza + backend (edge functions)
2. **seller-web-app** — sotuvchilar uchun veb-ilova (9 ta login)
3. **mobile-app** — mijozlar uchun mobil ilova (App Store / Play Market)

Telegram bot alohida server sifatida ishlamaydi — barcha ish Supabase Edge Functions orqali bajariladi, shu sababli sizga alohida server kerak emas.

---

## 1-qadam: Supabase loyihasini yaratish

1. https://supabase.com da bepul akkaunt oching, **New project** yarating.
2. Loyiha ochilgach: **SQL Editor** ga o'ting, `supabase/schema.sql` faylining butun mazmunini joylashtirib **Run** bosing.
3. **Project Settings → API** bo'limidan quyidagilarni yozib oling:
   - `Project URL` (SUPABASE_URL)
   - `anon public` key (SUPABASE_ANON_KEY)
   - `service_role` key (SUPABASE_SERVICE_ROLE_KEY) — **hech qachon mobil/veb ilova kodiga qo'ymang**, faqat edge function va seed skriptida ishlatiladi.

## 2-qadam: Telegram bot yaratish

1. Telegram’da **@BotFather** ga yozing → `/newbot` → nom va username bering (masalan `MarbaAutoBot`).
2. BotFather bergan **token**ni saqlab qo'ying.

## 3-qadam: Edge functions’ni joylash

Kompyuteringizda (Supabase CLI o'rnatilgan bo'lishi kerak: `npm install -g supabase`):

```
cd marba-system/supabase
supabase login
supabase link --project-ref YOUR-PROJECT-REF
supabase secrets set TELEGRAM_BOT_TOKEN=xxxx TELEGRAM_BOT_USERNAME=MarbaAutoBot SUPABASE_SERVICE_ROLE_KEY=xxxx SUPABASE_URL=https://xxxx.supabase.co
supabase functions deploy telegram-webhook --no-verify-jwt
supabase functions deploy request-otp --no-verify-jwt
supabase functions deploy verify-otp --no-verify-jwt
supabase functions deploy customer-data --no-verify-jwt
```

Har bir joylashtirilgan function o'ziga xos URL beradi:
`https://YOUR-PROJECT.supabase.co/functions/v1/<function-nomi>`

## 4-qadam: Telegram webhookni ulash

Terminalda (BOT_TOKEN va function URL’ni o'zingiznikiga almashtiring):

```
curl "https://api.telegram.org/bot<BOT_TOKEN>/setWebhook?url=https://YOUR-PROJECT.supabase.co/functions/v1/telegram-webhook"
```

Endi mijoz botga `/start 00000001` (yoki ilovadagi havola orqali) yozganda, uning Telegram ID’si mijoz ID’siga bog'lanadi.

## 5-qadam: Sotuvchi akkauntlarini yaratish

```
cd marba-system/scripts
npm install @supabase/supabase-js
```
`seed-sellers.js` faylida `SUPABASE_URL` va `SERVICE_ROLE_KEY`ni to'ldiring, so'ng:
```
node seed-sellers.js
```
Bu 9 ta sotuvchini (Azizxon, Doniyorjon, ... ) Supabase Auth’da va `sellers` jadvalida yaratadi. Parollarni keyinchalik Supabase Dashboard → Authentication bo'limidan o'zgartirsa bo'ladi.

## 6-qadam: Sotuvchilar veb-ilovasi

```
cd marba-system/seller-web-app
npm install react react-dom @supabase/supabase-js lucide-react
```
`supabaseClient.js` faylida SUPABASE_URL va ANON_KEY’ni to'ldiring. Bu ilovani istalgan static hosting’ga (Vercel, Netlify) joylashtirsangiz bo'ladi.

## 7-qadam: Mobil ilova (mijozlar uchun)

```
cd marba-system/mobile-app
npm install
```
`supabaseClient.js` faylida SUPABASE_URL, ANON_KEY va TELEGRAM_BOT_USERNAME’ni to'ldiring.

Sinab ko'rish:
```
npx expo start
```
(Telefoningizga **Expo Go** ilovasini o'rnatib, QR kodni skanerlang.)

### App Store / Play Market’ga chiqarish

Bu qism uchun sizga kerak bo'ladi:
- **Apple Developer** akkaunt ($99/yil) — App Store uchun
- **Google Play Console** akkaunt ($25, bir martalik) — Play Market uchun
- `npm install -g eas-cli` va `eas login`

Keyin:
```
eas build --platform android
eas build --platform ios
eas submit --platform android
eas submit --platform ios
```
`eas build` sizga tayyor `.apk`/`.aab` va `.ipa` fayllarni yaratib beradi, `eas submit` esa ularni to'g'ridan-to'g'ri do'konlarga yuboradi. Birinchi marta ishga tushirganda EAS sizdan kerakli sertifikat/keystore ma'lumotlarini so'raydi (avtomatik yaratib berishi ham mumkin).

To'liq rasmiy qo'llanma: https://docs.expo.dev/build/introduction/

---

## Tizim qanday ishlaydi (qisqacha)

- **Sotuvchi**: veb-ilovada login qiladi → mijoz ID kiritadi/yaratadi → qism qo'shadi → to'lovni kiritadi → chek chop etadi. Hammasi to'g'ridan-to'g'ri Supabase bazasiga yoziladi.
- **Mijoz**: mobil ilovada ID’sini kiritadi → Telegram botga kod keladi → kodni kiritib kiradi → xarid tarixi, qarzi va katalogni ko'radi.
- **Bog'lanish**: bitta baza — sotuvchi kiritgan har bir sotuv mijozning mobil ilovasida darhol ko'rinadi (pastga tortib yangilash orqali).
