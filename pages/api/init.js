import { getConfig, saveConfig, getPassword, savePassword, DEFAULT_CONFIG } from '../../lib/db';

export default async function handler(req, res) {
  // Simple secret check so random people can't call this
  const secret = req.query.secret;
  if (secret !== process.env.INIT_SECRET) {
    return res.status(403).json({ error: 'Forbidden' });
  }

  try {
    const existing = await getConfig();
    if (!existing) {
      await saveConfig(DEFAULT_CONFIG);
    }
    const pass = await getPassword();
    // pass already returns default if not set
    return res.status(200).json({
      success: true,
      configWasEmpty: !existing,
      message: existing ? 'Config already exists, skipped.' : 'Default config saved!',
    });
  } catch (e) {
    console.error('Init error:', e);
    return res.status(500).json({ error: e.message });
  }
}
