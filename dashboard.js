// js/dashboard.js
document.addEventListener('DOMContentLoaded', () => {
  // === 1. Verificar sesión ===
  const currentUserEmail = localStorage.getItem('taskflow_current_user');
  if (!currentUserEmail) {
    window.location.href = 'login.html';
    return;
  }

  // === 2. Cargar nombre del usuario ===
  const users = JSON.parse(localStorage.getItem('taskflow_users') || '[]');
  const currentUser = users.find(u => u.email === currentUserEmail);
  if (currentUser && document.getElementById('user-name')) {
    document.getElementById('user-name').textContent = currentUser.name;
  }

  // === 3. Tema (modo claro/oscuro) ===
  const savedTheme = localStorage.getItem('taskflow_theme') || 'light';
  document.body.className = savedTheme + '-mode';

  const themeToggle = document.getElementById('theme-toggle');
  if (themeToggle) {
    themeToggle.textContent = savedTheme === 'dark' ? '☀️' : '🌙';
    themeToggle.addEventListener('click', () => {
      const isDark = document.body.classList.contains('dark-mode');
      const newTheme = isDark ? 'light' : 'dark';
      document.body.className = newTheme + '-mode';
      localStorage.setItem('taskflow_theme', newTheme);
      themeToggle.textContent = newTheme === 'dark' ? '☀️' : '🌙';
    });
  }

  // === 4. Cerrar sesión ===
  const logoutBtn = document.getElementById('logout-btn');
  if (logoutBtn) {
    logoutBtn.addEventListener('click', () => {
      localStorage.removeItem('taskflow_current_user');
      window.location.href = 'index.html';
    });
  }

  // === 5. Estado del formulario ===
  let selectedPriority = 'medium';

  // === 6. Referencias al mini formulario (dentro del DOMContentLoaded) ===
  const addTaskBtn = document.getElementById('add-task');
  const quickForm = document.getElementById('quick-task-form');
  const cancelQuickBtn = document.getElementById('cancel-quick');
  const saveQuickBtn = document.getElementById('save-quick');
  const quickTitleInput = document.getElementById('quick-title');
  const quickCategorySelect = document.getElementById('quick-category');
  const quickDateInput = document.getElementById('quick-date');
  const calendarIcon = document.querySelector('.calendar-icon');
  const priorityDots = document.querySelectorAll('.priority-dot');
  const quickCompletedCheckbox = document.getElementById('quick-completed');
  const completedSection = document.getElementById('completed-section');
  const completedTaskList = document.getElementById('completed-task-list');
  const categoriesList = document.getElementById('categories');
  const newCategoryBtn = document.querySelector('aside button[aria-label="Crear nueva categoría"]');

  // Estado para filtrado y edición
  let currentFilterCategory = 'Personal';
  let editingIndex = null; // null = creando nueva tarea, number = editando tarea en ese índice del array del usuario

  // --- Categorías persistentes en localStorage ---
  const CATEGORIES_KEY = 'taskflow_categories';

  function saveCategories(arr) {
    try {
      localStorage.setItem(CATEGORIES_KEY, JSON.stringify(arr));
    } catch (e) {
      console.warn('No se pudo guardar categorías en localStorage', e);
    }
  }

  function getSavedCategories() {
    try {
      const raw = localStorage.getItem(CATEGORIES_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    } catch (e) {
      console.warn('Error leyendo categorías desde localStorage', e);
    }
    return null;
  }

  function loadCategories() {
    // Try to read saved categories; if none, build from existing DOM and persist
    let cats = getSavedCategories();
    if (!cats) {
      // read current DOM li items as initial set
      cats = [];
      if (categoriesList) {
        categoriesList.querySelectorAll('.category-item').forEach(li => {
          const name = (li.dataset.category || li.textContent || '').trim();
          if (name) cats.push(name);
        });
      }
      // ensure defaults
      if (cats.length === 0) cats = ['Personal','Trabajo','Estudios','Otros'];
      saveCategories(cats);
    }

    // render sidebar and select from cats
    if (!categoriesList || !quickCategorySelect) return;
    categoriesList.innerHTML = '';
    quickCategorySelect.innerHTML = '';
    cats.forEach((name, idx) => {
      const li = document.createElement('li');
      li.className = 'category-item';
      li.setAttribute('role','tab');
      li.setAttribute('tabindex','0');
      li.setAttribute('aria-selected','false');
      li.dataset.category = name;
      li.textContent = name;
      categoriesList.appendChild(li);
      const opt = document.createElement('option');
      opt.value = name;
      opt.textContent = name;
      quickCategorySelect.appendChild(opt);
      // add delete button
      addCategoryDeleteButton(li, name);
      // set active first by default
      if (idx === 0) {
        li.classList.add('active');
        li.setAttribute('aria-selected','true');
        currentFilterCategory = name;
      }
    });
  }

  // === 7. Mostrar mini formulario ===
  if (addTaskBtn) {
    addTaskBtn.addEventListener('click', () => {
      resetForm();
      quickForm?.classList.remove('hidden');
      quickTitleInput?.focus();
    });
  }

  // Si el icono del calendario existe, al hacer click ponemos el foco en el input date
  if (calendarIcon && quickDateInput) {
    calendarIcon.addEventListener('click', () => {
      // Intentar usar showPicker() si el navegador lo soporta (abre el selector nativo)
      if (typeof quickDateInput.showPicker === 'function') {
        try {
          quickDateInput.showPicker();
          return;
        } catch (e) {
          // fallthrough a focus
        }
      }
      // Fallback: poner focus (en muchos navegadores móviles esto abre el picker)
      quickDateInput.focus();
    });
  }

  // === 8. Cancelar formulario ===
  if (cancelQuickBtn) {
    cancelQuickBtn.addEventListener('click', () => {
      quickForm?.classList.add('hidden');
      resetForm();
    });
  }

  // === 9. Guardar tarea desde el mini formulario ===
  if (saveQuickBtn) {
    saveQuickBtn.addEventListener('click', () => {
      const title = quickTitleInput?.value.trim();
      const category = quickCategorySelect?.value || 'Personal';
      let dueDate = quickDateInput?.value.trim() || null;

      if (!title) {
        showError('Por favor, ingresa un título.');
        return;
      }

      // Aceptamos tanto YYYY-MM-DD (input[type=date]) como dd/mm/yyyy (escritura manual).
      if (dueDate) {
        const isoRegex = /^\d{4}-\d{2}-\d{2}$/; // YYYY-MM-DD
        const dmyRegex = /^\d{1,2}\/\d{1,2}\/\d{4}$/; // DD/MM/YYYY
        if (isoRegex.test(dueDate)) {
          // ya está en ISO — OK
        } else if (dmyRegex.test(dueDate)) {
          // convertir a ISO
          const [dd, mm, yyyy] = dueDate.split('/').map(s => s.padStart(2, '0'));
          dueDate = `${yyyy}-${mm}-${dd}`;
        } else {
          showError('Formato de fecha inválido. Usa el calendario o dd/mm/aaaa.');
          return;
        }
      }

      const completedValue = !!(quickCompletedCheckbox && quickCompletedCheckbox.checked);
      const newTask = {
        title,
        category,
        priority: selectedPriority,
        dueDate,
        completed: completedValue,
        createdAt: new Date().toISOString()
      };

      // Guardar o actualizar en localStorage
      const allTasks = JSON.parse(localStorage.getItem('taskflow_tasks') || '{}');
      const userTasks = allTasks[currentUserEmail] || [];
      if (editingIndex === null) {
        // crear nueva
        userTasks.push(newTask);
      } else {
        // editar existente
        userTasks[editingIndex] = Object.assign({}, userTasks[editingIndex], newTask);
      }
      allTasks[currentUserEmail] = userTasks;
      localStorage.setItem('taskflow_tasks', JSON.stringify(allTasks));

      // Recargar lista y cerrar formulario
      loadTasks();
      quickForm?.classList.add('hidden');
      resetForm();
    });
  }

  // === 10b. Click en categorías para filtrar ===
  if (categoriesList) {
    // Inicializar currentFilterCategory según la li activa si existe
  const activeLi = categoriesList.querySelector('.category-item.active');
  if (activeLi) currentFilterCategory = activeLi.dataset.category || activeLi.textContent.trim();

    categoriesList.addEventListener('click', (e) => {
      const li = e.target.closest('.category-item');
      if (!li) return;
      // actualizar aria y clases
      categoriesList.querySelectorAll('.category-item').forEach(item => {
        item.classList.remove('active');
        item.setAttribute('aria-selected', 'false');
      });
      li.classList.add('active');
      li.setAttribute('aria-selected', 'true');
      currentFilterCategory = li.dataset.category || li.textContent.trim();
      loadTasks();
    });
    // inicializar botones de eliminar en categorías existentes
    initCategoryDeleteButtons();
  }

  // === 10c. Añadir nueva categoría ===
  if (newCategoryBtn) {
    newCategoryBtn.addEventListener('click', () => {
      const name = prompt('Nombre de la nueva categoría:');
      if (!name) return;
      const clean = name.trim();
      if (!clean) return;
      // comprobar duplicados
  const exists = Array.from(categoriesList.querySelectorAll('.category-item')).some(li => (li.dataset.category || li.textContent).trim().toLowerCase() === clean.toLowerCase());
      if (exists) {
        alert('La categoría ya existe.');
        return;
      }
      // añadir al sidebar
      const li = document.createElement('li');
      li.className = 'category-item';
      li.setAttribute('role', 'tab');
      li.setAttribute('tabindex', '0');
      li.setAttribute('aria-selected', 'false');
      li.textContent = clean;
  li.dataset.category = clean;
      categoriesList.appendChild(li);
      // añadir al select del formulario
      const opt = document.createElement('option');
      opt.value = clean;
      opt.textContent = clean;
      quickCategorySelect.appendChild(opt);
      // añadir botón de eliminar a la categoría
      addCategoryDeleteButton(li, clean);
      // seleccionar automáticamente la nueva categoría
      li.click();
    });
  }

  // Añadir botones de eliminar a las categorías existentes
  function initCategoryDeleteButtons() {
    if (!categoriesList) return;
    categoriesList.querySelectorAll('.category-item').forEach(li => {
      const name = li.textContent.trim();
      li.dataset.category = name;
      if (li.querySelector('.category-delete')) return;
      addCategoryDeleteButton(li, name);
    });
  }

  function addCategoryDeleteButton(li, name) {
    const btn = document.createElement('button');
    btn.className = 'category-delete';
    btn.type = 'button';
    btn.title = 'Eliminar categoría';
    btn.textContent = '✕';
    btn.style.marginLeft = '8px';
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const confirmed = confirm(`¿Eliminar la categoría "${name}"? Las tareas en esta categoría se moverán a 'Personal'.`);
      if (!confirmed) return;
      deleteCategory(name, li);
    });
    li.appendChild(btn);
  }

  function deleteCategory(name, li) {
    // eliminar la li del sidebar
    if (li && li.parentNode) li.parentNode.removeChild(li);
    // eliminar la opción del select
    [...quickCategorySelect.options].forEach(opt => {
      if (opt.value === name) opt.remove();
    });
    // actualizar tareas del usuario: reasignar a 'Personal'
    const allTasks = JSON.parse(localStorage.getItem('taskflow_tasks') || '{}');
    const userTasks = allTasks[currentUserEmail] || [];
    userTasks.forEach(t => {
      if (t.category === name) t.category = 'Personal';
    });
    allTasks[currentUserEmail] = userTasks;
    localStorage.setItem('taskflow_tasks', JSON.stringify(allTasks));
    // si era el filtro activo, volver a 'Personal'
    if (currentFilterCategory === name) {
      currentFilterCategory = 'Personal';
      categoriesList.querySelectorAll('.category-item').forEach(item => item.classList.remove('active'));
      const first = categoriesList.querySelector('.category-item');
      if (first) { first.classList.add('active'); first.setAttribute('aria-selected','true'); }
    }
    loadTasks();
  }

  // === 10. Manejo de prioridad ===
  priorityDots.forEach(dot => {
    dot.addEventListener('click', () => {
      priorityDots.forEach(d => d.classList.remove('active'));
      dot.classList.add('active');
      selectedPriority = dot.dataset.priority;
    });
  });

  // === 11. Función para resetear formulario ===
  function resetForm() {
    if (quickTitleInput) quickTitleInput.value = '';
    if (quickCategorySelect) quickCategorySelect.value = 'Personal';
    if (quickDateInput) quickDateInput.value = '';
    if (quickCompletedCheckbox) quickCompletedCheckbox.checked = false;
    selectedPriority = 'medium';
    priorityDots.forEach(d => d.classList.remove('active'));
    const mediumDot = document.querySelector('.priority-dot[data-priority="medium"]');
    if (mediumDot) mediumDot.classList.add('active');
    // reset edit state
    editingIndex = null;
    if (saveQuickBtn) saveQuickBtn.textContent = 'Agregar';
  }

  // === 12. Mostrar error visual (opcional: puedes mejorar con un toast) ===
  function showError(message) {
    // Por ahora, usamos console + focus, pero evitamos alert()
    console.warn('Error de validación:', message);
    if (quickTitleInput && message.includes('título')) quickTitleInput.focus();
    if (quickDateInput && message.includes('fecha')) quickDateInput.focus();
    // Aquí podrías mostrar un mensaje debajo del campo si quieres
  }

  // === 13. Cargar y mostrar tareas ===
  function loadTasks() {
    const allTasks = JSON.parse(localStorage.getItem('taskflow_tasks') || '{}');
    const userTasks = allTasks[currentUserEmail] || [];
    const taskList = document.getElementById('task-list');
    
    if (!taskList) return;
    // Filtrar por categoría seleccionada
    const filtered = userTasks
      .map((task, index) => ({ task, index }))
      .filter(entry => {
        if (!currentFilterCategory) return true;
        return (entry.task.category || 'Personal') === currentFilterCategory;
      });

    // Separar tareas completadas y activas dentro del filtro
    const active = filtered.filter(f => !f.task.completed);
    const completed = filtered.filter(f => f.task.completed);

    // Render tareas activas
    if (active.length === 0) {
      taskList.innerHTML = `<p class="no-tasks">No hay tareas activas en la categoría "${currentFilterCategory}".</p>`;
    } else {
      taskList.innerHTML = '';
      active.forEach(({ task, index }) => {
        const priorityClass = task.priority || 'low';
        const li = document.createElement('li');
        li.className = `task ${priorityClass}-priority`;
        li.innerHTML = `
          <label class="task-checkbox">
            <input type="checkbox" ${task.completed ? 'checked' : ''} data-index="${index}" aria-label="Marcar tarea como completada">
            <span class="checkmark" aria-hidden="true"></span>
          </label>
          <div class="task-info">
            <h3>${task.title}</h3>
            <p><strong>Categoría:</strong> ${task.category || 'Sin categoría'}</p>
            <p><strong>Fecha límite:</strong> <time datetime="${task.dueDate || ''}">${formatDateDisplay(task.dueDate)}</time></p>
          </div>
          <div class="task-actions">
            <button class="edit-task" data-index="${index}" title="Editar">✏️</button>
            <button class="delete-task" data-index="${index}" title="Eliminar">🗑️</button>
          </div>
        `;
        taskList.appendChild(li);
      });
    }

    // Render tareas completadas
    if (!completedSection || !completedTaskList) {
      // si no existe sección, no hacemos nada extra
    } else {
      if (completed.length === 0) {
        completedTaskList.innerHTML = '<p class="no-tasks">No hay tareas completadas en esta categoría.</p>';
      } else {
        completedTaskList.innerHTML = '';
        completed.forEach(({ task, index }) => {
          const li = document.createElement('li');
          li.className = `task completed`;
          li.innerHTML = `
            <label class="task-checkbox">
              <input type="checkbox" checked data-index="${index}" aria-label="Marcar tarea como completada">
              <span class="checkmark" aria-hidden="true"></span>
            </label>
            <div class="task-info">
              <h3>${task.title}</h3>
              <p><strong>Categoría:</strong> ${task.category || 'Sin categoría'}</p>
              <p><strong>Fecha límite:</strong> <time datetime="${task.dueDate || ''}">${formatDateDisplay(task.dueDate)}</time></p>
            </div>
            <div class="task-actions">
              <button class="delete-task" data-index="${index}" title="Eliminar">🗑️</button>
            </div>
          `;
          completedTaskList.appendChild(li);
        });
      }
    }

    // Delegación de eventos para ambos listados
    [taskList, completedTaskList].forEach(listEl => {
      if (!listEl) return;
      listEl.querySelectorAll('input[type="checkbox"]').forEach(checkbox => {
        checkbox.addEventListener('change', (e) => {
          const index = e.target.dataset.index;
          toggleTaskCompleted(index, e.target.checked);
        });
      });
      listEl.querySelectorAll('.delete-task').forEach(btn => {
        btn.addEventListener('click', (e) => {
          const index = e.target.dataset.index;
          deleteTask(index);
        });
      });
      listEl.querySelectorAll('.edit-task').forEach(btn => {
        btn.addEventListener('click', (e) => {
          const index = e.target.dataset.index;
          startEditTask(index);
        });
      });
    });
  }

  // === 14. Formatear fecha para mostrar ===
  function formatDateDisplay(dateStr) {
    if (!dateStr) return 'Sin fecha';
    if (/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
      // Formato ISO (YYYY-MM-DD)
      const [y, m, d] = dateStr.split('-');
      const months = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
      return `${parseInt(d)} de ${months[parseInt(m)-1]} de ${y}`;
    } else if (/^\d{1,2}\/\d{1,2}\/\d{4}$/.test(dateStr)) {
      // Formato dd/mm/yyyy
      const [d, m, y] = dateStr.split('/');
      const months = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
      return `${parseInt(d)} de ${months[parseInt(m)-1]} de ${y}`;
    }
    return dateStr;
  }

  // === 15. Funciones de gestión de tareas ===
  function toggleTaskCompleted(index, completed) {
    const allTasks = JSON.parse(localStorage.getItem('taskflow_tasks') || '{}');
    const userTasks = allTasks[currentUserEmail] || [];
    const i = Number(index);
    if (userTasks[i]) {
      userTasks[i].completed = completed;
      localStorage.setItem('taskflow_tasks', JSON.stringify(allTasks));
      // If we were editing this task, reset the form when it becomes completed
      if (completed && editingIndex === i) {
        resetForm();
        quickForm?.classList.add('hidden');
      }
      loadTasks();
    }
  }

  function deleteTask(index) {
    // Eliminar sin confirmación fea (o con un toast suave si quieres)
    const allTasks = JSON.parse(localStorage.getItem('taskflow_tasks') || '{}');
    const userTasks = allTasks[currentUserEmail] || [];
    const i = Number(index);
    userTasks.splice(i, 1);
    allTasks[currentUserEmail] = userTasks;
    localStorage.setItem('taskflow_tasks', JSON.stringify(allTasks));
    loadTasks();
  }

  // === 15b. Editar tarea ===
  function startEditTask(index) {
    const allTasks = JSON.parse(localStorage.getItem('taskflow_tasks') || '{}');
    const userTasks = allTasks[currentUserEmail] || [];
    const task = userTasks[index];
    if (!task) return;
    if (task.completed) {
      showError('No se puede editar una tarea completada.');
      return;
    }
    // Rellenar formulario
    if (quickTitleInput) quickTitleInput.value = task.title || '';
    if (quickCategorySelect) {
      // si la categoría no existe en el select, añadirla
      if (![...quickCategorySelect.options].some(o => o.value === task.category)) {
        const opt = document.createElement('option');
        opt.value = task.category;
        opt.textContent = task.category;
        quickCategorySelect.appendChild(opt);
      }
      quickCategorySelect.value = task.category || 'Personal';
    }
    if (quickDateInput) quickDateInput.value = task.dueDate || '';
  if (quickCompletedCheckbox) quickCompletedCheckbox.checked = !!task.completed;
    // prioridad
    selectedPriority = task.priority || 'medium';
    priorityDots.forEach(d => d.classList.remove('active'));
    const dot = document.querySelector(`.priority-dot[data-priority="${selectedPriority}"]`);
    if (dot) dot.classList.add('active');

    editingIndex = Number(index);
    // mostrar formulario en modo edición
    if (saveQuickBtn) saveQuickBtn.textContent = 'Actualizar';
    quickForm?.classList.remove('hidden');
    quickTitleInput?.focus();
  }

  // === 16. Iniciar ===
  loadTasks();
});

