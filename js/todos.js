document.addEventListener('DOMContentLoaded', () => {
  renderTodos();
  populateCategories();
  initFilters();
  initTodoForm();
  initBulkActions();
});

let selectedTodos = new Set();

function renderTodos() {
  const search = document.getElementById('search-input')?.value || '';
  const category = document.getElementById('filter-category')?.value || '';
  const priority = document.getElementById('filter-priority')?.value || '';
  const status = document.getElementById('filter-status')?.value || '';

  const todos = storage.filterTodos({ search, category, priority, status });
  const tbody = document.getElementById('todos-tbody');
  const empty = document.getElementById('todos-empty');
  const table = document.getElementById('todos-table');
  const stats = document.getElementById('todos-stats');

  if (todos.length === 0) {
    table.style.display = 'none';
    empty.style.display = 'block';
    stats.innerHTML = '';
    return;
  }

  table.style.display = 'table';
  empty.style.display = 'none';

  const allTodos = storage.getTodos();
  const pending = allTodos.filter((t) => t.status === 'PENDING').length;
  const completed = allTodos.filter((t) => t.status === 'COMPLETED').length;
  const high = allTodos.filter((t) => t.priority === 'HIGH' && t.status !== 'COMPLETED').length;

  stats.innerHTML = `
    <div class="todos-stat"><strong>${allTodos.length}</strong> total</div>
    <div class="todos-stat"><strong>${pending}</strong> pending</div>
    <div class="todos-stat"><strong>${completed}</strong> completed</div>
    ${high > 0 ? `<div class="todos-stat"><strong style="color: var(--color-accent-red)">${high}</strong> high priority</div>` : ''}
  `;

  tbody.innerHTML = todos
    .map(
      (todo) => `
    <tr class="${todo.status === 'COMPLETED' ? 'completed' : ''}" data-id="${todo.id}">
      <td>
        <input type="checkbox" class="todo-checkbox" data-id="${todo.id}" ${selectedTodos.has(todo.id) ? 'checked' : ''}>
      </td>
      <td>
        <div style="font-weight: 500; color: var(--color-ink)">${escapeHtml(todo.title)}</div>
        ${todo.description ? `<div style="font-size: var(--text-caption); color: var(--color-mute); margin-top: 2px">${escapeHtml(todo.description).substring(0, 50)}${todo.description.length > 50 ? '...' : ''}</div>` : ''}
      </td>
      <td><span class="badge">${escapeHtml(todo.category)}</span></td>
      <td><span class="badge ${getPriorityClass(todo.priority)}">${todo.priority}</span></td>
      <td><span class="badge ${getStatusClass(todo.status)}">${todo.status.replace('_', ' ')}</span></td>
      <td>${todo.dueDate ? formatDate(todo.dueDate) : '—'}</td>
      <td>
        <div class="table-actions">
          <button class="action-btn edit" onclick="editTodo('${todo.id}')" title="Edit">
            <i data-lucide="pencil"></i>
          </button>
          <button class="action-btn delete" onclick="deleteTodo('${todo.id}')" title="Delete">
            <i data-lucide="trash-2"></i>
          </button>
        </div>
      </td>
    </tr>
  `
    )
    .join('');

  lucide.createIcons();
  attachCheckboxListeners();
}

function populateCategories() {
  const settings = storage.getSettings();
  const select = document.getElementById('todo-category');
  const filterSelect = document.getElementById('filter-category');

  if (select) {
    select.innerHTML = settings.categories
      .map((cat) => `<option value="${escapeHtml(cat)}">${escapeHtml(cat)}</option>`)
      .join('');
  }

  if (filterSelect) {
    filterSelect.innerHTML =
      '<option value="">All Categories</option>' +
      settings.categories
        .map((cat) => `<option value="${escapeHtml(cat)}">${escapeHtml(cat)}</option>`)
        .join('');
  }
}

function initFilters() {
  const searchInput = document.getElementById('search-input');
  const filterCategory = document.getElementById('filter-category');
  const filterPriority = document.getElementById('filter-priority');
  const filterStatus = document.getElementById('filter-status');

  if (searchInput) {
    searchInput.addEventListener('input', debounce(renderTodos, 300));
  }
  if (filterCategory) filterCategory.addEventListener('change', renderTodos);
  if (filterPriority) filterPriority.addEventListener('change', renderTodos);
  if (filterStatus) filterStatus.addEventListener('change', renderTodos);
}

