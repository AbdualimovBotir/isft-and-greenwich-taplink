# ISFT × Greenwich — Dual Degree Taplink
## Vercel Postgres bilan to'liq ishlaydi

---

## 🚀 Deploy qilish — Bosqichma-bosqich

### 1-qadam: GitHub'ga yuklash

```bash
git init
git add .
git commit -m "ISFT Dual Degree taplink"
git branch -M main
git remote add origin https://github.com/SIZNING/REPO.git
git push -u origin main
```

### 2-qadam: Vercel'da loyihani yaratish

1. **vercel.com** → **New Project** → GitHub repo tanlang
2. **Deploy** tugmasini bosing (hozircha env var kiritmang)

### 3-qadam: Vercel Postgres bazasini ulash (MUHIM!)

1. Vercel Dashboard → Loyihangiz → **Storage** tab
2. **Create Database** → **Postgres** tanlang
3. Database nomini kiriting (masalan: `isft-db`) → **Create**
4. **Connect to Project** → loyihangizni tanlang → **Connect**
5. Vercel avtomatik `POSTGRES_URL` va boshqa env var larni qo'shadi ✅

### 4-qadam: Qo'shimcha env var qo'shish

Vercel Dashboard → **Settings** → **Environment Variables**:

| Nom | Qiymat |
|---|---|
| `ADMIN_PASSWORD` | `isft2026admin` (o'zingiznikini kiriting) |
| `INIT_SECRET` | `mysecret123` (xohlagan so'z) |

### 5-qadam: Qayta deploy

```
Vercel Dashboard → Deployments → Redeploy
```

### 6-qadam: Bazani ishga tushirish (bir marta)

Brauzerda oching:
```
https://SIZNING-SAYT.vercel.app/api/init?secret=mysecret123
```

Javob:
```json
{ "success": true, "message": "Default config saved!" }
```

**Endi tayyor! ✅**

---

## 🔐 Admin panel

- **URL**: `https://SIZNING-SAYT.vercel.app/admin`
- **Parol**: `isft2026admin` (yoki Vercel'da belgilagan parol)

---

## 🌐 3 til

Saytda yuqori o'ng burchakda til almashtirgich bor:
- 🇺🇿 O'zbek
- 🇷🇺 Rus  
- 🇬🇧 Ingliz

Admin panelda har bir matn 3 tilda kiritiladi.

---

## 💻 Local ishlab chiqish (ixtiyoriy)

`.env.local` fayl yarating:
```env
POSTGRES_URL=postgresql://...   # Vercel Postgres URL
ADMIN_PASSWORD=isft2026admin
INIT_SECRET=mysecret123
```

```bash
npm install
npm run dev
```

- Sayt: http://localhost:3000
- Admin: http://localhost:3000/admin
