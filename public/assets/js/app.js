/* ============================================================================
 * File: public/assets/js/app.js
 * Purpose: Live application controller binding UI events to PHP 8 / PostgreSQL
 *          API endpoints via store.js.
 * Author: [Your Name / DIU ID]
 * ============================================================================ */

import {
  assignOfficialOnServer,
  bootstrapApp,
  clearFlash,
  executeCascadeDeleteOnServer,
  expressInterestOnServer,
  fileCaseOnServer,
  getState,
  loadCascadePreview,
  loginAccount,
  logoutAccount,
  markAllNotificationsReadOnServer,
  markNotificationReadOnServer,
  markSolvedOnServer,
  navigateTo,
  officialUpdateOnServer,
  openCaseDetail,
  openPreviewDashboard,
  registerAccount,
  runRollbackDemoOnServer,
  runSqlExplorerQuery,
  selectLawyerOnServer,
  sendChatOnServer,
  setActiveCaseTab,
  setFlash,
  submitRatingOnServer,
  subscribe,
  switchPreviewRole,
  updateFilter,
  uploadCaseEvidence,
  verifyEvidenceOnServer,
  verifyLawyerOnServer,
  withdrawInterestOnServer
} from './store.js';
import { destroyAllCharts, renderAdminCharts } from './charts.js';
import { escapeHtml, renderAppShell } from './ui-components.js';

let booted = false;

function closeMobileDrawerIfOpen() {
  const drawerEl = document.getElementById('mobileNavDrawer');
  if (drawerEl && window.bootstrap) {
    const inst = window.bootstrap.Offcanvas.getInstance(drawerEl);
    if (inst) inst.hide();
  }
}

function showModal(html) {
  const modalEl = document.getElementById('jhActionModal');
  const contentEl = document.getElementById('jhActionModalContent');
  if (!modalEl || !contentEl || !window.bootstrap) return;
  contentEl.innerHTML = html;
  window.bootstrap.Modal.getOrCreateInstance(modalEl).show();
}

function hideModal() {
  const modalEl = document.getElementById('jhActionModal');
  if (!modalEl || !window.bootstrap) return;
  const inst = window.bootstrap.Modal.getInstance(modalEl);
  if (inst) inst.hide();
}

function showValidationBanner(containerId, errorMsg) {
  const el = document.getElementById(containerId);
  if (!el) return;
  el.innerHTML = `<div class="alert alert-danger py-2 small mb-0" role="alert">${escapeHtml(errorMsg)}</div>`;
}

function render() {
  const root = document.getElementById('appRoot');
  if (!root) return;

  const activeEl = document.activeElement;
  const focusFilter = activeEl?.dataset?.filter || activeEl?.dataset?.sqlFilter || null;
  const focusAttr = activeEl?.dataset?.sqlFilter ? 'data-sql-filter' : 'data-filter';
  const selStart = typeof activeEl?.selectionStart === 'number' ? activeEl.selectionStart : null;
  const selEnd = typeof activeEl?.selectionEnd === 'number' ? activeEl.selectionEnd : null;

  const state = getState();
  destroyAllCharts();
  root.innerHTML = renderAppShell(state);

  if (state.currentView === 'admin-dashboard' && state.adminData) {
    renderAdminCharts(state.adminData);
  }

  if (focusFilter) {
    const restored = root.querySelector(`[${focusAttr}="${focusFilter}"]`);
    if (restored) {
      restored.focus();
      if (selStart !== null && typeof restored.setSelectionRange === 'function') {
        restored.setSelectionRange(selStart, selEnd);
      }
    }
  }
}

