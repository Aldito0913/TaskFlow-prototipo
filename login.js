document.addEventListener('DOMContentLoaded', () => {
  // === 1. Manejo del formulario de login ===
  const form = document.getElementById('login-form');
  if (form) {
    form.addEventListener('submit', (e) => {
      e.preventDefault();

      const email = document.getElementById('email').value.trim();
      const password = document.getElementById('password').value;

      const users = JSON.parse(localStorage.getItem('taskflow_users') || '[]');
      const user = users.find(u => u.email === email && u.password === password);

      if (user) {
        localStorage.setItem('taskflow_current_user', email);
        window.location.href = 'dashboard.html';
      } else {
        alert('Correo o contraseña incorrectos.');
      }
    });
  }

  // === 2. Mostrar/ocultar contraseña (DEBE estar dentro del DOMContentLoaded) ===
  const passwordInput = document.getElementById('password');
  const toggleButton = document.getElementById('toggle-password');

  if (passwordInput && toggleButton) {
    const eyeOpen = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" width="18" height="18" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="M2.458 12C3.732 7.943 7.523 5 12 5s8.268 2.943 9.542 7c-1.274 4.057-5.065 7-9.542 7s-8.268-2.943-9.542-7z"/><circle cx="12" cy="12" r="3"/></svg>';
    const eyeClosed = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" width="18" height="18" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="M3 3l18 18"/><path stroke-linecap="round" stroke-linejoin="round" d="M10.477 10.477A3 3 0 0113.523 13.523"/><path stroke-linecap="round" stroke-linejoin="round" d="M9.88 5.121A11.955 11.955 0 012 12c1.274 4.057 5.065 7 9.542 7 2.06 0 3.96-.5 5.616-1.364"/><path stroke-linecap="round" stroke-linejoin="round" d="M14.12 18.879A11.955 11.955 0 0022 12c-1.274-4.057-5.065-7-9.542-7-1.61 0-3.137.33-4.5.93"/></svg>';

    // Ensure the button has the open-eye initially
    if (!toggleButton.innerHTML.trim()) toggleButton.innerHTML = eyeOpen;

    toggleButton.addEventListener('click', () => {
      const isHidden = passwordInput.type === 'password';
      passwordInput.type = isHidden ? 'text' : 'password';
      toggleButton.setAttribute('aria-pressed', isHidden ? 'true' : 'false');
      toggleButton.setAttribute('aria-label', isHidden ? 'Ocultar contraseña' : 'Mostrar contraseña');
      toggleButton.innerHTML = isHidden ? eyeClosed : eyeOpen;
      // keep focus and caret at the end
      passwordInput.focus();
      try { const len = passwordInput.value.length; passwordInput.setSelectionRange(len, len); } catch (e) { /* ignore */ }
    });
  }
});