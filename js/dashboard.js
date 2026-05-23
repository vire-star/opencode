document.addEventListener('DOMContentLoaded', () => {
  updateDashboard();
  populateCategories();
  initCharts();
  initQuickAddForm();
});

function updateDashboard() {
  const expenseStats = storage.getExpenseStats();
  const todoStats = storage.getTodoStats();
  const settings = storage.getSettings();

  document.getElementById('stat-total-expenses').textContent = formatCurrency(
    expenseStats.total,
    settings.currency
  );
  document.getElementById('stat-expense-count').textContent = `${expenseStats.count} this month`;

  document.getElementById('stat-pending-todos').textContent = todoStats.pending;
  document.getElementById('stat-todo-total').textContent = `${todoStats.total} total`;

  const budgetInfo = getOverallBudget();
  if (budgetInfo) {
    document.getElementById('stat-budget').textContent = formatCurrency(
      budgetInfo.remaining,
      settings.currency
    );
    const statusEl = document.getElementById('stat-budget-status');
    if (budgetInfo.isOverBudget) {
      statusEl.textContent = 'Over budget!';
      statusEl.className = 'stat-card-change negative';
    } else {
      statusEl.textContent = `${Math.round((budgetInfo.spent / budgetInfo.limit) * 100)}% used`;
      statusEl.className = 'stat-card-change positive';
    }
  } else {
    document.getElementById('stat-budget').textContent = '$0';
    document.getElementById('stat-budget-status').textContent = 'No budget set';
  }

  document.getElementById('stat-completion').textContent = `${todoStats.completionRate}%`;
  document.getElementById('stat-completed-count').textContent = `${todoStats.completed} completed`;

  updateActivityFeed();
  updateCharts();
}

function getOverallBudget() {
  const budgets = storage.getBudgets();
  const now = new Date();
  const monthlyBudgets = budgets.filter(
    (b) => b.month === now.getMonth() && b.year === now.getFullYear()
  );

  if (monthlyBudgets.length === 0) return null;

  const totalLimit = monthlyBudgets.reduce((sum, b) => sum + b.limit, 0);
  const expenses = storage.getExpenses();
  const totalSpent = expenses
    .filter((e) => {
      const d = new Date(e.date);
      return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
    })
    .reduce((sum, e) => sum + e.amount, 0);

  return {
    limit: totalLimit,
    spent: totalSpent,
    remaining: totalLimit - totalSpent,
    isOverBudget: totalSpent > totalLimit,
  };
}

function updateActivityFeed() {
  const feed = document.getElementById('activity-feed');
  const activities = storage.getRecentActivity(10);

  if (activities.length === 0) {
    feed.innerHTML = `
      <div class="empty-state">
        <i data-lucide="inbox"></i>
        <p class="empty-state-title">No activity yet</p>
        <p class="empty-state-text">Start adding todos or expenses to see activity here</p>
      </div>
    `;
    lucide.createIcons();
    return;
  }

  feed.innerHTML = activities
    .map(
      (a) => `
    <div class="activity-item">
      <div class="activity-dot activity-dot-${a.type}"></div>
      <div class="activity-content">
        <p class="activity-text">${escapeHtml(a.text)}</p>
        <p class="activity-time">${formatTimeAgo(a.time)}</p>
      </div>
    </div>
  `
    )
    .join('');
}

let spendingChartInstance = null;
let categoryChartInstance = null;

