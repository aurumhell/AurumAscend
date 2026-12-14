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
    vision: record.vision || record.element || null,
    weapon: record.weapon || record.weapon_type || null,
    rarity: record.rarity === null || record.rarity === undefined ? null : (Number(record.rarity) || null),
    nation: record.nation || null,
    description: record.description || '',
    nameRu: record.nameRu || null,
    dataStatus: record.dataStatus || null,
    plannerAvailable: record.plannerAvailable ?? null,
    baseStats: record.baseStats ?? null,
    ascensionMaterials: record.ascensionMaterials ?? null,
    talentMaterials: record.talentMaterials ?? null,
    dataNoteRu: record.dataNoteRu || null,
    dataNoteEn: record.dataNoteEn || null,
    sourceUrl: record.sourceUrl || null,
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

  // Дополняем источник четырьмя запрошенными карточками. Неизвестные данные остаются null.
  const supplemental = [
    {
      key: 'anastasya', name: 'Anastasya', title: 'The Tsaritsa', vision: 'Cryo', weapon: 'Bow', rarity: 5, nation: 'Snezhnaya',
      nameRu: 'Царица', dataStatus: 'official-upcoming', plannerAvailable: false,
      baseStats: null, ascensionMaterials: null, talentMaterials: null,
      dataNoteRu: 'Версия 7.3 анонсирована на 16 декабря 2026 года. Характеристики и материалы прокачки пока не внесены в проверенный источник; расчёт отключён до появления данных в API.',
      dataNoteEn: 'Version 7.3 is announced for December 16, 2026. Base stats and upgrade materials are not yet present in the verified source; planning is disabled until the API publishes the data.',
      sourceUrl: 'https://www.gamespress.com/Genshin-Impact-Version-73-No-Turning-Back-as-Teyvats-Final-Battle-Begi', img: {}
    },
    {
      key: 'danica', name: 'Danica', title: 'Winter Palace Attendant', vision: 'Electro', weapon: 'Claymore', rarity: 5, nation: 'Snezhnaya',
      nameRu: 'Даника', dataStatus: 'official-upcoming', plannerAvailable: false,
      baseStats: null, ascensionMaterials: null, talentMaterials: null,
      dataNoteRu: 'Версия 7.3 анонсирована на 16 декабря 2026 года. Характеристики и материалы прокачки пока не внесены в проверенный источник; расчёт отключён до появления данных в API.',
      dataNoteEn: 'Version 7.3 is announced for December 16, 2026. Base stats and upgrade materials are not yet present in the verified source; planning is disabled until the API publishes the data.',
      sourceUrl: 'https://www.gamespress.com/Genshin-Impact-Version-73-No-Turning-Back-as-Teyvats-Final-Battle-Begi', img: {}
    },
    {
      key: 'qingping', name: 'Qingping', title: null, vision: null, weapon: null, rarity: null, nation: null,
      nameRu: 'Цинпин', dataStatus: 'unconfirmed-beta', plannerAvailable: false,
      baseStats: null, ascensionMaterials: null, talentMaterials: null,
      dataNoteRu: 'Предварительное имя из публикаций о бета-версии. Элемент, оружие, редкость, регион, характеристики и материалы не подтверждены HoYoverse. Расчёт отключён; значения намеренно оставлены пустыми.',
      dataNoteEn: 'Pre-release beta/leak name. Element, weapon, rarity, region, stats and materials are not confirmed by HoYoverse. Planning is disabled; values are intentionally empty.',
      sourceUrl: 'https://www.wotpack.ru/en/insaydery-pokazali-geympley-dvuh-novyh-geroin-iz-li-yue-v-genshin-impact-7-4/', img: {}
    },
    {
      key: 'pingmo', name: 'Pingmo', title: null, vision: null, weapon: null, rarity: null, nation: null,
      nameRu: 'Пинмо', dataStatus: 'unconfirmed-beta', plannerAvailable: false,
      baseStats: null, ascensionMaterials: null, talentMaterials: null,
      dataNoteRu: 'Предварительное имя из публикаций о бета-версии. Элемент, оружие, редкость, регион, характеристики и материалы не подтверждены HoYoverse; сведения противоречат друг другу. Расчёт отключён; значения намеренно оставлены пустыми.',
      dataNoteEn: 'Pre-release beta/leak name. Element, weapon, rarity, region, stats and materials are not confirmed by HoYoverse; reports conflict. Planning is disabled; values are intentionally empty.',
      sourceUrl: 'https://www.gamermir.com/genshin-impact/articles/genshin-impact-madame-ping-release-schedule-leaks', img: {}
    }
  ].map(normalizeCharacter);

  const byKey = new Map(characters.map((character) => [character.key, character]));
  supplemental.forEach((character) => {
    const existing = byKey.get(character.key);
    if (!existing) {
      byKey.set(character.key, character);
      return;
    }
    byKey.set(character.key, {
      ...character,
      ...existing,
      nameRu: character.nameRu,
      dataStatus: character.dataStatus,
      plannerAvailable: character.plannerAvailable,
      baseStats: existing.baseStats ?? null,
      ascensionMaterials: existing.ascensionMaterials ?? null,
      talentMaterials: existing.talentMaterials ?? null,
      dataNoteRu: character.dataNoteRu,
      dataNoteEn: character.dataNoteEn,
      sourceUrl: character.sourceUrl
    });
  });
  // Для официально анонсированных персонажей разрешаем планировщик только после появления записи в upstream-каталоге.
  for (const key of ['anastasya', 'danica']) {
    const sourceCharacter = characters.find((item) => item.key === key);
    if (sourceCharacter) {
      const existing = byKey.get(key);
      byKey.set(key, { ...existing, ...sourceCharacter, nameRu: existing?.nameRu || null, dataStatus: 'official-incomplete', plannerAvailable: true, baseStats: sourceCharacter.baseStats ?? null, ascensionMaterials: sourceCharacter.ascensionMaterials ?? null, talentMaterials: sourceCharacter.talentMaterials ?? null, dataNoteRu: 'Персонаж появился в актуальном каталоге источника. Локальные таблицы характеристик и материалов не заполнены; расчёт запрашивается у внешнего планировщика.', dataNoteEn: 'The character is now present in the upstream roster. Local stats/material tables are not populated; the external planner is used for calculations.' });
    }
  }
  const completeCatalog = [...byKey.values()];
  if (completeCatalog.length < 20) {
    throw new Error(`Получено подозрительно мало персонажей (${completeCatalog.length}). Обновление отменено, чтобы не затереть рабочий каталог.`);
  }

  const now = new Date().toISOString();
  const row = {
    id: 1,
    characters: completeCatalog,
    source: API_BASE,
    source_updated_at: upstream.updated_at || upstream.last_updated || null,
    synced_at: now,
    character_count: completeCatalog.length
  };

  console.log(`Отправляю ${completeCatalog.length} персонажей в Supabase (включая 4 дополнительные записи)…`);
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

  console.log(`Готово: ${completeCatalog.length} персонажей синхронизировано в ${now}.`);
}

main().catch((error) => {
  console.error(`Ошибка синхронизации: ${error.message}`);
  process.exitCode = 1;
});
