// js/auth.js — single authentication implementation

const Auth = {
  init() {
    const currentPage =
      (window.location.pathname.split('/').pop() || 'index.html').toLowerCase();

    const publicPages = new Set([
      '',
      'index',
      'index.html',
      'login',
      'login.html',
      'register',
      'register.html'
    ]);

    const token = localStorage.getItem('st_token');

    if (!token && !publicPages.has(currentPage)) {
      window.location.href = 'register.html';
    }
  },

  async register(userData) {
    const res = await API.auth.register(userData);

    if (!res?.access) {
      throw new Error(
        'Registration succeeded but no access token was returned.'
      );
    }

    localStorage.setItem('st_token', res.access);
    localStorage.setItem('st_refresh', res.refresh || '');
    localStorage.setItem(
      'st_user',
      JSON.stringify(res.user || {})
    );

    if (window.Store?.setUser) {
      Store.setUser(res.user || {});
    }

    return res.user;
  },

  async login(emailOrPayload, password) {
    const payload =
      typeof emailOrPayload === 'object'
        ? emailOrPayload
        : {
            email: emailOrPayload,
            password
          };

    const res = await API.auth.login(payload);

    if (!res?.access) {
      throw new Error(
        'Login succeeded but no access token was returned.'
      );
    }

    localStorage.setItem('st_token', res.access);
    localStorage.setItem('st_refresh', res.refresh || '');
    localStorage.setItem(
      'st_user',
      JSON.stringify(res.user || {})
    );

    if (window.Store?.setUser) {
      Store.setUser(res.user || {});
    }

    return res.user;
  },

  async refresh() {
    const refresh = localStorage.getItem('st_refresh');

    if (!refresh) {
      return false;
    }

    try {
      const res = await API.auth.refresh({
        refresh
      });

      if (!res?.access) {
        return false;
      }

      localStorage.setItem('st_token', res.access);

      if (res.refresh) {
        localStorage.setItem('st_refresh', res.refresh);
      }

      return true;
    } catch (error) {
      console.warn('Token refresh failed:', error.message);
      return false;
    }
  },

  async logout() {
    const refresh = localStorage.getItem('st_refresh');

    try {
      if (localStorage.getItem('st_token')) {
        await API.auth.logout({
          refresh
        });
      }
    } catch (error) {
      console.warn(
        'Logout API failed:',
        error.message
      );
    }

    localStorage.removeItem('st_token');
    localStorage.removeItem('st_refresh');
    localStorage.removeItem('st_user');

    window.location.href = 'register.html';
  },

  isLoggedIn() {
    return !!localStorage.getItem('st_token');
  }
};


// Run authentication check
document.addEventListener(
  'DOMContentLoaded',
  () => {
    Auth.init();
  }
);


// Make Auth available globally
window.Auth = Auth;