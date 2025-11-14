// Modo oscuro/claro
const toggleTheme = () => {
  document.body.classList.toggle('dark-mode');
  document.body.classList.toggle('light-mode');
  const isDark = document.body.classList.contains('dark-mode');
  localStorage.setItem('taskflow_theme', isDark ? 'dark' : 'light');
};

// Aplicar tema guardado
const savedTheme = localStorage.getItem('taskflow_theme') || 'light';
document.body.className = savedTheme + '-mode';

// Botón de cambio de tema
const themeBtn = document.getElementById('theme-toggle');
if (themeBtn) {
  themeBtn.textContent = savedTheme === 'dark' ? '☀️' : '🌙';
  themeBtn.addEventListener('click', () => {
    toggleTheme();
    themeBtn.textContent = document.body.classList.contains('dark-mode') ? '☀️' : '🌙';
  });
}

// Cargar nombre del usuario
const currentUserEmail = localStorage.getItem('taskflow_current_user');
if (currentUserEmail) {
  const users = JSON.parse(localStorage.getItem('taskflow_users') || '[]');
  const user = users.find(u => u.email === currentUserEmail);
  if (user && document.querySelector('header span')) {
    document.querySelector('header span').textContent = `Hola, ${user.name}`;
  }
} else {
  // Si no hay sesión, redirigir al login
  if (!window.location.href.includes('login') && !window.location.href.includes('register')) {
    window.location.href = 'login.html';
  }
}

// Cargar tareas desde localStorage
const loadTasks = () => {
  const tasksContainer = document.getElementById('task-list');
  if (!tasksContainer) return;

  const allTasks = JSON.parse(localStorage.getItem('taskflow_tasks') || '{}');
  const userTasks = allTasks[currentUserEmail] || [];

  tasksContainer.innerHTML = '';

  if (userTasks.length === 0) {
    tasksContainer.innerHTML = '<p>No tienes tareas aún. ¡Agrega una!</p>';
    return;
  }

  userTasks.forEach((task, index) => {
    const taskEl = document.createElement('div');
    taskEl.className = `task ${task.priority}-priority`;
    taskEl.innerHTML = `
      <input type="checkbox" ${task.completed ? 'checked' : ''}>
      <div class="task-info">
        <h4>${task.title}</h4>
        <p><strong>Categoría:</strong> ${task.category}</p>
        <p><strong>Fecha límite:</strong> ${task.dueDate || 'Sin fecha'}</p>
      </div>
      <div class="task-actions">
        <button onclick="editTask(${index})">✏️</button>
        <button onclick="deleteTask(${index})">🗑️</button>
      </div>
    `;
    tasksContainer.appendChild(taskEl);
  });
};

// Funciones globales para edición/eliminación
window.editTask = (index) => {
  alert(`Editar tarea ${index} (pendiente de implementar en MVP)`);
};

window.deleteTask = (index) => {
  if (!confirm('¿Eliminar esta tarea?')) return;

  const allTasks = JSON.parse(localStorage.getItem('taskflow_tasks') || '{}');
  const userTasks = allTasks[currentUserEmail] || [];
  userTasks.splice(index, 1);
  allTasks[currentUserEmail] = userTasks;
  localStorage.setItem('taskflow_tasks', JSON.stringify(allTasks));
  loadTasks();
};

// Simular agregar tarea (en un MVP real abriría un modal)
document.getElementById('add-task')?.addEventListener('click', () => {
  const title = prompt('Título de la tarea:');
  if (!title) return;

  const category = prompt('Categoría (ej: Trabajo, Personal):', 'Personal');
  const priority = prompt('Prioridad (alta/media/baja):', 'media').toLowerCase();
  const dueDate = prompt('Fecha límite (YYYY-MM-DD):', '');

  if (!['alta', 'media', 'baja'].includes(priority)) {
    alert('Prioridad debe ser: alta, media o baja');
    return;
  }

  const priorityMap = { alta: 'high', media: 'medium', baja: 'low' };

  const newTask = {
    title,
    category: category || 'Personal',
    priority: priorityMap[priority],
    dueDate: dueDate || null,
    completed: false,
    createdAt: new Date().toISOString()
  };

  const allTasks = JSON.parse(localStorage.getItem('taskflow_tasks') || '{}');
  const userTasks = allTasks[currentUserEmail] || [];
  userTasks.push(newTask);
  allTasks[currentUserEmail] = userTasks;
  localStorage.setItem('taskflow_tasks', JSON.stringify(allTasks));

  loadTasks();
});

// Cargar tareas al iniciar el dashboard
if (document.getElementById('task-list')) {
  loadTasks();
}