function initCharts() {
  const spendingCtx = document.getElementById('spending-chart').getContext('2d');
  const categoryCtx = document.getElementById('category-chart').getContext('2d');

  Chart.defaults.color = 'rgba(252, 253, 255, 0.7)';
  Chart.defaults.borderColor = 'rgba(255, 255, 255, 0.06)';
  Chart.defaults.font.family = "'Inter', sans-serif";

  spendingChartInstance = new Chart(spendingCtx, {
    type: 'line',
    data: {
      labels: [],
      datasets: [
        {
          label: 'Spending',
          data: [],
          borderColor: '#3b9eff',
          backgroundColor: 'rgba(0, 117, 255, 0.1)',
          borderWidth: 2,
          fill: true,
          tension: 0.4,
          pointRadius: 4,
          pointBackgroundColor: '#3b9eff',
          pointBorderColor: '#000000',
          pointBorderWidth: 2,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          display: false,
        },
      },
      scales: {
        y: {
          beginAtZero: true,
          grid: {
            color: 'rgba(255, 255, 255, 0.04)',
          },
          ticks: {
            callback: function (value) {
              return '$' + value;
            },
          },
        },
        x: {
          grid: {
            display: false,
          },
        },
      },
    },
  });

  categoryChartInstance = new Chart(categoryCtx, {
    type: 'doughnut',
    data: {
      labels: [],
      datasets: [
        {
          data: [],
          backgroundColor: [
            '#3b9eff',
            '#ff801f',
            '#11ff99',
            '#ff2047',
            '#ffc53d',
            '#a1a4a5',
            '#888e90',
            '#464a4d',
          ],
          borderWidth: 0,
          hoverOffset: 8,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      cutout: '70%',
      plugins: {
        legend: {
          position: 'bottom',
          labels: {
            padding: 16,
            usePointStyle: true,
            pointStyle: 'circle',
            font: {
              size: 12,
            },
          },
        },
      },
    },
  });
}

function updateCharts() {
  const monthlyData = storage.getMonthlyChartData();
  const expenseStats = storage.getExpenseStats();

  if (spendingChartInstance) {
    spendingChartInstance.data.labels = monthlyData.map((d) => d.label);
    spendingChartInstance.data.datasets[0].data = monthlyData.map((d) => d.total);
    spendingChartInstance.update();
  }

  if (categoryChartInstance) {
    const categories = Object.keys(expenseStats.byCategory);
    const values = Object.values(expenseStats.byCategory);

    if (categories.length > 0) {
      categoryChartInstance.data.labels = categories;
      categoryChartInstance.data.datasets[0].data = values;
      categoryChartInstance.update();
    }
  }
}

function populateCategories() {
  const settings = storage.getSettings();
  const select = document.getElementById('quick-category');
  if (!select) return;

  select.innerHTML = settings.categories
    .map((cat) => `<option value="${escapeHtml(cat)}">${escapeHtml(cat)}</option>`)
    .join('');
}

function initQuickAddForm() {
  const form = document.getElementById('quick-add-form');
  if (!form) return;

  form.addEventListener('submit', (e) => {
    e.preventDefault();

    const type = document.getElementById('quick-type').value;
    const title = document.getElementById('quick-title').value.trim();
    const category = document.getElementById('quick-category').value;
    const priority = document.getElementById('quick-priority').value;
    const settings = storage.getSettings();

    if (type === 'todo') {
      if (!title) {
        showToast('Please enter a todo title', 'error');
        return;
      }
      storage.addTodo({
        title,
        category,
        priority,
      });
      showToast('Todo added successfully');
    } else {
      const amount = parseFloat(title);
      if (isNaN(amount) || amount <= 0) {
        showToast('Please enter a valid amount', 'error');
        return;
      }
      storage.addExpense({
        amount,
        category,
        date: new Date().toISOString(),
      });
      showToast('Expense added successfully');
    }

    form.reset();
    updateDashboard();
  });

  const typeSelect = document.getElementById('quick-type');
  if (typeSelect) {
    typeSelect.addEventListener('change', () => {
      const titleInput = document.getElementById('quick-title');
      if (typeSelect.value === 'expense') {
        titleInput.placeholder = 'Enter amount (e.g., 45.00)';
        titleInput.type = 'number';
        titleInput.step = '0.01';
        titleInput.min = '0';
      } else {
        titleInput.placeholder = 'Todo title';
        titleInput.type = 'text';
        delete titleInput.step;
        delete titleInput.min;
      }
    });
  }
}
