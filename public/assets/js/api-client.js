/* ============================================================================
 * File: public/assets/js/api-client.js
 * Purpose: Fetch client for JusticeHammer-BD PHP 8 + PostgreSQL API endpoints.
 *          Manages CSRF tokens, session cookies, and backend-unavailable detection.
 * Author: [Your Name / DIU ID]
 * ============================================================================ */

let csrfToken =
  document.querySelector('meta[name="csrf-token"]')?.getAttribute('content') || '';

export function setCsrfToken(token) {
  if (token) csrfToken = token;
}

export function getCsrfToken() {
  return csrfToken;
}

export class BackendUnavailableError extends Error {
  constructor(message) {
    super(message);
    this.name = 'BackendUnavailableError';
  }
}

async function parseApiResponse(response) {
  const contentType = (response.headers.get('content-type') || '').toLowerCase();
  const rawText = await response.text();

  // If Vite or a static file server returned raw PHP source or HTML instead of JSON
  if (!contentType.includes('application/json') || rawText.trim().startsWith('<?php') || rawText.trim().startsWith('<!doctype')) {
    throw new BackendUnavailableError(
      'PHP 8 + PostgreSQL backend is not running on this preview host. Deploy with public/ as web root on a PHP 8 server.'
    );
  }

  let data;
  try {
    data = JSON.parse(rawText);
  } catch {
    throw new Error('Unexpected response from server.');
  }

  if (data && data.csrfToken) {
    setCsrfToken(data.csrfToken);
  }

  if (!response.ok || !data.ok) {
    const err = new Error(data?.error || `Request failed (${response.status}).`);
    err.status = response.status;
    throw err;
  }

  return data;
}

export async function apiGet(action, params = {}) {
  const qs = new URLSearchParams({ action });
  Object.entries(params).forEach(([k, v]) => {
    if (v !== null && v !== undefined && v !== '') {
      qs.set(k, String(v));
    }
  });
  const res = await fetch(`./api.php?${qs.toString()}`, {
    method: 'GET',
    credentials: 'same-origin',
    headers: { Accept: 'application/json' }
  });
  return parseApiResponse(res);
}

export async function apiPostJson(action, body = {}) {
  const res = await fetch(`./api.php?action=${encodeURIComponent(action)}`, {
    method: 'POST',
    credentials: 'same-origin',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      'X-CSRF-Token': csrfToken
    },
    body: JSON.stringify(body)
  });
  return parseApiResponse(res);
}

export async function apiPostForm(action, formData) {
  const res = await fetch(`./api.php?action=${encodeURIComponent(action)}`, {
    method: 'POST',
    credentials: 'same-origin',
    headers: {
      Accept: 'application/json',
      'X-CSRF-Token': csrfToken
    },
    body: formData
  });
  return parseApiResponse(res);
}
