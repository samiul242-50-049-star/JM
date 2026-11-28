/* ============================================================================
 * File: public/assets/js/store.js
 * Purpose: Reactive client state hydrated from PostgreSQL responses when PHP is
 *          available, with an isolated Preview mode (sample data) fallback when
 *          opened on a static preview host (e.g. Vite) without PHP/PostgreSQL.
 *          Real registration and login always target the live PHP backend.
 * Author: [Your Name / DIU ID]
 * ============================================================================ */

import { apiGet, apiPostForm, apiPostJson, BackendUnavailableError } from './api-client.js';

const ROLE_HOME_VIEW = {
  LITIGANT: 'litigant-dashboard',
  LAWYER: 'lawyer-dashboard',
  OFFICIAL: 'official-dashboard',
  ADMIN: 'admin-dashboard'
};

let previewUsers = null;
let previewEngine = null;

let state = {
  booting: true,
  previewMode: false,
  user: null,
  districts: [],
  cases: [],
  notifications: [],
  currentView: 'auth',
  selectedCaseId: null,
  caseDetail: null,
  activeCaseTab: 'overview',
  lastFiledCase: null,
  adminData: null,
  sqlExplorer: {
    queryId: 'q1_case_overview',
    districtId: 'ALL',
    status: 'ALL',
    search: 'land',
    sql: '',
    columns: [],
    rows: []
  },
  rollbackReport: null,
  cascadePreviewCaseId: null,
  cascadePreviewCounts: null,
  lastCascadeResult: null,
  filters: {
    litigantSearch: '',
    litigantStatus: 'ALL',
    lawyerTab: 'open',
    lawyerDistrict: 'ALL',
    lawyerStatus: 'ALL',
    lawyerPriority: 'ALL',
    officialSearch: '',
    officialStatus: 'ALL',
    officialPriority: 'ALL'
  },
  flash: null
};

const listeners = new Set();

export function getState() {
  return state;
}

export function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

function setState(patch) {
  state = { ...state, ...patch };
  listeners.forEach((fn) => fn(state));
}

export function setFlash(type, message) {
  setState({ flash: { type, message, id: Date.now() } });
}

export function clearFlash() {
  if (state.flash) setState({ flash: null });
}

export function updateFilter(key, value) {
  setState({
    filters: {
      ...state.filters,
      [key]: value
    }
  });
}

export function setActiveCaseTab(tab) {
  setState({ activeCaseTab: tab });
}

export function getDistrictName(districtId) {
  const found = state.districts.find((d) => d.id === Number(districtId));
  return found ? found.name : '-';
}

async function enterPreviewMode() {
  const mod = await import('./preview-data.js');
  previewUsers = mod.PREVIEW_USERS;
  previewEngine = mod.createPreviewStore();

  const initialUser = previewUsers.LITIGANT;
  const snap = previewEngine.getRoleSnapshot(initialUser);
  setState({
    booting: false,
    previewMode: true,
    districts: mod.PREVIEW_DISTRICTS,
    user: initialUser,
    cases: snap.cases,
    notifications: snap.notifications,
    adminData: snap.adminData,
    cascadePreviewCaseId: snap.cases[0]?.id || null,
    currentView: ROLE_HOME_VIEW[initialUser.role]
  });
}

export async function bootstrapApp() {
  try {
    const res = await apiGet('bootstrap');
    const user = res.user || null;
    setState({
      booting: false,
      previewMode: false,
      districts: res.districts || [],
      user,
      currentView: user ? ROLE_HOME_VIEW[user.role] || 'litigant-dashboard' : 'auth'
    });

    if (user) {
      await loadRoleData();
    }
  } catch (err) {
    if (err instanceof BackendUnavailableError) {
      await enterPreviewMode();
      return;
    }
    setState({
      booting: false,
      flash: { type: 'error', message: err.message, id: Date.now() }
    });
  }
}

