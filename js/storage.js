class StorageManager {
  constructor() {
    this.keys = {
      todos: 'todos',
      expenses: 'expenses',
      budgets: 'budgets',
      settings: 'settings',
    };
    this.initDefaults();
  }

  initDefaults() {
    if (!this.get(this.keys.settings)) {
      this.set(this.keys.settings, {
        currency: 'USD',
        categories: ['Food', 'Transport', 'Entertainment', 'Health', 'Work', 'Personal', 'Shopping', 'Bills'],
        budgetAlerts: true,
      });
    }
    if (!this.get(this.keys.todos)) {
      this.set(this.keys.todos, []);
    }
    if (!this.get(this.keys.expenses)) {
      this.set(this.keys.expenses, []);
    }
    if (!this.get(this.keys.budgets)) {
      this.set(this.keys.budgets, []);
    }
  }

  get(key) {
    try {
      const data = localStorage.getItem(key);
      return data ? JSON.parse(data) : null;
    } catch (error) {
      console.error(`Error reading ${key} from localStorage:`, error);
      return null;
    }
  }

  set(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (error) {
      console.error(`Error writing ${key} to localStorage:`, error);
      return false;
    }
  }

  generateId() {
    return Date.now().toString(36) + Math.random().toString(36).substr(2);
  }

  /* Todos */
  getTodos() {
    return this.get(this.keys.todos) || [];
  }

  addTodo(data) {
    const todos = this.getTodos();
    const todo = {
      id: this.generateId(),
      title: data.title,
      description: data.description || '',
      priority: data.priority || 'MEDIUM',
      category: data.category || 'Personal',
      status: 'PENDING',
      dueDate: data.dueDate || null,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    todos.unshift(todo);
    this.set(this.keys.todos, todos);
    return todo;
  }

  updateTodo(id, data) {
    const todos = this.getTodos();
    const index = todos.findIndex((t) => t.id === id);
    if (index === -1) return null;
    todos[index] = {
      ...todos[index],
      ...data,
      updatedAt: new Date().toISOString(),
    };
    this.set(this.keys.todos, todos);
    return todos[index];
  }

  deleteTodo(id) {
    const todos = this.getTodos();
    const filtered = todos.filter((t) => t.id !== id);
    this.set(this.keys.todos, filtered);
  }

  toggleTodoStatus(id) {
    const todos = this.getTodos();
    const todo = todos.find((t) => t.id === id);
    if (!todo) return null;
    todo.status = todo.status === 'COMPLETED' ? 'PENDING' : 'COMPLETED';
    todo.updatedAt = new Date().toISOString();
    this.set(this.keys.todos, todos);
    return todo;
  }

  filterTodos({ search = '', category = '', priority = '', status = '' } = {}) {
    let todos = this.getTodos();
    if (search) {
      const q = search.toLowerCase();
      todos = todos.filter(
        (t) => t.title.toLowerCase().includes(q) || t.description.toLowerCase().includes(q)
      );
    }
    if (category) todos = todos.filter((t) => t.category === category);
    if (priority) todos = todos.filter((t) => t.priority === priority);
    if (status) todos = todos.filter((t) => t.status === status);
    return todos;
  }

  getTodoStats() {
    const todos = this.getTodos();
    const total = todos.length;
    const pending = todos.filter((t) => t.status === 'PENDING').length;
    const completed = todos.filter((t) => t.status === 'COMPLETED').length;
    const completionRate = total > 0 ? Math.round((completed / total) * 100) : 0;
    return { total, pending, completed, completionRate };
  }

  /* Expenses */
  getExpenses() {
    return this.get(this.keys.expenses) || [];
  }

  addExpense(data) {
    const expenses = this.getExpenses();
    const expense = {
      id: this.generateId(),
      amount: parseFloat(data.amount),
      category: data.category || 'Other',
      description: data.description || '',
      date: data.date || new Date().toISOString(),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    expenses.unshift(expense);
    this.set(this.keys.expenses, expenses);
    return expense;
  }

  updateExpense(id, data) {
    const expenses = this.getExpenses();
    const index = expenses.findIndex((e) => e.id === id);
    if (index === -1) return null;
    expenses[index] = {
      ...expenses[index],
      ...data,
      amount: data.amount ? parseFloat(data.amount) : expenses[index].amount,
      updatedAt: new Date().toISOString(),
    };
    this.set(this.keys.expenses, expenses);
    return expenses[index];
  }

  deleteExpense(id) {
    const expenses = this.getExpenses();
    const filtered = expenses.filter((e) => e.id !== id);
    this.set(this.keys.expenses, filtered);
  }

  filterExpenses({ dateRange = '', category = '', amountRange = '' } = {}) {
    let expenses = this.getExpenses();
    if (category) expenses = expenses.filter((e) => e.category === category);
    if (dateRange) {
      const [start, end] = dateRange.split(',');
      if (start && end) {
        expenses = expenses.filter((e) => {
          const d = new Date(e.date);
          return d >= new Date(start) && d <= new Date(end);
        });
      }
    }
    if (amountRange) {
      const [min, max] = amountRange.split(',').map(Number);
      if (!isNaN(min)) expenses = expenses.filter((e) => e.amount >= min);
      if (!isNaN(max)) expenses = expenses.filter((e) => e.amount <= max);
    }
    return expenses;
  }

  getExpenseStats() {
    const expenses = this.getExpenses();
    const now = new Date();
    const currentMonth = now.getMonth();
    const currentYear = now.getFullYear();

    const monthlyExpenses = expenses.filter((e) => {
      const d = new Date(e.date);
      return d.getMonth() === currentMonth && d.getFullYear() === currentYear;
    });

    const total = monthlyExpenses.reduce((sum, e) => sum + e.amount, 0);
    const byCategory = {};
    monthlyExpenses.forEach((e) => {
      byCategory[e.category] = (byCategory[e.category] || 0) + e.amount;
    });

    const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
    const dailyAverage = daysInMonth > 0 ? total / daysInMonth : 0;

    return { total, byCategory, dailyAverage, count: monthlyExpenses.length };
  }

  getMonthlyChartData() {
    const expenses = this.getExpenses();
    const now = new Date();
    const months = [];

    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const month = d.getMonth();
      const year = d.getFullYear();
      const monthExpenses = expenses.filter((e) => {
        const ed = new Date(e.date);
        return ed.getMonth() === month && ed.getFullYear() === year;
      });
      const total = monthExpenses.reduce((sum, e) => sum + e.amount, 0);
      months.push({
        label: d.toLocaleString('default', { month: 'short' }),
        total,
      });
    }

    return months;
  }

  /* Budgets */
  getBudgets() {
    return this.get(this.keys.budgets) || [];
  }

  setBudget(category, limit, month, year) {
    const budgets = this.getBudgets();
    const index = budgets.findIndex(
      (b) => b.category === category && b.month === month && b.year === year
    );
    const budget = {
      id: index >= 0 ? budgets[index].id : this.generateId(),
      category,
      limit: parseFloat(limit),
      month: parseInt(month),
      year: parseInt(year),
    };

    if (index >= 0) {
      budgets[index] = budget;
    } else {
      budgets.push(budget);
    }

    this.set(this.keys.budgets, budgets);
    return budget;
  }

  getRemaining(category) {
    const now = new Date();
    const budgets = this.getBudgets();
    const budget = budgets.find(
      (b) =>
        b.category === category &&
        b.month === now.getMonth() &&
        b.year === now.getFullYear()
    );

    if (!budget) return null;

    const expenses = this.getExpenses();
    const spent = expenses
      .filter((e) => {
        const d = new Date(e.date);
        return (
          e.category === category &&
          d.getMonth() === now.getMonth() &&
          d.getFullYear() === now.getFullYear()
        );
      })
      .reduce((sum, e) => sum + e.amount, 0);

    return {
      limit: budget.limit,
      spent,
      remaining: budget.limit - spent,
      isOverBudget: spent > budget.limit,
    };
  }

  /* Settings */
  getSettings() {
    return this.get(this.keys.settings) || {};
  }

  updateSettings(data) {
    const settings = this.getSettings();
    const updated = { ...settings, ...data };
    this.set(this.keys.settings, updated);
    return updated;
  }

  /* Recent Activity */
  getRecentActivity(limit = 10) {
    const todos = this.getTodos();
    const expenses = this.getExpenses();

    const activities = [
      ...todos.map((t) => ({
        type: t.status === 'COMPLETED' ? 'complete' : 'todo',
        text:
          t.status === 'COMPLETED'
            ? `Completed: "${t.title}"`
            : `Added todo: "${t.title}"`,
        time: t.updatedAt,
      })),
      ...expenses.map((e) => ({
        type: 'expense',
        text: `Expense: $${e.amount.toFixed(2)} - ${e.category}`,
        time: e.createdAt,
      })),
    ];

    activities.sort((a, b) => new Date(b.time) - new Date(a.time));
    return activities.slice(0, limit);
  }

  /* Export */
  exportData() {
    return {
      todos: this.getTodos(),
      expenses: this.getExpenses(),
      budgets: this.getBudgets(),
      settings: this.getSettings(),
      exportedAt: new Date().toISOString(),
    };
  }

  importData(data) {
    if (data.todos) this.set(this.keys.todos, data.todos);
    if (data.expenses) this.set(this.keys.expenses, data.expenses);
    if (data.budgets) this.set(this.keys.budgets, data.budgets);
    if (data.settings) this.set(this.keys.settings, data.settings);
  }

  clearAll() {
    Object.values(this.keys).forEach((key) => localStorage.removeItem(key));
    this.initDefaults();
  }
}

const storage = new StorageManager();