function bindEvents() {
  const root = document.getElementById('appRoot');
  if (!root) return;

  root.addEventListener('click', async (event) => {
    const btn = event.target.closest('[data-action]');
    if (!btn) return;
    const action = btn.dataset.action;

    try {
      if (action === 'navigate') {
        event.preventDefault();
        closeMobileDrawerIfOpen();
        await navigateTo(btn.dataset.view);
        return;
      }

      if (action === 'back-to-role-home') {
        event.preventDefault();
        closeMobileDrawerIfOpen();
        const role = getState().user?.role;
        const homeMap = {
          LITIGANT: 'litigant-dashboard',
          LAWYER: 'lawyer-dashboard',
          OFFICIAL: 'official-dashboard',
          ADMIN: 'admin-dashboard'
        };
        await navigateTo(homeMap[role] || 'litigant-dashboard');
        return;
      }

      if (action === 'logout') {
        closeMobileDrawerIfOpen();
        await logoutAccount();
        return;
      }

      if (action === 'open-auth') {
        closeMobileDrawerIfOpen();
        await navigateTo('auth');
        return;
      }

      if (action === 'open-preview-dashboard') {
        closeMobileDrawerIfOpen();
        await openPreviewDashboard();
        return;
      }

      if (action === 'preview-download') {
        setFlash('info', `Preview mode: "${btn.dataset.filename}" download is simulated (live PHP streams private storage files).`);
        return;
      }

      if (action === 'open-case') {
        await openCaseDetail(btn.dataset.caseId, 'overview');
        return;
      }

      if (action === 'open-case-chat') {
        await openCaseDetail(btn.dataset.caseId, 'chat');
        return;
      }

      if (action === 'switch-case-tab') {
        setActiveCaseTab(btn.dataset.tab);
        return;
      }

      if (action === 'lawyer-tab') {
        updateFilter('lawyerTab', btn.dataset.tab);
        return;
      }

      if (action === 'verify-evidence') {
        await verifyEvidenceOnServer(btn.dataset.evidenceId);
        return;
      }

      if (action === 'select-lawyer') {
        await selectLawyerOnServer(btn.dataset.caseId, btn.dataset.lawyerId);
        return;
      }

      if (action === 'withdraw-interest') {
        await withdrawInterestOnServer(btn.dataset.caseId);
        return;
      }

      if (action === 'verify-lawyer') {
        await verifyLawyerOnServer(btn.dataset.lawyerId);
        return;
      }

      if (action === 'mark-all-read') {
        await markAllNotificationsReadOnServer();
        return;
      }

      if (action === 'open-notification') {
        await markNotificationReadOnServer(btn.dataset.id);
        if (btn.dataset.caseId) {
          await openCaseDetail(btn.dataset.caseId, 'overview');
        }
        return;
      }

      if (action === 'dismiss-flash') {
        clearFlash();
        return;
      }

      if (action === 'pick-rating') {
        const score = Number(btn.dataset.score);
        const hidden = document.getElementById('ratingScoreInput');
        const label = document.getElementById('pickedRatingLabel');
        if (hidden) hidden.value = String(score);
        if (label) label.textContent = `${score} out of 5 stars selected`;
        root.querySelectorAll('[data-action="pick-rating"]').forEach((starBtn) => {
          starBtn.classList.toggle('selected', Number(starBtn.dataset.score) <= score);
        });
        return;
      }

      if (action === 'run-rollback') {
        await runRollbackDemoOnServer(btn.dataset.fail === 'true');
        return;
      }

      if (action === 'prompt-express-interest') {
        const cid = btn.dataset.caseId;
        showModal(`
          <form id="modalExpressInterestForm" data-case-id="${escapeHtml(cid)}">
            <div class="modal-header">
              <h2 class="modal-title h6 fw-bold" id="jhActionModalTitle">Express Legal Interest</h2>
              <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>
            </div>
            <div class="modal-body">
              <div id="modalInterestFeedback" class="mb-2"></div>
              <label for="modalProposalInput" class="form-label small fw-semibold">Proposal Note</label>
              <textarea id="modalProposalInput" class="form-control" rows="3" placeholder="Summarize your experience and legal approach..." required></textarea>
            </div>
            <div class="modal-footer">
              <button type="button" class="btn btn-sm btn-jh-outline" data-bs-dismiss="modal">Cancel</button>
              <button type="submit" class="btn btn-sm btn-jh-primary">Submit Interest</button>
            </div>
          </form>
        `);
        return;
      }

      if (action === 'prompt-mark-solved') {
        const cid = btn.dataset.caseId;
        showModal(`
          <form id="modalMarkSolvedForm" data-case-id="${escapeHtml(cid)}">
            <div class="modal-header">
              <h2 class="modal-title h6 fw-bold" id="jhActionModalTitle">Confirm Mark as Solved</h2>
              <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>
            </div>
            <div class="modal-body">
              <label for="modalResolutionNote" class="form-label small fw-semibold">Resolution Summary</label>
              <textarea id="modalResolutionNote" class="form-control" rows="3" placeholder="Document how the case was resolved..." required></textarea>
            </div>
            <div class="modal-footer">
              <button type="button" class="btn btn-sm btn-jh-outline" data-bs-dismiss="modal">Cancel</button>
              <button type="submit" class="btn btn-sm btn-jh-primary">Confirm Solved</button>
            </div>
          </form>
        `);
        return;
      }

      if (action === 'prompt-cascade-delete') {
        const cid = btn.dataset.caseId;
        const counts = getState().cascadePreviewCounts || {};
        const childTotal = Object.values(counts).reduce((a, b) => a + Number(b), 0);
        showModal(`
          <div class="modal-header">
            <h2 class="modal-title h6 fw-bold text-danger" id="jhActionModalTitle">Confirm Permanent Cascade Delete</h2>
            <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>
          </div>
          <div class="modal-body">
            <p class="small mb-0">This will permanently delete the selected case and <strong class="tabular-nums">${childTotal}</strong> dependent child row(s) in PostgreSQL.</p>
          </div>
          <div class="modal-footer">
            <button type="button" class="btn btn-sm btn-jh-outline" data-bs-dismiss="modal">Cancel</button>
            <button type="button" class="btn btn-sm btn-danger" id="confirmCascadeDeleteBtn" data-case-id="${escapeHtml(cid)}">Confirm Permanent Delete</button>
          </div>
        `);
      }
    } catch (err) {
      setFlash('error', err.message);
    }
  });

  root.addEventListener('click', async (event) => {
    const confirmBtn = event.target.closest('#confirmCascadeDeleteBtn');
    if (!confirmBtn) return;
    try {
      await executeCascadeDeleteOnServer(confirmBtn.dataset.caseId);
      hideModal();
    } catch (err) {
      hideModal();
      setFlash('error', err.message);
    }
  });

  root.addEventListener('change', async (event) => {
    const target = event.target;
    if (target.dataset?.action === 'switch-preview-role') {
      await switchPreviewRole(target.value);
      return;
    }
    if (target.id === 'regRole') {
      const group = document.getElementById('regBarCouncilGroup');
      if (group) group.classList.toggle('d-none', target.value !== 'LAWYER');
      return;
    }
    if (target.dataset?.action === 'select-cascade-case') {
      try {
        await loadCascadePreview(target.value);
      } catch (err) {
        setFlash('error', err.message);
      }
      return;
    }
    if (target.dataset?.sqlFilter) {
      try {
        await runSqlExplorerQuery({ [target.dataset.sqlFilter]: target.value });
      } catch (err) {
        setFlash('error', err.message);
      }
      return;
    }
    if (target.dataset?.filter) {
      updateFilter(target.dataset.filter, target.value);
    }
  });

  root.addEventListener('input', async (event) => {
    const target = event.target;
    if (target.dataset?.filter && target.tagName === 'INPUT') {
      updateFilter(target.dataset.filter, target.value);
      return;
    }
    if (target.dataset?.sqlFilter && target.tagName === 'INPUT') {
      try {
        await runSqlExplorerQuery({ [target.dataset.sqlFilter]: target.value });
      } catch (err) {
        setFlash('error', err.message);
      }
    }
  });

  root.addEventListener('submit', async (event) => {
    const form = event.target;
    event.preventDefault();

    try {
      if (form.id === 'realLoginForm') {
        const email = document.getElementById('loginEmail')?.value || '';
        const password = document.getElementById('loginPassword')?.value || '';
        try {
          await loginAccount(email, password);
        } catch (err) {
          showValidationBanner('loginFormFeedback', err.message);
        }
        return;
      }

      if (form.id === 'realRegisterForm') {
        try {
          await registerAccount({
            role: document.getElementById('regRole')?.value,
            districtId: document.getElementById('regDistrict')?.value,
            fullName: document.getElementById('regFullName')?.value,
            phone: document.getElementById('regPhone')?.value,
            email: document.getElementById('regEmail')?.value,
            password: document.getElementById('regPassword')?.value,
            barCouncilNo: document.getElementById('regBarCouncil')?.value
          });
        } catch (err) {
          showValidationBanner('registerFormFeedback', err.message);
        }
        return;
      }

      if (form.id === 'fileCaseForm') {
        const fd = new FormData();
        fd.append('title', document.getElementById('caseTitleInput')?.value || '');
        fd.append('districtId', document.getElementById('caseDistrictSelect')?.value || '');
        fd.append('category', document.getElementById('caseCategorySelect')?.value || 'OTHER');
        fd.append('incidentDate', document.getElementById('caseIncidentDate')?.value || '');
        fd.append('priority', document.getElementById('casePrioritySelect')?.value || 'MEDIUM');
        fd.append('description', document.getElementById('caseDescriptionInput')?.value || '');
        fd.append('evidenceDesc', document.getElementById('caseEvidenceDesc')?.value || '');
        const fileInput = document.getElementById('caseEvidenceFile');
        if (fileInput?.files?.[0]) {
          const f = fileInput.files[0];
          if (f.size > 5242880) {
            showValidationBanner('fileCaseFeedback', 'Evidence file must be 5 MB or smaller.');
            return;
          }
          fd.append('evidence', f);
        }
        try {
          await fileCaseOnServer(fd);
        } catch (err) {
          showValidationBanner('fileCaseFeedback', err.message);
        }
        return;
      }

      if (form.id === 'uploadCaseEvidenceForm') {
        const fd = new FormData();
        fd.append('caseId', form.dataset.caseId);
        fd.append('description', document.getElementById('detailEvidenceDesc')?.value || '');
        const fileInput = document.getElementById('detailEvidenceFile');
        if (fileInput?.files?.[0]) {
          fd.append('evidence', fileInput.files[0]);
        }
        await uploadCaseEvidence(form.dataset.caseId, fd);
        return;
      }

      if (form.id === 'inlineAssignOfficialForm') {
        await assignOfficialOnServer(form.dataset.caseId, document.getElementById('inlineOfficialSelect')?.value);
        return;
      }

      if (form.classList.contains('admin-assign-form')) {
        await assignOfficialOnServer(form.dataset.caseId, form.querySelector('select[name="officialId"]')?.value);
        return;
      }

      if (form.id === 'inlineInterestForm') {
        await expressInterestOnServer(form.dataset.caseId, document.getElementById('inlineProposalNote')?.value);
        return;
      }

      if (form.id === 'officialUpdateCaseForm') {
        await officialUpdateOnServer(form.dataset.caseId, {
          status: document.getElementById('officialStatusInput')?.value,
          priority: document.getElementById('officialPriorityInput')?.value,
          note: document.getElementById('officialNoteInput')?.value
        });
        return;
      }

      if (form.classList.contains('official-row-update-form')) {
        await officialUpdateOnServer(form.dataset.caseId, {
          status: form.querySelector('select[name="status"]')?.value
        });
        return;
      }

      if (form.id === 'caseChatForm') {
        await sendChatOnServer(form.dataset.caseId, document.getElementById('chatMessageInput')?.value);
        return;
      }

      if (form.id === 'submitRatingForm') {
        await submitRatingOnServer(
          form.dataset.caseId,
          document.getElementById('ratingScoreInput')?.value,
          document.getElementById('ratingCommentInput')?.value
        );
        return;
      }

      if (form.id === 'modalExpressInterestForm') {
        try {
          await expressInterestOnServer(form.dataset.caseId, document.getElementById('modalProposalInput')?.value);
          hideModal();
        } catch (err) {
          showValidationBanner('modalInterestFeedback', err.message);
        }
        return;
      }

      if (form.id === 'modalMarkSolvedForm') {
        await markSolvedOnServer(form.dataset.caseId, document.getElementById('modalResolutionNote')?.value);
        hideModal();
      }
    } catch (err) {
      setFlash('error', err.message);
    }
  });
}

export function initJusticeHammerApp() {
  if (booted) return;
  booted = true;
  subscribe(render);
  render();
  bindEvents();
  bootstrapApp();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initJusticeHammerApp);
} else {
  initJusticeHammerApp();
}