export async function loadRoleData() {
  if (!state.user) return;

  if (state.previewMode && previewEngine) {
    const snap = previewEngine.getRoleSnapshot(state.user);
    setState({
      cases: snap.cases,
      notifications: snap.notifications,
      adminData: snap.adminData,
      cascadePreviewCaseId:
        state.cascadePreviewCaseId && snap.cases.some((c) => c.id === Number(state.cascadePreviewCaseId))
          ? state.cascadePreviewCaseId
          : snap.cases[0]?.id || null
    });
    return;
  }

  const listRes = await apiGet('cases_list');
  const patch = {
    cases: listRes.cases || [],
    notifications: listRes.notifications || []
  };
  if (!state.cascadePreviewCaseId && listRes.cases?.length) {
    patch.cascadePreviewCaseId = listRes.cases[0].id;
  }
  setState(patch);

  if (state.user.role === 'ADMIN') {
    await loadAdminData();
  }
}

export async function loadAdminData() {
  if (!state.user || state.user.role !== 'ADMIN') return;
  if (state.previewMode && previewEngine) {
    const snap = previewEngine.getRoleSnapshot(state.user);
    setState({ adminData: snap.adminData });
    return;
  }
  const adminRes = await apiGet('admin_dashboard_data');
  setState({ adminData: adminRes });
}

export async function switchPreviewRole(role) {
  if (!state.previewMode || !previewUsers || !previewUsers[role] || !previewEngine) return;
  const nextUser = previewUsers[role];
  const snap = previewEngine.getRoleSnapshot(nextUser);
  setState({
    user: nextUser,
    cases: snap.cases,
    notifications: snap.notifications,
    adminData: snap.adminData,
    lastFiledCase: null,
    caseDetail: null,
    selectedCaseId: null,
    cascadePreviewCaseId: snap.cases[0]?.id || null,
    currentView: ROLE_HOME_VIEW[role] || 'litigant-dashboard',
    flash: null
  });
}

export async function navigateTo(view) {
  if (view === 'auth') {
    setState({ currentView: 'auth' });
    return;
  }
  if (!state.user) {
    setState({ currentView: 'auth' });
    return;
  }
  setState({ currentView: view });

  if (view === 'admin-dashboard' || view === 'admin-verify' || view === 'admin-assign') {
    await loadRoleData();
  } else if (view === 'admin-queries') {
    await runSqlExplorerQuery();
  } else if (view === 'admin-cascade') {
    await loadRoleData();
    if (state.cascadePreviewCaseId) {
      await loadCascadePreview(state.cascadePreviewCaseId);
    }
  } else if (['litigant-dashboard', 'lawyer-dashboard', 'official-dashboard'].includes(view)) {
    await loadRoleData();
  }
}

export async function openPreviewDashboard() {
  const role = state.user?.role || 'LITIGANT';
  await navigateTo(ROLE_HOME_VIEW[role] || 'litigant-dashboard');
}

export async function registerAccount(payload) {
  try {
    const res = await apiPostJson('register', payload);
    setState({
      previewMode: false,
      user: res.user,
      currentView: ROLE_HOME_VIEW[res.user.role] || 'litigant-dashboard',
      flash: { type: 'success', message: res.message || 'Account registered.', id: Date.now() }
    });
    await loadRoleData();
    return res;
  } catch (err) {
    if (err instanceof BackendUnavailableError) {
      throw new Error(
        'Live account creation requires the PHP 8 + PostgreSQL backend (./api.php). Browse sample screens via "Open Sample Dashboard".'
      );
    }
    throw err;
  }
}

export async function loginAccount(email, password) {
  try {
    const res = await apiPostJson('login', { email, password });
    setState({
      previewMode: false,
      user: res.user,
      currentView: ROLE_HOME_VIEW[res.user.role] || 'litigant-dashboard',
      lastFiledCase: null,
      caseDetail: null,
      flash: { type: 'success', message: `Signed in as ${res.user.fullName}.`, id: Date.now() }
    });
    await loadRoleData();
    return res;
  } catch (err) {
    if (err instanceof BackendUnavailableError) {
      throw new Error(
        'Live sign-in requires the PHP 8 + PostgreSQL backend (./api.php). Browse sample screens via "Open Sample Dashboard".'
      );
    }
    throw err;
  }
}

