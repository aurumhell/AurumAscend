(() => {
  'use strict';

  const $ = id => document.getElementById(id);
  const auth = window.AurumAuth;
  const form = $('auth-form');
  const recoveryForm = $('recovery-form');
  let mode = 'login';
  let recoveryActive = new URLSearchParams(location.search).get('mode') === 'recovery';
  let currentUser = null;
  let passwordChangeFromSettings = false;

  function setStatus(message, kind = 'info') {
    const node = $('account-status');
    node.textContent = message || '';
    node.dataset.kind = kind;
  }

  function setVisible(node, visible, displayWhenVisible = '') {
    if (!node) return;
    node.hidden = !visible;
    node.style.display = visible ? displayWhenVisible : 'none';
  }

  function setMode(nextMode) {
    mode = nextMode === 'signup' ? 'signup' : 'login';
    document.querySelectorAll('[data-auth-mode]').forEach(button => {
      const active = button.dataset.authMode === mode;
      button.classList.toggle('is-active', active);
      button.setAttribute('aria-selected', String(active));
    });
    setVisible($('display-name-field'), mode === 'signup', 'grid');
    setVisible($('confirm-password-field'), mode === 'signup', 'grid');
    $('auth-password').autocomplete = mode === 'signup' ? 'new-password' : 'current-password';
    $('account-form-title').textContent = mode === 'signup' ? 'Создать аккаунт' : 'Вход в AurumAscend';
    $('auth-submit').textContent = mode === 'signup' ? 'Зарегистрироваться' : 'Войти';
    setVisible($('password-reset-button'), mode === 'login');
    setStatus('');
  }

  function showSession(user) {
    currentUser = user || null;
    setVisible($('auth-card'), !user && !recoveryActive);
    setVisible($('account-session'), Boolean(user) && !recoveryActive);
    if (user) $('account-user-email').textContent = user.email || 'Аккаунт подтверждён';
  }

  function showPasswordForm(fromSettings = false) {
    recoveryActive = true;
    passwordChangeFromSettings = Boolean(fromSettings);
    setVisible($('auth-card'), false);
    setVisible($('account-session'), false);
    setVisible(recoveryForm, true, 'grid');
    $('recovery-form-title').textContent = 'Новый пароль';
    setVisible($('recovery-cancel-button'), Boolean(fromSettings));
    setStatus('');
  }

  document.querySelectorAll('[data-auth-mode]').forEach(button => {
    button.addEventListener('click', () => setMode(button.dataset.authMode));
  });

  $('change-password-button').addEventListener('click', () => showPasswordForm(true));
  $('recovery-cancel-button').addEventListener('click', () => {
    if (!passwordChangeFromSettings) return;
    recoveryActive = false;
    passwordChangeFromSettings = false;
    setVisible(recoveryForm, false);
    setVisible($('recovery-cancel-button'), false);
    showSession(currentUser);
    setStatus('');
  });

  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (!auth?.available) {
      setStatus('Не удалось загрузить модуль авторизации. Проверь соединение и обнови страницу.', 'error');
      return;
    }
    const email = $('auth-email').value.trim().toLowerCase();
    const password = $('auth-password').value;
    const submit = $('auth-submit');
    if (password.length < 8) {
      setStatus('Пароль должен содержать не менее 8 символов.', 'error');
      return;
    }
    if (mode === 'signup' && password !== $('auth-password-confirm').value) {
      setStatus('Пароли не совпадают.', 'error');
      return;
    }
    submit.disabled = true;
    setStatus(mode === 'signup' ? 'Создаём аккаунт…' : 'Входим…');
    try {
      if (mode === 'signup') {
        const { data, error } = await auth.signUp(email, password, $('display-name').value);
        if (error) throw error;
        if (data.session) {
          location.href = 'my-teyvat.html';
          return;
        }
        setStatus('Почти готово! Открой письмо от Supabase и подтверди адрес электронной почты. После подтверждения вернись на сайт и войди.', 'success');
        form.reset();
      } else {
        const { data, error } = await auth.signIn(email, password);
        if (error) throw error;
        if (data.session) {
          location.href = 'my-teyvat.html';
          return;
        }
        setStatus('Вход не завершён. Проверь электронную почту и подтверди адрес.');
      }
    } catch (error) {
      setStatus(error?.message || 'Не удалось выполнить запрос. Попробуй ещё раз.', 'error');
    } finally {
      submit.disabled = false;
    }
  });

  $('password-reset-button').addEventListener('click', async () => {
    if (!auth?.available) {
      setStatus('Модуль авторизации недоступен. Проверь соединение и обнови страницу.', 'error');
      return;
    }
    const email = $('auth-email').value.trim().toLowerCase();
    if (!email) {
      $('auth-email').focus();
      setStatus('Сначала введи адрес электронной почты.', 'error');
      return;
    }
    const button = $('password-reset-button');
    button.disabled = true;
    try {
      const { error } = await auth.sendPasswordReset(email);
      if (error) throw error;
      setStatus('Если для этого адреса есть аккаунт, письмо со ссылкой для смены пароля уже отправлено.', 'success');
    } catch (error) {
      setStatus(error?.message || 'Не удалось отправить письмо.', 'error');
    } finally {
      button.disabled = false;
    }
  });

  recoveryForm.addEventListener('submit', async event => {
    event.preventDefault();
    if (!auth?.available) return setStatus('Модуль авторизации недоступен.', 'error');
    const password = $('recovery-password').value;
    if (password.length < 8 || password !== $('recovery-password-confirm').value) {
      return setStatus('Проверь пароль: не менее 8 символов, оба поля должны совпадать.', 'error');
    }
    const button = recoveryForm.querySelector('button[type="submit"]');
    button.disabled = true;
    try {
      const { error } = await auth.updatePassword(password);
      if (error) throw error;
      recoveryActive = false;
      passwordChangeFromSettings = false;
      setVisible($('recovery-cancel-button'), false);
      setVisible(recoveryForm, false);
      showSession((await auth.client.auth.getSession()).data.session?.user || null);
      setStatus('Пароль изменён. Теперь можно пользоваться аккаунтом.', 'success');
      history.replaceState({}, '', 'account.html');
    } catch (error) {
      setStatus(error?.message || 'Не удалось изменить пароль.', 'error');
    } finally {
      button.disabled = false;
    }
  });

  $('sign-out-button').addEventListener('click', async () => {
    if (!auth?.available) return;
    const button = $('sign-out-button');
    button.disabled = true;
    try {
      const { error } = await auth.signOut();
      if (error) throw error;
      showSession(null);
      setStatus('Ты вышел из аккаунта. Локальные данные останутся сохранены на этом устройстве.', 'success');
    } catch (error) {
      setStatus(error?.message || 'Не удалось выйти из аккаунта.', 'error');
    } finally {
      button.disabled = false;
    }
  });

  async function init() {
    if (!auth?.available) {
      setStatus('Не удалось загрузить Supabase Auth. Проверь соединение или настройки подключения.', 'error');
      return;
    }
    auth.onChange((event, session) => {
      if (event === 'PASSWORD_RECOVERY') {
        showPasswordForm(false);
      } else if (session?.user && !recoveryActive) {
        showSession(session.user);
      } else if (!session?.user && !recoveryActive) {
        showSession(null);
      }
    });
    const { data, error } = await auth.ready;
    if (!error && data?.session?.user) showSession(data.session.user);
    else showSession(null);
    if (recoveryActive) showPasswordForm(false);
  }

  setMode('login');
  init();
})();
