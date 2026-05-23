# Plan: Todo + Expense Tracker with Dashboard

## Overview

Production-level web application combining a Todo manager, Expense tracker, and Analytics dashboard.
Design follows the Resend-inspired dark editorial system defined in `DESIGN.md`: pure black canvas, translucent borders, atmospheric glows, serif-led typography, and white CTA buttons as the signature accent.

---

## Tech Stack

| Layer | Choice |
|-------|--------|
| **Markup** | HTML5 (semantic) |
| **Styling** | Vanilla CSS + CSS Variables (DESIGN.md tokens) |
| **Scripting** | Vanilla JavaScript (ES6+) |
| **Database** | Browser LocalStorage |
| **Icons** | Lucide Icons (CDN) |
| **Charts** | Chart.js (CDN) |

---

## Pages & Routes

### Layout Structure
- **Sidebar Navigation** (left, collapsible at < 1024px) — dark surface with hairline borders
- **Top Bar** — search, notifications, user avatar
- **Main Content Area** — responsive grid with `{spacing.section}` (96px) vertical rhythm

### 1. Dashboard (`/`)
- **Hero Stats Row** (4 cards):
  - Total Expenses (this month)
  - Pending Todos
  - Budget Remaining
  - Completion Rate
- **Expense Chart** — Line/Bar chart (monthly spending trend)
- **Category Breakdown** — Donut chart (food, transport, entertainment, etc.)
- **Recent Activity** — Mixed feed of todos + expenses with timestamps
- **Quick Add** — Inline form for fast todo/expense entry

### 2. Todos (`/todos`)
- **Todo List** with:
  - Priority badges (high/medium/low) using semantic glow colors
  - Category filters (work, personal, health, finance)
  - Search & sort (date, priority, status)
  - Bulk actions (complete, delete, archive)
- **Add/Edit Modal** — clean form with date picker, priority selector
- **Completed Section** — collapsible archived todos

### 3. Expenses (`/expenses`)
- **Expense Table/List** with:
  - Date, amount, category, description columns
  - Inline edit/delete actions
  - Filter by date range, category, amount range
  - Sort by date, amount
- **Add Expense Form** — amount, category, date, notes
- **Summary Cards** — total by category, daily average, highest expense

### 4. Settings (`/settings`)
- Profile management
- Custom category creation/editing
- Monthly budget limits per category
- Data export (CSV/JSON)

---

## UI Components (DESIGN.md Mapping)

| Component | Token Reference | Style |
|-----------|----------------|-------|
| **Cards** | `{colors.surface-card}` + `{colors.hairline-strong}` + `{rounded.lg}` | `#0a0a0c` bg, 1px `rgba(255,255,255,0.14)` border, 12px radius, 32px padding |
| **Primary Button** | `{component.button-primary}` | White (`#fcfdff`) bg, black (`#000000`) text, 8px radius, 36px height |
| **Ghost Button** | `{component.button-ghost}` | `{colors.surface-elevated}` bg, `{colors.ink}` text, `{colors.hairline-strong}` border |
| **Inputs** | `{component.text-input}` | `{colors.surface-card}` bg, `{colors.hairline-strong}` border, `{rounded.md}`, 40px height |
| **Badges/Pills** | `{component.badge-pill}` | `{rounded.full}`, `{colors.surface-elevated}` bg, semantic text colors |
| **Charts** | Dark canvas + accent colors | `{colors.accent-blue}`, `{colors.accent-green}`, `{colors.accent-orange}` for data series |
| **Modals** | `{colors.surface-elevated}` + atmospheric glow backdrop | `{rounded.lg}`, `{colors.hairline-strong}` border |
| **Navigation** | `{component.nav-bar}` | `{colors.canvas}` bg, `{colors.hairline}` bottom border, 64px height |
| **Status Dots** | `{component.status-dot}` | `{colors.accent-green}` for success, `{colors.accent-red}` for errors, `{rounded.full}` |

