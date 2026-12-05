// js/api.js — thin fetch wrapper around the backend

window.API = (function () {
  const BASE = `${location.protocol}//${location.hostname}:5000/api`;

  function token() {
    return localStorage.getItem('st_token') || '';
  }

  async function req(method, path, body) {
    const headers = {
      'Content-Type': 'application/json'
    };

    const t = token();

    if (t) {
      headers.Authorization = 'Bearer ' + t;
    }

    const res = await fetch(BASE + path, {
      method,
      headers,
      body: body
        ? JSON.stringify(body)
        : undefined
    });

    const text = await res.text();

    let data = null;

    try {
      data = text
        ? JSON.parse(text)
        : null;
    } catch {
      data = {
        raw: text
      };
    }

    if (!res.ok) {
      const msg =
        (data &&
          (data.error ||
            data.message)) ||
        ('HTTP ' + res.status);

      const err = new Error(msg);

      err.status = res.status;
      err.data = data;

      throw err;
    }

    return data;
  }

  const get = (p) =>
    req('GET', p);

  const post = (p, b) =>
    req('POST', p, b);

  const patch = (p, b) =>
    req('PATCH', p, b);

  const put = (p, b) =>
    req('PUT', p, b);

  const del = (p) =>
    req('DELETE', p);

  return {
    base: BASE,

    get,
    post,
    patch,
    put,
    del,

    // =========================
    // AUTH
    // =========================

    auth: {
      register: (b) =>
        post('/auth/register', b),

      login: (b) =>
        post('/auth/login', b),

      refresh: (b) =>
        post('/auth/refresh', b),

      logout: (b) =>
        post('/auth/logout', b),

      me: () =>
        get('/auth/me')
    },

    // =========================
    // USER
    // =========================

    user: {
      profile: () =>
        get('/user/profile'),

      update: (b) =>
        patch('/user/profile', b),

      getSettings: () =>
        get('/user/settings'),

      saveSettings: (b) =>
        put('/user/settings', b)
    },

    // =========================
    // DASHBOARD
    // =========================

    dashboard: {
      summary: () =>
        get('/dashboard/summary')
    },

    // =========================
    // DESTINATIONS
    // =========================

    destinations: {
      getAll: () =>
        get('/destinations').catch(() => []),

      getById: (id) =>
        get('/destinations/' + id)
          .catch(() => null)
    }
  };
})();