export async function logoutAccount() {
  if (state.previewMode) {
    setState({
      currentView: 'auth',
      flash: { type: 'info', message: 'Preview mode: viewing Sign In & Registration screen.', id: Date.now() }
    });
    return;
  }
  await apiPostJson('logout', {});
  setState({
    user: null,
    cases: [],
    notifications: [],
    caseDetail: null,
    selectedCaseId: null,
    lastFiledCase: null,
    adminData: null,
    rollbackReport: null,
    cascadePreviewCounts: null,
    lastCascadeResult: null,
    currentView: 'auth',
    flash: { type: 'info', message: 'Signed out cleanly.', id: Date.now() }
  });
}

export async function fileCaseOnServer(formData) {
  if (state.previewMode && previewEngine) {
    const res = previewEngine.fileCase(formData, state.user);
    setState({
      lastFiledCase: { id: res.caseId, trackingCode: res.trackingCode },
      flash: { type: 'success', message: res.message, id: Date.now() }
    });
    await loadRoleData();
    return res;
  }
  const res = await apiPostForm('case_create', formData);
  setState({
    lastFiledCase: { id: res.caseId, trackingCode: res.trackingCode },
    flash: { type: 'success', message: res.message, id: Date.now() }
  });
  await loadRoleData();
  return res;
}

export async function openCaseDetail(caseId, tab = 'overview') {
  if (state.previewMode && previewEngine) {
    const res = previewEngine.getCaseDetail(caseId, state.user);
    setState({
      currentView: 'case-detail',
      selectedCaseId: Number(caseId),
      activeCaseTab: tab,
      caseDetail: res
    });
    return;
  }
  const res = await apiGet('case_detail', { case_id: caseId });
  setState({
    currentView: 'case-detail',
    selectedCaseId: Number(caseId),
    activeCaseTab: tab,
    caseDetail: res
  });
}

export async function refreshCurrentCaseDetail() {
  if (!state.selectedCaseId) return;
  if (state.previewMode && previewEngine) {
    const res = previewEngine.getCaseDetail(state.selectedCaseId, state.user);
    setState({ caseDetail: res });
    await loadRoleData();
    return;
  }
  const res = await apiGet('case_detail', { case_id: state.selectedCaseId });
  setState({ caseDetail: res });
  await loadRoleData();
}

export async function uploadCaseEvidence(caseId, formData) {
  if (state.previewMode && previewEngine) {
    const res = previewEngine.uploadEvidence(caseId, formData, state.user);
    setFlash('success', res.message);
    await refreshCurrentCaseDetail();
    return;
  }
  const res = await apiPostForm('evidence_upload', formData);
  setFlash('success', res.message);
  await refreshCurrentCaseDetail();
}

export async function verifyEvidenceOnServer(evidenceId) {
  if (state.previewMode) {
    setFlash('info', 'Preview mode: simulated SHA-256 verification passed (live verification hashes files from private server storage).');
    return;
  }
  const res = await apiPostJson('evidence_verify', { evidence_id: Number(evidenceId) });
  setFlash(res.verified ? 'success' : 'error', res.message);
}

export async function assignOfficialOnServer(caseId, officialId) {
  if (state.previewMode && previewEngine) {
    const res = previewEngine.assignOfficial(caseId, officialId, state.user);
    setFlash('success', res.message);
    if (state.currentView === 'case-detail') await refreshCurrentCaseDetail();
    else await loadRoleData();
    return;
  }
  const res = await apiPostJson('assign_official', { caseId: Number(caseId), officialId: Number(officialId) });
  setFlash('success', res.message);
  if (state.currentView === 'case-detail') {
    await refreshCurrentCaseDetail();
  } else {
    await loadRoleData();
  }
}