function initTodoForm() {
  const addBtn = document.getElementById('add-todo-btn');
  if (addBtn) {
    addBtn.addEventListener('click', () => {
      document.getElementById('modal-title').textContent = 'Add Todo';
      document.getElementById('todo-form').reset();
      document.getElementById('todo-id').value = '';
      document.getElementById('title-error').textContent = '';
      openModal('todo-modal');
    });
  }

  const form = document.getElementById('todo-form');
  if (form) {
    form.addEventListener('submit', (e) => {
      e.preventDefault();

      const id = document.getElementById('todo-id').value;
      const title = document.getElementById('todo-title').value.trim();
      const description = document.getElementById('todo-description').value.trim();
      const category = document.getElementById('todo-category').value;
      const priority = document.getElementById('todo-priority').value;
      const status = document.getElementById('todo-status').value;
      const dueDate = document.getElementById('todo-due-date').value;

      const errors = validateForm(
        { title },
        {
          title: { required: true, min: 1, max: 200, message: 'Title is required (max 200 chars)' },
        }
      );

      if (Object.keys(errors).length > 0) {
        document.getElementById('title-error').textContent = errors.title;
        return;
      }

      const data = { title, description, category, priority, status, dueDate: dueDate || null };

      if (id) {
        storage.updateTodo(id, data);
        showToast('Todo updated successfully');
      } else {
        storage.addTodo(data);
        showToast('Todo added successfully');
      }

      closeModal('todo-modal');
      renderTodos();
    });
  }
}

function editTodo(id) {
  const todo = storage.getTodos().find((t) => t.id === id);
  if (!todo) return;

  document.getElementById('modal-title').textContent = 'Edit Todo';
  document.getElementById('todo-id').value = todo.id;
  document.getElementById('todo-title').value = todo.title;
  document.getElementById('todo-description').value = todo.description || '';
  document.getElementById('todo-category').value = todo.category;
  document.getElementById('todo-priority').value = todo.priority;
  document.getElementById('todo-status').value = todo.status;
  document.getElementById('todo-due-date').value = todo.dueDate || '';
  document.getElementById('title-error').textContent = '';

  openModal('todo-modal');
}

function deleteTodo(id) {
  if (confirm('Are you sure you want to delete this todo?')) {
    storage.deleteTodo(id);
    selectedTodos.delete(id);
    showToast('Todo deleted', 'warning');
    renderTodos();
    updateBulkActions();
  }
}

function initBulkActions() {
  const selectAll = document.getElementById('select-all');
  if (selectAll) {
    selectAll.addEventListener('change', (e) => {
      const checkboxes = document.querySelectorAll('.todo-checkbox');
      checkboxes.forEach((cb) => {
        cb.checked = e.target.checked;
        const id = cb.dataset.id;
        if (e.target.checked) {
          selectedTodos.add(id);
        } else {
          selectedTodos.delete(id);
        }
      });
      updateBulkActions();
    });
  }

  const bulkComplete = document.getElementById('bulk-complete');
  if (bulkComplete) {
    bulkComplete.addEventListener('click', () => {
      selectedTodos.forEach((id) => {
        storage.updateTodo(id, { status: 'COMPLETED' });
      });
      showToast(`${selectedTodos.size} todos marked as complete`);
      selectedTodos.clear();
      renderTodos();
      updateBulkActions();
    });
  }

  const bulkDelete = document.getElementById('bulk-delete');
  if (bulkDelete) {
    bulkDelete.addEventListener('click', () => {
      if (confirm(`Delete ${selectedTodos.size} selected todos?`)) {
        selectedTodos.forEach((id) => storage.deleteTodo(id));
        showToast(`${selectedTodos.size} todos deleted`, 'warning');
        selectedTodos.clear();
        renderTodos();
        updateBulkActions();
      }
    });
  }
}

function attachCheckboxListeners() {
  document.querySelectorAll('.todo-checkbox').forEach((cb) => {
    cb.addEventListener('change', (e) => {
      const id = e.target.dataset.id;
      if (e.target.checked) {
        selectedTodos.add(id);
      } else {
        selectedTodos.delete(id);
      }
      updateBulkActions();
    });
  });
}

function updateBulkActions() {
  const bulkActions = document.getElementById('bulk-actions');
  const selectedCount = document.getElementById('selected-count');
  const selectAll = document.getElementById('select-all');

  if (selectedTodos.size > 0) {
    bulkActions.style.display = 'flex';
    selectedCount.textContent = `${selectedTodos.size} selected`;
  } else {
    bulkActions.style.display = 'none';
  }

  if (selectAll) {
    const checkboxes = document.querySelectorAll('.todo-checkbox');
    selectAll.checked = checkboxes.length > 0 && selectedTodos.size === checkboxes.length;
  }
}
