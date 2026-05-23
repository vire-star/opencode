document.addEventListener('DOMContentLoaded', () => {
  loadSettings();
  renderCategories();
  renderBudgets();
  initGeneralForm();
  initCategoryForm();
  initBudgetForm();
  initDataActions();
});

function loadSettings() {
  const settings = storage.getSettings();
  const currencySelect = document.getElementById('setting-currency');
  const alertsSelect = document.getElementById('setting-alerts');

  if (currencySelect) currencySelect.value = settings.currency || 'USD';
  if (alertsSelect) alertsSelect.value = settings.budgetAlerts !== false ? 'true' : 'false';
}

function initGeneralForm() {
  const form = document.getElementById('general-form');
  if (!form) return;

  form.addEventListener('submit', (e) => {
    e.preventDefault();

    const currency = document.getElementById('setting-currency').value;
    const budgetAlerts = document.getElementById('setting-alerts').value === 'true';

    storage.updateSettings({ currency, budgetAlerts });
    showToast('Settings saved successfully');
  });
}

function renderCategories() {
  const settings = storage.getSettings();
  const list = document.getElementById('categories-list');

  if (!list) return;

  if (settings.categories.length === 0) {
    list.innerHTML = `
      <div class="empty-state">
        <p class="empty-state-title">No categories</p>
        <p class="empty-state-text">Add your first category to organize todos and expenses</p>
      </div>
    `;
    return;
  }

  list.innerHTML = settings.categories
    .map(
      (cat, index) => `
    <div class="category-item" data-index="${index}">
      <div class="category-info">
        <span class="category-name">${escapeHtml(cat)}</span>
      </div>
      <div class="table-actions">
        <button class="action-btn delete" onclick="deleteCategory(${index})" title="Delete">
          <i data-lucide="trash-2"></i>
        </button>
      </div>
    </div>
  `
    )
    .join('');

  lucide.createIcons();
}

function initCategoryForm() {
  const addBtn = document.getElementById('add-category-btn');
  if (addBtn) {
    addBtn.addEventListener('click', () => {
      document.getElementById('category-form').reset();
      openModal('category-modal');
    });
  }

  const form = document.getElementById('category-form');
  if (form) {
    form.addEventListener('submit', (e) => {
      e.preventDefault();

      const name = document.getElementById('category-name').value.trim();
      if (!name) return;

      const settings = storage.getSettings();
      if (settings.categories.includes(name)) {
        showToast('Category already exists', 'error');
        return;
      }

      settings.categories.push(name);
      storage.updateSettings({ categories: settings.categories });
      showToast('Category added');
      closeModal('category-modal');
      renderCategories();
      updateBudgetCategorySelect();
    });
  }
}

function deleteCategory(index) {
  const settings = storage.getSettings();
  if (settings.categories.length <= 1) {
    showToast('Cannot delete the last category', 'error');
    return;
  }

  if (confirm(`Delete "${settings.categories[index]}" category?`)) {
    settings.categories.splice(index, 1);
    storage.updateSettings({ categories: settings.categories });
    showToast('Category deleted', 'warning');
    renderCategories();
    updateBudgetCategorySelect();
  }
}