### Color Usage for Features
- **High Priority** → `{colors.accent-red}` glow (`rgba(255,32,71,0.34)`)
- **Medium Priority** → `{colors.accent-orange}` glow (`rgba(255,89,0,0.22)`)
- **Low Priority** → `{colors.accent-blue}` glow (`rgba(0,117,255,0.34)`)
- **Completed/Success** → `{colors.accent-green}` glow (`rgba(34,255,153,0.18)`)
- **Budget Warning** → `{colors.accent-yellow}` inline highlight
- **Over Budget** → `{colors.accent-red}` inline highlight

---

## Dashboard Layout (Wireframe)

```
┌─────────────────────────────────────────────────────────────────┐
│  [Logo]  Dashboard  Todos  Expenses  Settings            [User] │
├─────────────────────────────────────────────────────────────────┤
│  {spacing.section} vertical padding                             │
│                                                                 │
│  ┌──────────────┐ ┌──────────────┐ ┌──────────────┐ ┌────────┐│
│  │ Total Exp.   │ │ Pending      │ │ Budget Left  │ │ Done % ││
│  │ $2,450       │ │ 12           │ │ $1,550       │ │ 78%    ││
│  └──────────────┘ └──────────────┘ └──────────────┘ └────────┘│
│                                                                 │
│  ┌─────────────────────────────┐ ┌───────────────────────────┐ │
│  │  Monthly Spending Trend     │ │  Category Breakdown       │ │
│  │  (Line Chart - blue glow)   │ │  (Donut Chart)            │ │
│  │                             │ │  Food       35%  $857    │ │
│  │                             │ │  Transport  25%  $612    │ │
│  │                             │ │  Fun        20%  $490    │ │
│  └─────────────────────────────┘ └───────────────────────────┘ │
│                                                                 │
│  ┌───────────────────────────────────────────────────────────┐ │
│  │  Recent Activity                                          │ │
│  │  ● Added todo: "Buy groceries"              2 min ago     │ │
│  │  ● Expense: $45.00 - Food                   1 hour ago    │ │
│  │  ● Completed: "Pay electricity bill"        3 hrs ago     │ │
│  └───────────────────────────────────────────────────────────┘ │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

---

## LocalStorage Schema

### Keys & Structure

```javascript
// Todos
localStorage.setItem('todos', JSON.stringify([
  {
    id: 'uuid',
    title: 'string',
    description: 'string?',
    priority: 'LOW | MEDIUM | HIGH',
    category: 'string',
    status: 'PENDING | IN_PROGRESS | COMPLETED | ARCHIVED',
    dueDate: 'ISO date string?',
    createdAt: 'ISO date string',
    updatedAt: 'ISO date string'
  }
]));

// Expenses
localStorage.setItem('expenses', JSON.stringify([
  {
    id: 'uuid',
    amount: number,
    category: 'string',
    description: 'string?',
    date: 'ISO date string',
    createdAt: 'ISO date string',
    updatedAt: 'ISO date string'
  }
]));

// Budgets
localStorage.setItem('budgets', JSON.stringify([
  {
    id: 'uuid',
    category: 'string',
    limit: number,
    month: number,
    year: number
  }
]));

// Settings
localStorage.setItem('settings', JSON.stringify({
  currency: 'USD',
  categories: ['Food', 'Transport', 'Entertainment', 'Health', 'Work', 'Personal'],
  budgetAlerts: true
}));
```

---

## State Management (LocalStorage API)

### `StorageManager` Class

```javascript
class StorageManager {
  // Todos
  getTodos() → Array
  addTodo(data) → Object
  updateTodo(id, data) → Object
  deleteTodo(id) → void
  toggleStatus(id) → Object
  filterTodos({ search, category, priority, status }) → Array

