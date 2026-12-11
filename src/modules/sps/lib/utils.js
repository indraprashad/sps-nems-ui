export const cls = (...a) => a.filter(Boolean).join(' ');

export const uid = (p = 'id') =>
  `${p}_${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36).slice(-4)}`;

export const nowIso = () => new Date().toISOString();
export const today = () => new Date().toISOString().slice(0, 10);

export const fmtDate = (d) =>
  d ? new Date(d).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : '—';

export const fmtDateTime = (d) =>
  d
    ? new Date(d).toLocaleString('en-GB', {
        day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit',
      })
    : '—';

export const daysSince = (d) => Math.floor((Date.now() - new Date(d).getTime()) / 86400000);

const ALPH = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
export function randomToken(n = 8) {
  const a = new Uint32Array(n);
  crypto.getRandomValues(a);
  return Array.from(a, (x) => ALPH[x % ALPH.length]).join('');
}

/** Unique, non-guessable enquiry reference (FRD 5.3.4 BL14). */
export const newReference = () => `SPS-${new Date().getFullYear()}-${randomToken(4)}-${randomToken(4)}`;

/** WTO document symbol, incl. multi-member, revisions, addenda, corrigenda (FRD BL21). */
export const WTO_SYMBOL_RE =
  /^G\/SPS\/N\/[A-Z]{3}(\/[A-Z]{3})*\/\d+(\/Rev\.\d+)?(\/Add\.\d+)?(\/Corr\.\d+)?$/;

export function validateWtoSymbol(v) {
  const s = (v || '').trim();
  if (!s) return 'Notification No. is required for this origin';
  if (!WTO_SYMBOL_RE.test(s)) return 'Use the WTO document symbol format, e.g. G/SPS/N/BTN/12/Add.1';
  return null;
}

export async function sha256(data) {
  const buf = typeof data === 'string' ? new TextEncoder().encode(data) : await data.arrayBuffer();
  const h = await crypto.subtle.digest('SHA-256', buf);
  return Array.from(new Uint8Array(h)).map((b) => b.toString(16).padStart(2, '0')).join('');
}

/** CSV cell with formula-injection escaping (FRD 5.5.2.1 BR2 BL10). */
export function escapeCell(v) {
  let s = v == null ? '' : String(v);
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  if (/[",\n]/.test(s)) s = `"${s.replace(/"/g, '""')}"`;
  return s;
}

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
export const PHONE_RE = /^\d{8}$/;

export function passwordIssues(p = '') {
  const issues = [];
  if (p.length < 10) issues.push('at least 10 characters');
  if (!/[A-Z]/.test(p)) issues.push('an uppercase letter');
  if (!/[a-z]/.test(p)) issues.push('a lowercase letter');
  if (!/\d/.test(p)) issues.push('a number');
  if (!/[^A-Za-z0-9]/.test(p)) issues.push('a symbol');
  return issues;
}

export function downloadText(name, text, type = 'text/csv;charset=utf-8') {
  const blob = new Blob(['﻿' + text], { type });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

export const deviceName = () => {
  const ua = navigator.userAgent;
  const browser = /Edg\//.test(ua) ? 'Edge' : /Chrome\//.test(ua) ? 'Chrome' : /Firefox\//.test(ua) ? 'Firefox' : /Safari\//.test(ua) ? 'Safari' : 'Browser';
  const os = /Mac OS/.test(ua) ? 'macOS' : /Windows/.test(ua) ? 'Windows' : /Android/.test(ua) ? 'Android' : /iPhone|iPad/.test(ua) ? 'iOS' : /Linux/.test(ua) ? 'Linux' : 'Unknown OS';
  return `${browser} on ${os}`;
};

export class ValidationError extends Error {
  constructor(fields, message = 'Please fix the highlighted fields') {
    super(message);
    this.fields = fields;
  }
}

/** Thrown after side effects that must persist (failed-login counters, audit of failures). */
export class CommitError extends Error {
  constructor(message) {
    super(message);
    this.commit = true;
  }
}

/** Masking for viewers not cleared to see full contact details (NFR 1.2.2e). */
export const maskEmail = (email = '') => {
  const [user, domain] = String(email).split('@');
  if (!domain) return email ? '****' : '';
  return `${user.slice(0, 1)}${'*'.repeat(Math.max(3, user.length - 1))}@${domain}`;
};
export const maskPhone = (phone = '') => {
  const s = String(phone);
  return s.length <= 4 ? '****' : `${s.slice(0, 2)}${'*'.repeat(s.length - 4)}${s.slice(-2)}`;
};

/** Downloads bytes/Blob as a file and returns the SHA-256 of exactly those bytes. */
export async function downloadBytes(name, data, type) {
  const blob = data instanceof Blob ? data : new Blob([data], { type });
  const hash = await sha256(blob);
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  return hash;
}