export async function expressInterestOnServer(caseId, proposalNote) {
  if (state.previewMode && previewEngine) {
    const res = previewEngine.expressInterest(caseId, proposalNote, state.user);
    setFlash('success', res.message);
    if (state.currentView === 'case-detail') await refreshCurrentCaseDetail();
    else await loadRoleData();
    return;
  }
  const res = await apiPostJson('express_interest', { caseId: Number(caseId), proposalNote });
  setFlash('success', res.message);
  if (state.currentView === 'case-detail') {
    await refreshCurrentCaseDetail();
  } else {
    await loadRoleData();
  }
}

export async function withdrawInterestOnServer(caseId) {
  if (state.previewMode && previewEngine) {
    const res = previewEngine.withdrawInterest(caseId, state.user);
    setFlash('info', res.message);
    if (state.currentView === 'case-detail') await refreshCurrentCaseDetail();
    else await loadRoleData();
    return;
  }
  const res = await apiPostJson('withdraw_interest', { caseId: Number(caseId) });
  setFlash('info', res.message);
  if (state.currentView === 'case-detail') {
    await refreshCurrentCaseDetail();
  } else {
    await loadRoleData();
  }
}

export async function selectLawyerOnServer(caseId, lawyerId) {
  if (state.previewMode && previewEngine) {
    const res = previewEngine.selectLawyer(caseId, lawyerId, state.user);
    setFlash('success', res.message);
    await refreshCurrentCaseDetail();
    return;
  }
  const res = await apiPostJson('select_lawyer', { caseId: Number(caseId), lawyerId: Number(lawyerId) });
  setFlash('success', res.message);
  await refreshCurrentCaseDetail();
}

export async function sendChatOnServer(caseId, messageText) {
  if (state.previewMode && previewEngine) {
    previewEngine.sendChat(caseId, messageText, state.user);
    await refreshCurrentCaseDetail();
    return;
  }
  await apiPostJson('send_chat', { caseId: Number(caseId), messageText });
  await refreshCurrentCaseDetail();
}

export async function officialUpdateOnServer(caseId, payload) {
  if (state.previewMode && previewEngine) {
    const res = previewEngine.officialUpdate(caseId, payload, state.user);
    setFlash('success', res.message);
    if (state.currentView === 'case-detail') await refreshCurrentCaseDetail();
    else await loadRoleData();
    return;
  }
  const res = await apiPostJson('official_update', { caseId: Number(caseId), ...payload });
  setFlash('success', res.message);
  if (state.currentView === 'case-detail') {
    await refreshCurrentCaseDetail();
  } else {
    await loadRoleData();
  }
}

export async function markSolvedOnServer(caseId, resolutionNote) {
  if (state.previewMode && previewEngine) {
    const res = previewEngine.markSolved(caseId, resolutionNote, state.user);
    setFlash('success', res.message);
    if (state.currentView === 'case-detail') await refreshCurrentCaseDetail();
    else await loadRoleData();
    return;
  }
  const res = await apiPostJson('mark_solved', { caseId: Number(caseId), resolutionNote });
  setFlash('success', res.message);
  if (state.currentView === 'case-detail') {
    await refreshCurrentCaseDetail();
  } else {
    await loadRoleData();
  }
}

export async function submitRatingOnServer(caseId, rating, comment) {
  if (state.previewMode && previewEngine) {
    const res = previewEngine.submitRating(caseId, rating, comment, state.user);
    setFlash('success', res.message);
    await refreshCurrentCaseDetail();
    return;
  }
  const res = await apiPostJson('submit_rating', { caseId: Number(caseId), rating: Number(rating), comment });
  setFlash('success', res.message);
  await refreshCurrentCaseDetail();
}

