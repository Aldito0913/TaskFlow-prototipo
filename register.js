document.addEventListener('DOMContentLoaded', () => {
  // === 1. Funcionalidad: Mostrar/Ocultar Contraseña ===
  const passwordInput = document.getElementById('reg-password');
  const toggleButton = document.getElementById('toggle-password');

  if (passwordInput && toggleButton) {
    // SVGs predefinidos
    const eyeOpen = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" width="18" height="18" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="M2.458 12C3.732 7.943 7.523 5 12 5s8.268 2.943 9.542 7c-1.274 4.057-5.065 7-9.542 7s-8.268-2.943-9.542-7z"/><circle cx="12" cy="12" r="3"/></svg>`;
    const eyeClosed = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" width="18" height="18" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="M3 3l18 18"/><path stroke-linecap="round" stroke-linejoin="round" d="M10.477 10.477A3 3 0 0113.523 13.523"/><path stroke-linecap="round" stroke-linejoin="round" d="M9.88 5.121A11.955 11.955 0 012 12c1.274 4.057 5.065 7 9.542 7 2.06 0 3.96-.5 5.616-1.364"/><path stroke-linecap="round" stroke-linejoin="round" d="M14.12 18.879A11.955 11.955 0 0022 12c-1.274-4.057-5.065-7-9.542-7-1.61 0-3.137.33-4.5.93"/></svg>`;

    // Asegurar que el ícono inicial esté presente
    if (!toggleButton.innerHTML.trim()) {
      toggleButton.innerHTML = eyeOpen;
    }

    toggleButton.addEventListener('click', () => {
      const isPasswordHidden = passwordInput.type === 'password';
      passwordInput.type = isPasswordHidden ? 'text' : 'password';

      // Actualizar ARIA
      toggleButton.setAttribute('aria-pressed', isPasswordHidden ? 'true' : 'false');
      toggleButton.setAttribute('aria-label', isPasswordHidden ? 'Ocultar contraseña' : 'Mostrar contraseña');

      // Cambiar ícono
      toggleButton.innerHTML = isPasswordHidden ? eyeClosed : eyeOpen;

      // Mantener foco y posición del cursor
      passwordInput.focus();
      try {
        const len = passwordInput.value.length;
        passwordInput.setSelectionRange(len, len);
      } catch (e) {
        // Ignorar en navegadores que no soportan setSelectionRange en type="text"
      }
    });
  }

  // === 2. Manejo del formulario de registro ===
  const form = document.getElementById('register-form');
  const errorDiv = document.getElementById('register-error');

  function showError(message) {
    if (errorDiv) {
      errorDiv.textContent = message;
      errorDiv.hidden = false;
      errorDiv.setAttribute('role', 'alert');
    } else {
      alert(message); // fallback
    }
  }

  function clearError() {
    if (errorDiv) {
      errorDiv.hidden = true;
      errorDiv.textContent = '';
    }
  }

  if (form) {
    form.addEventListener('input', clearError); // limpiar error al escribir
    form.addEventListener('submit', (e) => {
      e.preventDefault();

      const name = document.getElementById('name')?.value.trim() || '';
      const email = document.getElementById('reg-email')?.value.trim() || '';
      const password = document.getElementById('reg-password')?.value || '';

      // Validaciones
      if (!name) {
        showError('El nombre es obligatorio.');
        return;
      }

      if (!email) {
        showError('El correo electrónico es obligatorio.');
        return;
      }

      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        showError('Por favor, ingresa un correo válido.');
        return;
      }

      if (!password) {
        showError('La contraseña es obligatoria.');
        return;
      }

      if (password.length < 6) {
        showError('La contraseña debe tener al menos 6 caracteres.');
        return;
      }

      // Verificar si el correo ya existe
      const users = JSON.parse(localStorage.getItem('taskflow_users') || '[]');
      if (users.some(u => u.email === email)) {
        showError('Este correo ya está registrado. ¿Quieres iniciar sesión?');
        return;
      }

      // Registrar nuevo usuario
      users.push({ name, email, password });
      localStorage.setItem('taskflow_users', JSON.stringify(users));

      // Mensaje de éxito
      if (errorDiv) {
        errorDiv.style.color = '#10b981'; // verde éxito
        errorDiv.textContent = '¡Registro exitoso! Redirigiendo...';
        errorDiv.hidden = false;
      } else {
        alert('¡Registro exitoso! Ahora puedes iniciar sesión.');
      }

      // Redirigir después de un breve retraso
      setTimeout(() => {
        window.location.href = 'login.html';
      }, 1200);
    });
  }
});