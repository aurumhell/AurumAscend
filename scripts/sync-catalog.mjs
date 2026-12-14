/**
 * Ежедневная синхронизация каталога из неофициального Genshin API в Supabase.
 * Запускается GitHub Actions; секретный ключ никогда не попадает в браузер.
 */

const API_BASE = (process.env.GENSHIN_API_BASE || 'https://genshin-api.deve.sh').replace(/\/$/, '');
const SUPABASE_URL = (process.env.SUPABASE_URL || '').replace(/\/$/, '');
// Предпочтителен новый sb_secret_*; legacy service_role поддерживается для старых проектов.
const SUPABASE_SECRET_KEY = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY || '';

function requireEnv(name, value) {
  if (!value) throw new Error(`Не задана переменная окружения ${name}.`);
}

async function getJson(url) {
  const response = await fetch(url, {
    headers: { Accept: 'application/json', 'User-Agent': 'GenshinCardGenerator-CatalogSync/1.0' },
    signal: AbortSignal.timeout(45_000)
  });
  const body = await response.json().catch(() => null);
  if (!response.ok) {
    throw new Error(`Источник вернул HTTP ${response.status}: ${JSON.stringify(body).slice(0, 500)}`);
  }
  return body;
}

function normalizeCharacter(record) {
  const key = String(record.key || '').trim();
  const name = String(record.name || '').trim();
  if (!key || !name) return null;

  // Сохраняем только необходимые клиенту поля. Это уменьшает размер JSON-снимка.
  return {
    key,
    name,
    title: record.title || '',
    vision: record.vision || record.element || '',
    weapon: record.weapon || record.weapon_type || '',
    rarity: Number(record.rarity) || 5,
    nation: record.nation || '',
    description: record.description || '',
    img: record.img && typeof record.img === 'object' ? {
      portrait: record.img.portrait || '',
      card: record.img.card || '',
      banner: record.img.banner || '',
      icon: record.img.icon || '',
      'icon-big': record.img['icon-big'] || ''
    } : {}
  };
}

async function main() {
  requireEnv('SUPABASE_URL', SUPABASE_URL);
  requireEnv('SUPABASE_SECRET_KEY (или legacy SUPABASE_SERVICE_ROLE_KEY)', SUPABASE_SECRET_KEY);

  console.log(`Получаю каталог из ${API_BASE}…`);
  const upstream = await getJson(`${API_BASE}/characters?details=true&sort=name&order=asc`);
  if (!Array.isArray(upstream.characters)) {
    throw new Error('В ответе API отсутствует массив characters. Таблица не изменена.');
  }

  const characters = upstream.characters.map(normalizeCharacter).filter(Boolean);
  if (characters.length < 20) {
    throw new Error(`Получено подозрительно мало персонажей (${characters.length}). Обновление отменено, чтобы не затереть рабочий каталог.`);
  }

  const now = new Date().toISOString();
  const row = {
    id: 1,
    characters,
    source: API_BASE,
    source_updated_at: upstream.updated_at || upstream.last_updated || null,
    synced_at: now,
    character_count: characters.length
  };

  console.log(`Отправляю ${characters.length} персонажей в Supabase…`);
  const endpoint = `${SUPABASE_URL}/rest/v1/character_catalog?on_conflict=id`;
  const headers = {
    // Новые sb_secret_* ключи передаём только в apikey.
    apikey: SUPABASE_SECRET_KEY,
    'Content-Type': 'application/json',
    Prefer: 'resolution=merge-duplicates,return=minimal'
  };
  // Для legacy service_role JWT требуется ещё Authorization: Bearer.
  if (SUPABASE_SECRET_KEY.startsWith('eyJ')) {
    headers.Authorization = `Bearer ${SUPABASE_SECRET_KEY}`;
  }

  const response = await fetch(endpoint, {
    method: 'POST',
    headers,
    body: JSON.stringify(row),
    signal: AbortSignal.timeout(45_000)
  });

  if (!response.ok) {
    const detail = await response.text().catch(() => 'не удалось прочитать ответ');
    throw new Error(`Supabase вернул HTTP ${response.status}: ${detail.slice(0, 1000)}`);
  }

  console.log(`Готово: ${characters.length} персонажей синхронизировано в ${now}.`);
}

main().catch((error) => {
  console.error(`Ошибка синхронизации: ${error.message}`);
  process.exitCode = 1;
});