function renderBudgets() {
  const budgets = storage.getBudgets();
  const list = document.getElementById('budgets-list');
  const settings = storage.getSettings();

  if (!list) return;

  if (budgets.length === 0) {
    list.innerHTML = `
      <div class="empty-state">
        <p class="empty-state-title">No budgets set</p>
        <p class="empty-state-text">Set monthly budgets to track your spending limits</p>
      </div>
    `;
    return;
  }

  const now = new Date();
  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

  list.innerHTML = budgets
    .map((budget) => {
      const remaining = storage.getRemaining(budget.category);
      const isCurrentMonth = budget.month === now.getMonth() && budget.year === now.getFullYear();
      const monthLabel = isCurrentMonth ? 'Current' : `${monthNames[budget.month]} ${budget.year}`;

      let statusHtml = '';
      if (remaining) {
        const percent = Math.round((remaining.spent / remaining.limit) * 100);
        const isOver = remaining.isOverBudget;
        statusHtml = `
          <div class="budget-status ${isOver ? 'over' : 'under'}">
            ${percent}% used · ${formatCurrency(remaining.remaining, settings.currency)} ${isOver ? 'over' : 'remaining'}
          </div>
        `;
      }

      return `
        <div class="budget-item">
          <div class="budget-info">
            <div>
              <div class="budget-category">${escapeHtml(budget.category)} · ${monthLabel}</div>
              <div class="budget-limit">Limit: ${formatCurrency(budget.limit, settings.currency)}</div>
              ${statusHtml}
            </div>
          </div>
          <div class="table-actions">
            <button class="action-btn delete" onclick="deleteBudget('${budget.id}')" title="Delete">
              <i data-lucide="trash-2"></i>
            </button>
          </div>
        </div>
      `;
    })
    .join('');

  lucide.createIcons();
}

function updateBudgetCategorySelect() {
  const settings = storage.getSettings();
  const select = document.getElementById('budget-category');
  if (select) {
    select.innerHTML = settings.categories
      .map((cat) => `<option value="${escapeHtml(cat)}">${escapeHtml(cat)}</option>`)
      .join('');
  }
}

function initBudgetForm() {
  const addBtn = document.getElementById('add-budget-btn');
  if (addBtn) {
    addBtn.addEventListener('click', () => {
      updateBudgetCategorySelect();
      document.getElementById('budget-form').reset();
      openModal('budget-modal');
    });
  }

  const form = document.getElementById('budget-form');
  if (form) {
    form.addEventListener('submit', (e) => {
      e.preventDefault();

      const category = document.getElementById('budget-category').value;
      const limit = document.getElementById('budget-limit').value;

      if (!limit || parseFloat(limit) <= 0) {
        showToast('Please enter a valid limit', 'error');
        return;
      }

      const now = new Date();
      storage.setBudget(category, parseFloat(limit), now.getMonth(), now.getFullYear());
      showToast('Budget set successfully');
      closeModal('budget-modal');
      renderBudgets();
    });
  }
}

function deleteBudget(id) {
  if (confirm('Delete this budget?')) {
    const budgets = storage.getBudgets();
    const filtered = budgets.filter((b) => b.id !== id);
    storage.set(storage.keys.budgets, filtered);
    showToast('Budget deleted', 'warning');
    renderBudgets();
  }
}

function initDataActions() {
  const exportBtn = document.getElementById('export-btn');
  const importBtn = document.getElementById('import-btn');
  const importFile = document.getElementById('import-file');
  const clearBtn = document.getElementById('clear-btn');

  if (exportBtn) {
    exportBtn.addEventListener('click', () => {
      const data = storage.exportData();
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `tracker-backup-${new Date().toISOString().split('T')[0]}.json`;
      a.click();
      URL.revokeObjectURL(url);
      showToast('Data exported successfully');
    });
  }

  if (importBtn && importFile) {
    importBtn.addEventListener('click', () => importFile.click());
    importFile.addEventListener('change', (e) => {
      const file = e.target.files[0];
      if (!file) return;

      const reader = new FileReader();
      reader.onload = (event) => {
        try {
          const data = JSON.parse(event.target.result);
          storage.importData(data);
          showToast('Data imported successfully');
          setTimeout(() => window.location.reload(), 1000);
        } catch (error) {
          showToast('Invalid file format', 'error');
        }
      };
      reader.readAsText(file);
      e.target.value = '';
    });
  }

  if (clearBtn) {
    clearBtn.addEventListener('click', () => {
      if (confirm('Are you sure? This will delete ALL your data.')) {
        if (confirm('This action cannot be undone. Continue?')) {
          storage.clearAll();
          showToast('All data cleared', 'warning');
          setTimeout(() => window.location.reload(), 1000);
        }
      }
    });
  }
}
