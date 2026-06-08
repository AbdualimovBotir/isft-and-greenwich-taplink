/**
 * lib/db.js — Vercel Postgres bilan ishlaydi
 * POSTGRES_URL env var bo'lmasa, in-memory fallback ishlatadi
 */

let sqlFn = null;

async function getSQL() {
  if (sqlFn) return sqlFn;
  try {
    const pg = await import('@vercel/postgres');
    sqlFn = pg.sql;
    return sqlFn;
  } catch {
    return null;
  }
}

// In-memory store (local dev / POSTGRES_URL yo'q bo'lsa)
const memStore = {};

async function ensureTable() {
  if (!process.env.POSTGRES_URL) return; // local mode
  try {
    const sql = await getSQL();
    if (!sql) return;
    await sql`
      CREATE TABLE IF NOT EXISTS settings (
        key   TEXT PRIMARY KEY,
        value TEXT NOT NULL
      );
    `;
  } catch (e) {
    console.warn('ensureTable warning:', e.message);
  }
}

export async function getConfig() {
  if (!process.env.POSTGRES_URL) {
    return memStore['config'] ? JSON.parse(memStore['config']) : null;
  }
  try {
    await ensureTable();
    const sql = await getSQL();
    if (!sql) return null;
    const { rows } = await sql`SELECT value FROM settings WHERE key = 'config'`;
    if (rows.length === 0) return null;
    return JSON.parse(rows[0].value);
  } catch (e) {
    console.error('getConfig error:', e.message);
    return null;
  }
}

export async function saveConfig(configObj) {
  const val = JSON.stringify(configObj);
  if (!process.env.POSTGRES_URL) {
    memStore['config'] = val;
    return;
  }
  try {
    await ensureTable();
    const sql = await getSQL();
    if (!sql) return;
    await sql`
      INSERT INTO settings(key, value) VALUES ('config', ${val})
      ON CONFLICT(key) DO UPDATE SET value = ${val}
    `;
  } catch (e) {
    console.error('saveConfig error:', e.message);
    throw e;
  }
}

export async function getPassword() {
  // 1. ADMIN_PASSWORD env var bo'lsa — doim shu ishlatiladi
  if (process.env.ADMIN_PASSWORD) {
    return process.env.ADMIN_PASSWORD;
  }
  // 2. DB dan olishga harakat
  if (!process.env.POSTGRES_URL) {
    return memStore['admin_password'] || 'isft2026admin';
  }
  try {
    await ensureTable();
    const sql = await getSQL();
    if (!sql) return 'isft2026admin';
    const { rows } = await sql`SELECT value FROM settings WHERE key = 'admin_password'`;
    if (rows.length === 0) return 'isft2026admin';
    return rows[0].value;
  } catch (e) {
    console.warn('getPassword fallback to default:', e.message);
    return 'isft2026admin';
  }
}

export async function savePassword(newPass) {
  if (!process.env.POSTGRES_URL) {
    memStore['admin_password'] = newPass;
    return;
  }
  try {
    await ensureTable();
    const sql = await getSQL();
    if (!sql) return;
    await sql`
      INSERT INTO settings(key, value) VALUES ('admin_password', ${newPass})
      ON CONFLICT(key) DO UPDATE SET value = ${newPass}
    `;
  } catch (e) {
    console.error('savePassword error:', e.message);
    throw e;
  }
}


