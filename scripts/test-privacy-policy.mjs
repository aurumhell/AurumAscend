import { readFile } from 'node:fs/promises';

const read = path => readFile(new URL('../' + path, import.meta.url), 'utf8');
const [home, history, policy, workflow] = await Promise.all([
  read('index.html'),
  read('wish-history.html'),
  read('privacy-policy.html'),
  read('.github/workflows/deploy-pages.yml')
]);

const failures = [];
const assert = (condition, message) => { if (!condition) failures.push(message); };

assert(home.includes('href="privacy-policy.html"'), 'Homepage must link to the privacy policy.');
assert(home.includes('home-drive-info'), 'Homepage must explain the Google Drive backup feature.');
assert(home.includes('drive.file'), 'Homepage must disclose the limited Google Drive permission.');
assert(history.includes('href="privacy-policy.html"'), 'Wish History page must link to the privacy policy.');
assert(history.includes('drive.file'), 'Wish History page must explain the Google Drive permission in-product.');
assert(policy.includes('https://www.googleapis.com/auth/drive.file'), 'Policy must name the exact Google Drive OAuth scope.');
assert(policy.includes('pestnik9@gmail.com'), 'Policy must provide the configured privacy contact.');
assert(policy.includes('IndexedDB') && policy.includes('localStorage'), 'Policy must describe local browser storage.');
assert(policy.includes('Supabase') && policy.includes('HoYoverse'), 'Policy must describe automatic-import data handling.');
assert(policy.includes('Google Drive') && policy.includes('AurumAscend-Wish-History-UIGF-v4.2.json'), 'Policy must describe the Drive backup file.');
assert(policy.includes('Supabase Auth') && policy.includes('my_teyvat_state'), 'Policy must disclose account registration and synced My Teyvat data.');
assert(policy.includes('Row Level Security'), 'Policy must disclose row-level access protection.');
assert(policy.includes('IndexedDB'), 'Policy must describe offline local profile storage.');
assert(policy.includes('Self-service account deletion is not yet available') && policy.includes('Автоматическое удаление аккаунта'), 'Policy must explain the current account deletion process.');
assert(workflow.includes('privacy-policy.html'), 'Pages workflow must publish the privacy policy.');
assert(!policy.includes('YOUR_EMAIL') && !policy.includes('TODO'), 'Policy must not contain placeholders.');

if (failures.length) {
  console.error(failures.join('\\n'));
  process.exitCode = 1;
} else {
  
if (!policy.includes('читает игровой лог и кеш Genshin Impact только для извлечения временной ссылки')) {
  throw new Error('Privacy policy must disclose the local Windows wish URL helper.');
}
if (!policy.includes('At each save, Google prompts the user to select an account')) {
  throw new Error('Privacy policy must explain per-account Google Drive backup isolation.');
}
console.log('Privacy policy, homepage disclosures, and Pages publishing checks passed.');
}
