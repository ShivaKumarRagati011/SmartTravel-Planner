// ============================================
// MAIN APPLICATION
// ============================================

const App = {
  async init() {
    // Load sidebar and topbar first
    this.injectLayout();

    // Then initialize sidebar controls
    this.initSidebar();
    this.initSearch();

    // Initialize theme and user information
    this.initTheme();
    this.updateUserUI();

    // Load backend data if user is logged in
    if (window.loadAllData && localStorage.getItem('st_token')) {
      try {
        await loadAllData();
      } catch (err) {
        console.error('Data load failed:', err.message);
      }
    }

    this.updateUserUI();
    this.loadNotifications();
  },

  // ============================================
  // THEME
  // ============================================

  initTheme() {
    const theme =
      window.Store?.getTheme?.() ||
      localStorage.getItem('st_theme') ||
      'light';

    document.documentElement.setAttribute('data-theme', theme);
  },

  toggleTheme() {
    const current =
      document.documentElement.getAttribute('data-theme') || 'light';

    const next = current === 'dark' ? 'light' : 'dark';

    document.documentElement.setAttribute('data-theme', next);

    if (window.Store?.setTheme) {
      Store.setTheme(next);
    } else {
      localStorage.setItem('st_theme', next);
    }

    document.querySelectorAll('[data-theme-toggle]').forEach(el => {
      el.innerHTML =
        next === 'dark'
          ? '<i class="fas fa-sun"></i>'
          : '<i class="fas fa-moon"></i>';
    });
  },

  // ============================================
  // SIDEBAR
  // ============================================

  initSidebar() {
    const toggle = document.querySelector('.sidebar-toggle');
    const sidebar = document.querySelector('.sidebar');
    const overlay = document.querySelector('.sidebar-overlay');

    if (toggle && sidebar) {
      toggle.addEventListener('click', () => {
        sidebar.classList.toggle('mobile-open');
        overlay?.classList.toggle('active');
      });
    }

    overlay?.addEventListener('click', () => {
      sidebar?.classList.remove('mobile-open');
      overlay?.classList.remove('active');
    });
  },

  // ============================================
  // SEARCH
  // ============================================

  initSearch() {
    const searchInput = document.querySelector('.topbar-search input');

    searchInput?.addEventListener('keypress', (e) => {
      if (e.key === 'Enter') {
        const q = e.target.value.trim();

        if (q) {
          window.location.href =
            `explore.html?q=${encodeURIComponent(q)}`;
        }
      }
    });
  },

  // ============================================
  // USER UI
  // ============================================

  updateUserUI() {
    let user = null;

    if (window.Store?.getUser) {
      user = Store.getUser();
    }

    if (!user) {
      try {
        user = JSON.parse(localStorage.getItem('st_user')) || null;
      } catch {
        user = null;
      }
    }

    if (!user) return;

    document.querySelectorAll('[data-user-name]').forEach(el => {
      el.textContent = user.name || 'Traveler';
    });

    document.querySelectorAll('[data-user-email]').forEach(el => {
      el.textContent = user.email || '';
    });

    document.querySelectorAll('[data-user-initial]').forEach(el => {
      el.textContent =
        (user.name || 'U').charAt(0).toUpperCase();
    });
  },

  // ============================================
  // NOTIFICATIONS
  // ============================================

  loadNotifications() {
    const notifications =
      window.Store?.getNotifications?.() || [];

    const unread =
      notifications.filter(n => !n.read).length;

    document
      .querySelectorAll('.topbar-btn .badge-dot')
      .forEach(el => {
        el.style.display =
          unread > 0 ? 'block' : 'none';
      });
  },

  // ============================================
  // LAYOUT
  // ============================================

  injectLayout() {
    const sidebarPlaceholder =
      document.getElementById('sidebar-placeholder');

    const topbarPlaceholder =
      document.getElementById('topbar-placeholder');

    // Inject sidebar
    if (sidebarPlaceholder) {
      sidebarPlaceholder.innerHTML =
        this.getSidebarHTML();

      this.markActiveNav();
    }

    // Inject topbar
    if (topbarPlaceholder) {
      topbarPlaceholder.innerHTML =
        this.getTopbarHTML();
    }
  },

  // ============================================
  // SIDEBAR HTML
  // ============================================

 getSidebarHTML() {
  const currentPage =
    window.location.pathname.split('/').pop() || 'dashboard.html';

  const menu = [
  { href: 'dashboard.html', icon: 'fa-chart-pie', label: 'Dashboard' },
  { href: 'my-trips.html', icon: 'fa-suitcase', label: 'My Trips' },
  { href: 'explore.html', icon: 'fa-compass', label: 'Explore' },
  { href: 'places.html', icon: 'fa-location-dot', label: 'Nearby Places' },
  { href: 'map.html', icon: 'fa-map', label: 'Map View' },
  { href: 'trip-report.html', icon: 'fa-chart-column', label: 'Trip Report' },

  { href: 'planner.html', icon: 'fa-wand-magic-sparkles', label: 'Smart Planner' },

  { href: 'route.html', icon: 'fa-route', label: 'Route Planner' },

  { href: 'bookings.html', icon: 'fa-ticket-alt', label: 'Bookings' },
  { href: 'budget.html', icon: 'fa-wallet', label: 'Budget' },
  { href: 'expenses.html', icon: 'fa-money-bill-wave', label: 'Expenses' },
  { href: 'itinerary.html', icon: 'fa-calendar-day', label: 'Itinerary' },
  { href: 'group-split.html', icon: 'fa-users', label: 'Group Split' },
  { href: 'favourites.html', icon: 'fa-heart', label: 'Favourites' },
  { href: 'notifications.html', icon: 'fa-bell', label: 'Notifications' },
  { href: 'packing.html', icon: 'fa-clipboard-list', label: 'Packing' },
  { href: 'notes.html', icon: 'fa-sticky-note', label: 'Notes' },
  { href: 'gallery.html', icon: 'fa-images', label: 'Gallery' },
  { href: 'compare.html', icon: 'fa-balance-scale', label: 'Compare' },
  { href: 'emergency.html', icon: 'fa-triangle-exclamation', label: 'Emergency' },
  { href: 'profile.html', icon: 'fa-user', label: 'Profile' },
  { href: 'settings.html', icon: 'fa-cog', label: 'Settings' }
];

  return `
    <div class="sidebar-brand">
      <div class="sidebar-brand-icon">
        <i class="fas fa-plane-departure"></i>
      </div>

      <span>SmartTravel</span>
    </div>

    <ul class="sidebar-menu">

      ${menu.map(m => `
        <li class="sidebar-menu-item">

          <a
            href="${m.href}"
            class="sidebar-link ${currentPage === m.href ? 'active' : ''}"
          >
            <i class="fas ${m.icon}"></i>
            <span>${m.label}</span>
          </a>

        </li>
      `).join('')}

    </ul>
  `;
},

  // ============================================
  // ACTIVE NAVIGATION
  // ============================================

  markActiveNav() {
    const currentPage =
      window.location.pathname.split('/').pop() ||
      'dashboard.html';

    document
      .querySelectorAll('.sidebar-link')
      .forEach(link => {

        link.classList.toggle(
          'active',
          link.getAttribute('href') === currentPage
        );

      });
  },

  // ============================================
  // TOPBAR
  // ============================================

  getTopbarHTML() {
    const theme =
      window.Store?.getTheme?.() ||
      localStorage.getItem('st_theme') ||
      'light';

    return `
      <button
        class="topbar-btn sidebar-toggle d-lg-none"
        aria-label="Menu"
        style="display:none;"
      >
        <i class="fas fa-bars"></i>
      </button>

      <div class="topbar-search">

        <i class="fas fa-search"></i>

        <input
          type="text"
          placeholder="Search destinations, hotels, trips..."
        >

      </div>

      <div class="topbar-actions">

        <button
          class="topbar-btn"
          data-theme-toggle
          onclick="App.toggleTheme()"
          aria-label="Theme"
        >
          <i class="fas fa-${
            theme === 'dark' ? 'sun' : 'moon'
          }"></i>
        </button>

        <a
          href="notifications.html"
          class="topbar-btn"
          aria-label="Notifications"
        >

          <i class="fas fa-bell"></i>

          <span class="badge-dot"></span>

        </a>

        <a
          href="profile.html"
          class="user-avatar"
          data-user-initial
        >
          U
        </a>

      </div>
    `;
  }
};