export async function verifyLawyerOnServer(lawyerId) {
  if (state.previewMode && previewEngine) {
    const res = previewEngine.verifyLawyer(lawyerId);
    setFlash('success', res.message);
    await loadRoleData();
    return;
  }
  const res = await apiPostJson('verify_lawyer', { lawyerId: Number(lawyerId) });
  setFlash('success', res.message);
  await loadRoleData();
}

export async function markNotificationReadOnServer(notificationId) {
  if (state.previewMode && previewEngine) {
    previewEngine.markNotificationRead(notificationId);
    await loadRoleData();
    return;
  }
  await apiPostJson('mark_notification_read', { notificationId: Number(notificationId) });
  await loadRoleData();
}

export async function markAllNotificationsReadOnServer() {
  if (state.previewMode && previewEngine) {
    previewEngine.markAllRead(state.user);
    await loadRoleData();
    return;
  }
  await apiPostJson('mark_all_read', {});
  await loadRoleData();
}

export async function runSqlExplorerQuery(patch = {}) {
  const nextExp = { ...state.sqlExplorer, ...patch };
  setState({ sqlExplorer: nextExp });
  if (state.previewMode && previewEngine) {
    const res = previewEngine.runSqlExplorer(nextExp);
    setState({
      sqlExplorer: {
        ...nextExp,
        sql: res.sql,
        columns: res.columns || [],
        rows: res.rows || []
      }
    });
    return;
  }
  const res = await apiGet('sql_explorer', {
    query_id: nextExp.queryId,
    district_id: nextExp.districtId,
    status: nextExp.status,
    search: nextExp.search
  });
  setState({
    sqlExplorer: {
      ...nextExp,
      sql: res.sql,
      columns: res.columns || [],
      rows: res.rows || []
    }
  });
}

export async function runRollbackDemoOnServer(simulateFailure) {
  if (state.previewMode && previewEngine) {
    const res = previewEngine.runRollbackDemo(Boolean(simulateFailure));
    setState({
      rollbackReport: res,
      flash: { type: res.mode === 'ROLLBACK' ? 'info' : 'success', message: res.outcome, id: Date.now() }
    });
    return;
  }
  const res = await apiPostJson('rollback_demo', { simulateFailure: Boolean(simulateFailure) });
  setState({
    rollbackReport: res,
    flash: {
      type: res.mode === 'ROLLBACK' ? 'info' : 'success',
      message: res.outcome,
      id: Date.now()
    }
  });
  await loadRoleData();
}

export async function loadCascadePreview(caseId) {
  if (state.previewMode && previewEngine) {
    const counts = previewEngine.getCascadePreview(caseId);
    setState({
      cascadePreviewCaseId: Number(caseId),
      cascadePreviewCounts: counts
    });
    return;
  }
  const res = await apiGet('cascade_preview', { case_id: caseId });
  setState({
    cascadePreviewCaseId: Number(caseId),
    cascadePreviewCounts: res.counts
  });
}

export async function executeCascadeDeleteOnServer(caseId) {
  if (state.previewMode && previewEngine) {
    const res = previewEngine.executeCascadeDelete(caseId);
    setState({
      lastCascadeResult: res,
      cascadePreviewCounts: null,
      cascadePreviewCaseId: null,
      selectedCaseId: state.selectedCaseId === Number(caseId) ? null : state.selectedCaseId,
      flash: { type: 'success', message: res.message, id: Date.now() }
    });
    await loadRoleData();
    if (state.cascadePreviewCaseId) {
      await loadCascadePreview(state.cascadePreviewCaseId);
    }
    return;
  }
  const res = await apiPostJson('cascade_delete', { caseId: Number(caseId) });
  setState({
    lastCascadeResult: res,
    cascadePreviewCounts: null,
    cascadePreviewCaseId: null,
    selectedCaseId: state.selectedCaseId === Number(caseId) ? null : state.selectedCaseId,
    flash: { type: 'success', message: res.message, id: Date.now() }
  });
  await loadRoleData();
  if (state.cascadePreviewCaseId) {
    await loadCascadePreview(state.cascadePreviewCaseId);
  }
}
