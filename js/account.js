(() => {
  'use strict';

  const $ = id => document.getElementById(id);
  const auth = window.AurumAuth;
  const authForm = $('auth-form');
  const otpForm = $('otp-form');
  const tabs = $('account-tabs');

  let mode = 'login';
  let pendingEmail = '';
  let pendingDisplayName = '';
  let resendTimer = null;

  function setVisible(node, visible, displayWhenVisible = '') {
    if (!node) return;
    node.hidden = !visible;
    node.style.display = visible ? displayWhenVisible : 'none';
  }

  function setStatus(message, kind = 'info') {
    const node = $('account-status');
    node.textContent = message || '';
    node.dataset.kind = kind;
  }

  function setMode(nextMode) {
    mode = nextMode === 'signup' ? 'signup' : 'login';
    document.querySelectorAll('[data-auth-mode]').forEach(button => {
      const active = button.dataset.authMode === mode;
      button.classList.toggle('is-active', active);
      button.setAttribute('aria-selected', String(active));
    });

    setVisible($('display-name-field'), mode === 'signup', 'grid');
    $('account-form-title').textContent = mode === 'signup' ? 'Создать аккаунт' : 'Вход в AurumAscend';
    $('auth-submit').textContent = mode === 'signup' ? 'Отправить код для регистрации' : 'Получить код для входа';
    setStatus('');
  }

  function showOtpForm(email, signup) {
    setVisible(tabs, false);
    setVisible(authForm, false);
    setVisible(otpForm, true, 'grid');
    $('otp-code').value = '';
    $('otp-copy').textContent = 'Мы отправили шестизначный код на ' + email + '. Введи его здесь, чтобы ' +
      (signup ? 'подтвердить почту и создать аккаунт.' : 'войти в аккаунт.');
    $('otp-code').focus();
  }

  function returnToEmailForm() {
    if (resendTimer) {
      clearInterval(resendTimer);
      resendTimer = null;
    }
    pendingEmail = '';
    pendingDisplayName = '';
    setVisible(otpForm, false);
    setVisible(authForm, true, 'grid');
    setVisible(tabs, true, 'grid');
    $('otp-resend-button').disabled = false;
    $('otp-resend-button').textContent = 'Отправить код повторно';
    $('otp-code').value = '';
    setStatus('');
  }

  function startResendCooldown(seconds = 60) {
    if (resendTimer) clearInterval(resendTimer);
    const button = $('otp-resend-button');
    let remaining = seconds;
    button.disabled = true;

    const update = () => {
      button.textContent = remaining > 0
        ? 'Повторить через ' + remaining + ' с'
        : 'Отправить код повторно';
      if (remaining <= 0) {
        clearInterval(resendTimer);
        resendTimer = null;
        button.disabled = false;
      }
      remaining -= 1;
    };

    update();
    resendTimer = setInterval(update, 1000);
  }

  async function sendCode(email, signup, displayName) {
    if (!auth?.available) {
      throw new Error('Сервис авторизации недоступен. Обнови страницу и попробуй снова.');
    }

    const { error } = await auth.sendEmailOtp(email, {
      shouldCreateUser: signup,
      displayName
    });
    if (error) throw error;

    pendingEmail = email;
    pendingDisplayName = displayName || '';
    showOtpForm(email, signup);
    startResendCooldown(60);

    setStatus(
      'Код отправлен. Проверь входящие и папку «Спам».',
      'success'
    );
  }

  document.querySelectorAll('[data-auth-mode]').forEach(button => {
    button.addEventListener('click', () => setMode(button.dataset.authMode));
  });

  authForm.addEventListener('submit', async event => {
    event.preventDefault();

    if (!auth?.available) {
      setStatus('Не удалось загрузить модуль авторизации. Проверь соединение и обнови страницу.', 'error');
      return;
    }

    const email = $('auth-email').value.trim().toLowerCase();
    const displayName = $('display-name').value.trim();

    if (!email) {
      $('auth-email').focus();
      setStatus('Введи адрес электронной почты.', 'error');
      return;
    }
    if (mode === 'signup' && displayName.length > 60) {
      setStatus('Имя должно быть не длиннее 60 символов.', 'error');
      return;
    }

    const button = $('auth-submit');
    button.disabled = true;
    setStatus(mode === 'signup' ? 'Отправляем код для регистрации…' : 'Отправляем код для входа…');

    try {
      await sendCode(email, mode === 'signup', displayName);
    } catch (error) {
      setStatus(error?.message || 'Не удалось отправить код. Попробуй позже.', 'error');
    } finally {
      button.disabled = false;
    }
  });

  $('otp-code').addEventListener('input', () => {
    $('otp-code').value = $('otp-code').value.replace(/\\D/g, '').slice(0, 6);
  });

  otpForm.addEventListener('submit', async event => {
    event.preventDefault();

    if (!auth?.available || !pendingEmail) {
      setStatus('Сначала запроси код на электронную почту.', 'error');
      return;
    }

    const token = $('otp-code').value.trim();
    if (!/^\\d{6}$/.test(token)) {
      setStatus('Введи все 6 цифр из письма.', 'error');
      $('otp-code').focus();
      return;
    }

    const button = $('otp-submit');
    button.disabled = true;
    setStatus('Проверяем код…');

    try {
      const { data, error } = await auth.verifyEmailOtp(pendingEmail, token);
      if (error) throw error;

      const session = data?.session || (await auth.client.auth.getSession()).data?.session;
      if (!session?.user) {
        throw new Error('Код принят, но сессию создать не удалось. Попробуй войти ещё раз.');
      }
      location.href = 'my-teyvat.html';
    } catch (error) {
      setStatus(error?.message || 'Код неверный или срок его действия истёк. Запроси новый код.', 'error');
      $('otp-code').focus();
      $('otp-code').select();
    } finally {
      button.disabled = false;
    }
  });

  $('otp-resend-button').addEventListener('click', async () => {
    if (!pendingEmail) return;
    const button = $('otp-resend-button');
    button.disabled = true;
    try {
      await sendCode(pendingEmail, mode === 'signup', pendingDisplayName);
    } catch (error) {
      setStatus(error?.message || 'Не удалось отправить новый код.', 'error');
      button.disabled = false;
      button.textContent = 'Отправить код повторно';
    }
  });

  $('otp-change-email').addEventListener('click', returnToEmailForm);

  $('sign-out-button').addEventListener('click', async () => {
    if (!auth?.available) return;
    const button = $('sign-out-button');
    button.disabled = true;
    try {
      const { error } = await auth.signOut();
      if (error) throw error;
      setVisible($('auth-card'), true, 'block');
      setVisible($('account-session'), false);
      returnToEmailForm();
      setStatus('Ты вышел из аккаунта.', 'success');
    } catch (error) {
      setStatus(error?.message || 'Не удалось выйти из аккаунта.', 'error');
    } finally {
      button.disabled = false;
    }
  });

  function showSession(user) {
    setVisible($('auth-card'), !user, 'block');
    setVisible($('account-session'), Boolean(user), 'block');
    if (user) $('account-user-email').textContent = user.email || 'Аккаунт подтверждён';
  }

  async function init() {
    if (!auth?.available) {
      setStatus('Не удалось загрузить Supabase Auth. Проверь соединение или настройки подключения.', 'error');
      return;
    }

    auth.onChange((event, session) => {
      const user = session?.user || null;
      if (user && event === 'SIGNED_IN') {
        if (pendingEmail) location.href = 'my-teyvat.html';
        else showSession(user);
      } else if (!user && !pendingEmail) {
        showSession(null);
      }
    });

    const { data, error } = await auth.ready;
    if (error) {
      setStatus('Не удалось проверить сессию. Обнови страницу.', 'error');
      showSession(null);
      return;
    }
    showSession(data?.session?.user || null);
  }

  setMode('login');
  init().catch(error => {
    console.error('Account initialization failed:', error);
    setStatus('Не удалось открыть аккаунт. Обнови страницу.', 'error');
  });
})();