// ============================================
// TOAST
// ============================================

const Toast = {

  show(message, type = 'info', title = '') {

    let container =
      document.querySelector('.toast-container');

    if (!container) {

      container =
        document.createElement('div');

      container.className =
        'toast-container';

      document.body.appendChild(container);
    }

    const icons = {
      success: 'fa-check-circle',
      error: 'fa-times-circle',
      warning: 'fa-exclamation-triangle',
      info: 'fa-info-circle'
    };

    const titles = {
      success: 'Success',
      error: 'Error',
      warning: 'Warning',
      info: 'Info'
    };

    const toast =
      document.createElement('div');

    toast.className =
      `toast ${type}`;

    toast.innerHTML = `

      <i
        class="fas ${icons[type]} toast-icon"
      ></i>

      <div class="toast-content">

        <div class="toast-title">
          ${title || titles[type]}
        </div>

        <div class="toast-message">
          ${message}
        </div>

      </div>

      <button
        class="btn-ghost"
        style="
          padding:4px;
          background:transparent;
          color:var(--text-muted);
        "
        onclick="this.closest('.toast').remove()"
      >
        <i class="fas fa-times"></i>
      </button>
    `;

    container.appendChild(toast);

    setTimeout(() => {

      toast.style.opacity = '0';

      toast.style.transform =
        'translateX(100%)';

      setTimeout(
        () => toast.remove(),
        300
      );

    }, 4000);
  }
};


