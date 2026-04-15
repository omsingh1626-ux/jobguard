
(function () {
  const path = window.location.pathname;
  const file = path.split('/').pop() || 'Home.html';
  const routeMap = {
    'Home.html': '/',
    'ResumeCheck.html': '/resume-check',
    'ScamCheck.html': '/scam-check',
    'Jobs.html': '/jobs',
    'Tips.html': '/tips',
    'Awareness.html': '/awareness',
    'About.html': '/about',
    'Contact.html': '/contact',
    'Dashboard.html': '/dashboard',
    'Profile.html': '/profile',
    'ADMINISTRATOR.html': '/admin',
    'PostJob.html': '/post-job'
  };
  const activeHref = routeMap[file] || '';

  const style = document.createElement('style');
  style.textContent = `
    header#main-header {
      position: fixed; top: 0; left: 0; right: 0; z-index: 1000;
      background: rgba(255,255,255,0.92); backdrop-filter: blur(16px);
      border-bottom: 1px solid rgba(0,0,0,0.08); padding: 14px 0;
      transition: box-shadow 0.3s;
    }
    header#main-header.scrolled { box-shadow: 0 4px 30px rgba(0,0,0,0.08); }
    .nav-inner { max-width: 1280px; margin: 0 auto; padding: 0 32px; display: flex; align-items: center; gap: 24px; }
    .logo { font-family:'Syne',sans-serif; font-size:1.3rem; font-weight:800; display:flex; align-items:center; gap:10px; letter-spacing:-0.02em; white-space:nowrap; text-decoration:none; color:inherit; }
    .logo-shield { width:32px; height:32px; background:#0a0a0f; border-radius:8px; display:flex; align-items:center; justify-content:center; color:#fff; font-size:0.85rem; flex-shrink:0; }
    nav.nav-links { display:flex; gap:2px; margin-left:auto; }
    nav.nav-links a { font-size:0.875rem; font-weight:500; color:#6b6b78; padding:7px 11px; border-radius:6px; transition:all 0.2s; text-decoration:none; }
    nav.nav-links a:hover, nav.nav-links a.active { color:#0a0a0f; background:#f5f4f0; }
    .nav-actions { display:flex; align-items:center; gap:10px; flex-shrink:0; }
    .btn { display:inline-flex; align-items:center; justify-content:center; gap:8px; padding:10px 20px; border-radius:8px; font-family:'DM Sans',sans-serif; font-weight:500; font-size:0.875rem; cursor:pointer; border:none; transition:all 0.2s; white-space:nowrap; text-decoration:none; }
    .btn-primary { background:#0a0a0f; color:#fff; }
    .btn-primary:hover { background:#222; transform:translateY(-1px); box-shadow:0 4px 12px rgba(0,0,0,0.2); }
    .btn-ghost { background:transparent; color:#0a0a0f; border:1px solid rgba(0,0,0,0.08); }
    .btn-ghost:hover { background:#f5f4f0; }
    .user-profile { position:relative; cursor:pointer; }
    .avatar { width:36px; height:36px; border-radius:50%; background:#0a0a0f; color:white; display:flex; align-items:center; justify-content:center; font-family:'Syne',sans-serif; font-weight:700; font-size:0.9rem; text-transform:uppercase; border:2px solid rgba(0,0,0,0.08); transition:border-color 0.2s; }
    .user-profile:hover .avatar { border-color:#e8500a; }
    .dropdown-menu { display:none; position:absolute; right:0; top:calc(100% + 10px); background:white; border:1px solid rgba(0,0,0,0.08); border-radius:12px; box-shadow:0 8px 32px rgba(0,0,0,0.12); width:220px; z-index:200; overflow:hidden; }
    .user-profile:hover .dropdown-menu, .user-profile:focus-within .dropdown-menu, .user-profile.is-active .dropdown-menu { display:block; animation:dropIn 0.15s ease; }
    .dropdown-menu::before { content:''; position:absolute; top:-15px; left:0; right:0; height:15px; background:transparent; }
    @keyframes dropIn { from { opacity:0; transform:translateY(-6px);} to { opacity:1; transform:translateY(0);} }
    .dropdown-header { padding:14px 16px; border-bottom:1px solid rgba(0,0,0,0.08); }
    .dh-label { font-size:0.72rem; color:#6b6b78; text-transform:uppercase; letter-spacing:0.05em; margin-bottom:2px; }
    .dh-email { font-size:0.85rem; font-weight:600; color:#0a0a0f; word-break:break-all; }
    .dropdown-item { display:flex; align-items:center; gap:10px; padding:10px 16px; font-size:0.875rem; font-weight:500; color:#0a0a0f; transition:background 0.15s; text-decoration:none; }
    .dropdown-item:hover { background:#f5f4f0; }
    .dropdown-item i { width:16px; color:#6b6b78; font-size:0.8rem; }
    .dropdown-item.danger { color:#dc2626; }
    .dropdown-item.danger:hover { background:#fee2e2; }
    .dropdown-item.danger i { color:#dc2626; }
    .hidden { display:none !important; }
    .menu-toggle { display:none; background:none; border:1px solid rgba(0,0,0,0.08); padding:8px 11px; border-radius:8px; cursor:pointer; color:#0a0a0f; font-size:0.9rem; }
    .mobile-nav { display:none; position:fixed; inset:0; top:65px; background:white; z-index:999; padding:20px 24px; flex-direction:column; gap:4px; border-top:1px solid rgba(0,0,0,0.08); overflow-y:auto; }
    .mobile-nav.open { display:flex; animation:slideDown 0.2s ease; }
    @keyframes slideDown { from{opacity:0;transform:translateY(-8px);} to{opacity:1;transform:translateY(0);} }
    .mobile-nav a { font-size:0.95rem; font-weight:500; padding:11px 14px; border-radius:8px; color:#0a0a0f; transition:background 0.2s; display:flex; align-items:center; gap:10px; text-decoration:none; }
    .mobile-nav a:hover { background:#f5f4f0; }
    .mobile-nav-sep { height:1px; background:rgba(0,0,0,0.08); margin:8px 0; }
    body.shared-home-header-offset { padding-top:72px; }
    body.shared-home-header-offset .page-hero { padding-top:56px; }
    @media(max-width:768px) { nav.nav-links { display:none; } .menu-toggle { display:block; } }
  `;
  document.head.appendChild(style);

  const headerHtml = `
  <header id="main-header">
    <div class="nav-inner">
      <a href="/" class="logo" target="_top">
        <div class="logo-shield"><i class="fa-solid fa-shield-halved"></i></div>
        JobGuard
      </a>
      <nav class="nav-links">
        <a href="/" target="_top" ${activeHref==='/' ? 'class="active"' : ''}>Home</a>
        <a href="/resume-check" target="_top" ${activeHref==='/resume-check' ? 'class="active"' : ''}>Resume Check</a>
        <a href="/scam-check" target="_top" ${activeHref==='/scam-check' ? 'class="active"' : ''}>Scam Check</a>
        <a href="/jobs" target="_top" ${activeHref==='/jobs' ? 'class="active"' : ''}>Jobs</a>
        <a href="/tips" target="_top" ${activeHref==='/tips' ? 'class="active"' : ''}>Tips</a>
        <a href="/awareness" target="_top" ${activeHref==='/awareness' ? 'class="active"' : ''}>Awareness</a>
        <a href="/about" target="_top" ${activeHref==='/about' ? 'class="active"' : ''}>About</a>
        <a href="/contact" target="_top" ${activeHref==='/contact' ? 'class="active"' : ''}>Contact</a>
      </nav>
      <div class="nav-actions">
        <a href="/login" target="_top" id="nav-login-btn" class="btn btn-ghost hidden">Login</a>
        <a href="/login" target="_top" id="nav-signup-btn" class="btn btn-primary hidden">Get Started</a>
        <div id="nav-user-profile" class="user-profile hidden">
          <div class="avatar" id="nav-avatar">U</div>
          <div class="dropdown-menu">
            <div class="dropdown-header">
              <div class="dh-label">Signed in as</div>
              <div class="dh-email" id="dropdown-email">user@example.com</div>
            </div>
            <a href="/profile" target="_top" class="dropdown-item"><i class="fa-regular fa-user"></i> My Profile</a>
            <a href="/dashboard" target="_top" class="dropdown-item"><i class="fa-solid fa-chart-pie"></i> Dashboard</a>
            <a href="/admin" target="_top" id="nav-dashboard-link" class="dropdown-item hidden"><i class="fa-solid fa-gauge"></i> Admin Panel</a>
            <div style="height:1px;background:rgba(0,0,0,0.08);margin:4px 0;"></div>
            <a href="#" id="nav-logout-link" class="dropdown-item danger"><i class="fa-solid fa-right-from-bracket"></i> Logout</a>
          </div>
        </div>
        <button class="menu-toggle" id="menu-toggle" aria-label="Toggle menu">
          <i class="fa-solid fa-bars" id="menu-icon"></i>
        </button>
      </div>
    </div>
  </header>
  <nav class="mobile-nav" id="mobile-nav">
    <a href="/" target="_top"><i class="fa-solid fa-house"></i> Home</a>
    <a href="/resume-check" target="_top"><i class="fa-regular fa-file-lines"></i> Resume Check</a>
    <a href="/scam-check" target="_top"><i class="fa-solid fa-shield-virus"></i> Scam Check</a>
    <a href="/jobs" target="_top"><i class="fa-solid fa-briefcase"></i> Jobs</a>
    <a href="/tips" target="_top"><i class="fa-solid fa-lightbulb"></i> Tips</a>
    <a href="/awareness" target="_top"><i class="fa-solid fa-bell"></i> Awareness</a>
    <a href="/about" target="_top"><i class="fa-solid fa-circle-info"></i> About</a>
    <a href="/contact" target="_top"><i class="fa-solid fa-envelope"></i> Contact</a>
    <div class="mobile-nav-sep"></div>
    <a href="/login" target="_top" id="mobile-action-btn" class="btn btn-primary" style="justify-content:center;">Login / Sign Up</a>
  </nav>`;

  function replaceOrInsertHeader() {
    const existingHeader = document.querySelector('header');
    const existingMobile = document.querySelector('.mobile-nav');
    if (existingHeader) existingHeader.remove();
    if (existingMobile) existingMobile.remove();
    document.body.insertAdjacentHTML('afterbegin', headerHtml);
    if (file !== 'Home.html') {
      document.body.classList.add('shared-home-header-offset');
    }
  }

  function initNavAuth() {
    const loginBtn = document.getElementById('nav-login-btn');
    const signupBtn = document.getElementById('nav-signup-btn');
    const userProfile = document.getElementById('nav-user-profile');
    const avatar = document.getElementById('nav-avatar');
    const dropdownEmail = document.getElementById('dropdown-email');
    const dashboardLink = document.getElementById('nav-dashboard-link');
    const mobileActionBtn = document.getElementById('mobile-action-btn');
    const sessionEmail = localStorage.getItem('jobguard_session');
    const sessionName = localStorage.getItem('jobguard_name') || sessionEmail;
    if (sessionEmail) {
      loginBtn && loginBtn.classList.add('hidden');
      signupBtn && signupBtn.classList.add('hidden');
      userProfile && userProfile.classList.remove('hidden');
      dropdownEmail && (dropdownEmail.textContent = sessionEmail);
      avatar && sessionName && (avatar.textContent = sessionName.charAt(0).toUpperCase());
      if ((sessionEmail === 'admin' || sessionEmail === 'admin@jobguard.com') && dashboardLink) dashboardLink.classList.remove('hidden');
      if (mobileActionBtn) {
        mobileActionBtn.textContent = 'Go to Profile';
        mobileActionBtn.href = '/profile';
      }
    } else {
      loginBtn && loginBtn.classList.remove('hidden');
      signupBtn && signupBtn.classList.remove('hidden');
      userProfile && userProfile.classList.add('hidden');
      if (mobileActionBtn) {
        mobileActionBtn.textContent = 'Login / Sign Up';
        mobileActionBtn.href = '/login';
      }
    }
  }

  function initScrollHeader() {
    const header = document.getElementById('main-header');
    if (!header) return;
    window.addEventListener('scroll', () => {
      header.classList.toggle('scrolled', window.scrollY > 20);
    }, { passive: true });
  }

  function initMobileMenu() {
    const toggle = document.getElementById('menu-toggle');
    const icon = document.getElementById('menu-icon');
    const mobileNav = document.getElementById('mobile-nav');
    if (!toggle || !icon || !mobileNav) return;
    toggle.addEventListener('click', () => {
      const isOpen = mobileNav.classList.toggle('open');
      icon.className = isOpen ? 'fa-solid fa-xmark' : 'fa-solid fa-bars';
      document.body.style.overflow = isOpen ? 'hidden' : '';
    });
    mobileNav.querySelectorAll('a').forEach(link => {
      link.addEventListener('click', () => {
        mobileNav.classList.remove('open');
        icon.className = 'fa-solid fa-bars';
        document.body.style.overflow = '';
      });
    });
    document.addEventListener('click', (e) => {
      if (!mobileNav.contains(e.target) && !toggle.contains(e.target)) {
        if (mobileNav.classList.contains('open')) {
          mobileNav.classList.remove('open');
          icon.className = 'fa-solid fa-bars';
          document.body.style.overflow = '';
        }
      }
    });
  }

  function initProfileDropdown() {
    const profileTrigger = document.getElementById('nav-user-profile');
    if (!profileTrigger) return;
    profileTrigger.addEventListener('click', function (e) {
      this.classList.toggle('is-active');
      e.stopPropagation();
    });
    document.addEventListener('click', () => {
      profileTrigger.classList.remove('is-active');
    });
  }

  function logoutUser(evt) {
    evt && evt.preventDefault();
    localStorage.removeItem('jobguard_session');
    localStorage.removeItem('jobguard_name');
    localStorage.removeItem('jobguard_login_time');
    if (typeof window.showToast === 'function') {
      window.showToast('Logged out successfully', '✓');
      setTimeout(() => window.top.location.href = '/', 1000);
    } else {
      window.top.location.href = '/';
    }
  }

  replaceOrInsertHeader();
  initNavAuth();
  initScrollHeader();
  initMobileMenu();
  initProfileDropdown();
  const logoutLink = document.getElementById('nav-logout-link');
  if (logoutLink) logoutLink.addEventListener('click', logoutUser);
  window.logoutUser = logoutUser;
})();
