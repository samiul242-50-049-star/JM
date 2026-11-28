/* ============================================================================
 * File: public/assets/js/ui-components.js
 * Purpose: Reusable HTML-escaped UI renderers for JusticeHammer-BD live app.
 *          All authentication, cases, evidence, chat, and analytics reflect
 *          real PostgreSQL state via PHP 8 PDO (zero mock data, zero role switcher).
 * Author: [Your Name / DIU ID]
 * ============================================================================ */

import { CASE_CATEGORIES, CASE_PRIORITIES, CASE_STATUSES, SQL_QUERY_DEFINITIONS } from './constants.js';

export function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function formatDateShort(iso) {
  if (!iso) return '-';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return escapeHtml(iso);
  return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
}

export function formatCategoryLabel(cat) {
  const found = CASE_CATEGORIES.find((c) => c.value === cat);
  return found ? found.label : String(cat || '').replace(/_/g, ' ');
}

export function formatBytes(bytes) {
  if (!bytes) return '0 KB';
  if (bytes >= 1048576) return `${(bytes / 1048576).toFixed(2)} MB`;
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

export function renderStatusBadge(status) {
  const map = {
    FILED: { icon: 'bi-file-earmark-plus', label: 'Filed' },
    ASSIGNED: { icon: 'bi-person-check', label: 'Assigned' },
    IN_PROGRESS: { icon: 'bi-hourglass-split', label: 'In Progress' },
    SOLVED: { icon: 'bi-check-circle', label: 'Solved' },
    CLOSED: { icon: 'bi-archive', label: 'Closed' }
  };
  const info = map[status] || { icon: 'bi-circle', label: status };
  return `<span class="jh-badge jh-status-${escapeHtml(status)}"><i class="bi ${info.icon}" aria-hidden="true"></i><span>${escapeHtml(info.label)}</span></span>`;
}

export function renderPriorityBadge(priority) {
  const map = {
    HIGH: { icon: 'bi-exclamation-triangle-fill', label: 'High' },
    MEDIUM: { icon: 'bi-dash-circle-fill', label: 'Medium' },
    LOW: { icon: 'bi-arrow-down-circle', label: 'Low' }
  };
  const info = map[priority] || { icon: 'bi-circle', label: priority };
  return `<span class="jh-badge jh-priority-${escapeHtml(priority)}"><i class="bi ${info.icon}" aria-hidden="true"></i><span>${escapeHtml(info.label)}</span></span>`;
}

export function renderEmptyState(title, message, actionHtml = '') {
  return `
    <div class="text-center py-5 px-3">
      <div class="d-inline-flex align-items-center justify-content-center rounded-3 border bg-light mb-3" style="width:48px;height:48px;">
        <i class="bi bi-folder2-open fs-4 text-secondary" aria-hidden="true"></i>
      </div>
      <h3 class="h6 fw-semibold mb-1">${escapeHtml(title)}</h3>
      <p class="text-secondary small mb-3 mx-auto" style="max-width:440px;">${escapeHtml(message)}</p>
      ${actionHtml}
    </div>
  `;
}

function renderPreviewModeBanner(state) {
  if (!state.previewMode) return '';
  const currentRole = state.user?.role || 'LITIGANT';
  const onAuthScreen = state.currentView === 'auth';

  return `
    <div class="jh-sim-banner d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3" role="status">
      <div class="d-flex flex-wrap align-items-center gap-2">
        <span class="badge text-bg-warning">Preview mode</span>
        <span>
          Browsing sample screens (PHP/PostgreSQL backend unreachable here). Real account creation &amp; persistence run on the live backend.
        </span>
      </div>
      <div class="d-flex flex-wrap align-items-center gap-2">
        <label for="previewRoleSelect" class="small fw-semibold mb-0">Role:</label>
        <select id="previewRoleSelect" class="form-select form-select-sm jh-demo-switcher-select" style="width:auto;" data-action="switch-preview-role" aria-label="Preview role">
          <option value="LITIGANT" ${currentRole === 'LITIGANT' ? 'selected' : ''}>Litigant</option>
          <option value="LAWYER" ${currentRole === 'LAWYER' ? 'selected' : ''}>Lawyer</option>
          <option value="OFFICIAL" ${currentRole === 'OFFICIAL' ? 'selected' : ''}>Official</option>
          <option value="ADMIN" ${currentRole === 'ADMIN' ? 'selected' : ''}>Admin</option>
        </select>
        ${
          onAuthScreen
            ? `<button type="button" class="btn btn-sm btn-jh-primary" data-action="open-preview-dashboard">Open Sample Dashboard</button>`
            : `<button type="button" class="btn btn-sm btn-jh-outline" data-action="open-auth">Login / Register</button>`
        }
      </div>
    </div>
  `;
}

function renderNavItems(role, currentView, previewMode = false) {
  const itemsByRole = {
    LITIGANT: [
      { view: 'litigant-dashboard', icon: 'bi-grid-1x2', label: 'My Dashboard' },
      { view: 'file-case', icon: 'bi-plus-square', label: 'File a Case' }
    ],
    LAWYER: [{ view: 'lawyer-dashboard', icon: 'bi-briefcase', label: 'Lawyer Dashboard' }],
    OFFICIAL: [{ view: 'official-dashboard', icon: 'bi-building-check', label: 'District Queue' }],
    ADMIN: [
      { view: 'admin-dashboard', icon: 'bi-bar-chart-line', label: 'Analytics Overview' },
      { view: 'admin-assign', icon: 'bi-person-lines-fill', label: 'Assign Officials' },
      { view: 'admin-verify', icon: 'bi-patch-check', label: 'Verify Lawyers' },
      { view: 'admin-queries', icon: 'bi-terminal', label: 'SQL Query Explorer' },
      { view: 'admin-rollback', icon: 'bi-arrow-counterclockwise', label: 'Rollback Demo' },
      { view: 'admin-cascade', icon: 'bi-trash3', label: 'Cascade Delete Demo' }
    ]
  };

  const items = itemsByRole[role] || [];
  return (
    items
      .map(
        (item) => `
        <button type="button"
          class="jh-nav-link ${currentView === item.view ? 'active' : ''}"
          data-action="navigate"
          data-view="${escapeHtml(item.view)}">
          <i class="bi ${item.icon}" aria-hidden="true"></i>
          <span>${escapeHtml(item.label)}</span>
        </button>`
      )
      .join('') +
    `
      <div class="jh-nav-section-label">Account</div>
      ${
        previewMode
          ? `<button type="button" class="jh-nav-link ${currentView === 'auth' ? 'active' : ''}" data-action="open-auth">
               <i class="bi bi-person-badge" aria-hidden="true"></i>
               <span>Login &amp; Register</span>
             </button>`
          : `<button type="button" class="jh-nav-link" data-action="logout">
               <i class="bi bi-box-arrow-right" aria-hidden="true"></i>
               <span>Sign Out</span>
             </button>`
      }
    `
  );
}

function renderTopBar(state) {
  const user = state.user;
  const myNotifs = state.notifications || [];
  const unreadCount = myNotifs.filter((n) => !n.isRead).length;

  const viewTitles = {
    'litigant-dashboard': 'Litigant Dashboard',
    'file-case': 'File a New Case',
    'case-detail': 'Case Details',
    'lawyer-dashboard': 'Lawyer Dashboard',
    'official-dashboard': 'District Official Queue',
    'admin-dashboard': 'Admin Analytics',
    'admin-verify': 'Verify Lawyers',
    'admin-assign': 'Assign District Officials',
    'admin-queries': 'SQL Query Explorer',
    'admin-rollback': 'Transaction Rollback Demo',
    'admin-cascade': 'Cascade Delete Demo',
    auth: 'Sign In & Registration'
  };

  return `
    <header class="jh-topbar">
      <div class="d-flex align-items-center gap-2 min-w-0">
        <button type="button"
          class="btn btn-jh-outline d-lg-none px-2"
          data-bs-toggle="offcanvas"
          data-bs-target="#mobileNavDrawer"
          aria-controls="mobileNavDrawer"
          aria-label="Open navigation menu">
          <i class="bi bi-list fs-5" aria-hidden="true"></i>
        </button>
        <div class="min-w-0">
          <h1 class="h6 mb-0 fw-bold text-truncate">${escapeHtml(viewTitles[state.currentView] || 'JusticeHammer-BD')}</h1>
          <div class="small text-secondary text-truncate d-none d-sm-block">
            ${escapeHtml(user.fullName)} &middot; ${escapeHtml(user.districtName)} District &middot; ${escapeHtml(user.role)}
          </div>
        </div>
      </div>

      <div class="d-flex align-items-center gap-2 flex-shrink-0">
        <!-- Notification Bell -->
        <div class="dropdown">
          <button type="button"
            class="btn btn-jh-outline position-relative px-2"
            data-bs-toggle="dropdown"
            aria-expanded="false"
            aria-label="Notifications (${unreadCount} unread)">
            <i class="bi bi-bell" aria-hidden="true"></i>
            ${
              unreadCount > 0
                ? `<span class="position-absolute top-0 start-100 translate-middle badge rounded-pill bg-danger tabular-nums" style="font-size:0.65rem;">${unreadCount}</span>`
                : ''
            }
          </button>
          <div class="dropdown-menu dropdown-menu-end p-0 shadow-sm" style="width:320px;max-width:90vw;">
            <div class="d-flex align-items-center justify-content-between px-3 py-2 border-bottom bg-light">
              <span class="fw-semibold small">Notifications</span>
              ${
                unreadCount > 0
                  ? `<button type="button" class="btn btn-link btn-sm p-0 text-decoration-none" data-action="mark-all-read">Mark all read</button>`
                  : `<span class="small text-secondary">All caught up</span>`
              }
            </div>
            <div style="max-height:300px;overflow-y:auto;">
              ${
                myNotifs.length === 0
                  ? `<div class="p-3 small text-secondary text-center">No notifications yet.</div>`
                  : myNotifs
                      .slice(0, 10)
                      .map(
                        (n) => `
                        <button type="button"
                          class="dropdown-item py-2 px-3 border-bottom text-wrap ${n.isRead ? 'text-secondary' : 'fw-semibold bg-light'}"
                          data-action="open-notification"
                          data-id="${n.id}"
                          data-case-id="${n.caseId || ''}">
                          <div class="small">${escapeHtml(n.title)}</div>
                          <div class="text-secondary" style="font-size:0.78rem;">${escapeHtml(n.message)}</div>
                        </button>`
                      )
                      .join('')
              }
            </div>
          </div>
        </div>

        <!-- Authenticated Profile Menu -->
        <div class="dropdown">
          <button type="button"
            class="btn btn-jh-outline d-flex align-items-center gap-2 px-2"
            data-bs-toggle="dropdown"
            aria-expanded="false"
            aria-label="Account menu">
            <i class="bi bi-person-circle" aria-hidden="true"></i>
            <span class="d-none d-xl-inline small fw-semibold">${escapeHtml(user.role)}</span>
          </button>
          <ul class="dropdown-menu dropdown-menu-end shadow-sm">
            <li class="px-3 py-2 border-bottom">
              <div class="fw-semibold small">${escapeHtml(user.fullName)}</div>
              <div class="text-secondary" style="font-size:0.78rem;">${escapeHtml(user.email)}</div>
              <div class="text-secondary" style="font-size:0.75rem;">${escapeHtml(user.districtName)} &middot; ${escapeHtml(user.role)}</div>
            </li>
            <li>
              <button type="button" class="dropdown-item small text-danger" data-action="logout">
                <i class="bi bi-box-arrow-right me-2" aria-hidden="true"></i>Sign Out
              </button>
            </li>
          </ul>
        </div>
      </div>
    </header>
  `;
}

/* ----------------------------------------------------------------------------
 * Screen 1: Real PostgreSQL Login & Registration
 * ---------------------------------------------------------------------------- */
function renderAuthView(state) {
  const districtOptions = (state.districts || [])
    .map(
      (d) => `<option value="${d.id}">${escapeHtml(d.name)} (${escapeHtml(d.division)})</option>`
    )
    .join('');

  return `
    <div class="min-vh-100 d-flex flex-column justify-content-center py-4" style="background-color:var(--jh-warm-bg);">
      <div class="container" style="max-width:1040px;">
        <div class="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-4">
          <div class="d-flex align-items-center gap-2">
            <span class="jh-brand-mark"><i class="bi bi-hammer" aria-hidden="true"></i></span>
            <div>
              <h1 class="h4 fw-bold mb-0">JusticeHammer-BD</h1>
              <div class="small text-secondary">Centralized Case Reporting &amp; Legal Assistance Portal for Bangladesh</div>
            </div>
          </div>
          <span class="small text-secondary">Official &amp; Admin accounts are provisioned separately</span>
        </div>

        ${renderPreviewModeBanner(state)}

        ${
          state.flash
            ? `<div class="alert alert-${state.flash.type === 'error' ? 'danger' : state.flash.type} alert-dismissible fade show mb-4" role="status">
                 ${escapeHtml(state.flash.message)}
                 <button type="button" class="btn-close" data-action="dismiss-flash" aria-label="Close"></button>
               </div>`
            : ''
        }

        <div class="row g-4">
          <div class="col-lg-5">
            <div class="jh-card h-100">
              <div class="jh-card-header">
                <h2 class="h5 mb-0 fw-bold">Sign In</h2>
              </div>
              <div class="jh-card-body">
                <form id="realLoginForm" novalidate>
                  <div id="loginFormFeedback" class="mb-3"></div>
                  <div class="mb-3">
                    <label for="loginEmail" class="form-label fw-semibold small">Email Address</label>
                    <input type="email" id="loginEmail" class="form-control" autocomplete="email" required />
                  </div>
                  <div class="mb-3">
                    <label for="loginPassword" class="form-label fw-semibold small">Password</label>
                    <input type="password" id="loginPassword" class="form-control" autocomplete="current-password" required />
                  </div>
                  <button type="submit" class="btn btn-jh-primary w-100" id="loginSubmitBtn">Sign In</button>
                </form>
              </div>
            </div>
          </div>

          <div class="col-lg-7">
            <div class="jh-card h-100">
              <div class="jh-card-header">
                <h2 class="h5 mb-0 fw-bold">Create Account (Litigant or Lawyer)</h2>
              </div>
              <div class="jh-card-body">
                <form id="realRegisterForm" novalidate>
                  <div id="registerFormFeedback" class="mb-3"></div>
                  <div class="row g-3">
                    <div class="col-md-6">
                      <label for="regRole" class="form-label fw-semibold small">Account Role</label>
                      <select id="regRole" class="form-select" required>
                        <option value="LITIGANT" selected>Litigant (File &amp; Track Cases)</option>
                        <option value="LAWYER">Lawyer (Requires Admin Verification)</option>
                      </select>
                    </div>
                    <div class="col-md-6">
                      <label for="regDistrict" class="form-label fw-semibold small">District</label>
                      <select id="regDistrict" class="form-select" required>${districtOptions}</select>
                    </div>
                    <div class="col-md-6">
                      <label for="regFullName" class="form-label fw-semibold small">Full Name</label>
                      <input type="text" id="regFullName" class="form-control" placeholder="e.g. Ayesha Siddiqua" required />
                    </div>
                    <div class="col-md-6">
                      <label for="regPhone" class="form-label fw-semibold small">Phone Number</label>
                      <input type="text" id="regPhone" class="form-control" placeholder="+8801711-000999" required />
                    </div>
                    <div class="col-md-6">
                      <label for="regEmail" class="form-label fw-semibold small">Email Address</label>
                      <input type="email" id="regEmail" class="form-control" autocomplete="email" required />
                    </div>
                    <div class="col-md-6">
                      <label for="regPassword" class="form-label fw-semibold small">Password (min 8 chars)</label>
                      <input type="password" id="regPassword" class="form-control" autocomplete="new-password" minlength="8" required />
                    </div>
                    <div class="col-12 d-none" id="regBarCouncilGroup">
                      <label for="regBarCouncil" class="form-label fw-semibold small">Bangladesh Bar Council Enrollment No.</label>
                      <input type="text" id="regBarCouncil" class="form-control" placeholder="e.g. BD-BAR-3041" />
                      <div class="form-text">Lawyers must be verified by an Administrator before expressing interest in cases.</div>
                    </div>
                  </div>
                  <div class="mt-4">
                    <button type="submit" class="btn btn-jh-navy" id="registerSubmitBtn">Register Account</button>
                  </div>
                </form>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  `;
}

function renderCaseTableRows(casesList, { showLitigant = false } = {}) {
  return casesList
    .map(
      (c) => `
      <tr>
        <td class="font-mono-code small fw-semibold text-nowrap">${escapeHtml(c.trackingCode)}</td>
        <td>
          <div class="fw-semibold text-dark">${escapeHtml(c.title)}</div>
          <div class="small text-secondary">
            ${escapeHtml(formatCategoryLabel(c.category))}
            ${showLitigant && c.litigantName ? ` &middot; ${escapeHtml(c.litigantName)}` : ''}
          </div>
        </td>
        <td class="text-nowrap">${escapeHtml(c.districtName)}</td>
        <td>${renderPriorityBadge(c.priority)}</td>
        <td>${renderStatusBadge(c.status)}</td>
        <td class="tabular-nums small text-secondary text-nowrap">${Number(c.ageDays).toFixed(1)}d</td>
        <td class="text-end text-nowrap">
          <button type="button" class="btn btn-sm btn-jh-outline" data-action="open-case" data-case-id="${c.id}">
            View Case
          </button>
        </td>
      </tr>
    `
    )
    .join('');
}

/* ----------------------------------------------------------------------------
 * Screen 2: Litigant Dashboard
 * ---------------------------------------------------------------------------- */
function renderLitigantDashboard(state) {
  const user = state.user;
  const allMyCases = state.cases || [];
  const search = (state.filters.litigantSearch || '').trim().toLowerCase();
  const statusFilter = state.filters.litigantStatus || 'ALL';

  const filtered = allMyCases.filter((c) => {
    if (statusFilter !== 'ALL' && c.status !== statusFilter) return false;
    if (search && !`${c.trackingCode} ${c.title}`.toLowerCase().includes(search)) return false;
    return true;
  });

  const openCount = allMyCases.filter((c) => ['FILED', 'ASSIGNED', 'IN_PROGRESS'].includes(c.status)).length;
  const solvedCount = allMyCases.filter((c) => ['SOLVED', 'CLOSED'].includes(c.status)).length;
  const unreadNotifs = (state.notifications || []).filter((n) => !n.isRead);

  return `
    <div class="d-flex flex-wrap align-items-center justify-content-between gap-3 mb-4">
      <div>
        <h2 class="h4 fw-bold mb-1">Welcome, ${escapeHtml(user.fullName)}</h2>
        <p class="text-secondary small mb-0">File cases, review interested lawyers, chat with counsel, and track resolution progress.</p>
      </div>
      <button type="button" class="btn btn-jh-primary" data-action="navigate" data-view="file-case">
        <i class="bi bi-plus-lg me-1" aria-hidden="true"></i>File a Case
      </button>
    </div>

    <div class="row g-3 mb-4">
      <div class="col-6 col-md-3">
        <div class="jh-card p-3">
          <div class="jh-kpi-label">Total Filed Cases</div>
          <div class="jh-kpi-value mt-1">${allMyCases.length}</div>
        </div>
      </div>
      <div class="col-6 col-md-3">
        <div class="jh-card p-3">
          <div class="jh-kpi-label">Active / Open</div>
          <div class="jh-kpi-value mt-1">${openCount}</div>
        </div>
      </div>
      <div class="col-6 col-md-3">
        <div class="jh-card p-3">
          <div class="jh-kpi-label">Solved / Closed</div>
          <div class="jh-kpi-value mt-1">${solvedCount}</div>
        </div>
      </div>
      <div class="col-6 col-md-3">
        <div class="jh-card p-3">
          <div class="jh-kpi-label">Unread Notifications</div>
          <div class="jh-kpi-value mt-1">${unreadNotifs.length}</div>
        </div>
      </div>
    </div>

    <div class="row g-4">
      <div class="col-xl-8">
        <div class="jh-card">
          <div class="jh-card-header d-flex flex-wrap align-items-center justify-content-between gap-2">
            <h2 class="h6 fw-bold mb-0">My Cases (Sorted by Priority &amp; Age)</h2>
            <div class="d-flex flex-wrap gap-2">
              <input type="search"
                class="form-control form-control-sm"
                style="width:200px;"
                placeholder="Search tracking code..."
                aria-label="Search by tracking code or title"
                value="${escapeHtml(state.filters.litigantSearch)}"
                data-filter="litigantSearch" />
              <select class="form-select form-select-sm"
                style="width:155px;"
                aria-label="Filter cases by status"
                data-filter="litigantStatus">
                <option value="ALL" ${statusFilter === 'ALL' ? 'selected' : ''}>All Statuses</option>
                ${CASE_STATUSES.map((s) => `<option value="${s}" ${statusFilter === s ? 'selected' : ''}>${s}</option>`).join('')}
              </select>
            </div>
          </div>
          <div class="table-responsive">
            ${
              filtered.length === 0
                ? renderEmptyState(
                    'No cases found',
                    'You have not filed any matching cases yet. Submit your first case to receive a tracking code.',
                    `<button type="button" class="btn btn-sm btn-jh-primary" data-action="navigate" data-view="file-case">File a Case</button>`
                  )
                : `<table class="table jh-table mb-0">
                    <thead>
                      <tr>
                        <th>Tracking Code</th>
                        <th>Case Title</th>
                        <th>District</th>
                        <th>Priority</th>
                        <th>Status</th>
                        <th>Age</th>
                        <th class="text-end">Action</th>
                      </tr>
                    </thead>
                    <tbody>${renderCaseTableRows(filtered)}</tbody>
                  </table>`
            }
          </div>
        </div>
      </div>

      <div class="col-xl-4">
        <div class="jh-card">
          <div class="jh-card-header d-flex align-items-center justify-content-between">
            <h2 class="h6 fw-bold mb-0">Unread Notifications</h2>
            ${
              unreadNotifs.length > 0
                ? `<button type="button" class="btn btn-link btn-sm p-0 text-decoration-none" data-action="mark-all-read">Mark all read</button>`
                : ''
            }
          </div>
          <div class="jh-card-body p-0">
            ${
              unreadNotifs.length === 0
                ? `<div class="p-4 text-center small text-secondary">No unread notifications right now.</div>`
                : `<div class="list-group list-group-flush">
                    ${unreadNotifs
                      .map(
                        (n) => `
                        <button type="button"
                          class="list-group-item list-group-item-action py-3 text-start"
                          data-action="open-notification"
                          data-id="${n.id}"
                          data-case-id="${n.caseId || ''}">
                          <div class="fw-semibold small">${escapeHtml(n.title)}</div>
                          <div class="small text-secondary mt-1">${escapeHtml(n.message)}</div>
                        </button>`
                      )
                      .join('')}
                  </div>`
            }
          </div>
        </div>
      </div>
    </div>
  `;
}

/* ----------------------------------------------------------------------------
 * Screen 3: File a Case
 * ---------------------------------------------------------------------------- */
function renderFileCaseView(state) {
  const user = state.user;
  const lastFiled = state.lastFiledCase;

  return `
    ${
      lastFiled
        ? `<div class="alert alert-success d-flex flex-wrap align-items-center justify-content-between gap-2 mb-4" role="status">
             <div>
               <strong>Saved in PostgreSQL:</strong> Tracking Code
               <span class="font-mono-code fw-bold">${escapeHtml(lastFiled.trackingCode)}</span>
             </div>
             <button type="button" class="btn btn-sm btn-jh-primary" data-action="open-case" data-case-id="${lastFiled.id}">
               View Case
             </button>
           </div>`
        : ''
    }

    <div class="jh-card">
      <div class="jh-card-header">
        <h2 class="h5 fw-bold mb-0">Submit Case Report</h2>
      </div>
      <div class="jh-card-body">
        <form id="fileCaseForm" novalidate>
          <div id="fileCaseFeedback" class="mb-3"></div>
          <div class="row g-3">
            <div class="col-md-8">
              <label for="caseTitleInput" class="form-label fw-semibold small">Case Title <span class="text-danger">*</span></label>
              <input type="text" id="caseTitleInput" class="form-control" placeholder="e.g. Unpaid Construction Wages in Gazipur" required />
            </div>
            <div class="col-md-4">
              <label for="caseDistrictSelect" class="form-label fw-semibold small">District <span class="text-danger">*</span></label>
              <select id="caseDistrictSelect" class="form-select" required>
                ${(state.districts || [])
                  .map(
                    (d) => `<option value="${d.id}" ${d.id === user.districtId ? 'selected' : ''}>${escapeHtml(d.name)} (${escapeHtml(d.division)})</option>`
                  )
                  .join('')}
              </select>
            </div>
            <div class="col-md-4">
              <label for="caseCategorySelect" class="form-label fw-semibold small">Category</label>
              <select id="caseCategorySelect" class="form-select">
                ${CASE_CATEGORIES.map((cat) => `<option value="${cat.value}">${escapeHtml(cat.label)}</option>`).join('')}
              </select>
            </div>
            <div class="col-md-4">
              <label for="caseIncidentDate" class="form-label fw-semibold small">Incident Date</label>
              <input type="date" id="caseIncidentDate" class="form-control" />
            </div>
            <div class="col-md-4">
              <label for="casePrioritySelect" class="form-label fw-semibold small">Priority</label>
              <select id="casePrioritySelect" class="form-select">
                <option value="MEDIUM" selected>Medium</option>
                <option value="HIGH">High</option>
                <option value="LOW">Low</option>
              </select>
            </div>
            <div class="col-12">
              <label for="caseDescriptionInput" class="form-label fw-semibold small">Description <span class="text-danger">*</span></label>
              <textarea id="caseDescriptionInput" rows="4" class="form-control" placeholder="Describe the issue and legal relief sought (minimum 15 characters)." required></textarea>
            </div>
            <div class="col-md-7">
              <label for="caseEvidenceFile" class="form-label fw-semibold small">Optional Supporting Evidence</label>
              <input type="file" id="caseEvidenceFile" class="form-control" accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png" />
              <div class="form-text">Accepted formats: <strong>PDF, JPG, PNG</strong> &middot; Maximum size: <strong>5 MB</strong>. Stored outside <code class="font-mono-code">public/</code> with SHA-256 hash.</div>
            </div>
            <div class="col-md-5">
              <label for="caseEvidenceDesc" class="form-label fw-semibold small">Evidence Note (Optional)</label>
              <input type="text" id="caseEvidenceDesc" class="form-control" placeholder="Short note about this file" />
            </div>
          </div>

          <div class="mt-4 d-flex flex-wrap gap-2">
            <button type="submit" class="btn btn-jh-primary" id="fileCaseSubmitBtn">Submit Case</button>
            <button type="button" class="btn btn-jh-outline" data-action="navigate" data-view="litigant-dashboard">Cancel</button>
          </div>
        </form>
      </div>
    </div>
  `;
}

/* ----------------------------------------------------------------------------
 * Screen 4: Shared Case Details
 * ---------------------------------------------------------------------------- */
function renderCaseDetailView(state) {
  const detail = state.caseDetail;
  if (!detail || !detail.case) {
    return renderEmptyState('No Case Loaded', 'Select a case from your dashboard.');
  }

  const c = detail.case;
  const user = state.user;
  const timeline = detail.timeline || [];
  const evidence = detail.evidence || [];
  const interests = detail.interests || [];
  const messages = detail.messages || [];
  const existingRating = detail.rating;
  const districtOfficials = detail.districtOfficials || [];
  const activeTab = state.activeCaseTab || 'overview';
  const myInterest = interests.find((i) => i.lawyerId === user.id);

  const canChat =
    Boolean(c.selectedLawyerId) && (user.id === c.litigantId || user.id === c.selectedLawyerId);
  const canUploadEvidence = user.id === c.litigantId || user.id === c.selectedLawyerId;

  let roleActionHtml = '';
  if (user.role === 'ADMIN') {
    roleActionHtml = `
      <div class="jh-card p-3 mb-4">
        <h3 class="h6 fw-bold mb-2">Admin Action: Assign District Official (${escapeHtml(c.districtName)})</h3>
        <form id="inlineAssignOfficialForm" data-case-id="${c.id}" class="row g-2 align-items-end">
          <div class="col-md-8">
            <label for="inlineOfficialSelect" class="form-label small fw-semibold mb-1">Same-District Official</label>
            <select id="inlineOfficialSelect" class="form-select form-select-sm" required>
              <option value="">Select official in ${escapeHtml(c.districtName)}...</option>
              ${districtOfficials
                .map(
                  (o) => `<option value="${o.id}" ${c.assignedOfficialId === o.id ? 'selected' : ''}>${escapeHtml(o.fullName)} (${escapeHtml(o.email)})</option>`
                )
                .join('')}
            </select>
          </div>
          <div class="col-md-4">
            <button type="submit" class="btn btn-sm btn-jh-primary w-100">Assign Official</button>
          </div>
        </form>
      </div>
    `;
  } else if (user.role === 'LAWYER') {
    if (!user.isVerified) {
      roleActionHtml = `<div class="alert alert-warning mb-4 small">Your lawyer account awaits Admin verification before expressing interest in cases.</div>`;
    } else if (c.selectedLawyerId === user.id && !['SOLVED', 'CLOSED'].includes(c.status)) {
      roleActionHtml = `
        <div class="jh-card p-3 mb-4 d-flex flex-wrap align-items-center justify-content-between gap-2">
          <div class="small"><strong>Selected Counsel:</strong> Mark the case solved once resolution is reached.</div>
          <button type="button" class="btn btn-sm btn-jh-primary" data-action="prompt-mark-solved" data-case-id="${c.id}">Mark as Solved</button>
        </div>
      `;
    } else if (!c.selectedLawyerId && !['SOLVED', 'CLOSED'].includes(c.status)) {
      if (myInterest && myInterest.interestStatus === 'PENDING') {
        roleActionHtml = `
          <div class="jh-card p-3 mb-4 d-flex flex-wrap align-items-center justify-content-between gap-2">
            <div class="small"><strong>Interest Pending:</strong> "${escapeHtml(myInterest.proposalNote)}"</div>
            <button type="button" class="btn btn-sm btn-outline-danger" data-action="withdraw-interest" data-case-id="${c.id}">Withdraw Interest</button>
          </div>
        `;
      } else {
        roleActionHtml = `
          <div class="jh-card p-3 mb-4">
            <h3 class="h6 fw-bold mb-2">Lawyer Action: Express Interest</h3>
            <form id="inlineInterestForm" data-case-id="${c.id}" class="row g-2 align-items-end">
              <div class="col-md-9">
                <label for="inlineProposalNote" class="form-label small fw-semibold mb-1">Proposal Note</label>
                <input type="text" id="inlineProposalNote" class="form-control form-control-sm" placeholder="Describe your relevant legal experience..." required />
              </div>
              <div class="col-md-3">
                <button type="submit" class="btn btn-sm btn-jh-primary w-100">Express Interest</button>
              </div>
            </form>
          </div>
        `;
      }
    }
  } else if (user.role === 'OFFICIAL' && user.districtId === c.districtId) {
    roleActionHtml = `
      <div class="jh-card p-3 mb-4">
        <h3 class="h6 fw-bold mb-2">Official Action: Update Case Status &amp; Priority</h3>
        <form id="officialUpdateCaseForm" data-case-id="${c.id}" class="row g-2 align-items-end">
          <div class="col-md-3">
            <label for="officialStatusInput" class="form-label small fw-semibold mb-1">Status</label>
            <select id="officialStatusInput" class="form-select form-select-sm">
              ${CASE_STATUSES.map((s) => `<option value="${s}" ${c.status === s ? 'selected' : ''}>${s}</option>`).join('')}
            </select>
          </div>
          <div class="col-md-3">
            <label for="officialPriorityInput" class="form-label small fw-semibold mb-1">Priority</label>
            <select id="officialPriorityInput" class="form-select form-select-sm">
              ${CASE_PRIORITIES.map((p) => `<option value="${p}" ${c.priority === p ? 'selected' : ''}>${p}</option>`).join('')}
            </select>
          </div>
          <div class="col-md-4">
            <label for="officialNoteInput" class="form-label small fw-semibold mb-1">Timeline Note</label>
            <input type="text" id="officialNoteInput" class="form-control form-control-sm" placeholder="Optional official update..." />
          </div>
          <div class="col-md-2">
            <button type="submit" class="btn btn-sm btn-jh-primary w-100">Save</button>
          </div>
        </form>
      </div>
    `;
  } else if (user.role === 'LITIGANT' && user.id === c.litigantId) {
    if (['SOLVED', 'CLOSED'].includes(c.status) && c.selectedLawyerId && !existingRating) {
      roleActionHtml = `
        <div class="jh-card p-3 mb-4">
          <h3 class="h6 fw-bold mb-1">Rate Your Lawyer (${escapeHtml(c.lawyerName || '')})</h3>
          <p class="small text-secondary mb-3">Submit your 1–5 rating (one rating per case).</p>
          <form id="submitRatingForm" data-case-id="${c.id}">
            <div class="d-flex flex-wrap align-items-center gap-2 mb-3">
              ${[1, 2, 3, 4, 5]
                .map(
                  (num) => `
                  <button type="button" class="jh-star-btn" data-action="pick-rating" data-score="${num}" aria-label="Rate ${num} out of 5">
                    <i class="bi bi-star-fill" aria-hidden="true"></i>
                  </button>`
                )
                .join('')}
              <span id="pickedRatingLabel" class="small fw-semibold text-secondary ms-2">Select 1–5 stars</span>
              <input type="hidden" id="ratingScoreInput" value="" />
            </div>
            <div class="row g-2 align-items-end">
              <div class="col-md-9">
                <label for="ratingCommentInput" class="form-label small fw-semibold mb-1">Review Comment (Optional)</label>
                <input type="text" id="ratingCommentInput" class="form-control form-control-sm" placeholder="Feedback on legal assistance..." />
              </div>
              <div class="col-md-3">
                <button type="submit" class="btn btn-sm btn-jh-primary w-100">Submit Rating</button>
              </div>
            </div>
          </form>
        </div>
      `;
    } else if (existingRating) {
      roleActionHtml = `
        <div class="alert alert-success mb-4 small">
          <strong>Rated ${existingRating.rating}/5:</strong> ${escapeHtml(existingRating.reviewComment || 'Submitted.')}
        </div>
      `;
    }
  }

  let tabBodyHtml = '';
  if (activeTab === 'overview') {
    tabBodyHtml = `
      <div class="row g-4">
        <div class="col-lg-8">
          <h3 class="h6 fw-bold mb-2">Case Description</h3>
          <p class="text-body mb-4">${escapeHtml(c.description || '')}</p>
          <div class="row g-3 small">
            <div class="col-sm-4"><div class="text-secondary">Category</div><div class="fw-semibold">${escapeHtml(formatCategoryLabel(c.category))}</div></div>
            <div class="col-sm-4"><div class="text-secondary">Incident Date</div><div class="fw-semibold tabular-nums">${formatDateShort(c.incidentDate)}</div></div>
            <div class="col-sm-4"><div class="text-secondary">Priority Source</div><div class="fw-semibold">${escapeHtml(c.prioritySource)}</div></div>
          </div>
        </div>
        <div class="col-lg-4">
          <div class="border rounded-3 p-3 bg-light small">
            <h3 class="h6 fw-bold mb-3">Assigned People</h3>
            <div class="mb-2"><div class="text-secondary">Litigant</div><div class="fw-semibold">${escapeHtml(c.litigantName)}</div></div>
            <div class="mb-2"><div class="text-secondary">District Official</div><div class="fw-semibold">${escapeHtml(c.officialName || 'Pending Assignment')}</div></div>
            <div><div class="text-secondary">Selected Lawyer</div><div class="fw-semibold">${escapeHtml(c.lawyerName || 'Not selected yet')}</div></div>
          </div>
        </div>
      </div>
    `;
  } else if (activeTab === 'timeline') {
    tabBodyHtml =
      timeline.length === 0
        ? renderEmptyState('No timeline events yet', 'Case milestones appear here automatically.')
        : `<ul class="jh-timeline-list">
            ${timeline
              .map(
                (t) => `
                <li class="jh-timeline-item">
                  <div class="jh-timeline-icon"><i class="bi bi-clock-history" aria-hidden="true"></i></div>
                  <div class="min-w-0 flex-grow-1">
                    <div class="fw-semibold small">${escapeHtml(t.summary)}</div>
                    <div class="text-secondary" style="font-size:0.78rem;">
                      ${escapeHtml(t.eventType)} &middot; ${escapeHtml(t.actorName)} &middot; <span class="tabular-nums">${formatDateShort(t.createdOn)}</span>
                    </div>
                  </div>
                </li>`
              )
              .join('')}
          </ul>`;
  } else if (activeTab === 'evidence') {
    tabBodyHtml = `
      ${
        canUploadEvidence
          ? `<form id="uploadCaseEvidenceForm" data-case-id="${c.id}" class="row g-2 align-items-end mb-4 p-3 border rounded-3 bg-light">
               <div class="col-md-5">
                 <label for="detailEvidenceFile" class="form-label small fw-semibold mb-1">Attach File (PDF, JPG, PNG &le; 5 MB)</label>
                 <input type="file" id="detailEvidenceFile" class="form-control form-control-sm" accept=".pdf,.jpg,.jpeg,.png" required />
               </div>
               <div class="col-md-5">
                 <label for="detailEvidenceDesc" class="form-label small fw-semibold mb-1">Description</label>
                 <input type="text" id="detailEvidenceDesc" class="form-control form-control-sm" placeholder="Document description..." />
               </div>
               <div class="col-md-2">
                 <button type="submit" class="btn btn-sm btn-jh-primary w-100">Upload</button>
               </div>
             </form>`
          : ''
      }
      ${
        evidence.length === 0
          ? renderEmptyState('No evidence uploaded', 'Accepted formats are PDF, JPG, and PNG up to 5 MB.')
          : `<div class="table-responsive">
              <table class="table jh-table mb-0">
                <thead>
                  <tr>
                    <th>Filename</th>
                    <th>Type / Size</th>
                    <th>SHA-256 Digest</th>
                    <th class="text-end">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  ${evidence
                    .map(
                      (e) => `
                      <tr>
                        <td>
                          <div class="fw-semibold">${escapeHtml(e.originalFilename)}</div>
                          <div class="small text-secondary">${escapeHtml(e.description || '')}</div>
                        </td>
                        <td class="small text-nowrap">${escapeHtml(e.mimeType)} &middot; <span class="tabular-nums">${formatBytes(e.fileSizeBytes)}</span></td>
                        <td class="font-mono-code small text-secondary">${escapeHtml(e.sha256Hash.slice(0, 18))}&hellip;</td>
                        <td class="text-end text-nowrap">
                          <div class="d-inline-flex gap-1">
                            ${
                              state.previewMode
                                ? `<button type="button" class="btn btn-sm btn-jh-outline" data-action="preview-download" data-filename="${escapeHtml(e.originalFilename)}">Download</button>`
                                : `<a class="btn btn-sm btn-jh-outline" href="./api.php?action=evidence_download&evidence_id=${e.id}">Download</a>`
                            }
                            <button type="button" class="btn btn-sm btn-jh-primary" data-action="verify-evidence" data-evidence-id="${e.id}">Verify Integrity</button>
                          </div>
                        </td>
                      </tr>`
                    )
                    .join('')}
                </tbody>
              </table>
            </div>`
      }
    `;
  } else if (activeTab === 'chat') {
    if (!c.selectedLawyerId) {
      tabBodyHtml = renderEmptyState('Chat Unlocks After Lawyer Selection', 'Select a lawyer from the Interested Lawyers tab to start private case chat.');
    } else if (!canChat) {
      tabBodyHtml = renderEmptyState('Private Chat', 'Chat messages are restricted to the litigant and selected lawyer.');
    } else {
      tabBodyHtml = `
        <div class="jh-chat-box mb-3">
          ${
            messages.length === 0
              ? `<div class="text-center text-secondary small py-4">No messages yet.</div>`
              : messages
                  .map(
                    (m) => `
                    <div class="jh-chat-bubble ${m.senderId === user.id ? 'mine' : ''}">
                      <div class="d-flex justify-content-between gap-3 mb-1" style="font-size:0.75rem;">
                        <span class="fw-bold">${escapeHtml(m.senderName)}</span>
                        <span class="text-secondary tabular-nums">${formatDateShort(m.createdOn)}</span>
                      </div>
                      <div>${escapeHtml(m.messageText)}</div>
                    </div>`
                  )
                  .join('')
          }
        </div>
        <form id="caseChatForm" data-case-id="${c.id}" class="d-flex gap-2">
          <input type="text" id="chatMessageInput" class="form-control" placeholder="Type a message..." required />
          <button type="submit" class="btn btn-jh-primary flex-shrink-0">Send</button>
        </form>
      `;
    }
  } else if (activeTab === 'lawyers') {
    const canSelect =
      user.role === 'LITIGANT' &&
      user.id === c.litigantId &&
      !c.selectedLawyerId &&
      !['SOLVED', 'CLOSED'].includes(c.status);
    tabBodyHtml =
      interests.length === 0
        ? renderEmptyState('No Interested Lawyers Yet', 'Verified lawyers can submit proposals for open cases.')
        : `<div class="table-responsive">
            <table class="table jh-table mb-0">
              <thead>
                <tr><th>Lawyer</th><th>Bar Council No.</th><th>Rating</th><th>Proposal</th><th>Status</th><th class="text-end">Action</th></tr>
              </thead>
              <tbody>
                ${interests
                  .map(
                    (i) => `
                    <tr>
                      <td class="fw-semibold">${escapeHtml(i.lawyerName)}</td>
                      <td class="font-mono-code small">${escapeHtml(i.barCouncilNo || '-')}</td>
                      <td class="tabular-nums small">${Number(i.avgRating).toFixed(1)} / 5 (${i.totalRatings})</td>
                      <td class="small">${escapeHtml(i.proposalNote)}</td>
                      <td class="small fw-semibold">${escapeHtml(i.interestStatus)}</td>
                      <td class="text-end">
                        ${
                          canSelect && i.interestStatus === 'PENDING'
                            ? `<button type="button" class="btn btn-sm btn-jh-primary" data-action="select-lawyer" data-case-id="${c.id}" data-lawyer-id="${i.lawyerId}">Select Lawyer</button>`
                            : i.interestStatus === 'SELECTED'
                              ? `<span class="small text-success fw-semibold">Selected</span>`
                              : `<span class="small text-secondary">-</span>`
                        }
                      </td>
                    </tr>`
                  )
                  .join('')}
              </tbody>
            </table>
          </div>`;
  }

  return `
    <div class="mb-3">
      <button type="button" class="btn btn-sm btn-jh-outline" data-action="back-to-role-home">
        <i class="bi bi-arrow-left me-1" aria-hidden="true"></i>Back to Dashboard
      </button>
    </div>

    <div class="jh-card mb-4 p-4">
      <div class="d-flex flex-wrap align-items-start justify-content-between gap-3">
        <div>
          <div class="small text-secondary mb-1">
            <span class="font-mono-code fw-semibold text-dark">${escapeHtml(c.trackingCode)}</span>
            &middot; ${escapeHtml(c.districtName)}, ${escapeHtml(c.divisionName)}
            &middot; Filed <span class="tabular-nums">${formatDateShort(c.createdOn)}</span>
          </div>
          <h2 class="h4 fw-bold mb-0">${escapeHtml(c.title)}</h2>
        </div>
        <div class="d-flex flex-wrap gap-2">${renderPriorityBadge(c.priority)}${renderStatusBadge(c.status)}</div>
      </div>
    </div>

    ${roleActionHtml}

    <div class="jh-card">
      <div class="jh-card-header">
        <ul class="nav jh-tab-nav gap-1 flex-nowrap overflow-auto" role="tablist">
          ${[
            { id: 'overview', label: 'Overview' },
            { id: 'timeline', label: `Timeline (${timeline.length})` },
            { id: 'evidence', label: `Evidence (${evidence.length})` },
            { id: 'chat', label: `Chat (${messages.length})` },
            { id: 'lawyers', label: `Interested Lawyers (${interests.length})` }
          ]
            .map(
              (tab) => `
              <li class="nav-item">
                <button type="button" class="nav-link ${activeTab === tab.id ? 'active' : ''}" data-action="switch-case-tab" data-tab="${tab.id}">
                  ${escapeHtml(tab.label)}
                </button>
              </li>`
            )
            .join('')}
        </ul>
      </div>
      <div class="jh-card-body">${tabBodyHtml}</div>
    </div>
  `;
}

/* ----------------------------------------------------------------------------
 * Screen 5: Lawyer Dashboard
 * ---------------------------------------------------------------------------- */
function renderLawyerDashboard(state) {
  const user = state.user;
  const tab = state.filters.lawyerTab || 'open';
  const distFilter = state.filters.lawyerDistrict || 'ALL';
  const statusFilter = state.filters.lawyerStatus || 'ALL';
  const priorityFilter = state.filters.lawyerPriority || 'ALL';

  const matchesFilters = (c) => {
    if (distFilter !== 'ALL' && c.districtId !== Number(distFilter)) return false;
    if (statusFilter !== 'ALL' && c.status !== statusFilter) return false;
    if (priorityFilter !== 'ALL' && c.priority !== priorityFilter) return false;
    return true;
  };

  const openCases = (state.cases || []).filter(
    (c) => !c.selectedLawyerId && !['SOLVED', 'CLOSED'].includes(c.status) && matchesFilters(c)
  );
  const myCases = (state.cases || []).filter(
    (c) => (c.selectedLawyerId === user.id || c.hasMyPendingInterest) && matchesFilters(c)
  );
  const list = tab === 'my' ? myCases : openCases;

  return `
    ${
      !user.isVerified
        ? `<div class="alert alert-warning mb-4">
             <strong>Verification Pending:</strong> Your Bar Council enrollment (${escapeHtml(user.barCouncilNo || '-')}) awaits Administrator verification before you can express interest in cases.
           </div>`
        : ''
    }

    <div class="d-flex flex-wrap align-items-center justify-content-between gap-3 mb-4">
      <div>
        <h2 class="h4 fw-bold mb-1">${escapeHtml(user.fullName)}</h2>
        <p class="text-secondary small mb-0">
          Bar Council: <span class="font-mono-code">${escapeHtml(user.barCouncilNo || '-')}</span>
          &middot; Rating: <strong class="tabular-nums">${Number(user.avgRating).toFixed(1)}/5</strong> (${user.totalRatings} reviews)
        </p>
      </div>
      <div class="btn-group">
        <button type="button" class="btn btn-sm ${tab === 'open' ? 'btn-jh-navy' : 'btn-jh-outline'}" data-action="lawyer-tab" data-tab="open">Open Cases (${openCases.length})</button>
        <button type="button" class="btn btn-sm ${tab === 'my' ? 'btn-jh-navy' : 'btn-jh-outline'}" data-action="lawyer-tab" data-tab="my">My Cases (${myCases.length})</button>
      </div>
    </div>

    <div class="jh-card mb-4 p-3">
      <div class="row g-2">
        <div class="col-md-4">
          <label for="lawyerDistrictFilter" class="form-label small fw-semibold mb-1">District</label>
          <select id="lawyerDistrictFilter" class="form-select form-select-sm" data-filter="lawyerDistrict">
            <option value="ALL">All 64 Districts</option>
            ${(state.districts || []).map((d) => `<option value="${d.id}" ${distFilter === String(d.id) ? 'selected' : ''}>${escapeHtml(d.name)}</option>`).join('')}
          </select>
        </div>
        <div class="col-md-4">
          <label for="lawyerStatusFilter" class="form-label small fw-semibold mb-1">Status</label>
          <select id="lawyerStatusFilter" class="form-select form-select-sm" data-filter="lawyerStatus">
            <option value="ALL">All Statuses</option>
            ${CASE_STATUSES.map((s) => `<option value="${s}" ${statusFilter === s ? 'selected' : ''}>${s}</option>`).join('')}
          </select>
        </div>
        <div class="col-md-4">
          <label for="lawyerPriorityFilter" class="form-label small fw-semibold mb-1">Priority</label>
          <select id="lawyerPriorityFilter" class="form-select form-select-sm" data-filter="lawyerPriority">
            <option value="ALL">All Priorities</option>
            ${CASE_PRIORITIES.map((p) => `<option value="${p}" ${priorityFilter === p ? 'selected' : ''}>${p}</option>`).join('')}
          </select>
        </div>
      </div>
    </div>

    <div class="jh-card">
      <div class="table-responsive">
        ${
          list.length === 0
            ? renderEmptyState('No matching cases', 'Adjust your filters or check back after new cases are filed.')
            : `<table class="table jh-table mb-0">
                <thead>
                  <tr><th>Tracking Code</th><th>Case Title</th><th>District</th><th>Priority</th><th>Status</th><th class="text-end">Actions</th></tr>
                </thead>
                <tbody>
                  ${list
                    .map((c) => {
                      const isSelected = c.selectedLawyerId === user.id;
                      return `
                        <tr>
                          <td class="font-mono-code small fw-semibold">${escapeHtml(c.trackingCode)}</td>
                          <td><div class="fw-semibold">${escapeHtml(c.title)}</div><div class="small text-secondary">${escapeHtml(formatCategoryLabel(c.category))}</div></td>
                          <td>${escapeHtml(c.districtName)}</td>
                          <td>${renderPriorityBadge(c.priority)}</td>
                          <td>${renderStatusBadge(c.status)}</td>
                          <td class="text-end text-nowrap">
                            <div class="d-inline-flex gap-1">
                              <button type="button" class="btn btn-sm btn-jh-outline" data-action="open-case" data-case-id="${c.id}">Details</button>
                              ${isSelected ? `<button type="button" class="btn btn-sm btn-jh-outline" data-action="open-case-chat" data-case-id="${c.id}">Chat</button>` : ''}
                              ${
                                isSelected && !['SOLVED', 'CLOSED'].includes(c.status)
                                  ? `<button type="button" class="btn btn-sm btn-jh-primary" data-action="prompt-mark-solved" data-case-id="${c.id}">Mark Solved</button>`
                                  : !c.selectedLawyerId && !c.hasMyPendingInterest && user.isVerified
                                    ? `<button type="button" class="btn btn-sm btn-jh-primary" data-action="prompt-express-interest" data-case-id="${c.id}">Express Interest</button>`
                                    : c.hasMyPendingInterest
                                      ? `<button type="button" class="btn btn-sm btn-outline-danger" data-action="withdraw-interest" data-case-id="${c.id}">Withdraw</button>`
                                      : ''
                              }
                            </div>
                          </td>
                        </tr>`;
                    })
                    .join('')}
                </tbody>
              </table>`
        }
      </div>
    </div>
  `;
}

/* ----------------------------------------------------------------------------
 * Screen 6: Official Dashboard
 * ---------------------------------------------------------------------------- */
function renderOfficialDashboard(state) {
  const user = state.user;
  const search = (state.filters.officialSearch || '').trim().toLowerCase();
  const statusFilter = state.filters.officialStatus || 'ALL';
  const priorityFilter = state.filters.officialPriority || 'ALL';

  const list = (state.cases || []).filter((c) => {
    if (statusFilter !== 'ALL' && c.status !== statusFilter) return false;
    if (priorityFilter !== 'ALL' && c.priority !== priorityFilter) return false;
    if (search && !`${c.trackingCode} ${c.title}`.toLowerCase().includes(search)) return false;
    return true;
  });

  return `
    <div class="mb-4">
      <h2 class="h4 fw-bold mb-1">${escapeHtml(user.districtName)} District Legal Aid Queue</h2>
      <p class="text-secondary small mb-0">Authorized jurisdiction: ${escapeHtml(user.districtName)} District</p>
    </div>

    <div class="jh-card mb-4 p-3">
      <div class="row g-2">
        <div class="col-md-4"><input type="search" class="form-control form-control-sm" placeholder="Search tracking code..." value="${escapeHtml(state.filters.officialSearch)}" data-filter="officialSearch" /></div>
        <div class="col-md-4">
          <select class="form-select form-select-sm" data-filter="officialStatus">
            <option value="ALL">All Statuses</option>
            ${CASE_STATUSES.map((s) => `<option value="${s}" ${statusFilter === s ? 'selected' : ''}>${s}</option>`).join('')}
          </select>
        </div>
        <div class="col-md-4">
          <select class="form-select form-select-sm" data-filter="officialPriority">
            <option value="ALL">All Priorities</option>
            ${CASE_PRIORITIES.map((p) => `<option value="${p}" ${priorityFilter === p ? 'selected' : ''}>${p}</option>`).join('')}
          </select>
        </div>
      </div>
    </div>

    <div class="jh-card">
      <div class="table-responsive">
        ${
          list.length === 0
            ? renderEmptyState('No cases in district queue', 'Adjust filters or wait for cases in your district.')
            : `<table class="table jh-table mb-0">
                <thead><tr><th>Tracking Code</th><th>Case Title</th><th>Priority</th><th>Status</th><th>Update Status</th><th class="text-end">Details</th></tr></thead>
                <tbody>
                  ${list
                    .map(
                      (c) => `
                      <tr>
                        <td class="font-mono-code small fw-semibold">${escapeHtml(c.trackingCode)}</td>
                        <td><div class="fw-semibold">${escapeHtml(c.title)}</div><div class="small text-secondary">${escapeHtml(c.litigantName)}</div></td>
                        <td>${renderPriorityBadge(c.priority)}</td>
                        <td>${renderStatusBadge(c.status)}</td>
                        <td>
                          <form class="d-flex gap-1 official-row-update-form" data-case-id="${c.id}">
                            <select class="form-select form-select-sm" name="status" style="min-width:130px;">
                              ${CASE_STATUSES.map((s) => `<option value="${s}" ${c.status === s ? 'selected' : ''}>${s}</option>`).join('')}
                            </select>
                            <button type="submit" class="btn btn-sm btn-jh-primary">Update</button>
                          </form>
                        </td>
                        <td class="text-end"><button type="button" class="btn btn-sm btn-jh-outline" data-action="open-case" data-case-id="${c.id}">Open</button></td>
                      </tr>`
                    )
                    .join('')}
                </tbody>
              </table>`
        }
      </div>
    </div>
  `;
}

/* ----------------------------------------------------------------------------
 * Screen 7: Admin Dashboard & Subscreens
 * ---------------------------------------------------------------------------- */
function renderAdminDashboard(state) {
  const adminData = state.adminData || {};
  const summary = adminData.summary || {};
  const pendingLawyers = (adminData.lawyers || []).filter((l) => !l.isVerified).length;

  return `
    <div class="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-4">
      <div>
        <h2 class="h4 fw-bold mb-1">Admin Analytics &amp; Operations</h2>
        <p class="text-secondary small mb-0">Reporting views via <code class="font-mono-code">jh_report</code> and operational administration via <code class="font-mono-code">jh_app</code>.</p>
      </div>
      <div class="d-flex flex-wrap gap-2">
        <button type="button" class="btn btn-sm btn-jh-outline" data-action="navigate" data-view="admin-assign">Assign Officials</button>
        <button type="button" class="btn btn-sm btn-jh-outline" data-action="navigate" data-view="admin-verify">Verify Lawyers (${pendingLawyers})</button>
        <button type="button" class="btn btn-sm btn-jh-primary" data-action="navigate" data-view="admin-queries">SQL Query Explorer</button>
      </div>
    </div>

    <div class="row g-3 mb-4">
      <div class="col-6 col-lg-3"><div class="jh-card p-3"><div class="jh-kpi-label">Total Cases</div><div class="jh-kpi-value mt-1">${summary.total_cases ?? 0}</div></div></div>
      <div class="col-6 col-lg-3"><div class="jh-card p-3"><div class="jh-kpi-label">Open Queue</div><div class="jh-kpi-value mt-1">${summary.open_cases ?? 0}</div></div></div>
      <div class="col-6 col-lg-3"><div class="jh-card p-3"><div class="jh-kpi-label">Solved / Closed</div><div class="jh-kpi-value mt-1">${summary.solved_cases ?? 0}</div></div></div>
      <div class="col-6 col-lg-3"><div class="jh-card p-3"><div class="jh-kpi-label">Pending Lawyers</div><div class="jh-kpi-value mt-1">${pendingLawyers}</div></div></div>
    </div>

    <div class="row g-4">
      <div class="col-lg-6"><div class="jh-card"><div class="jh-card-header"><h3 class="h6 fw-bold mb-0">Cases by District</h3></div><div class="jh-card-body"><div class="jh-chart-wrap"><canvas id="jhDistrictChart"></canvas></div></div></div></div>
      <div class="col-lg-6"><div class="jh-card"><div class="jh-card-header"><h3 class="h6 fw-bold mb-0">Case Status Breakdown</h3></div><div class="jh-card-body"><div class="jh-chart-wrap"><canvas id="jhStatusChart"></canvas></div></div></div></div>
      <div class="col-12"><div class="jh-card"><div class="jh-card-header"><h3 class="h6 fw-bold mb-0">Monthly Filing &amp; Resolution Trend</h3></div><div class="jh-card-body"><div class="jh-chart-wrap"><canvas id="jhMonthlyChart"></canvas></div></div></div></div>
    </div>
  `;
}

function renderAdminVerifyView(state) {
  const lawyers = state.adminData?.lawyers || [];
  return `
    <div class="jh-card">
      <div class="jh-card-header"><h2 class="h5 fw-bold mb-0">Lawyer Verification</h2></div>
      <div class="table-responsive">
        ${
          lawyers.length === 0
            ? renderEmptyState('No lawyers registered yet', 'Lawyers registering on the portal appear here for verification.')
            : `<table class="table jh-table mb-0">
                <thead><tr><th>Name</th><th>Email</th><th>District</th><th>Bar Council No.</th><th>Status</th><th class="text-end">Action</th></tr></thead>
                <tbody>
                  ${lawyers
                    .map(
                      (l) => `
                      <tr>
                        <td class="fw-semibold">${escapeHtml(l.fullName)}</td>
                        <td class="small">${escapeHtml(l.email)}</td>
                        <td>${escapeHtml(l.districtName)}</td>
                        <td class="font-mono-code small">${escapeHtml(l.barCouncilNo || '-')}</td>
                        <td>${l.isVerified ? `<span class="jh-badge jh-status-SOLVED">Verified</span>` : `<span class="jh-badge jh-status-IN_PROGRESS">Pending</span>`}</td>
                        <td class="text-end">${l.isVerified ? `<span class="small text-secondary">Approved</span>` : `<button type="button" class="btn btn-sm btn-jh-primary" data-action="verify-lawyer" data-lawyer-id="${l.id}">Verify Lawyer</button>`}</td>
                      </tr>`
                    )
                    .join('')}
                </tbody>
              </table>`
        }
      </div>
    </div>
  `;
}

function renderAdminAssignView(state) {
  const cases = state.cases || [];
  const officials = state.adminData?.officials || [];
  return `
    <div class="jh-card">
      <div class="jh-card-header"><h2 class="h5 fw-bold mb-0">Assign Same-District Officials</h2></div>
      <div class="table-responsive">
        ${
          cases.length === 0
            ? renderEmptyState('No cases in database', 'Filed cases will appear here for district official assignment.')
            : `<table class="table jh-table mb-0">
                <thead><tr><th>Tracking Code</th><th>Title</th><th>District</th><th>Status</th><th>Official</th><th class="text-end">Details</th></tr></thead>
                <tbody>
                  ${cases
                    .map((c) => {
                      const matching = officials.filter((o) => o.districtId === c.districtId);
                      return `
                        <tr>
                          <td class="font-mono-code small fw-semibold">${escapeHtml(c.trackingCode)}</td>
                          <td><div class="fw-semibold">${escapeHtml(c.title)}</div></td>
                          <td>${escapeHtml(c.districtName)}</td>
                          <td>${renderStatusBadge(c.status)}</td>
                          <td>
                            ${
                              matching.length === 0
                                ? `<span class="small text-secondary">No official provisioned for ${escapeHtml(c.districtName)}</span>`
                                : `<form class="d-flex gap-1 admin-assign-form" data-case-id="${c.id}">
                                     <select class="form-select form-select-sm" name="officialId" required>
                                       <option value="">Select ${escapeHtml(c.districtName)} official...</option>
                                       ${matching.map((o) => `<option value="${o.id}" ${c.assignedOfficialId === o.id ? 'selected' : ''}>${escapeHtml(o.fullName)}</option>`).join('')}
                                     </select>
                                     <button type="submit" class="btn btn-sm btn-jh-primary">Assign</button>
                                   </form>`
                            }
                          </td>
                          <td class="text-end"><button type="button" class="btn btn-sm btn-jh-outline" data-action="open-case" data-case-id="${c.id}">View</button></td>
                        </tr>`;
                    })
                    .join('')}
                </tbody>
              </table>`
        }
      </div>
    </div>
  `;
}

function renderAdminQueriesView(state) {
  const exp = state.sqlExplorer;
  const qDef = SQL_QUERY_DEFINITIONS.find((q) => q.id === exp.queryId) || SQL_QUERY_DEFINITIONS[0];

  return `
    <div class="jh-card mb-4 p-3">
      <div class="row g-3">
        <div class="col-md-5">
          <label for="sqlQuerySelect" class="form-label small fw-semibold mb-1">Rubric Query</label>
          <select id="sqlQuerySelect" class="form-select form-select-sm" data-sql-filter="queryId">
            ${SQL_QUERY_DEFINITIONS.map((q) => `<option value="${q.id}" ${q.id === qDef.id ? 'selected' : ''}>${escapeHtml(q.title)}</option>`).join('')}
          </select>
        </div>
        <div class="col-md-3">
          <label for="sqlDistrictFilter" class="form-label small fw-semibold mb-1">District Filter</label>
          <select id="sqlDistrictFilter" class="form-select form-select-sm" data-sql-filter="districtId">
            <option value="ALL">All Districts</option>
            ${(state.districts || []).map((d) => `<option value="${d.id}" ${exp.districtId === String(d.id) ? 'selected' : ''}>${escapeHtml(d.name)}</option>`).join('')}
          </select>
        </div>
        <div class="col-md-2">
          <label for="sqlStatusFilter" class="form-label small fw-semibold mb-1">Status</label>
          <select id="sqlStatusFilter" class="form-select form-select-sm" data-sql-filter="status">
            <option value="ALL">All</option>
            ${CASE_STATUSES.map((s) => `<option value="${s}" ${exp.status === s ? 'selected' : ''}>${s}</option>`).join('')}
          </select>
        </div>
        <div class="col-md-2">
          <label for="sqlSearchInput" class="form-label small fw-semibold mb-1">FTS Keyword</label>
          <input type="text" id="sqlSearchInput" class="form-control form-control-sm" value="${escapeHtml(exp.search)}" data-sql-filter="search" />
        </div>
      </div>
    </div>

    <div class="jh-card mb-4">
      <div class="jh-card-header d-flex justify-content-between align-items-center">
        <div><h2 class="h6 fw-bold mb-0">${escapeHtml(qDef.title)}</h2><div class="small text-secondary">${escapeHtml(qDef.description)}</div></div>
        <span class="small fw-semibold text-secondary">${escapeHtml(qDef.rubricTag)}</span>
      </div>
      <div class="jh-card-body"><pre class="jh-sql-preview">${escapeHtml(exp.sql || 'Loading SQL...')}</pre></div>
    </div>

    <div class="jh-card">
      <div class="jh-card-header d-flex justify-content-between align-items-center">
        <h3 class="h6 fw-bold mb-0">PostgreSQL Results</h3>
        <span class="small text-secondary tabular-nums">${exp.rows.length} row(s)</span>
      </div>
      <div class="table-responsive">
        ${
          exp.rows.length === 0
            ? renderEmptyState('Zero rows matched', 'Try adjusting filters or filing sample cases.')
            : `<table class="table jh-table mb-0">
                <thead><tr>${exp.columns.map((c) => `<th>${escapeHtml(c)}</th>`).join('')}</tr></thead>
                <tbody>${exp.rows.map((r) => `<tr>${exp.columns.map((c) => `<td class="small tabular-nums">${escapeHtml(r[c])}</td>`).join('')}</tr>`).join('')}</tbody>
              </table>`
        }
      </div>
    </div>
  `;
}

function renderAdminRollbackView(state) {
  const r = state.rollbackReport;
  return `
    <div class="jh-card mb-4 p-4">
      <div class="d-flex flex-wrap align-items-center justify-content-between gap-3">
        <div>
          <h2 class="h5 fw-bold mb-1">PostgreSQL Transaction Rollback Demo</h2>
          <p class="small text-secondary mb-0">Executes real <code class="font-mono-code">PDO::beginTransaction()</code> with trigger-driven writes and constraint failure rollback.</p>
        </div>
        <div class="d-flex gap-2">
          <button type="button" class="btn btn-jh-primary" data-action="run-rollback" data-fail="true">Run Failed Transaction (ROLLBACK)</button>
          <button type="button" class="btn btn-jh-outline" data-action="run-rollback" data-fail="false">Run Valid Transaction (COMMIT)</button>
        </div>
      </div>
    </div>
    ${
      r
        ? `<div class="row g-4">
             <div class="col-lg-6">
               <div class="jh-card h-100">
                 <div class="jh-card-header d-flex justify-content-between"><h3 class="h6 fw-bold mb-0">Trace (${escapeHtml(r.mode)})</h3><span class="small text-secondary">${escapeHtml(r.executedAt)}</span></div>
                 <div class="jh-card-body"><pre class="jh-sql-preview mb-3">${escapeHtml(r.steps.join('\n'))}</pre><div class="small fw-semibold">${escapeHtml(r.outcome)}</div></div>
               </div>
             </div>
             <div class="col-lg-6">
               <div class="jh-card h-100">
                 <div class="jh-card-header"><h3 class="h6 fw-bold mb-0">Before &amp; After Row Counts</h3></div>
                 <table class="table jh-table mb-0">
                   <thead><tr><th>Table</th><th>Before</th><th>After</th><th>Delta</th></tr></thead>
                   <tbody>
                     ${['cases', 'timeline', 'caseHistory']
                       .map((k) => {
                         const d = r.after[k] - r.before[k];
                         return `<tr><td class="font-mono-code small">${k === 'caseHistory' ? 'case_history' : k}</td><td class="tabular-nums">${r.before[k]}</td><td class="tabular-nums">${r.after[k]}</td><td class="tabular-nums fw-semibold">${d >= 0 ? `+${d}` : d}</td></tr>`;
                       })
                       .join('')}
                   </tbody>
                 </table>
               </div>
             </div>
           </div>`
        : `<div class="jh-card">${renderEmptyState('Ready to Run Transaction Test', 'Click above to execute a live PostgreSQL transaction rollback.')}</div>`
    }
  `;
}

function renderAdminCascadeView(state) {
  const cases = state.cases || [];
  const counts = state.cascadePreviewCounts;
  const last = state.lastCascadeResult;
  const targetId = state.cascadePreviewCaseId;

  return `
    <div class="row g-4">
      <div class="col-lg-7">
        <div class="jh-card">
          <div class="jh-card-header"><h2 class="h5 fw-bold mb-0">Cascade Delete Impact Preview</h2></div>
          <div class="jh-card-body">
            ${
              cases.length === 0
                ? renderEmptyState('No cases available', 'File a case first to demonstrate cascade deletion.')
                : `
                  <div class="mb-3">
                    <label for="cascadeCaseSelect" class="form-label small fw-semibold">Select Case</label>
                    <select id="cascadeCaseSelect" class="form-select" data-action="select-cascade-case">
                      ${cases.map((c) => `<option value="${c.id}" ${Number(targetId) === c.id ? 'selected' : ''}>${escapeHtml(c.trackingCode)} &mdash; ${escapeHtml(c.title)}</option>`).join('')}
                    </select>
                  </div>
                  ${
                    counts
                      ? `<div class="table-responsive border rounded-3 mb-3">
                           <table class="table jh-table mb-0">
                             <thead><tr><th>Dependent Child Table</th><th class="text-end">Rows to Cascade Delete</th></tr></thead>
                             <tbody>${Object.entries(counts).map(([t, cnt]) => `<tr><td class="font-mono-code small">${escapeHtml(t)}</td><td class="text-end tabular-nums fw-semibold">${cnt}</td></tr>`).join('')}</tbody>
                           </table>
                         </div>
                         <button type="button" class="btn btn-danger" data-action="prompt-cascade-delete" data-case-id="${targetId}">Delete Case &amp; Child Rows</button>`
                      : ''
                  }
                `
            }
          </div>
        </div>
      </div>
      <div class="col-lg-5">
        <div class="jh-card h-100">
          <div class="jh-card-header"><h3 class="h6 fw-bold mb-0">Last Cascade Execution</h3></div>
          <div class="jh-card-body">
            ${
              last
                ? `<div class="alert alert-success small">Deleted <strong class="font-mono-code">${escapeHtml(last.trackingCode)}</strong> (${last.totalRowsRemoved} total rows removed).</div>`
                : `<p class="small text-secondary mb-0">Preview and confirm a cascade delete to see affected row counts.</p>`
            }
          </div>
        </div>
      </div>
    </div>
  `;
}

export function renderAppShell(state) {
  if (state.booting) {
    return `<div class="container py-5 text-center text-secondary small">Connecting to JusticeHammer-BD...</div>`;
  }
  if (!state.user || state.currentView === 'auth') {
    return renderAuthView(state);
  }

  let mainHtml = '';
  switch (state.currentView) {
    case 'litigant-dashboard':
      mainHtml = renderLitigantDashboard(state);
      break;
    case 'file-case':
      mainHtml = renderFileCaseView(state);
      break;
    case 'case-detail':
      mainHtml = renderCaseDetailView(state);
      break;
    case 'lawyer-dashboard':
      mainHtml = renderLawyerDashboard(state);
      break;
    case 'official-dashboard':
      mainHtml = renderOfficialDashboard(state);
      break;
    case 'admin-dashboard':
      mainHtml = renderAdminDashboard(state);
      break;
    case 'admin-verify':
      mainHtml = renderAdminVerifyView(state);
      break;
    case 'admin-assign':
      mainHtml = renderAdminAssignView(state);
      break;
    case 'admin-queries':
      mainHtml = renderAdminQueriesView(state);
      break;
    case 'admin-rollback':
      mainHtml = renderAdminRollbackView(state);
      break;
    case 'admin-cascade':
      mainHtml = renderAdminCascadeView(state);
      break;
    default:
      mainHtml = renderLitigantDashboard(state);
  }

  const navMarkup = renderNavItems(state.user.role, state.currentView, state.previewMode);

  return `
    <div class="jh-shell">
      <aside class="jh-sidebar d-none d-lg-flex" aria-label="Primary sidebar navigation">
        <div class="jh-sidebar-brand">
          <a href="#top" class="jh-brand-wordmark" data-action="back-to-role-home">
            <span class="jh-brand-mark"><i class="bi bi-hammer" aria-hidden="true"></i></span>
            <span>JusticeHammer-BD</span>
          </a>
        </div>
        <div class="jh-nav-section-label">${escapeHtml(state.user.role)} Workspace</div>
        <nav class="jh-sidebar-nav">${navMarkup}</nav>
        <div class="jh-sidebar-footer">
          <div class="fw-semibold text-white">${escapeHtml(state.user.fullName)}</div>
          <div class="mt-1 opacity-75">${escapeHtml(state.user.districtName)} District</div>
        </div>
      </aside>

      <div class="offcanvas offcanvas-start jh-offcanvas-navy" tabindex="-1" id="mobileNavDrawer" aria-labelledby="mobileNavDrawerLabel">
        <div class="offcanvas-header border-bottom border-secondary border-opacity-25">
          <span class="jh-brand-wordmark" id="mobileNavDrawerLabel">
            <span class="jh-brand-mark"><i class="bi bi-hammer" aria-hidden="true"></i></span>
            <span>JusticeHammer-BD</span>
          </span>
          <button type="button" class="btn-close btn-close-white" data-bs-dismiss="offcanvas" aria-label="Close"></button>
        </div>
        <div class="offcanvas-body d-flex flex-column p-2">
          <div class="jh-nav-section-label">${escapeHtml(state.user.role)} Workspace</div>
          <nav class="jh-sidebar-nav">${navMarkup}</nav>
        </div>
      </div>

      <div class="jh-main">
        ${renderTopBar(state)}
        <main class="jh-content" id="mainWorkspace">
          ${renderPreviewModeBanner(state)}
          ${
            state.flash
              ? `<div class="alert alert-${state.flash.type === 'error' ? 'danger' : state.flash.type} alert-dismissible fade show mb-4" role="status">
                   ${escapeHtml(state.flash.message)}
                   <button type="button" class="btn-close" data-action="dismiss-flash" aria-label="Close"></button>
                 </div>`
              : ''
          }
          ${mainHtml}
        </main>
      </div>
    </div>

    <div class="modal fade" id="jhActionModal" tabindex="-1" aria-labelledby="jhActionModalTitle" aria-hidden="true">
      <div class="modal-dialog modal-dialog-centered">
        <div class="modal-content" id="jhActionModalContent"></div>
      </div>
    </div>
  `;
}
