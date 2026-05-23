document.addEventListener('DOMContentLoaded', () => {
  renderExpenses();
  populateCategories();
  initFilters();
  initExpenseForm();
  updateSummary();
});

const chartColors = [
  '#3b9eff',
  '#ff801f',
  '#11ff99',
  '#ff2047',
  '#ffc53d',
  '#a1a4a5',
  '#888e90',
  '#464a4d',
];

function renderExpenses() {
  const category = document.getElementById('filter-category')?.value || '';
  const dateStart = document.getElementById('filter-date-start')?.value || '';
  const dateEnd = document.getElementById('filter-date-end')?.value || '';
  const amountMin = document.getElementById('filter-amount-min')?.value || '';
  const amountMax = document.getElementById('filter-amount-max')?.value || '';

  const dateRange = dateStart && dateEnd ? `${dateStart},${dateEnd}` : '';
  const amountRange = amountMin && amountMax ? `${amountMin},${amountMax}` : amountMin ? `${amountMin},` : amountMax ? `,${amountMax}` : '';

  const expenses = storage.filterExpenses({ category, dateRange, amountRange });
  const tbody = document.getElementById('expenses-tbody');
  const empty = document.getElementById('expenses-empty');
  const table = document.getElementById('expenses-table');

  if (expenses.length === 0) {
    table.style.display = 'none';
    empty.style.display = 'block';
    return;
  }

  table.style.display = 'table';
  empty.style.display = 'none';

  const settings = storage.getSettings();
  const maxAmount = Math.max(...expenses.map((e) => e.amount));

  tbody.innerHTML = expenses
    .map(
      (expense) => `
    <tr data-id="${expense.id}">
      <td>${formatDate(expense.date)}</td>
      <td>
        <div style="font-weight: 500; color: var(--color-ink)">${escapeHtml(expense.description || '—')}</div>
      </td>
      <td><span class="badge">${escapeHtml(expense.category)}</span></td>
      <td class="amount-cell ${expense.amount > maxAmount * 0.8 ? 'high' : ''}">
        ${formatCurrency(expense.amount, settings.currency)}
      </td>
      <td>
        <div class="table-actions">
          <button class="action-btn edit" onclick="editExpense('${expense.id}')" title="Edit">
            <i data-lucide="pencil"></i>
          </button>
          <button class="action-btn delete" onclick="deleteExpense('${expense.id}')" title="Delete">
            <i data-lucide="trash-2"></i>
          </button>
        </div>
      </td>
    </tr>
  `
    )
    .join('');

  lucide.createIcons();
}

function updateSummary() {
  const stats = storage.getExpenseStats();
  const settings = storage.getSettings();

  document.getElementById('summary-total').textContent = formatCurrency(
    stats.total,
    settings.currency
  );
  document.getElementById('summary-daily').textContent = formatCurrency(
    stats.dailyAverage,
    settings.currency
  );
  document.getElementById('summary-count').textContent = stats.count;
}

function populateCategories() {
  const settings = storage.getSettings();
  const select = document.getElementById('expense-category');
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
  const filterCategory = document.getElementById('filter-category');
  const filterDateStart = document.getElementById('filter-date-start');
  const filterDateEnd = document.getElementById('filter-date-end');
  const filterAmountMin = document.getElementById('filter-amount-min');
  const filterAmountMax = document.getElementById('filter-amount-max');

  if (filterCategory) filterCategory.addEventListener('change', renderExpenses);
  if (filterDateStart) filterDateStart.addEventListener('change', renderExpenses);
  if (filterDateEnd) filterDateEnd.addEventListener('change', renderExpenses);
  if (filterAmountMin) filterAmountMin.addEventListener('input', debounce(renderExpenses, 300));
  if (filterAmountMax) filterAmountMax.addEventListener('input', debounce(renderExpenses, 300));
}

function initExpenseForm() {
  const addBtn = document.getElementById('add-expense-btn');
  if (addBtn) {
    addBtn.addEventListener('click', () => {
      document.getElementById('modal-title').textContent = 'Add Expense';
      document.getElementById('expense-form').reset();
      document.getElementById('expense-id').value = '';
      document.getElementById('expense-date').value = new Date().toISOString().split('T')[0];
      document.getElementById('amount-error').textContent = '';
      openModal('expense-modal');
    });
  }

  const form = document.getElementById('expense-form');
  if (form) {
    form.addEventListener('submit', (e) => {
      e.preventDefault();

      const id = document.getElementById('expense-id').value;
      const amount = document.getElementById('expense-amount').value;
      const category = document.getElementById('expense-category').value;
      const description = document.getElementById('expense-description').value.trim();
      const date = document.getElementById('expense-date').value;

      const errors = validateForm(
        { amount },
        {
          amount: {
            required: true,
            type: 'number',
            min: 0.01,
            message: 'Valid amount is required (min 0.01)',
          },
        }
      );

      if (Object.keys(errors).length > 0) {
        document.getElementById('amount-error').textContent = errors.amount;
        return;
      }

      const data = {
        amount: parseFloat(amount),
        category,
        description,
        date: date || new Date().toISOString(),
      };

      if (id) {
        storage.updateExpense(id, data);
        showToast('Expense updated successfully');
      } else {
        storage.addExpense(data);
        showToast('Expense added successfully');
      }

      closeModal('expense-modal');
      renderExpenses();
      updateSummary();
    });
  }
}

function editExpense(id) {
  const expense = storage.getExpenses().find((e) => e.id === id);
  if (!expense) return;

  document.getElementById('modal-title').textContent = 'Edit Expense';
  document.getElementById('expense-id').value = expense.id;
  document.getElementById('expense-amount').value = expense.amount;
  document.getElementById('expense-category').value = expense.category;
  document.getElementById('expense-description').value = expense.description || '';
  document.getElementById('expense-date').value = expense.date.split('T')[0];
  document.getElementById('amount-error').textContent = '';

  openModal('expense-modal');
}

function deleteExpense(id) {
  if (confirm('Are you sure you want to delete this expense?')) {
    storage.deleteExpense(id);
    showToast('Expense deleted', 'warning');
    renderExpenses();
    updateSummary();
  }
}
