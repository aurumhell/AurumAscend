/* Shared Supabase Auth client for the website and future mobile-facing APIs. */
(() => {
  'use strict';

  const config = (typeof SUPABASE_CONFIG !== 'undefined' && SUPABASE_CONFIG) || window.SUPABASE_CONFIG;
  const sdk = window.supabase;
  if (!config?.url || !config?.publishableKey || typeof sdk?.createClient !== 'function') {
    window.AurumAuth = {
      available: false,
      ready: Promise.resolve({ session: null, error: new Error('Supabase Auth SDK is unavailable.') })
    };
    return;
  }

  const client = sdk.createClient(config.url, config.publishableKey, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true
    }
  });

  function accountRedirect() {
    return new URL('account.html', document.baseURI).href;
  }

  window.AurumAuth = {
    available: true,
    client,
    ready: client.auth.getSession(),
    signUp(email, password, displayName) {
      return client.auth.signUp({
        email,
        password,
        options: {
          data: { display_name: String(displayName || '').trim().slice(0, 60) },
          emailRedirectTo: accountRedirect()
        }
      });
    },
    signIn(email, password) {
      return client.auth.signInWithPassword({ email, password });
    },
    signOut() {
      return client.auth.signOut();
    },
    sendPasswordReset(email) {
      return client.auth.resetPasswordForEmail(email, { redirectTo: accountRedirect() + '?mode=recovery' });
    },
    updatePassword(password) {
      return client.auth.updateUser({ password });
    },
    onChange(callback) {
      return client.auth.onAuthStateChange(callback);
    }
  };
})();
