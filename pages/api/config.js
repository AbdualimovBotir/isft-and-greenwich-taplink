import { getConfig, saveConfig, getPassword, DEFAULT_CONFIG } from '../../lib/db';

export default async function handler(req, res) {

  if (req.method === 'GET') {
    try {
      const cfg = await getConfig();
      return res.status(200).json(cfg || DEFAULT_CONFIG);
    } catch (e) {
      console.error('GET /api/config:', e.message);
      return res.status(200).json(DEFAULT_CONFIG);
    }
  }

  if (req.method === 'POST') {
    try {
      const body = req.body || {};
      const { password, ...newData } = body;

      // Parolni tekshirish
      let correctPass = 'isft2026admin';
      try {
        correctPass = await getPassword();
      } catch (e) {
        console.warn('getPassword failed, using default:', e.message);
        // env var tekshiramiz
        correctPass = process.env.ADMIN_PASSWORD || 'isft2026admin';
      }

      if (!password || password !== correctPass) {
        return res.status(401).json({ error: "Parol noto'g'ri!" });
      }

      // Faqat parol tekshirish (login)
      if (Object.keys(newData).length === 0) {
        return res.status(200).json({ success: true });
      }

      // Config saqlash
      let existing = DEFAULT_CONFIG;
      try {
        existing = (await getConfig()) || DEFAULT_CONFIG;
      } catch {}

      const updated = { ...existing, ...newData };
      await saveConfig(updated);
      return res.status(200).json({ success: true });

    } catch (e) {
      console.error('POST /api/config:', e.message);
      return res.status(500).json({ error: 'Server xatosi: ' + e.message });
    }
  }

  return res.status(405).json({ error: 'Method not allowed' });
}
