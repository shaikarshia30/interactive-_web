/**
 * Authentication Module - Handles Login, Register, Logout, and Auth State
 */

const Auth = {
  init() {
    this.bindEvents();
  },

  bindEvents() {
    // Login form submission
    const loginForm = document.getElementById('login-form');
    if (loginForm) {
      loginForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        await this.handleLogin();
      });
    }

    // Register form submission
    const registerForm = document.getElementById('register-form');
    if (registerForm) {
      registerForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        await this.handleRegister();
      });
    }

    // Auth tab toggles
    const loginTabBtn = document.getElementById('tab-login-btn');
    const registerTabBtn = document.getElementById('tab-register-btn');

    if (loginTabBtn && registerTabBtn) {
      loginTabBtn.addEventListener('click', () => this.showAuthTab('login'));
      registerTabBtn.addEventListener('click', () => this.showAuthTab('register'));
    }

    // Logout buttons
    document.querySelectorAll('.logout-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        this.logout();
      });
    });
  },

  showAuthTab(tab) {
    const loginForm = document.getElementById('login-form');
    const registerForm = document.getElementById('register-form');
    const loginTabBtn = document.getElementById('tab-login-btn');
    const registerTabBtn = document.getElementById('tab-register-btn');

    if (tab === 'login') {
      loginForm.style.display = 'block';
      registerForm.style.display = 'none';
      loginTabBtn.classList.add('active');
      registerTabBtn.classList.remove('active');
      window.location.hash = '#login';
    } else {
      loginForm.style.display = 'none';
      registerForm.style.display = 'block';
      loginTabBtn.classList.remove('active');
      registerTabBtn.classList.add('active');
      window.location.hash = '#register';
    }
  },

  async handleLogin() {
    const usernameOrEmail = document.getElementById('login-username').value.trim();
    const password = document.getElementById('login-password').value;
    const submitBtn = document.getElementById('login-submit-btn');

    if (!usernameOrEmail || !password) {
      UI.showToast('Please enter both username/email and password', 'danger');
      return;
    }

    try {
      submitBtn.disabled = true;
      submitBtn.innerHTML = 'Signing in...';

      const res = await API.auth.login({ usernameOrEmail, password });
      API.setToken(res.data.token);
      API.setCurrentUser(res.data.user);

      UI.showToast(`Welcome back, ${res.data.user.name}!`, 'success');
      
      // Update UI and route to dashboard
      App.onLoginSuccess();
      window.location.hash = '#dashboard';
    } catch (err) {
      UI.showToast(err.message, 'danger');
    } finally {
      submitBtn.disabled = false;
      submitBtn.innerHTML = 'Sign In';
    }
  },

  async handleRegister() {
    const name = document.getElementById('reg-name').value.trim();
    const username = document.getElementById('reg-username').value.trim();
    const email = document.getElementById('reg-email').value.trim();
    const password = document.getElementById('reg-password').value;
    const confirmPassword = document.getElementById('reg-confirm-password').value;
    const submitBtn = document.getElementById('reg-submit-btn');

    if (!name || !username || !email || !password || !confirmPassword) {
      UI.showToast('Please fill out all registration fields', 'danger');
      return;
    }

    if (password !== confirmPassword) {
      UI.showToast('Passwords do not match', 'danger');
      return;
    }

    if (password.length < 6) {
      UI.showToast('Password must be at least 6 characters long', 'danger');
      return;
    }

    try {
      submitBtn.disabled = true;
      submitBtn.innerHTML = 'Creating account...';

      const res = await API.auth.register({ name, username, email, password, confirmPassword });
      API.setToken(res.data.token);
      API.setCurrentUser(res.data.user);

      UI.showToast(`Account created successfully! Welcome, ${res.data.user.name}!`, 'success');

      // Update UI and route to dashboard
      App.onLoginSuccess();
      window.location.hash = '#dashboard';
    } catch (err) {
      UI.showToast(err.message, 'danger');
    } finally {
      submitBtn.disabled = false;
      submitBtn.innerHTML = 'Create Account';
    }
  },

  async logout() {
    try {
      await API.auth.logout().catch(() => {});
    } finally {
      API.clearAuth();
      App.stopPolling();
      App.onLogout();
      UI.showToast('Logged out successfully', 'info');
      window.location.hash = '#login';
    }
  },

  quickFill(username, password) {
    this.showAuthTab('login');
    document.getElementById('login-username').value = username;
    document.getElementById('login-password').value = password;
    this.handleLogin();
  }
};