// ─── DEFAULT CONFIG ───────────────────────────────────────────────
export const DEFAULT_CONFIG = {
  site: {
    admissionUrl: 'https://admission.isft.uz/register',
    newsUrl: 'https://sam.isft.uz/uz/news/195',
    mainSiteUrl: 'https://sam.isft.uz/uz',
    phone: '55 518-70-70',
    phoneLink: 'tel:+998555187070',
    phoneFull: '+998 55 518-70-70',
    address1: { uz: "Samarqand shahar", ru: "г. Самарканд", en: "Samarkand city" },
    address2: { uz: "Mirzo Bedil ko'chasi, 24-uy", ru: "ул. Мирзо Бедил, 24", en: "Mirzo Bedil street, 24" },
    website: 'sam.isft.uz',
    websiteUrl: 'https://sam.isft.uz',
    email: 'info@isft.uz',
    countdownDate: '2026-09-01T09:00:00'
  },
  hero: {
    badge: { uz: "RASMIY HAMKORLIK 2026", ru: "ОФИЦИАЛЬНОЕ ПАРТНЁРСТВО 2026", en: "OFFICIAL PARTNERSHIP 2026" },
    title: "DUAL DEGREE", year: "2026",
    subtitle: "ISFT Samarqand × University of Greenwich",
    features: [
      { icon: "fa-graduation-cap", text: { uz: "2 ta xalqaro diplom bir vaqtda", ru: "2 международных диплома одновременно", en: "2 international degrees at once" } },
      { icon: "fa-globe-americas", text: { uz: "Britaniya & O'zbekiston sertifikati", ru: "Британский и узбекский сертификат", en: "British & Uzbek certificate" } },
      { icon: "fa-briefcase", text: { uz: "Global karyera imkoniyatlari", ru: "Глобальные карьерные возможности", en: "Global career opportunities" } }
    ],
    ctaText: { uz: "Ro'yxatdan o'ting", ru: "Зарегистрироваться", en: "Register Now" }
  },
  prices: {
    title: { uz: "Kontrakt Narxlari", ru: "Стоимость Контракта", en: "Contract Prices" },
    items: [
      { icon: "fa-user-graduate", name: { uz: "Bakalavr dasturlari", ru: "Бакалавриат", en: "Bachelor programs" }, note: { uz: "Ikki diplom uchun bitta to'lov", ru: "Один платёж за два диплома", en: "One payment for two degrees" }, amount: "$4,500 / yil" },
      { icon: "fa-award", name: { uz: "Magistratura", ru: "Магистратура", en: "Master's degree" }, note: { uz: "Har yili 5% ga oshib boradi", ru: "Ежегодное увеличение на 5%", en: "5% annual increase" }, amount: "$5,000 / yil" },
      { icon: "fa-book-open", name: { uz: "Xalqaro Jamg'arma (IFP)", ru: "Международная программа (IFP)", en: "International Foundation (IFP)" }, note: { uz: "1 yillik poydevor dastur", ru: "1-летняя подготовительная программа", en: "1-year foundation program" }, amount: "$4,500" }
    ]
  },
  countdown: {
    title: { uz: "Qabul Boshlanishiga", ru: "До Начала Приёма", en: "Admission Starts In" },
    subtitle: { uz: "Ariza topshirish uchun qolgan vaqt", ru: "Оставшееся время для подачи заявки", en: "Time remaining to apply" }
  },
  faculties: {
    title: { uz: "Ta'lim Yo'nalishlari", ru: "Образовательные Программы", en: "Academic Programs" },
    subtitle: { uz: "ISFT × University of Greenwich qo'shma dasturlari", ru: "Совместные программы ISFT × Университет Гринвич", en: "ISFT × University of Greenwich joint programs" },
    items: [
      { icon: "fa-chart-bar", title: { uz: "Buxgalteriya hisobi va moliya", ru: "Бухгалтерский учёт и финансы", en: "Accounting and Finance" }, programs: [{ name: { uz: "BSc (Hons) — Grinvich universiteti diplomi", ru: "BSc (Hons) — Диплом Гринвич", en: "BSc (Hons) — University of Greenwich degree" }, price: "" }, { name: { uz: "Bakalavr — ISFT diplomi", ru: "Бакалавр — Диплом ISFT", en: "Bachelor — ISFT degree" }, price: "" }, { name: { uz: "Davomiyligi: 3–4 yil", ru: "Продолжительность: 3–4 года", en: "Duration: 3–4 years" }, price: "$4,500/yil" }] },
      { icon: "fa-briefcase", title: { uz: "Biznes boshqaruvi", ru: "Управление бизнесом", en: "Business Management" }, programs: [{ name: { uz: "BSc (Hons) — Grinvich universiteti diplomi", ru: "BSc (Hons) — Диплом Гринвич", en: "BSc (Hons) — University of Greenwich degree" }, price: "" }, { name: { uz: "Bakalavr — ISFT diplomi", ru: "Бакалавр — Диплом ISFT", en: "Bachelor — ISFT degree" }, price: "" }, { name: { uz: "Davomiyligi: 3–4 yil", ru: "Продолжительность: 3–4 года", en: "Duration: 3–4 years" }, price: "$4,500/yil" }] },
      { icon: "fa-bullhorn", title: { uz: "Raqamli marketing va reklama", ru: "Цифровой маркетинг и реклама", en: "Digital Marketing & Advertising" }, programs: [{ name: { uz: "BSc (Hons) — Grinvich universiteti diplomi", ru: "BSc (Hons) — Диплом Гринвич", en: "BSc (Hons) — University of Greenwich degree" }, price: "" }, { name: { uz: "Bakalavr — ISFT diplomi", ru: "Бакалавр — Диплом ISFT", en: "Bachelor — ISFT degree" }, price: "" }, { name: { uz: "Davomiyligi: 3–4 yil", ru: "Продолжительность: 3–4 года", en: "Duration: 3–4 years" }, price: "$4,500/yil" }] },
      { icon: "fa-globe", title: { uz: "Xalqaro biznes", ru: "Международный бизнес", en: "International Business" }, programs: [{ name: { uz: "BSc (Hons) — Grinvich universiteti diplomi", ru: "BSc (Hons) — Диплом Гринвич", en: "BSc (Hons) — University of Greenwich degree" }, price: "" }, { name: { uz: "Bakalavr — ISFT diplomi", ru: "Бакалавр — Диплом ISFT", en: "Bachelor — ISFT degree" }, price: "" }, { name: { uz: "Davomiyligi: 3–4 yil", ru: "Продолжительность: 3–4 года", en: "Duration: 3–4 years" }, price: "$4,500/yil" }] },
      { icon: "fa-microchip", title: { uz: "Kompyuter muhandisligi", ru: "Компьютерная инженерия", en: "Computer Engineering" }, programs: [{ name: { uz: "BEng (Hons) — Grinvich universiteti diplomi", ru: "BEng (Hons) — Диплом Гринвич", en: "BEng (Hons) — University of Greenwich degree" }, price: "" }, { name: { uz: "Bakalavr — ISFT diplomi", ru: "Бакалавр — Диплом ISFT", en: "Bachelor — ISFT degree" }, price: "" }, { name: { uz: "Davomiyligi: 3–4 yil", ru: "Продолжительность: 3–4 года", en: "Duration: 3–4 years" }, price: "$4,500/yil" }] },
      { icon: "fa-piggy-bank", title: { uz: "Moliya va investitsiya banki", ru: "Финансы и инвестиционный банкинг", en: "Finance & Investment Banking" }, programs: [{ name: { uz: "BSc (Hons) — Grinvich universiteti diplomi", ru: "BSc (Hons) — Диплом Гринвич", en: "BSc (Hons) — University of Greenwich degree" }, price: "" }, { name: { uz: "Bakalavr — ISFT diplomi", ru: "Бакалавр — Диплом ISFT", en: "Bachelor — ISFT degree" }, price: "" }, { name: { uz: "Davomiyligi: 3–4 yil", ru: "Продолжительность: 3–4 года", en: "Duration: 3–4 years" }, price: "$4,500/yil" }] },
      { icon: "fa-book-reader", title: { uz: "Xalqaro Jamg'arma (IFP)", ru: "Международная фундаментальная программа", en: "International Foundation Program" }, programs: [{ name: { uz: "1 yillik poydevor dastur", ru: "1-летняя подготовительная программа", en: "1-year foundation program" }, price: "$4,500" }] }
    ]
  },
  fees: {
    title: { uz: "To'lov Jadvali", ru: "График Оплаты", en: "Fee Schedule" },
    subtitle: { uz: "GEMS tomonidan belgilangan rasmiy to'lovlar", ru: "Официальные платежи, установленные GEMS", en: "Official fees set by GEMS" },
    note: { uz: "To'lovlar har yili 5% ga oshadi. Ikki diplom uchun bitta to'lov.", ru: "Ежегодное увеличение на 5%. Один платёж за два диплома.", en: "5% annual increase. One payment for both degrees." },
    cols: { uz: ["Daraja","1-yil","2-yil","3-yil","4-yil"], ru: ["Уровень","1-й год","2-й год","3-й год","4-й год"], en: ["Level","Year 1","Year 2","Year 3","Year 4"] },
    items: [
      { level: { uz: "Bakalavr dasturlari", ru: "Бакалавриат", en: "Bachelor programs" }, y1: "$4,500", y2: "$4,725", y3: "$4,961", y4: "$5,209" },
      { level: { uz: "Magistratura", ru: "Магистратура", en: "Master's degree" }, y1: "$5,000", y2: "$5,250", y3: "$5,513", y4: "$5,788" },
      { level: { uz: "IFP (Jamg'arma)", ru: "IFP (Фундаментальный)", en: "IFP (Foundation)" }, y1: "$4,500", y2: "$4,725", y3: "—", y4: "—" }
    ]
  },
  about: {
    tag: { uz: "Hamkorlik haqida", ru: "О партнёрстве", en: "About Partnership" },
    title: { uz: "O'zbekistonda Britaniya diplomi", ru: "Британский диплом в Узбекистане", en: "British Degree in Uzbekistan" },
    subtitle: { uz: "GEMS va University of Greenwich strategik hamkorligi asosida ISFT Samarqand filialida ikki darajali ta'lim dasturi ishga tushdi.", ru: "На основе стратегического партнёрства GEMS и Университета Гринвич в ISFT Самарканд запущена программа двойного диплома.", en: "Based on the strategic partnership between GEMS and University of Greenwich, a dual degree program has been launched at ISFT Samarkand." },
    paragraphs: [
      { uz: "Mazkur hamkorlik doirasida talabalar O'zbekistonda — ISFT Samarqand filialida tahsil olgan holda, bir vaqtning o'zida ikkita rasmiy diplom — ISFT diplomi va Buyuk Britaniyaning University of Greenwich diplomi — ga ega bo'ladilar.", ru: "В рамках данного партнёрства студенты, обучаясь в Узбекистане в ISFT Самарканд, одновременно получают два официальных диплома.", en: "Within this partnership, students studying in Uzbekistan at ISFT Samarkand simultaneously receive two official degrees." },
      { uz: "GEMS barcha akademik masalalar, sifatni ta'minlash, qabul mezonlari va o'qituvchilar tarkibi bo'yicha yetakchilikni o'z zimmasiga oladi.", ru: "GEMS берёт на себя ответственность за все академические вопросы, качество, приём и состав преподавателей.", en: "GEMS takes full responsibility for all academic matters, quality, admission and faculty composition." },
      { uz: "ISFT esa marketing, mahalliy litsenziyalash, infratuzilma va O'zbekiston qonunchiligiga muvofiqlikni ta'minlaydi.", ru: "ISFT обеспечивает маркетинг, местное лицензирование, инфраструктуру и соответствие законодательству Узбекистана.", en: "ISFT ensures marketing, local licensing, infrastructure and compliance with Uzbekistan legislation." }
    ],
    uniName: "University of Greenwich",
    uniDesc: { uz: "1890-yilda tashkil etilgan London va Kent hududlarida joylashgan yetakchi Britaniya davlat tadqiqot universiteti.", ru: "Ведущий британский государственный исследовательский университет, основанный в 1890 году в Лондоне и Кенте.", en: "A leading British public research university founded in 1890, located in London and Kent." },
    uniBadge: { uz: "135+ yillik tarix", ru: "135+ лет истории", en: "135+ years of history" }
  },
  steps: {
    title: { uz: "Dual Degree — Qadamma-qadam", ru: "Dual Degree — Шаг за шагом", en: "Dual Degree — Step by Step" },
    items: [
      { num: "01", title: { uz: "Ro'yxatdan o'ting", ru: "Зарегистрируйтесь", en: "Register" }, desc: { uz: "ISFT Samarqand filialiga onlayn ariza topshiring.", ru: "Подайте онлайн-заявку в ISFT Самарканд.", en: "Submit an online application to ISFT Samarkand." } },
      { num: "02", title: { uz: "Samarqandda tahsil oling", ru: "Учитесь в Самарканде", en: "Study in Samarkand" }, desc: { uz: "Barcha ta'lim ISFT kampusida — o'z shahringizda.", ru: "Всё обучение в кампусе ISFT — в вашем городе.", en: "All education at ISFT campus — in your city." } },
      { num: "03", title: { uz: "Xalqaro standartda bilim", ru: "Знания мирового уровня", en: "International standard knowledge" }, desc: { uz: "O'quv dasturlari University of Greenwich standartlari asosida.", ru: "Программы основаны на стандартах Университета Гринвич.", en: "Curricula based on University of Greenwich standards." } },
      { num: "04", title: { uz: "Ikki diplom qo'lga kiriting", ru: "Получите два диплома", en: "Receive two degrees" }, desc: { uz: "ISFT diplomi (O'zbekiston) va University of Greenwich diplomi (Buyuk Britaniya).", ru: "Диплом ISFT (Узбекистан) и диплом Университета Гринвич (Великобритания).", en: "ISFT diploma (Uzbekistan) and University of Greenwich diploma (UK)." } }
    ]
  },
  advantages: {
    title: { uz: "Nima uchun Dual Degree?", ru: "Почему Dual Degree?", en: "Why Dual Degree?" },
    items: [
      { icon: "🎓", title: { uz: "Ikki rasmiy diplom", ru: "Два официальных диплома", en: "Two official degrees" }, desc: { uz: "ISFT va University of Greenwich — bitta o'qish jarayonida.", ru: "ISFT и Университет Гринвич — оба диплома в одном процессе.", en: "ISFT and University of Greenwich — both degrees in one process." } },
      { icon: "🌍", title: { uz: "Xorijga chiqmay", ru: "Без выезда за рубеж", en: "Without going abroad" }, desc: { uz: "Barcha ta'lim Samarqandda — o'z oilang yonida.", ru: "Всё обучение в Самарканде — рядом с семьёй.", en: "All education in Samarkand — near your family." } },
      { icon: "👨‍🏫", title: { uz: "GEMS akademik nazorat", ru: "Академический контроль GEMS", en: "GEMS academic oversight" }, desc: { uz: "GEMS barcha akademik sifat va baholash uchun to'liq javobgar.", ru: "GEMS полностью отвечает за академическое качество.", en: "GEMS is fully responsible for academic quality." } },
      { icon: "💼", title: { uz: "Global karyera imkoni", ru: "Глобальные карьерные возможности", en: "Global career opportunities" }, desc: { uz: "Britaniya diplomi bilan dunyo bo'ylab ish topish osonlashadi.", ru: "С британским дипломом найти работу по всему миру проще.", en: "With a British degree, finding work worldwide becomes easier." } },
      { icon: "💰", title: { uz: "Bir to'lov — ikki diplom", ru: "Один платёж — два диплома", en: "One payment — two degrees" }, desc: { uz: "GEMS to'lovlari ikkalasi diplom uchun umumiy.", ru: "Платежи GEMS общие для обоих дипломов.", en: "GEMS fees cover both degrees." } },
      { icon: "🏆", title: { uz: "135+ yillik nufuz", ru: "135+ лет престижа", en: "135+ years of prestige" }, desc: { uz: "University of Greenwich — 1890-yildan buyon xalqaro tan olingan.", ru: "Университет Гринвич — международно признан с 1890 года.", en: "University of Greenwich — internationally recognized since 1890." } }
    ]
  },
  stats: {
    title: { uz: "ISFT Raqamlarda", ru: "ISFT в цифрах", en: "ISFT in Numbers" },
    subtitle: { uz: "Bizning yutuqlarimiz", ru: "Наши достижения", en: "Our achievements" },
    items: [
      { icon: "fa-users", number: "25,000+", label: { uz: "Bitiruvchilar", ru: "Выпускников", en: "Graduates" } },
      { icon: "fa-book-open", number: "7", label: { uz: "Dual Degree dastur", ru: "Dual Degree программ", en: "Dual Degree programs" } },
      { icon: "fa-handshake", number: "2", label: { uz: "Xalqaro diplom", ru: "Международных диплома", en: "International degrees" } },
      { icon: "fa-calendar-check", number: "1890", label: { uz: "Greenwich asos yili", ru: "Год основания Greenwich", en: "Greenwich founded" } }
    ]
  },
  contact: {
    title: { uz: "Biz Bilan Bog'laning", ru: "Свяжитесь с нами", en: "Contact Us" },
    subtitle: { uz: "Savollaringizga javob berishga tayyormiz", ru: "Готовы ответить на ваши вопросы", en: "Ready to answer your questions" }
  },
  cta: {
    title: { uz: "Kelajagingizni Bugun Boshlang!", ru: "Начните Своё Будущее Сегодня!", en: "Start Your Future Today!" },
    text: { uz: "ISFT × University of Greenwich Dual Degree dasturiga hoziranoq ro'yxatdan o'ting va ikki xalqaro diplom sohibiga aylaning!", ru: "Зарегистрируйтесь прямо сейчас на программу Dual Degree и станьте обладателем двух международных дипломов!", en: "Register now for the Dual Degree program and become the holder of two international degrees!" },
    btn1: { uz: "Onlayn ariza topshirish", ru: "Подать заявку онлайн", en: "Apply Online" },
    btn2: "55 518-70-70"
  },
  social: {
    title: { uz: "Biz Bilan Bog'laning", ru: "Свяжитесь с нами", en: "Connect With Us" },
    subtitle: { uz: "Ijtimoiy tarmoqlarda va rasmiy saytimizda", ru: "В социальных сетях и на официальном сайте", en: "On social media and our official website" },
    mainBtnText: { uz: "Asosiy Saytga O'tish", ru: "На Главный Сайт", en: "Visit Main Site" },
    openText: { uz: "Ochish", ru: "Открыть", en: "Open" },
    items: [
      { id: "facebook",  icon: "fab fa-facebook-f",    name: "Facebook",  url: "https://www.facebook.com/p/ISFT-Samarqand-61569613530481/" },
      { id: "instagram", icon: "fab fa-instagram",      name: "Instagram", url: "https://www.instagram.com/isft_samarqand/" },
      { id: "telegram",  icon: "fab fa-telegram-plane", name: "Telegram",  url: "https://t.me/samarqand_isft" },
      { id: "youtube",   icon: "fab fa-youtube",        name: "YouTube",   url: "https://www.youtube.com/@isft_samarqand" },
      { id: "linkedin",  icon: "fab fa-linkedin-in",    name: "LinkedIn",  url: "https://www.linkedin.com/company/linkedin.com-company-isft-institute/" }
    ]
  },
  footer: {
    desc: { uz: "International School of Finance Technology — O'zbekistonning yetakchi moliya va texnologiya instituti. GEMS & University of Greenwich rasmiy hamkori.", ru: "International School of Finance Technology — ведущий институт Узбекистана. Официальный партнёр GEMS и Университета Гринвич.", en: "International School of Finance Technology — Uzbekistan's leading institute. Official partner of GEMS & University of Greenwich." },
    quickLinksTitle: { uz: "Tezkor Havolalar", ru: "Быстрые ссылки", en: "Quick Links" },
    programsTitle: { uz: "Ta'lim Dasturlari", ru: "Учебные программы", en: "Programs" },
    contactTitle: { uz: "Aloqa Ma'lumotlari", ru: "Контактная информация", en: "Contact Info" },
    visitSite: { uz: "Asosiy saytga o'tish", ru: "На главный сайт", en: "Visit main website" },
    rights: { uz: "Barcha huquqlar himoyalangan.", ru: "Все права защищены.", en: "All rights reserved." },
    privacy: { uz: "Maxfiylik siyosati", ru: "Политика конфиденциальности", en: "Privacy Policy" },
    terms: { uz: "Foydalanish shartlari", ru: "Условия использования", en: "Terms of Use" },
    quickLinks: [
      { label: { uz: "Biz haqimizda", ru: "О нас", en: "About Us" }, url: "https://sam.isft.uz/uz/about" },
      { label: { uz: "Abituriyentlarga", ru: "Абитуриентам", en: "For Applicants" }, url: "https://sam.isft.uz/uz/applicants" },
      { label: { uz: "Talabalarga", ru: "Студентам", en: "For Students" }, url: "https://sam.isft.uz/uz/students" },
      { label: { uz: "Yangiliklar", ru: "Новости", en: "News" }, url: "https://sam.isft.uz/uz/news" },
      { label: { uz: "Savol-Javob", ru: "Вопрос-Ответ", en: "FAQ" }, url: "https://sam.isft.uz/uz/faq" }
    ],
    programs: [
      { label: { uz: "Bakalavriat", ru: "Бакалавриат", en: "Bachelor" }, url: "https://sam.isft.uz/uz/applicants" },
      { label: { uz: "Magistratura", ru: "Магистратура", en: "Master's" }, url: "https://sam.isft.uz/uz/applicants" },
      { label: { uz: "Doktorantura", ru: "Докторантура", en: "Doctoral" }, url: "https://sam.isft.uz/uz/activity/scientific/doctoral" },
      { label: { uz: "ACCA Dasturi", ru: "Программа ACCA", en: "ACCA Program" }, url: "https://sam.isft.uz/uz/about/acca" },
      { label: { uz: "Xalqaro Dasturlar", ru: "Международные программы", en: "International Programs" }, url: "https://sam.isft.uz/uz/activity/international" }
    ]
  }
};
