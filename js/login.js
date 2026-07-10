/* ==========================================================================
   Lógica da tela de login
   ========================================================================== */

(function () {
  const form = document.getElementById('login-form');
  const usernameInput = document.getElementById('username');
  const passwordInput = document.getElementById('password');
  const errorBox = document.getElementById('login-error');
  const submitBtn = document.getElementById('login-submit');
  const toggleBtn = document.getElementById('toggle-password');

  // Se já existe sessão ativa, vai direto para o painel.
  if (DB.getSession()) {
    window.location.href = 'dashboard.html';
    return;
  }

  toggleBtn.addEventListener('click', () => {
    const isPassword = passwordInput.type === 'password';
    passwordInput.type = isPassword ? 'text' : 'password';
    toggleBtn.classList.toggle('active', isPassword);
  });

  function showError(message) {
    errorBox.textContent = message;
    errorBox.hidden = false;
    form.classList.remove('shake');
    void form.offsetWidth; // reinicia a animação
    form.classList.add('shake');
  }

  function clearError() {
    errorBox.hidden = true;
    errorBox.textContent = '';
  }

  [usernameInput, passwordInput].forEach((input) => {
    input.addEventListener('input', clearError);
  });

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    clearError();

    const username = usernameInput.value.trim();
    const password = passwordInput.value;

    if (!username || !password) {
      showError('Informe usuário e senha para continuar.');
      return;
    }

    const users = DB.getUsers();
    const match = users.find((u) => u.username.toLowerCase() === username.toLowerCase() && u.password === password);

    if (!match) {
      showError('Usuário ou senha inválidos.');
      return;
    }

    submitBtn.disabled = true;
    submitBtn.classList.add('is-loading');

    DB.setSession({
      username: match.username,
      name: match.name,
      role: match.role,
      loginAt: new Date().toISOString(),
    });

    setTimeout(() => {
      window.location.href = 'dashboard.html';
    }, 350);
  });
})();
