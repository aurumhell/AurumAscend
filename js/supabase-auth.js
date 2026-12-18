/* Shared Supabase Auth client: passwordless six-digit email OTP. */
(() => {
  'use strict';

  const config = (typeof SUPABASE_CONFIG !== 'undefined' && SUPABASE_CONFIG) || window.SUPABASE_CONFIG;
  const sdk = window.supabase;
  if (!config?.url || !config?.publishableKey || typeof sdk?.createClient !== 'function') {
    window.AurumAuth = {
      available: false,
      ready: Promise.resolve({ data: { session: null }, error: new Error('Supabase Auth SDK is unavailable.') })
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

  window.AurumAuth = {
    available: true,
    client,
    ready: client.auth.getSession(),

    sendEmailOtp(email, { shouldCreateUser = false, displayName = '' } = {}) {
      const options = { shouldCreateUser: Boolean(shouldCreateUser) };
      if (shouldCreateUser) {
        options.data = {
          display_name: String(displayName || '').trim().slice(0, 60)
        };
      }
      return client.auth.signInWithOtp({ email, options });
    },

    verifyEmailOtp(email, token) {
      return client.auth.verifyOtp({
        email,
        token,
        type: 'email'
      });
    },

    signOut() {
      return client.auth.signOut();
    },

    onChange(callback) {
      return client.auth.onAuthStateChange(callback);
    }
  };
})();