  // Expenses
  getExpenses() → Array
  addExpense(data) → Object
  updateExpense(id, data) → Object
  deleteExpense(id) → void
  getTotalByCategory() → Object
  getMonthlyTotal() → Number
  getDailyAverage() → Number
  filterExpenses({ dateRange, category, amountRange }) → Array

  // Budgets
  getBudgets() → Array
  setBudget(category, limit, month, year) → Object
  getRemaining(category) → Number
  isOverBudget(category) → Boolean

  // Settings
  getSettings() → Object
  updateSettings(data) → Object
}
```

---

## Implementation Steps

### Phase 1: Foundation
1. Create project structure (`index.html`, `todos.html`, `expenses.html`, `settings.html`)
2. Set up CSS variables from DESIGN.md tokens in `styles/variables.css`
3. Build shared layout components (sidebar, top bar) in `components/`
4. Create `StorageManager` class for LocalStorage CRUD operations

### Phase 2: Dashboard
5. Build stat cards with live data from LocalStorage
6. Implement Chart.js for spending trend (line chart)
7. Implement category breakdown (doughnut chart)
8. Build recent activity feed
9. Add quick-add inline form

### Phase 3: Todos
10. Build todo list UI with CRUD operations
11. Add priority badges with semantic glows
12. Implement filters (search, category, priority, status)
13. Add bulk actions
14. Build add/edit modal with validation

### Phase 4: Expenses
15. Build expense table with inline actions
16. Add filters (date range, category, amount)
17. Implement summary cards (totals, averages)
18. Build add expense form with validation

### Phase 5: Settings & Polish
19. Build settings page (profile, categories, budgets)
20. Add data export functionality (CSV/JSON)
21. Implement CSS transitions/animations
22. Responsive testing across breakpoints
23. Accessibility audit (contrast, touch targets, keyboard nav)

### Phase 6: Testing & Deploy
24. Manual testing of all CRUD flows
25. Cross-browser testing
26. Performance optimization
27. Deploy to GitHub Pages / Netlify / Vercel

---

## Project Structure

```
todo-expense-tracker/
├── index.html                 # Dashboard
├── todos.html                 # Todo Manager
├── expenses.html              # Expense Tracker
├── settings.html              # Settings
├── css/
│   ├── variables.css          # DESIGN.md tokens
│   ├── layout.css             # Sidebar, top bar, grid
│   ├── components.css         # Cards, buttons, inputs, badges
│   ├── dashboard.css          # Dashboard-specific styles
│   ├── todos.css              # Todo-specific styles
│   ├── expenses.css           # Expense-specific styles
│   └── settings.css           # Settings-specific styles
├── js/
│   ├── storage.js             # StorageManager class
│   ├── utils.js               # Helpers (uuid, formatters, validators)
│   ├── dashboard.js           # Dashboard logic + charts
│   ├── todos.js               # Todo CRUD + filters
│   ├── expenses.js            # Expense CRUD + filters
│   └── settings.js            # Settings logic
└── assets/
    └── (icons, images if any)
```

---

## Responsive Breakpoints

| Breakpoint | Width | Behavior |
|------------|-------|----------|
| Desktop XL | ≥ 1440px | Full 1200px container, 3-up grids, side-by-side layouts |
| Desktop | 1280–1439px | Container shrinks, xl side padding |
| Tablet Large | 1024–1279px | 3-up grids maintained, splits stay 2-up |
| Tablet | 768–1023px | Grids 2-up, sidebar collapses, splits stack |
| Mobile Large | 426–767px | Grids 1-up, hamburger nav, hero text clamps to 56px |
| Mobile | ≤ 425px | All 1-up, section padding 64px, hero clamps to 44px |

---

## Known Decisions

- Single-user app (no authentication required initially)
- Local-first with SQLite (can migrate to Supabase later)
- No receipt upload in v1 (can add later)
- Budget alerts via UI indicators only (no push notifications in v1)
- Charts use Recharts for simplicity and dark theme compatibility