// ============================================
// HELPERS
// ============================================

const Utils = {

  formatCurrency(
    amount,
    currency = 'INR'
  ) {

    return new Intl.NumberFormat(
      'en-IN',
      {
        style: 'currency',
        currency,
        minimumFractionDigits: 0,
        maximumFractionDigits: 0
      }
    ).format(amount || 0);
  },

  formatDate(date) {

    if (!date) return '';

    return new Date(date)
      .toLocaleDateString(
        'en-IN',
        {
          day: '2-digit',
          month: 'short',
          year: 'numeric'
        }
      );
  },

  timeAgo(date) {

    const diff =
      Date.now() -
      new Date(date).getTime();

    const mins =
      Math.floor(diff / 60000);

    if (mins < 1)
      return 'Just now';

    if (mins < 60)
      return `${mins}m ago`;

    const hrs =
      Math.floor(mins / 60);

    if (hrs < 24)
      return `${hrs}h ago`;

    const days =
      Math.floor(hrs / 24);

    if (days < 7)
      return `${days}d ago`;

    return this.formatDate(date);
  },

  escapeHtml(str) {

    const div =
      document.createElement('div');

    div.textContent =
      str || '';

    return div.innerHTML;
  }
};


// ============================================
// DOM READY
// ============================================

document.addEventListener(
  'DOMContentLoaded',
  async () => {
    await App.init();
  }
);


// ============================================
// GLOBAL ACCESS
// ============================================

window.Store = Store;
window.App = App;
window.Toast = Toast;
window.Utils = Utils;


// ============================================
// SAFE STORE SHIM
// ============================================
// Patches missing Store methods with
// localStorage fallbacks.
// Prevents pages from crashing when
// backend is unavailable.
// ============================================

(function () {

  if (!window.Store) return;

  const get = (key, init) => {

    try {

      return (
        JSON.parse(
          localStorage.getItem(key)
        ) ?? init
      );

    } catch {

      return init;

    }
  };


  const patch = (
    method,
    key,
    init
  ) => {

    if (
      typeof Store[method] !==
      'function'
    ) {

      Store[method] =
        () => get(key, init);

    }
  };


  // ============================================
  // GETTERS
  // ============================================

  patch(
    'getTrips',
    'st_trips',
    []
  );

  patch(
    'getExpenses',
    'st_expenses',
    []
  );

  patch(
    'getBookings',
    'st_bookings',
    []
  );

  patch(
    'getNotes',
    'st_notes_v2',
    []
  );

  patch(
    'getNotifications',
    'st_notifications',
    []
  );

  patch(
    'getPacking',
    'st_packing_v2',
    []
  );

  patch(
    'getFavourites',
    'st_favourites',
    []
  );

  patch(
    'getItinerary',
    'st_itinerary',
    []
  );

  patch(
    'getUser',
    'st_user',
    null
  );

  patch(
    'getTheme',
    'st_theme',
    'light'
  );


  // ============================================
  // NO-OP WRITERS
  // ============================================

  [
    'addTrip',
    'deleteTrip',
    'updateTrip',
    'clearTrips',

    'addExpense',
    'deleteExpense',
    'updateExpenses',

    'addBooking',
    'deleteBooking',

    'addNote',
    'deleteNote',
    'updateNote',

    'addPackingItem',
    'deletePackingItem',
    'togglePacking',

    'markNotificationRead',
    'markAllNotificationsRead',

    'addItinerary',
    'deleteItinerary',
    'updateItinerary',

    'setUser',
    'setTheme',

    'addFavourite',
    'removeFavourite',
    'toggleFavourite',

    'isFavourite'

  ].forEach(m => {

    if (
      typeof Store[m] !==
      'function'
    ) {

      if (m === 'isFavourite') {

        Store[m] = () => false;

      } else {

        Store[m] =
          () => Promise.resolve();

      }
    }
  });

 
})();