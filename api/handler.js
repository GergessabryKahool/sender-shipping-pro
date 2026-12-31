'use strict';

/**
 * Sender Shipping Pro v6.0 — Hardened Serverless Web Backend (Vercel Functions)
 * Copyright (c) 2026 By Gerges Sabry. All Rights Reserved.
 */

const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

const APP_DISPLAY_NAME = 'Sender Shipping Pro';
const APP_VERSION = '6.0.0';
const APP_COPYRIGHT = 'Copyright © 2026 By Gerges Sabry';
const SERVER_BOOT_ID = 'web-v6-stateless';

// 10 Cryptographically Generated Salted PBKDF2-HMAC-SHA256 Serial Seeds (ZERO plaintext serials)
const DEFAULT_SERIAL_SEEDS = [
  { id: 'SSP-01', hint: 'SSP-••••-••••-••••-G6E6', label: 'ترخيص #1', salt: 'T4BMRYoZb4pvugrBnipvDQ==', hash: 'efHd7u0mSAUTIOg+oNvTg9UGfwh7d0V5bUeqN4O3vxU=', iter: 100000, enabled: true, createdAt: '2026-12-30' },
  { id: 'SSP-02', hint: 'SSP-••••-••••-••••-75UU', label: 'ترخيص #2', salt: 'kTcPQ+Y740ej3IB7IbKYTA==', hash: '5+N5nAhCUn0q3W91at38PxQe9Lp2XLponXWbh7tYtzU=', iter: 100000, enabled: true, createdAt: '2026-12-30' },
  { id: 'SSP-03', hint: 'SSP-••••-••••-••••-X5G3', label: 'ترخيص #3', salt: 'T71LH0+bB7RYNnsVFYOwhQ==', hash: 'CexMOIyvTbY8XLAeu+KAr76x/sGPCzDlirKNOG7CQn0=', iter: 100000, enabled: true, createdAt: '2026-12-30' },
  { id: 'SSP-04', hint: 'SSP-••••-••••-••••-LZNR', label: 'ترخيص #4', salt: 'GdtXMrWyJSCHHij6Z+9Jnw==', hash: 'JI5UGmEy8y8vQLdsrHqnSlThyTXcdK8/yDO6FM4qas0=', iter: 100000, enabled: true, createdAt: '2026-12-30' },
  { id: 'SSP-05', hint: 'SSP-••••-••••-••••-2GLK', label: 'ترخيص #5', salt: 'EA4RQanIzCgfvg5P0Ub6hg==', hash: '+T8erEt4BtYgvhd55eju9XwSideJcFcCM86wqPMDtjs=', iter: 100000, enabled: true, createdAt: '2026-12-30' },
  { id: 'SSP-06', hint: 'SSP-••••-••••-••••-37VY', label: 'ترخيص #6', salt: 'lqAy3AmsITZ6bA4yoGZ+eg==', hash: 'KrUCARzNOez5cL3OlBSrnoIJNGeqVj02/znF6sUDfYQ=', iter: 100000, enabled: true, createdAt: '2026-12-30' },
  { id: 'SSP-07', hint: 'SSP-••••-••••-••••-YKHJ', label: 'ترخيص #7', salt: 'SZ4xp17mUqRNlW59ov757w==', hash: 'W4rL1zbzP2CsEkUvQrLcBMZERm63YTareXJ3UiwicBw=', iter: 100000, enabled: true, createdAt: '2026-12-30' },
  { id: 'SSP-08', hint: 'SSP-••••-••••-••••-JN4R', label: 'ترخيص #8', salt: '5twJekTaYGCwQiXuXymwEA==', hash: 'CyrO+cLWdab0ohcSR+4ckA4ePyNxiv7/drVgcCwt7eA=', iter: 100000, enabled: true, createdAt: '2026-12-30' },
  { id: 'SSP-09', hint: 'SSP-••••-••••-••••-DBZB', label: 'ترخيص #9', salt: 'MpsilM0TyKiRfVXHw9ekGQ==', hash: 'YKVrEZlX/QuNRvb7ZuCuYi0qywfGnxxhGi5NJk7H5lY=', iter: 100000, enabled: true, createdAt: '2026-12-30' },
  { id: 'SSP-10', hint: 'SSP-••••-••••-••••-BF96', label: 'ترخيص #10', salt: 'HBu28lkaE76tc5097or18A==', hash: 'if32HidvFOcYJuSoGv2v7eanW0OHqVJcgE5/mPY9LZA=', iter: 100000, enabled: true, createdAt: '2026-12-30' }
];

const MISSION_SHIPMENT_KEEP_KEYS = [
  'id', 'code', 'receiver_name', 'receiver', 'receiver_phone', 'phone1',
  'amount_to_collect', 'amount_to_be_collected', 'shipping_cost', 'supplied_amount',
  'invoice_number', 'state_id', 'state_name', 'ai_state', 'city_id', 'city_name',
  'ai_city', 'area_name', 'address', 'landmark', 'branch_name', 'captain_name',
  'captain_notes', 'notes', 'accepted_date', 'created_at', 'status_id',
  'status_slug', 'status_name', 'return_reason_note', 'sub_sender'
];

const MISSION_TRX_KEEP_KEYS = [
  'id', 'code', 'type', 'type_value', 'reason', 'amount', 'for_id',
  'notes', 'first_name', 'last_name', 'created_at'
];

// Ephemeral per-instance caches
let _cachedConfig = null;
let _cachedConfigAt = 0;
let _portalTokenCache = { email: '', token: '', at: 0 };
const _abortedBatches = new Set();

function getAppSecretKey() {
  const raw = process.env.APP_SECRET_KEY || process.env.BLOB_READ_WRITE_TOKEN || 'ssp-local-dev-ephemeral-secret-key-2026';
  return crypto.createHash('sha256').update(String(raw)).digest();
}

// ================= CRYPTO HELPERS (PBKDF2-HMAC-SHA256 + AES-256-GCM + HMAC-SHA256) =================
function createPasswordHash(plain) {
  const salt = crypto.randomBytes(16);
  const iter = 100000;
  const derived = crypto.pbkdf2Sync(Buffer.from(String(plain || ''), 'utf8'), salt, iter, 32, 'sha256');
  return {
    salt: salt.toString('base64'),
    hash: derived.toString('base64'),
    iter
  };
}

function verifyPasswordHash(plain, saltB64, hashB64, iter) {
  if (!plain || !saltB64 || !hashB64) return false;
  try {
    const salt = Buffer.from(String(saltB64), 'base64');
    const expected = Buffer.from(String(hashB64), 'base64');
    const iterations = Number(iter) >= 10000 ? Number(iter) : 100000;
    const actual = crypto.pbkdf2Sync(Buffer.from(String(plain), 'utf8'), salt, iterations, expected.length, 'sha256');
    return actual.length === expected.length && crypto.timingSafeEqual(actual, expected);
  } catch (e) {
    return false;
  }
}

function encryptJsonToken(obj) {
  const key = getAppSecretKey();
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const plain = Buffer.from(JSON.stringify(obj), 'utf8');
  const enc = Buffer.concat([cipher.update(plain), cipher.final()]);
  const tag = cipher.getAuthTag();
  return Buffer.concat([iv, tag, enc]).toString('base64url');
}

function decryptJsonToken(tokenStr) {
  if (!tokenStr || typeof tokenStr !== 'string') return null;
  try {
    const raw = Buffer.from(tokenStr, 'base64url');
    if (raw.length < 29) return null;
    const iv = raw.subarray(0, 12);
    const tag = raw.subarray(12, 28);
    const enc = raw.subarray(28);
    const key = getAppSecretKey();
    const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv);
    decipher.setAuthTag(tag);
    const plain = Buffer.concat([decipher.update(enc), decipher.final()]);
    return JSON.parse(plain.toString('utf8'));
  } catch (e) {
    return null;
  }
}

function normalizeSerialInput(raw) {
  return String(raw || '').trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
}

function maskSerialForHint(raw) {
  const norm = normalizeSerialInput(raw);
  if (norm.length <= 4) return 'SSP-••••';
  return 'SSP-••••-••••-••••-' + norm.slice(-4);
}

function generateCryptoSerial() {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const buf = crypto.randomBytes(16);
  let out = 'SSP';
  for (let i = 0; i < 16; i++) {
    if (i % 4 === 0) out += '-';
    out += alphabet[buf[i] % alphabet.length];
  }
  return out;
}

function computeSerialEntryFingerprint(slot) {
  if (!slot) return '';
  const raw = `${slot.id || ''}|${slot.salt || ''}|${slot.hash || ''}`;
  return crypto.createHash('sha256').update(raw, 'utf8').digest().subarray(0, 16).toString('base64');
}

function computeAuthStateTag(auth) {
  if (!auth) return '';
  const raw = [
    auth.adminUsername || '',
    auth.adminPassSalt || '',
    auth.adminPassHash || '',
    auth.unifiedUsername || '',
    auth.unifiedPassSalt || '',
    auth.unifiedPassHash || ''
  ].join('|');
  return crypto.createHash('sha256').update(raw, 'utf8').digest().subarray(0, 16).toString('base64');
}

// ================= STORAGE LAYER (PRIVATE VERCEL BLOB + LOCAL FALLBACK FOR TESTING) =================
let _blobMod = null;
function getVercelBlobModule() {
  if (_blobMod !== null) return _blobMod;
  const hasBlobEnv = !!(process.env.BLOB_READ_WRITE_TOKEN || process.env.BLOB_STORE_ID);
  if (!hasBlobEnv) {
    _blobMod = false;
    return false;
  }
  try {
    _blobMod = require('@vercel/blob');
    return _blobMod;
  } catch (e) {
    _blobMod = false;
    return false;
  }
}

function getLocalStatePath(key) {
  const dir = process.env.SSP_LOCAL_STATE_DIR || path.join('/tmp', 'ssp_web_state');
  const full = path.join(dir, key);
  fs.mkdirSync(path.dirname(full), { recursive: true });
  return full;
}

async function readBlobBuffer(key) {
  const blob = getVercelBlobModule();
  if (blob) {
    try {
      const res = await blob.get(key, { access: 'private', useCache: false });
      if (!res || res.statusCode !== 200 || !res.stream) return null;
      const ab = await new Response(res.stream).arrayBuffer();
      return Buffer.from(ab);
    } catch (e) {
      return null;
    }
  }
  try {
    const p = getLocalStatePath(key);
    if (!fs.existsSync(p)) return null;
    return fs.readFileSync(p);
  } catch (e) {
    return null;
  }
}

async function writeBlobBuffer(key, buf, contentType) {
  const blob = getVercelBlobModule();
  if (blob) {
    await blob.put(key, buf, {
      access: 'private',
      addRandomSuffix: false,
      allowOverwrite: true,
      contentType: contentType || 'application/octet-stream'
    });
    return;
  }
  const p = getLocalStatePath(key);
  fs.writeFileSync(p, buf);
}

async function readStateJson(key) {
  const buf = await readBlobBuffer(key);
  if (!buf) return null;
  try {
    let txt = buf.toString('utf8');
    if (txt.charCodeAt(0) === 0xFEFF) txt = txt.slice(1);
    return JSON.parse(txt);
  } catch (e) {
    return null;
  }
}

async function writeStateJson(key, obj) {
  await writeBlobBuffer(key, Buffer.from(JSON.stringify(obj), 'utf8'), 'application/json; charset=utf-8');
}

// ================= CONFIG, AUTH & LICENSE INITIALIZATION =================
function defaultProfile(isAdmin) {
  return isAdmin
    ? { displayName: 'Admin', title: 'المدير العام', avatarEmoji: '👑' }
    : { displayName: 'فريق العمل الموحد', title: 'تشغيل الأوردرات والمناديب', avatarEmoji: '👤' };
}

function buildSeedConfigFromEnv() {
  const env = process.env;
  const cfg = {
    apiKey: env.SEED_TURBO_API_KEY || '',
    baseUrl: (env.SEED_TURBO_BASE_URL || 'https://platform.turbo.info').replace(/\/+$/, ''),
    mainClientCode: Number(env.SEED_CLIENT_CODE) || 0,
    subSender: env.SEED_SUB_SENDER || '',
    followPhone: env.SEED_FOLLOW_PHONE || '',
    shipmentType: 1,
    openPkg: 1,
    minAddrLen: 15,
    autoFixPrices: true,
    smartLearnPrices: true,
    deductPaid: false,
    sendConcurrency: 12,
    turboEmail: env.SEED_TURBO_EMAIL || '',
    turboPassword: env.SEED_TURBO_PASSWORD || '',
    priceRulesVersion: 2,
    priceRules: [],
    customRegionRules: []
  };

  const auth = {
    enabled: true,
    version: 2,
    unifiedUsername: (env.SEED_STAFF_USER || 'staff').trim(),
    adminUsername: (env.SEED_ADMIN_USER || 'admin').trim(),
    profile: {
      displayName: env.SEED_ADMIN_DISPLAY || 'Admin',
      title: env.SEED_ADMIN_TITLE || 'المدير العام',
      avatarEmoji: '👑'
    },
    staffProfile: defaultProfile(false)
  };

  if (env.SEED_ADMIN_HASH && env.SEED_ADMIN_SALT) {
    auth.adminPassHash = env.SEED_ADMIN_HASH;
    auth.adminPassSalt = env.SEED_ADMIN_SALT;
    auth.adminPassIter = Number(env.SEED_ADMIN_ITER) || 100000;
  } else {
    const h = createPasswordHash(env.SEED_ADMIN_PASS || 'ChangeAdmin@2026');
    auth.adminPassHash = h.hash;
    auth.adminPassSalt = h.salt;
    auth.adminPassIter = h.iter;
  }

  if (env.SEED_STAFF_HASH && env.SEED_STAFF_SALT) {
    auth.unifiedPassHash = env.SEED_STAFF_HASH;
    auth.unifiedPassSalt = env.SEED_STAFF_SALT;
    auth.unifiedPassIter = Number(env.SEED_STAFF_ITER) || 100000;
  } else {
    const h = createPasswordHash(env.SEED_STAFF_PASS || 'ChangeStaff@2026');
    auth.unifiedPassHash = h.hash;
    auth.unifiedPassSalt = h.salt;
    auth.unifiedPassIter = h.iter;
  }

  cfg.auth = auth;
  cfg.license = {
    enforced: true,
    version: 1,
    requireEveryLaunch: false,
    serials: DEFAULT_SERIAL_SEEDS.map(s => Object.assign({}, s))
  };
  return cfg;
}

function ensureConfigStructures(cfg) {
  let modified = false;
  if (!cfg || typeof cfg !== 'object') {
    return { cfg: buildSeedConfigFromEnv(), modified: true };
  }
  if (!cfg.auth || typeof cfg.auth !== 'object') {
    cfg.auth = buildSeedConfigFromEnv().auth;
    modified = true;
  }
  const auth = cfg.auth;
  if (auth.enabled !== true) { auth.enabled = true; modified = true; }
  if (!auth.unifiedUsername) { auth.unifiedUsername = 'staff'; modified = true; }
  if (!auth.adminUsername) { auth.adminUsername = 'admin'; modified = true; }
  if (!auth.unifiedPassHash || !auth.unifiedPassSalt || auth.unifiedPassword) {
    const h = createPasswordHash(auth.unifiedPassword || 'ChangeStaff@2026');
    auth.unifiedPassHash = h.hash; auth.unifiedPassSalt = h.salt; auth.unifiedPassIter = h.iter;
    delete auth.unifiedPassword;
    modified = true;
  }
  if (!auth.adminPassHash || !auth.adminPassSalt || auth.adminPassword) {
    const h = createPasswordHash(auth.adminPassword || 'ChangeAdmin@2026');
    auth.adminPassHash = h.hash; auth.adminPassSalt = h.salt; auth.adminPassIter = h.iter;
    delete auth.adminPassword;
    modified = true;
  }
  if (!auth.profile || typeof auth.profile !== 'object') { auth.profile = defaultProfile(true); modified = true; }
  if (!auth.staffProfile || typeof auth.staffProfile !== 'object') { auth.staffProfile = defaultProfile(false); modified = true; }

  if (!cfg.license || typeof cfg.license !== 'object') {
    cfg.license = { enforced: true, version: 1, requireEveryLaunch: false, trustedEpoch: 1, trustedDevices: [], serials: DEFAULT_SERIAL_SEEDS.map(s => Object.assign({}, s)) };
    modified = true;
  }
  const lic = cfg.license;
  if (lic.enforced !== true) { lic.enforced = true; modified = true; }
  if (typeof lic.requireEveryLaunch !== 'boolean') { lic.requireEveryLaunch = false; modified = true; }
  if (typeof lic.trustedEpoch !== 'number' || lic.trustedEpoch < 1) { lic.trustedEpoch = 1; modified = true; }
  if (!Array.isArray(lic.trustedDevices)) { lic.trustedDevices = []; modified = true; }
  if (!Array.isArray(lic.serials) || lic.serials.length === 0) {
    lic.serials = DEFAULT_SERIAL_SEEDS.map(s => Object.assign({}, s));
    modified = true;
  }
  return { cfg, modified };
}

async function loadConfig(bypassCache) {
  const now = Date.now();
  if (!bypassCache && _cachedConfig && (now - _cachedConfigAt) < 1500) {
    return _cachedConfig;
  }
  const disk = await readStateJson('state/config.json');
  const { cfg, modified } = ensureConfigStructures(disk);
  if (modified || !disk) {
    await writeStateJson('state/config.json', cfg);
  }
  _cachedConfig = cfg;
  _cachedConfigAt = Date.now();
  return cfg;
}

async function saveConfig(cfg) {
  await writeStateJson('state/config.json', cfg);
  _cachedConfig = cfg;
  _cachedConfigAt = Date.now();
}

function buildSafeAuthMeta(auth) {
  return {
    enabled: true,
    version: 2,
    unifiedUsername: auth.unifiedUsername || 'staff',
    adminUsername: auth.adminUsername || 'admin',
    profile: auth.profile || defaultProfile(true),
    staffProfile: auth.staffProfile || defaultProfile(false)
  };
}

function buildSafeLicenseSlots(lic) {
  return (lic && Array.isArray(lic.serials) ? lic.serials : []).map(s => ({
    id: String(s.id || ''),
    hint: String(s.hint || 'SSP-••••'),
    label: String(s.label || ''),
    enabled: s.enabled !== false,
    createdAt: String(s.createdAt || '')
  }));
}

function verifyCredentialsAgainstAuth(auth, username, password) {
  const uTrim = String(username || '').trim();
  if (!uTrim || !password) return null;
  const aUser = String(auth.adminUsername || 'admin').trim();
  const uUser = String(auth.unifiedUsername || 'staff').trim();
  if (uTrim.toLowerCase() === aUser.toLowerCase() && verifyPasswordHash(password, auth.adminPassSalt, auth.adminPassHash, auth.adminPassIter)) {
    return { role: 'admin', username: aUser };
  }
  if (uTrim.toLowerCase() === uUser.toLowerCase() && verifyPasswordHash(password, auth.unifiedPassSalt, auth.unifiedPassHash, auth.unifiedPassIter)) {
    return { role: 'staff', username: uUser };
  }
  return null;
}

function findActiveEnabledSlot(lic, sid, fp) {
  if (!sid || !fp || !lic || !Array.isArray(lic.serials)) return null;
  for (const s of lic.serials) {
    if (s.enabled === false) continue;
    if (String(s.id || '').toLowerCase() === String(sid).toLowerCase() && computeSerialEntryFingerprint(s) === fp) {
      return s;
    }
  }
  return null;
}

// ================= HTTP & COOKIE HELPERS =================
function parseCookies(req) {
  const out = {};
  const raw = String(req.headers.cookie || '');
  if (!raw) return out;
  for (const part of raw.split(';')) {
    const idx = part.indexOf('=');
    if (idx <= 0) continue;
    const k = part.slice(0, idx).trim();
    const v = part.slice(idx + 1).trim();
    if (k) out[k] = decodeURIComponent(v);
  }
  return out;
}

function isSecureReq(req) {
  return req.headers['x-forwarded-proto'] === 'https' || !!process.env.VERCEL;
}

function appendSetCookie(res, cookieLine) {
  const prev = res.getHeader('Set-Cookie');
  if (!prev) res.setHeader('Set-Cookie', [cookieLine]);
  else if (Array.isArray(prev)) res.setHeader('Set-Cookie', prev.concat(cookieLine));
  else res.setHeader('Set-Cookie', [String(prev), cookieLine]);
}

function setCookie(req, res, name, value, opts) {
  opts = opts || {};
  const parts = [`${name}=${encodeURIComponent(value || '')}`, 'Path=/', 'HttpOnly', 'SameSite=Strict'];
  if (isSecureReq(req)) parts.push('Secure');
  if (opts.maxAge !== undefined) parts.push(`Max-Age=${opts.maxAge}`);
  appendSetCookie(res, parts.join('; '));
}

function clearCookie(req, res, name) {
  setCookie(req, res, name, '', { maxAge: 0 });
}

function sendJson(res, status, obj) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.end(JSON.stringify(obj));
}

function readRawBody(req) {
  return new Promise((resolve, reject) => {
    if (req.body !== undefined) {
      if (typeof req.body === 'string') return resolve(req.body);
      if (Buffer.isBuffer(req.body)) return resolve(req.body.toString('utf8'));
      if (typeof req.body === 'object' && req.body !== null) return resolve(JSON.stringify(req.body));
    }
    const chunks = [];
    req.on('data', c => chunks.push(c));
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    req.on('error', reject);
  });
}

async function readJsonBody(req) {
  if (req.body && typeof req.body === 'object' && !Buffer.isBuffer(req.body)) return req.body;
  const raw = await readRawBody(req);
  if (!raw || !raw.trim()) return {};
  try { return JSON.parse(raw); } catch (e) { return {}; }
}

function isOriginAllowed(req) {
  const origin = String(req.headers.origin || '').trim();
  if (!origin) return true;
  if (origin === 'null') return false;
  try {
    const u = new URL(origin);
    const host = String(req.headers['x-forwarded-host'] || req.headers.host || '').toLowerCase();
    if (u.host.toLowerCase() === host) return true;
    if (/^(127\.0\.0\.1|localhost)(:\d+)?$/i.test(u.host)) return true;
    return false;
  } catch (e) {
    return false;
  }
}

function checkRateLimitCookie(cookies, kind) {
  const rl = decryptJsonToken(cookies.ssp_rl || '');
  if (!rl || typeof rl !== 'object') return { fails: 0, lockRem: 0 };
  const entry = rl[kind];
  if (!entry) return { fails: 0, lockRem: 0 };
  const now = Date.now();
  if (entry.until && entry.until > now) {
    return { fails: entry.fails || 5, lockRem: Math.ceil((entry.until - now) / 1000) };
  }
  return { fails: entry.until ? 0 : (entry.fails || 0), lockRem: 0 };
}

function updateRateLimitCookie(req, res, cookies, kind, reset, maxFails, lockSec) {
  const rl = decryptJsonToken(cookies.ssp_rl || '') || {};
  if (reset) {
    delete rl[kind];
    setCookie(req, res, 'ssp_rl', encryptJsonToken(rl), { maxAge: 3600 });
    return { fails: 0, lockedFor: 0 };
  }
  const cur = rl[kind] || { fails: 0, until: 0 };
  const fails = (cur.until && cur.until <= Date.now() ? 0 : (cur.fails || 0)) + 1;
  let lockedFor = 0;
  let until = 0;
  if (fails >= maxFails) {
    lockedFor = lockSec;
    until = Date.now() + lockSec * 1000;
  }
  rl[kind] = { fails, until };
  setCookie(req, res, 'ssp_rl', encryptJsonToken(rl), { maxAge: 3600 });
  return { fails, lockedFor };
}

function hmacShort(label, data) {
  return crypto.createHmac('sha256', getAppSecretKey()).update(`${label}|${data}`, 'utf8').digest('base64url').slice(0, 24);
}

function normalizeClientIp(rawIp) {
  let ip = String(rawIp || '').split(',')[0].trim();
  if (!ip) return '';
  if (ip.startsWith('::ffff:')) ip = ip.slice(7);
  // Normalize IPv6 to /64 prefix so OS temporary IPv6 privacy extensions on the same device/router still match
  if (ip.includes(':')) {
    const parts = ip.split(':').filter(Boolean);
    return parts.slice(0, 4).join(':').toLowerCase();
  }
  return ip;
}

function safeDecodeHeader(val) {
  const s = String(val || '').trim();
  if (!s) return '';
  try { return decodeURIComponent(s); } catch (e) { return s; }
}

function computeRequestDeviceAndPlace(req) {
  const rawFp = String(req.headers['x-device-fp'] || '').trim().slice(0, 128);
  const hwHash = rawFp ? hmacShort('hw', rawFp) : '';
  const rawIp = req.headers['x-forwarded-for'] || req.headers['x-real-ip'] || (req.socket && req.socket.remoteAddress) || '';
  const normIp = normalizeClientIp(rawIp);
  const country = String(req.headers['x-vercel-ip-country'] || '').trim().toUpperCase();
  const city = safeDecodeHeader(req.headers['x-vercel-ip-city'] || '');
  const placeHash = normIp ? hmacShort('place', `${normIp}|${country}|${city}`) : '';
  const placeLabel = (city && country) ? `${city}, ${country}` : (country || 'المكان المحفوظ');
  return { hwHash, placeHash, placeLabel };
}

function pruneInvalidTrustedDevices(lic) {
  if (!lic || !Array.isArray(lic.trustedDevices)) return [];
  const valid = lic.trustedDevices.filter(d => d && d.serialId && d.serialFp && !!findActiveEnabledSlot(lic, d.serialId, d.serialFp));
  lic.trustedDevices = valid.slice(-40);
  return lic.trustedDevices;
}

function upsertTrustedDevice(lic, slot, reqInfo) {
  if (!lic || !slot || !reqInfo || (!reqInfo.hwHash && !reqInfo.placeHash)) return;
  if (!Array.isArray(lic.trustedDevices)) lic.trustedDevices = [];
  const fp = computeSerialEntryFingerprint(slot);
  const nowIso = new Date().toISOString();
  const list = pruneInvalidTrustedDevices(lic);
  const existingIdx = list.findIndex(d =>
    (reqInfo.hwHash && d.hwHash === reqInfo.hwHash && (!reqInfo.placeHash || !d.placeHash || d.placeHash === reqInfo.placeHash))
  );
  const rec = {
    id: (existingIdx >= 0 && list[existingIdx].id) ? list[existingIdx].id : ('dev_' + crypto.randomBytes(4).toString('hex')),
    serialId: String(slot.id),
    serialFp: fp,
    hwHash: reqInfo.hwHash || '',
    placeHash: reqInfo.placeHash || '',
    placeLabel: reqInfo.placeLabel || 'المكان المحفوظ',
    activatedAt: (existingIdx >= 0 && list[existingIdx].activatedAt) ? list[existingIdx].activatedAt : nowIso,
    lastSeenAt: nowIso
  };
  if (existingIdx >= 0) list[existingIdx] = rec;
  else list.push(rec);
  lic.trustedDevices = list.slice(-40);
}

function removeTrustedDevice(lic, reqInfo) {
  if (!lic || !Array.isArray(lic.trustedDevices) || !reqInfo) return false;
  const before = lic.trustedDevices.length;
  lic.trustedDevices = lic.trustedDevices.filter(d => {
    if (!d) return false;
    if (reqInfo.hwHash && d.hwHash === reqInfo.hwHash) return false;
    if (!reqInfo.hwHash && reqInfo.placeHash && d.placeHash === reqInfo.placeHash) return false;
    return true;
  });
  return lic.trustedDevices.length !== before;
}

function buildDeviceLicToken(slot, hwHash, epoch, persistent) {
  const fp = computeSerialEntryFingerprint(slot);
  return encryptJsonToken({
    sid: String(slot.id),
    fp,
    hint: String(slot.hint || 'SSP-••••'),
    hwHash: hwHash || '',
    epoch: Number(epoch) || 1,
    persistent: !!persistent,
    iat: Date.now()
  });
}

function resolveRequestLicense(req, res, cookies, cfg, reqInfo) {
  const lic = cfg.license;
  const reqEvery = !!(lic && lic.requireEveryLaunch);
  const curEpoch = Number(lic && lic.trustedEpoch) || 1;
  const COOKIE_MAX_AGE = 34560000; // 400 days (browser max persistent cookie lifetime)

  // Layer 1: HttpOnly AES-256-GCM cookie (fastest path)
  const licData = decryptJsonToken(cookies.ssp_lic || '');
  if (licData && licData.sid && licData.fp) {
    const epochOk = !licData.epoch || licData.epoch === curEpoch;
    const hwOk = !licData.hwHash || !reqInfo.hwHash || licData.hwHash === reqInfo.hwHash;
    const policyOk = !(reqEvery && licData.persistent);
    const slot = (epochOk && hwOk && policyOk) ? findActiveEnabledSlot(lic, licData.sid, licData.fp) : null;
    if (slot) {
      return {
        licensed: true,
        activeSerialId: String(slot.id),
        activeSerialHint: String(slot.hint || licData.hint || ''),
        activeSerialFp: licData.fp,
        requireEveryLaunch: reqEvery,
        placeBound: !reqEvery,
        placeLabel: reqInfo.placeLabel,
        source: 'cookie'
      };
    }
  }

  // Layer 2: Client persistent vault proof (localStorage + IndexedDB) bound to this hardware fingerprint
  const rawDevLic = String(req.headers['x-device-lic'] || '').trim();
  if (!reqEvery && rawDevLic) {
    const tokData = decryptJsonToken(rawDevLic);
    if (tokData && tokData.sid && tokData.fp) {
      const epochOk = !tokData.epoch || tokData.epoch === curEpoch;
      const hwOk = !tokData.hwHash || !reqInfo.hwHash || tokData.hwHash === reqInfo.hwHash;
      const slot = (epochOk && hwOk) ? findActiveEnabledSlot(lic, tokData.sid, tokData.fp) : null;
      if (slot) {
        const freshTok = buildDeviceLicToken(slot, reqInfo.hwHash || tokData.hwHash, curEpoch, true);
        setCookie(req, res, 'ssp_lic', freshTok, { maxAge: COOKIE_MAX_AGE });
        return {
          licensed: true,
          activeSerialId: String(slot.id),
          activeSerialHint: String(slot.hint || tokData.hint || ''),
          activeSerialFp: computeSerialEntryFingerprint(slot),
          requireEveryLaunch: false,
          placeBound: true,
          placeLabel: reqInfo.placeLabel,
          source: 'device_vault',
          freshDeviceLicToken: freshTok
        };
      }
    }
  }

  // Layer 3: Server-side Trusted Device + Place Fingerprint registry in Private Vercel Blob
  if (!reqEvery && reqInfo.hwHash && reqInfo.placeHash && Array.isArray(lic && lic.trustedDevices)) {
    const rec = lic.trustedDevices.find(d => d && d.hwHash === reqInfo.hwHash && d.placeHash === reqInfo.placeHash);
    if (rec) {
      const slot = findActiveEnabledSlot(lic, rec.serialId, rec.serialFp);
      if (slot) {
        const freshTok = buildDeviceLicToken(slot, reqInfo.hwHash, curEpoch, true);
        setCookie(req, res, 'ssp_lic', freshTok, { maxAge: COOKIE_MAX_AGE });
        return {
          licensed: true,
          activeSerialId: String(slot.id),
          activeSerialHint: String(slot.hint || ''),
          activeSerialFp: computeSerialEntryFingerprint(slot),
          requireEveryLaunch: false,
          placeBound: true,
          placeLabel: rec.placeLabel || reqInfo.placeLabel,
          source: 'place_fingerprint',
          freshDeviceLicToken: freshTok
        };
      }
    }
  }

  return { licensed: false, activeSerialId: '', activeSerialHint: '', activeSerialFp: '', requireEveryLaunch: reqEvery, placeBound: false, placeLabel: '', source: '' };
}

function authenticateRequest(req, cookies, cfg, licState, allowCookieAuth) {
  if (!licState.licensed) return null;
  let tok = String(req.headers['x-auth-token'] || '').trim();
  if (!tok && allowCookieAuth) tok = String(cookies.ssp_auth || '').trim();
  if (!tok) return null;
  const data = decryptJsonToken(tok);
  if (!data || !data.role || !data.username) return null;
  if (data.exp && Date.now() > data.exp) return null;
  if (data.authTag !== computeAuthStateTag(cfg.auth)) return null;
  if (data.licFp && data.licFp !== licState.activeSerialFp) return null;
  return data;
}

// ================= TURBO PORTAL PROXY HELPERS =================
async function ensureTurboPortalToken(cfg, reqEmail, reqPass, reqToken, forceRefresh) {
  if (!forceRefresh && reqToken) return { token: reqToken };
  const email = (reqEmail || cfg.turboEmail || '').trim();
  const password = reqPass || cfg.turboPassword || '';
  const baseUrl = (cfg.baseUrl || 'https://platform.turbo.info').replace(/\/+$/, '');

  if (!forceRefresh && _portalTokenCache.token && _portalTokenCache.email.toLowerCase() === email.toLowerCase() && (Date.now() - _portalTokenCache.at) < 30 * 60 * 1000) {
    return { token: _portalTokenCache.token };
  }
  if (!email || !password) {
    return { token: '', error: 'بيانات دخول حساب تربو (البريد وكلمة المرور) غير مسجلة' };
  }
  try {
    const r = await fetch(baseUrl + '/api/client/login2', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Accept': 'application/json', 'lang': 'ar' },
      body: JSON.stringify({ email, password, acceptTerms: true })
    });
    const j = await r.json().catch(() => ({}));
    const tok = j && j.data && j.data.access_token ? String(j.data.access_token) : '';
    if (!tok) return { token: '', error: (j && j.message) || 'تعذر تسجيل الدخول في حساب تربو' };
    _portalTokenCache = { email, token: tok, at: Date.now() };
    return { token: tok, clientName: j.data.client_name || '', companyName: j.data.company_name || '', clientId: j.data.client_id || 0 };
  } catch (e) {
    return { token: '', error: 'خطأ اتصال بسيرفر تربو: ' + e.message };
  }
}

async function callTurboPortalAuthed(cfg, pathAndQuery, method, jsonBody, reqEmail, reqPass, reqToken) {
  const baseUrl = (cfg.baseUrl || 'https://platform.turbo.info').replace(/\/+$/, '');
  const auth = await ensureTurboPortalToken(cfg, reqEmail, reqPass, reqToken, false);
  if (!auth.token) return { ok: false, error: auth.error, token: '' };
  let activeTok = auth.token;

  const execCall = async (tok) => {
    const opts = {
      method,
      headers: {
        'Authorization': 'Bearer ' + tok,
        'Accept': 'application/json',
        'lang': 'ar'
      }
    };
    if (jsonBody != null && method !== 'GET') {
      opts.headers['Content-Type'] = 'application/json';
      opts.body = typeof jsonBody === 'string' ? jsonBody : JSON.stringify(jsonBody);
    }
    const r = await fetch(baseUrl + '/api/client' + pathAndQuery, opts);
    const txt = await r.text();
    let json = null;
    try { json = JSON.parse(txt); } catch (e) {}
    return { status: r.status, text: txt, json };
  };

  let res = await execCall(activeTok);
  if (res.status === 401 || (res.json && String(res.json.message || '').toLowerCase().includes('unauthenticated'))) {
    const refreshed = await ensureTurboPortalToken(cfg, reqEmail, reqPass, '', true);
    if (refreshed.token) {
      activeTok = refreshed.token;
      res = await execCall(activeTok);
    }
  }
  return { ok: res.status >= 200 && res.status < 300, status: res.status, json: res.json, text: res.text, token: activeTok };
}

function slimObjKeys(obj, keys) {
  if (!obj || typeof obj !== 'object') return obj;
  const o = {};
  for (const k of keys) {
    if (obj[k] !== undefined && obj[k] !== null && obj[k] !== '') o[k] = obj[k];
  }
  return o;
}

function extractReturnedWarehouseName(item) {
  if (!item || !item.returned_warehouse_status || typeof item.returned_warehouse_status !== 'object') return '';
  return String(item.returned_warehouse_status.name || item.returned_warehouse_status.name_for_client || '').trim();
}

async function runPool(items, concurrency, workerFn) {
  let idx = 0;
  const count = Math.min(Math.max(1, concurrency), items.length || 1);
  await Promise.all(Array.from({ length: count }, async () => {
    while (idx < items.length) {
      const i = idx++;
      await workerFn(items[i], i);
    }
  }));
}

// ================= MAIN HANDLER =================
async function handler(req, res) {
  try {
    if (!isOriginAllowed(req)) {
      return sendJson(res, 403, { success: false, error: 'Origin rejected' });
    }
    if (req.method === 'OPTIONS') {
      res.statusCode = 200;
      return res.end('');
    }

    const urlObj = new URL(req.url, 'http://localhost');
    let reqPath = urlObj.searchParams.get('__ssp_path') || urlObj.pathname;
    if (!reqPath.startsWith('/')) reqPath = '/' + reqPath;
    reqPath = reqPath.replace(/\/{2,}/g, '/');
    const method = String(req.method || 'GET').toUpperCase();
    const cookies = parseCookies(req);

    // Public utility routes
    if (reqPath === '/api/ping') {
      return sendJson(res, 200, {
        alive: true,
        mode: 'web',
        version: APP_VERSION,
        storage: getVercelBlobModule() ? 'blob' : 'ephemeral'
      });
    }
    if (reqPath === '/api/net-check') return sendJson(res, 200, { online: true, mode: 'web' });
    if (reqPath === '/api/exit') return sendJson(res, 200, { exiting: false, mode: 'web' });

    const cfg = await loadConfig(false);
    const reqInfo = computeRequestDeviceAndPlace(req);
    const licState = resolveRequestLicense(req, res, cookies, cfg, reqInfo);

    // -------- PRE-AUTH LICENSE ROUTES --------
    if (reqPath === '/api/license/status' && method === 'GET') {
      const rl = checkRateLimitCookie(cookies, 'serial');
      const out = {
        success: true,
        licensed: licState.licensed,
        activeSerialId: licState.activeSerialId,
        activeSerialHint: licState.activeSerialHint,
        requireEveryLaunch: licState.requireEveryLaunch,
        placeBound: !!licState.placeBound,
        placeLabel: licState.placeLabel || '',
        licenseSource: licState.source || '',
        lockoutSeconds: rl.lockRem,
        appName: APP_DISPLAY_NAME,
        version: APP_VERSION,
        copyright: APP_COPYRIGHT
      };
      if (licState.freshDeviceLicToken) out.deviceLicToken = licState.freshDeviceLicToken;
      return sendJson(res, 200, out);
    }

    if (reqPath === '/api/license/activate' && method === 'POST') {
      const rl = checkRateLimitCookie(cookies, 'serial');
      if (rl.lockRem > 0) {
        return sendJson(res, 429, {
          success: false, lockedOut: true, retryAfterSec: rl.lockRem,
          error: `تم إيقاف محاولات التفعيل مؤقتاً للحماية — انتظر ${rl.lockRem} ثانية`
        });
      }
      const body = await readJsonBody(req);
      const rawSerial = String(body.serial || '');
      const norm = normalizeSerialInput(rawSerial);
      if (norm.length < 8) {
        return sendJson(res, 400, { success: false, error: 'يرجى إدخال سيريال تفعيل صحيح (مثال: SSP-XXXX-XXXX-XXXX-XXXX)' });
      }
      const freshCfg = await loadConfig(true);
      let matched = null;
      for (const s of (freshCfg.license.serials || [])) {
        if (s.enabled === false) continue;
        if (verifyPasswordHash(norm, s.salt, s.hash, s.iter)) {
          matched = s;
          break;
        }
      }
      if (!matched) {
        const nextRl = updateRateLimitCookie(req, res, cookies, 'serial', false, 5, 60);
        return sendJson(res, nextRl.lockedFor > 0 ? 429 : 401, {
          success: false,
          lockedOut: nextRl.lockedFor > 0,
          retryAfterSec: nextRl.lockedFor,
          failedAttempts: nextRl.fails,
          error: nextRl.lockedFor > 0
            ? 'تم حظر محاولات التفعيل لمدة 60 ثانية بعد 5 محاولات خاطئة'
            : `السيريال غير صحيح أو تم إيقافه من الإدارة (محاولة ${nextRl.fails} من 5)`
        });
      }

      updateRateLimitCookie(req, res, cookies, 'serial', true, 5, 60);
      const reqEvery = !!freshCfg.license.requireEveryLaunch;
      const curEpoch = Number(freshCfg.license.trustedEpoch) || 1;
      const licCookieVal = buildDeviceLicToken(matched, reqInfo.hwHash, curEpoch, !reqEvery);
      setCookie(req, res, 'ssp_lic', licCookieVal, reqEvery ? {} : { maxAge: 34560000 });

      if (!reqEvery && (reqInfo.hwHash || reqInfo.placeHash)) {
        upsertTrustedDevice(freshCfg.license, matched, reqInfo);
        await saveConfig(freshCfg);
      }

      return sendJson(res, 200, {
        success: true,
        licensed: true,
        serialId: matched.id,
        serialHint: matched.hint || maskSerialForHint(rawSerial),
        requireEveryLaunch: reqEvery,
        placeBound: !reqEvery,
        placeLabel: reqInfo.placeLabel,
        deviceLicToken: reqEvery ? '' : licCookieVal
      });
    }

    if (reqPath === '/api/license/deactivate' && method === 'POST') {
      clearCookie(req, res, 'ssp_lic');
      clearCookie(req, res, 'ssp_auth');
      if (reqInfo.hwHash || reqInfo.placeHash) {
        const freshCfg = await loadConfig(true);
        if (removeTrustedDevice(freshCfg.license, reqInfo)) {
          await saveConfig(freshCfg);
        }
      }
      return sendJson(res, 200, { success: true, licensed: false });
    }

    // -------- PRE-AUTH STATUS / LOGIN / LOGOUT / FORGET-SAVED --------
    if (reqPath === '/api/auth/status' && method === 'GET') {
      const sess = authenticateRequest(req, cookies, cfg, licState, false);
      const rlLogin = checkRateLimitCookie(cookies, 'login');
      const rlSerial = checkRateLimitCookie(cookies, 'serial');

      let hasSaved = false;
      let savedUsername = '';
      let savedRoleHint = '';
      if (licState.licensed && cookies.ssp_saved) {
        const sv = decryptJsonToken(cookies.ssp_saved);
        if (sv && sv.u && sv.p && sv.tag === computeAuthStateTag(cfg.auth)) {
          hasSaved = true;
          savedUsername = sv.u;
          savedRoleHint = sv.role || '';
        }
      }
      const safeMeta = buildSafeAuthMeta(cfg.auth);
      const statusOut = {
        success: true,
        enforced: true,
        bootId: SERVER_BOOT_ID,
        appName: APP_DISPLAY_NAME,
        version: APP_VERSION,
        copyright: APP_COPYRIGHT,
        licensed: licState.licensed,
        activeSerialId: licState.activeSerialId,
        activeSerialHint: licState.activeSerialHint,
        requireEveryLaunch: licState.requireEveryLaunch,
        placeBound: !!licState.placeBound,
        placeLabel: licState.placeLabel || '',
        licenseSource: licState.source || '',
        serialLockoutSeconds: rlSerial.lockRem,
        authenticated: !!sess,
        locked: !sess,
        role: sess ? sess.role : '',
        username: sess ? sess.username : '',
        hasSavedCreds: hasSaved,
        savedUsername,
        savedRoleHint,
        lockoutSeconds: rlLogin.lockRem,
        profile: safeMeta.profile,
        staffProfile: safeMeta.staffProfile
      };
      if (licState.freshDeviceLicToken) statusOut.deviceLicToken = licState.freshDeviceLicToken;
      return sendJson(res, 200, statusOut);
    }

    if (reqPath === '/api/auth/login' && method === 'POST') {
      if (!licState.licensed) {
        return sendJson(res, 403, { success: false, licenseRequired: true, error: 'البرنامج غير مفعّل — يرجى إدخال سيريال التفعيل الصحيح أولاً' });
      }
      const rl = checkRateLimitCookie(cookies, 'login');
      if (rl.lockRem > 0) {
        return sendJson(res, 429, {
          success: false, lockedOut: true, retryAfterSec: rl.lockRem,
          error: `تم حظر محاولات الدخول مؤقتاً — انتظر ${rl.lockRem} ثانية`
        });
      }
      const body = await readJsonBody(req);
      let username = String(body.username || '').trim();
      let password = String(body.password || '');
      const useSaved = !!body.useSavedPassword;
      const rememberPass = !!body.rememberPassword;

      if (useSaved) {
        const sv = decryptJsonToken(cookies.ssp_saved || '');
        if (sv && sv.u && sv.p && sv.tag === computeAuthStateTag(cfg.auth) && (!username || username.toLowerCase() === sv.u.toLowerCase())) {
          username = sv.u;
          password = sv.p;
        } else {
          clearCookie(req, res, 'ssp_saved');
          return sendJson(res, 401, { success: false, savedExpired: true, error: 'كلمة المرور المحفوظة لم تعد صالحة — اكتب كلمة المرور الحالية' });
        }
      }

      const verified = verifyCredentialsAgainstAuth(cfg.auth, username, password);
      if (!verified) {
        const nextRl = updateRateLimitCookie(req, res, cookies, 'login', false, 5, 30);
        return sendJson(res, nextRl.lockedFor > 0 ? 429 : 401, {
          success: false,
          lockedOut: nextRl.lockedFor > 0,
          retryAfterSec: nextRl.lockedFor,
          failedAttempts: nextRl.fails,
          error: nextRl.lockedFor > 0
            ? 'تم قفل الدخول لمدة 30 ثانية بعد 5 محاولات خاطئة متتالية'
            : `اسم المستخدم أو كلمة المرور غير صحيحة (محاولة ${nextRl.fails} من 5)`
        });
      }

      updateRateLimitCookie(req, res, cookies, 'login', true, 5, 30);
      const authTag = computeAuthStateTag(cfg.auth);
      const token = encryptJsonToken({
        role: verified.role,
        username: verified.username,
        authTag,
        licFp: licState.activeSerialFp,
        iat: Date.now(),
        exp: Date.now() + 12 * 3600 * 1000
      });
      setCookie(req, res, 'ssp_auth', token, {});

      if (rememberPass) {
        setCookie(req, res, 'ssp_saved', encryptJsonToken({ u: verified.username, p: password, role: verified.role, tag: authTag }), { maxAge: 2592000 });
      } else {
        clearCookie(req, res, 'ssp_saved');
      }

      const safeMeta = buildSafeAuthMeta(cfg.auth);
      return sendJson(res, 200, {
        success: true,
        token,
        bootId: SERVER_BOOT_ID,
        role: verified.role,
        username: verified.username,
        hasSavedCreds: rememberPass,
        savedUsername: rememberPass ? verified.username : '',
        profile: safeMeta.profile,
        staffProfile: safeMeta.staffProfile
      });
    }

    if (reqPath === '/api/auth/logout' && method === 'POST') {
      clearCookie(req, res, 'ssp_auth');
      return sendJson(res, 200, { success: true });
    }

    if (reqPath === '/api/auth/forget-saved' && method === 'POST') {
      clearCookie(req, res, 'ssp_saved');
      return sendJson(res, 200, { success: true });
    }

    // ================= MANDATORY LICENSE + AUTH GATE FOR ALL PROTECTED API ROUTES =================
    if (!licState.licensed) {
      return sendJson(res, 403, { success: false, licenseRequired: true, error: 'البرنامج غير مفعّل — يرجى إدخال سيريال التفعيل أولاً' });
    }
    const allowCookie = reqPath.startsWith('/api/receipts/') || reqPath === '/api/database';
    const session = authenticateRequest(req, cookies, cfg, licState, allowCookie);
    if (!session) {
      return sendJson(res, 401, { success: false, authRequired: true, error: 'غير مصرح — يرجى تسجيل الدخول أولاً' });
    }

    // -------- ADMIN LICENSE MANAGER ROUTES --------
    if (reqPath === '/api/license/list' && method === 'GET') {
      if (session.role !== 'admin') return sendJson(res, 403, { success: false, error: 'إدارة السيريالات متاحة للأدمن فقط' });
      const freshCfg = await loadConfig(true);
      const validDevices = pruneInvalidTrustedDevices(freshCfg.license);
      return sendJson(res, 200, {
        success: true,
        activeSerialId: licState.activeSerialId,
        activeSerialHint: licState.activeSerialHint,
        requireEveryLaunch: !!freshCfg.license.requireEveryLaunch,
        trustedDevicesCount: validDevices.length,
        serials: buildSafeLicenseSlots(freshCfg.license)
      });
    }

    if (reqPath === '/api/license/manage' && method === 'POST') {
      if (session.role !== 'admin') return sendJson(res, 403, { success: false, error: 'إدارة السيريالات متاحة للأدمن فقط' });
      const body = await readJsonBody(req);
      const freshCfg = await loadConfig(true);
      const curPass = String(body.currentAdminPassword || '');
      const vAdmin = verifyCredentialsAgainstAuth(freshCfg.auth, freshCfg.auth.adminUsername, curPass);
      if (!vAdmin || vAdmin.role !== 'admin') {
        return sendJson(res, 403, { success: false, error: 'كلمة مرور الأدمن الحالية غير صحيحة — مطلوبة لتعديل السيريالات' });
      }

      const action = String(body.action || '').trim().toLowerCase();
      const slots = freshCfg.license.serials || [];
      let generatedSerial = '';
      let generatedSerials = null;
      let generatedDeviceLicToken = '';

      if (action === 'add') {
        const plainSer = String(body.serial || '').trim() ? String(body.serial).trim().toUpperCase() : generateCryptoSerial();
        const norm = normalizeSerialInput(plainSer);
        if (norm.length < 10) return sendJson(res, 400, { success: false, error: 'السيريال قصير جداً — الحد الأدنى 10 أحرف/أرقام' });
        let n = slots.length + 1;
        let id = 'SSP-' + String(n).padStart(2, '0');
        while (slots.some(x => String(x.id).toLowerCase() === id.toLowerCase())) { n++; id = 'SSP-' + String(n).padStart(2, '0'); }
        const h = createPasswordHash(norm);
        slots.push({
          id, hint: maskSerialForHint(plainSer), label: String(body.label || '').trim() || ('ترخيص #' + n),
          salt: h.salt, hash: h.hash, iter: h.iter, enabled: true, createdAt: new Date().toISOString().slice(0, 10)
        });
        generatedSerial = plainSer;
      } else if (action === 'replace') {
        const slot = slots.find(x => String(x.id).toLowerCase() === String(body.serialId || '').trim().toLowerCase());
        if (!slot) return sendJson(res, 404, { success: false, error: 'السيريال غير موجود' });
        const plainSer = String(body.serial || '').trim() ? String(body.serial).trim().toUpperCase() : generateCryptoSerial();
        const norm = normalizeSerialInput(plainSer);
        if (norm.length < 10) return sendJson(res, 400, { success: false, error: 'السيريال قصير جداً' });
        const h = createPasswordHash(norm);
        slot.salt = h.salt; slot.hash = h.hash; slot.iter = h.iter;
        slot.hint = maskSerialForHint(plainSer);
        slot.enabled = true;
        slot.createdAt = new Date().toISOString().slice(0, 10);
        if (body.label && String(body.label).trim()) slot.label = String(body.label).trim();
        generatedSerial = plainSer;
      } else if (action === 'toggle') {
        const slot = slots.find(x => String(x.id).toLowerCase() === String(body.serialId || '').trim().toLowerCase());
        if (!slot) return sendJson(res, 404, { success: false, error: 'السيريال غير موجود' });
        const curEn = slot.enabled !== false;
        if (curEn && slots.filter(x => x.enabled !== false).length <= 1) {
          return sendJson(res, 400, { success: false, error: 'لا يمكن تعطيل آخر سيريال نشط حتى لا يُقفل البرنامج' });
        }
        slot.enabled = !curEn;
      } else if (action === 'rename') {
        const slot = slots.find(x => String(x.id).toLowerCase() === String(body.serialId || '').trim().toLowerCase());
        if (!slot) return sendJson(res, 404, { success: false, error: 'السيريال غير موجود' });
        if (body.label && String(body.label).trim()) slot.label = String(body.label).trim();
      } else if (action === 'delete') {
        const idx = slots.findIndex(x => String(x.id).toLowerCase() === String(body.serialId || '').trim().toLowerCase());
        if (idx < 0) return sendJson(res, 404, { success: false, error: 'السيريال غير موجود' });
        const enabledOther = slots.filter((x, i) => i !== idx && x.enabled !== false).length;
        if (enabledOther < 1) return sendJson(res, 400, { success: false, error: 'لا يمكن حذف آخر سيريال نشط' });
        slots.splice(idx, 1);
      } else if (action === 'regenerate_all') {
        const cnt = Math.max(1, Math.min(25, Number(body.count) || 10));
        slots.length = 0;
        generatedSerials = [];
        const today = new Date().toISOString().slice(0, 10);
        for (let i = 1; i <= cnt; i++) {
          const plainSer = generateCryptoSerial();
          const h = createPasswordHash(normalizeSerialInput(plainSer));
          const id = 'SSP-' + String(i).padStart(2, '0');
          const hint = maskSerialForHint(plainSer);
          slots.push({ id, hint, label: 'ترخيص #' + i, salt: h.salt, hash: h.hash, iter: h.iter, enabled: true, createdAt: today });
          generatedSerials.push({ id, serial: plainSer, hint });
        }
        // Re-bind current Admin's browser cookie + device/place fingerprint to new slot #1 so admin isn't locked out
        const fSlot = slots[0];
        const fFp = computeSerialEntryFingerprint(fSlot);
        const reqEv = !!freshCfg.license.requireEveryLaunch;
        freshCfg.license.trustedEpoch = (Number(freshCfg.license.trustedEpoch) || 1) + 1;
        freshCfg.license.trustedDevices = [];
        const newLicTok = buildDeviceLicToken(fSlot, reqInfo.hwHash, freshCfg.license.trustedEpoch, !reqEv);
        setCookie(req, res, 'ssp_lic', newLicTok, reqEv ? {} : { maxAge: 34560000 });
        if (!reqEv && (reqInfo.hwHash || reqInfo.placeHash)) upsertTrustedDevice(freshCfg.license, fSlot, reqInfo);
        const nextAuthTok = encryptJsonToken({ role: session.role, username: session.username, authTag: computeAuthStateTag(freshCfg.auth), licFp: fFp, iat: Date.now(), exp: Date.now() + 12 * 3600 * 1000 });
        setCookie(req, res, 'ssp_auth', nextAuthTok, {});
        generatedDeviceLicToken = reqEv ? '' : newLicTok;
      } else if (action === 'set_policy') {
        const reqEv = !!body.requireEveryLaunch;
        freshCfg.license.requireEveryLaunch = reqEv;
        const curEpoch = Number(freshCfg.license.trustedEpoch) || 1;
        const activeSlot = findActiveEnabledSlot(freshCfg.license, licState.activeSerialId, licState.activeSerialFp);
        if (reqEv) {
          freshCfg.license.trustedDevices = [];
        } else if (activeSlot && (reqInfo.hwHash || reqInfo.placeHash)) {
          upsertTrustedDevice(freshCfg.license, activeSlot, reqInfo);
        }
        const updatedLicTok = activeSlot
          ? buildDeviceLicToken(activeSlot, reqInfo.hwHash, curEpoch, !reqEv)
          : encryptJsonToken({ sid: licState.activeSerialId, fp: licState.activeSerialFp, hint: licState.activeSerialHint, hwHash: reqInfo.hwHash, epoch: curEpoch, persistent: !reqEv, iat: Date.now() });
        setCookie(req, res, 'ssp_lic', updatedLicTok, reqEv ? {} : { maxAge: 34560000 });
        generatedDeviceLicToken = reqEv ? '' : updatedLicTok;
      } else if (action === 'clear_devices') {
        freshCfg.license.trustedEpoch = (Number(freshCfg.license.trustedEpoch) || 1) + 1;
        freshCfg.license.trustedDevices = [];
        const reqEv = !!freshCfg.license.requireEveryLaunch;
        const activeSlot = findActiveEnabledSlot(freshCfg.license, licState.activeSerialId, licState.activeSerialFp);
        if (activeSlot) {
          const freshAdmTok = buildDeviceLicToken(activeSlot, reqInfo.hwHash, freshCfg.license.trustedEpoch, !reqEv);
          setCookie(req, res, 'ssp_lic', freshAdmTok, reqEv ? {} : { maxAge: 34560000 });
          if (!reqEv && (reqInfo.hwHash || reqInfo.placeHash)) upsertTrustedDevice(freshCfg.license, activeSlot, reqInfo);
          generatedDeviceLicToken = reqEv ? '' : freshAdmTok;
        }
      } else {
        return sendJson(res, 400, { success: false, error: 'إجراء غير مدعوم' });
      }

      freshCfg.license.serials = slots;
      pruneInvalidTrustedDevices(freshCfg.license);
      await saveConfig(freshCfg);
      const out = {
        success: true,
        action,
        requireEveryLaunch: !!freshCfg.license.requireEveryLaunch,
        trustedDevicesCount: (freshCfg.license.trustedDevices || []).length,
        serials: buildSafeLicenseSlots(freshCfg.license)
      };
      if (generatedSerial) out.generatedSerial = generatedSerial;
      if (generatedSerials) out.generatedSerials = generatedSerials;
      if (typeof generatedDeviceLicToken === 'string' && generatedDeviceLicToken) out.deviceLicToken = generatedDeviceLicToken;
      return sendJson(res, 200, out);
    }

    // -------- AUTH UPDATE ROUTES --------
    if (reqPath === '/api/auth/update' && method === 'POST') {
      if (session.role !== 'admin') return sendJson(res, 403, { success: false, error: 'صلاحية تعديل بيانات الدخول متاحة للأدمن فقط' });
      const body = await readJsonBody(req);
      const freshCfg = await loadConfig(true);
      const auth = freshCfg.auth;
      const uUser = String(body.unifiedUsername || '').trim();
      const uPass = String(body.unifiedPassword || '');
      const aUser = String(body.adminUsername || '').trim();
      const aPass = String(body.adminPassword || '');
      const curPass = String(body.currentAdminPassword || '');
      const changingCreds = !!(uPass || aPass || (uUser && uUser !== auth.unifiedUsername) || (aUser && aUser !== auth.adminUsername));
      if (changingCreds) {
        const vAdmin = verifyCredentialsAgainstAuth(auth, auth.adminUsername, curPass);
        if (!vAdmin || vAdmin.role !== 'admin') {
          return sendJson(res, 403, { success: false, error: 'كلمة مرور الأدمن الحالية غير صحيحة' });
        }
      }
      if (uUser) auth.unifiedUsername = uUser;
      if (aUser) auth.adminUsername = aUser;
      if (uPass) { const h = createPasswordHash(uPass); auth.unifiedPassHash = h.hash; auth.unifiedPassSalt = h.salt; auth.unifiedPassIter = h.iter; }
      if (aPass) { const h = createPasswordHash(aPass); auth.adminPassHash = h.hash; auth.adminPassSalt = h.salt; auth.adminPassIter = h.iter; }
      if (body.profile && typeof body.profile === 'object') auth.profile = body.profile;
      if (body.staffProfile && typeof body.staffProfile === 'object') auth.staffProfile = body.staffProfile;
      await saveConfig(freshCfg);
      const newTok = encryptJsonToken({
        role: 'admin', username: auth.adminUsername, authTag: computeAuthStateTag(auth),
        licFp: licState.activeSerialFp, iat: Date.now(), exp: Date.now() + 12 * 3600 * 1000
      });
      setCookie(req, res, 'ssp_auth', newTok, {});
      return sendJson(res, 200, { success: true, username: auth.adminUsername, token: newTok, auth: buildSafeAuthMeta(auth) });
    }

    if (reqPath === '/api/auth/update-profile' && method === 'POST') {
      const body = await readJsonBody(req);
      const freshCfg = await loadConfig(true);
      if (session.role === 'admin' && body.profile && typeof body.profile === 'object') freshCfg.auth.profile = body.profile;
      if (body.staffProfile && typeof body.staffProfile === 'object') freshCfg.auth.staffProfile = body.staffProfile;
      await saveConfig(freshCfg);
      return sendJson(res, 200, { success: true, auth: buildSafeAuthMeta(freshCfg.auth) });
    }

    // -------- CONFIG & DATABASE ROUTES --------
    if (reqPath === '/api/config') {
      if (method === 'GET') {
        const freshCfg = await loadConfig(false);
        const safe = {};
        for (const [k, v] of Object.entries(freshCfg)) {
          if (k === 'auth' || k === 'turboPassword' || k === 'license') continue;
          safe[k] = v;
        }
        safe.auth = buildSafeAuthMeta(freshCfg.auth);
        safe.hasTurboPassword = !!freshCfg.turboPassword;
        safe.turboPassword = '';
        safe.licenseMeta = {
          activeSerialId: licState.activeSerialId,
          activeSerialHint: licState.activeSerialHint,
          requireEveryLaunch: licState.requireEveryLaunch,
          totalCount: (freshCfg.license.serials || []).length,
          enabledCount: (freshCfg.license.serials || []).filter(s => s.enabled !== false).length
        };
        return sendJson(res, 200, safe);
      }
      if (method === 'POST') {
        const incoming = await readJsonBody(req);
        const existing = await loadConfig(true);
        for (const [k, v] of Object.entries(incoming || {})) {
          if (k === 'auth' || k === 'hasTurboPassword' || k === 'license' || k === 'licenseMeta') continue;
          if (k === 'turboPassword') {
            if (v && String(v).trim()) existing.turboPassword = String(v);
            continue;
          }
          existing[k] = v;
        }
        await saveConfig(existing);
        return sendJson(res, 200, { success: true });
      }
    }

    if (reqPath === '/api/database') {
      if (method === 'GET') {
        const dbObj = await readStateJson('state/smart_shipping_db.json');
        return sendJson(res, 200, dbObj || {
          version: 2, placesEngineVersion: 2, updatedAt: '',
          walletTransactions: [], courierRows: [], settlementState: null, lastSession: null,
          sentRegistry: {}, offlineQueue: [], learnedPriceRules: [], learnedPlaceRules: [],
          knownSalesReps: [], turboLiveCache: null, turboReturnsCache: null, minedTurboMissionSigs: {}
        });
      }
      if (method === 'POST') {
        const dbIncoming = await readJsonBody(req);
        if (!dbIncoming || typeof dbIncoming !== 'object') return sendJson(res, 400, { success: false, error: 'Invalid database payload' });
        await writeStateJson('state/smart_shipping_db.json', dbIncoming);
        return sendJson(res, 200, { success: true });
      }
    }

    if (reqPath === '/api/regions' && method === 'GET') {
      const regCandidates = [
        path.join(process.cwd(), 'turbo_regions_api.json'),
        path.join(__dirname, '..', 'turbo_regions_api.json')
      ];
      const regPath = regCandidates.find(p => fs.existsSync(p));
      if (regPath) {
        res.statusCode = 200;
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        res.setHeader('Cache-Control', 'public, max-age=3600');
        return res.end(fs.readFileSync(regPath));
      }
      return sendJson(res, 200, {});
    }

    if (reqPath === '/api/sync-regions' && method === 'POST') {
      return sendJson(res, 200, { success: false, message: 'Using embedded Egypt regions database (4,880 areas)' });
    }

    // -------- RECEIPTS & OCR ROUTES --------
    if (reqPath === '/api/save-receipt' && method === 'POST') {
      const body = await readJsonBody(req);
      let b64 = String(body.dataUrl || body.image || '');
      const rawId = String(body.id || Date.now()).replace(/[^A-Za-z0-9_-]/g, '');
      if (!b64) return sendJson(res, 400, { success: false, error: 'No image data' });
      let ext = '.jpg';
      let mime = 'image/jpeg';
      if (b64.startsWith('data:image/png')) { ext = '.png'; mime = 'image/png'; }
      else if (b64.startsWith('data:image/webp')) { ext = '.webp'; mime = 'image/webp'; }
      const ci = b64.indexOf(',');
      if (ci >= 0) b64 = b64.slice(ci + 1);
      const fileName = 'rcpt_' + (rawId || Date.now()) + ext;
      await writeBlobBuffer('receipts/' + fileName, Buffer.from(b64, 'base64'), mime);
      return sendJson(res, 200, { success: true, url: '/receipts/' + fileName });
    }

    if (reqPath.startsWith('/api/receipts/') && method === 'GET') {
      const fileName = path.basename(decodeURIComponent(reqPath.slice('/api/receipts/'.length)));
      const buf = await readBlobBuffer('receipts/' + fileName);
      if (!buf) { res.statusCode = 404; return res.end('Receipt not found'); }
      const mime = fileName.endsWith('.png') ? 'image/png' : (fileName.endsWith('.webp') ? 'image/webp' : 'image/jpeg');
      res.statusCode = 200;
      res.setHeader('Content-Type', mime);
      return res.end(buf);
    }

    if (reqPath === '/api/ocr-receipt' && method === 'POST') {
      return sendJson(res, 200, { success: false, text: '', error: 'OCR محلي متاح في نسخة سطح المكتب — يمكنك لصق نص رسالة التحويل أو إدخال المبلغ يدوياً' });
    }

    // -------- TURBO ORDER SUBMISSION ROUTES --------
    if (reqPath === '/api/warm-turbo' && method === 'POST') {
      return sendJson(res, 200, { warmed: true });
    }

    if (reqPath === '/api/abort-batch' && method === 'POST') {
      const body = await readJsonBody(req);
      if (body.batchId) _abortedBatches.add(String(body.batchId));
      return sendJson(res, 200, { aborted: true });
    }

    if (reqPath === '/api/add-order' && method === 'POST') {
      const payload = await readJsonBody(req);
      if (!payload.authentication_key && cfg.apiKey) payload.authentication_key = cfg.apiKey;
      if ((!payload.main_client_code || Number(payload.main_client_code) === 0) && cfg.mainClientCode) payload.main_client_code = Number(cfg.mainClientCode);
      const baseUrl = (cfg.baseUrl || 'https://platform.turbo.info').replace(/\/+$/, '');
      const r = await fetch(baseUrl + '/external-api/add-order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
        body: JSON.stringify(payload)
      });
      const txt = await r.text();
      res.statusCode = r.status;
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      return res.end(txt);
    }

    if (reqPath === '/api/add-orders-stream' && method === 'POST') {
      const body = await readJsonBody(req);
      const orders = Array.isArray(body.orders) ? body.orders : [];
      const concurrency = Math.max(1, Math.min(24, Number(body.concurrency) || 12));
      const maxAttempts = Math.max(1, Math.min(3, Number(body.maxAttempts) || 2));
      const batchId = String(body.batchId || ('b_' + Date.now()));
      _abortedBatches.delete(batchId);

      const baseUrl = (cfg.baseUrl || 'https://platform.turbo.info').replace(/\/+$/, '');
      res.statusCode = 200;
      res.setHeader('Content-Type', 'application/x-ndjson; charset=utf-8');
      res.setHeader('Cache-Control', 'no-cache, no-store');

      let sent = 0, failed = 0;
      await runPool(orders, concurrency, async (ord) => {
        if (_abortedBatches.has(batchId)) return;
        let payloadObj = {};
        try { payloadObj = typeof ord.payloadJson === 'string' ? JSON.parse(ord.payloadJson) : (ord.payloadJson || {}); } catch (e) {}
        if (!payloadObj.authentication_key && cfg.apiKey) payloadObj.authentication_key = cfg.apiKey;
        if ((!payloadObj.main_client_code || Number(payloadObj.main_client_code) === 0) && cfg.mainClientCode) payloadObj.main_client_code = Number(cfg.mainClientCode);

        let lastStatus = 0;
        let lastJson = null;
        let lastErr = '';
        for (let att = 1; att <= maxAttempts; att++) {
          if (_abortedBatches.has(batchId)) return;
          try {
            const r = await fetch(baseUrl + '/external-api/add-order', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
              body: JSON.stringify(payloadObj)
            });
            lastStatus = r.status;
            const t = await r.text();
            try { lastJson = JSON.parse(t); } catch (e) { lastJson = { raw: t }; }
            if (r.status === 429 || r.status >= 500) {
              if (att < maxAttempts) { await new Promise(w => setTimeout(w, att * 600)); continue; }
            }
            break;
          } catch (e) {
            lastErr = e.message;
            if (att < maxAttempts) await new Promise(w => setTimeout(w, att * 500));
          }
        }
        const ok = lastStatus >= 200 && lastStatus < 300 && lastJson && (lastJson.success === 1 || lastJson.success === true || (lastJson.status === 200 && !lastJson.error_msg && !lastJson.errors));
        if (ok) sent++; else failed++;
        res.write(JSON.stringify({ type: 'item', rowKey: ord.rowKey, status: lastStatus, res: lastJson || { error_msg: lastErr } }) + '\n');
      });
      res.write(JSON.stringify({ type: 'summary', batchId, sent, failed, aborted: _abortedBatches.has(batchId) }) + '\n');
      return res.end();
    }

    // -------- TURBO PORTAL LIVE ROUTES --------
    if (reqPath === '/api/turbo-portal/login' && method === 'POST') {
      const body = await readJsonBody(req);
      const r = await ensureTurboPortalToken(cfg, body.email, body.password, '', true);
      if (!r.token) return sendJson(res, 400, { success: false, error: r.error });
      return sendJson(res, 200, { success: true, token: r.token, clientName: r.clientName || '', companyName: r.companyName || '' });
    }

    if (reqPath === '/api/turbo-portal/missions' && method === 'POST') {
      const body = await readJsonBody(req);
      const page = Number(body.page) || 1;
      const perPage = Number(body.perPage) || 100;
      const r = await callTurboPortalAuthed(cfg, `/mission/all?page=${page}&per_page=${perPage}&sort_by=code&sort_order=desc`, 'POST', {}, body.email, body.password, body.token);
      if (!r.ok || !r.json) return sendJson(res, 502, { success: false, error: r.error || 'تعذر سحب المهمات من تربو' });
      const missions = Array.isArray(r.json.feed) ? r.json.feed : (Array.isArray(r.json.data) ? r.json.data : []);
      return sendJson(res, 200, { success: true, token: r.token, missions });
    }

    if ((reqPath === '/api/turbo-portal/mission-details' || reqPath === '/api/turbo-portal/mission-details-stream') && method === 'POST') {
      const body = await readJsonBody(req);
      const ids = Array.from(new Set((Array.isArray(body.ids) ? body.ids : []).map(x => String(x || '').trim()).filter(Boolean)));
      if (!ids.length) return sendJson(res, 400, { success: false, error: 'لم يتم تحديد رقم المهمة' });
      const auth = await ensureTurboPortalToken(cfg, body.email, body.password, body.token, false);
      if (!auth.token) return sendJson(res, 400, { success: false, error: auth.error });
      let activeTok = auth.token;

      const isStream = reqPath.endsWith('-stream');
      if (isStream) {
        res.statusCode = 200;
        res.setHeader('Content-Type', 'application/x-ndjson; charset=utf-8');
        res.setHeader('Cache-Control', 'no-cache, no-store');
      }
      const details = [];
      const errors = {};
      let okCount = 0;

      await runPool(ids, 16, async (mId) => {
        try {
          const r = await callTurboPortalAuthed(cfg, '/mission/show?id=' + encodeURIComponent(mId), 'GET', null, body.email, body.password, activeTok);
          if (r.token) activeTok = r.token;
          const p = r.json && (r.json.data || r.json.feed || r.json);
          if (p && (p.request || p.shipments || p.transactions)) {
            const reqId = p.request && p.request.id != null ? String(p.request.id).trim() : mId;
            if (reqId !== mId) {
              errors[mId] = `عدم تطابق رقم المهمة (${reqId})`;
              if (isStream) res.write(JSON.stringify({ type: 'error', id: mId, error: errors[mId] }) + '\n');
              return;
            }
            const det = {
              id: mId,
              request: p.request ? { id: p.request.id, amount: p.request.amount } : null,
              request_status_name: p.request_status_name || '',
              shipments: (Array.isArray(p.shipments) ? p.shipments : []).map(s => slimObjKeys(s, MISSION_SHIPMENT_KEEP_KEYS)),
              transactions: (Array.isArray(p.transactions) ? p.transactions : []).map(t => slimObjKeys(t, MISSION_TRX_KEEP_KEYS))
            };
            okCount++;
            details.push(det);
            if (isStream) res.write(JSON.stringify({ type: 'item', id: mId, det }) + '\n');
          } else {
            errors[mId] = (r.json && r.json.message) || r.error || 'استجابة فارغة';
            if (isStream) res.write(JSON.stringify({ type: 'error', id: mId, error: errors[mId] }) + '\n');
          }
        } catch (e) {
          errors[mId] = e.message;
          if (isStream) res.write(JSON.stringify({ type: 'error', id: mId, error: e.message }) + '\n');
        }
      });

      if (isStream) {
        res.write(JSON.stringify({ type: 'summary', token: activeTok, count: okCount, total: ids.length }) + '\n');
        return res.end();
      }
      return sendJson(res, 200, { success: true, token: activeTok, count: details.length, details, errors });
    }

    if ((reqPath === '/api/turbo-portal/courier-shipments' || reqPath === '/api/turbo-portal/status-shipments') && method === 'POST') {
      const body = await readJsonBody(req);
      const isStatusRoute = reqPath.endsWith('/status-shipments');
      const slugs = Array.isArray(body.statuses) && body.statuses.length
        ? body.statuses.map(s => String(s || '').trim()).filter(Boolean)
        : (isStatusRoute ? ['kyd-altnfyth', 'out-for-delivery', 'delayed-with-captain'] : ['out-for-delivery', 'delayed-with-captain']);
      const extraSlugs = isStatusRoute && Array.isArray(body.extraLookupStatuses)
        ? body.extraLookupStatuses.map(s => String(s || '').trim()).filter(s => s && !slugs.includes(s))
        : [];
      const maxPages = Math.max(1, Math.min(8, Number(body.maxPages) || (isStatusRoute ? 5 : 2)));
      const extraMaxPages = Math.max(1, Math.min(4, Number(body.extraMaxPages) || 2));
      const enrichDetails = body.enrichDetails !== false;
      const cachedCaptains = (body.cachedCaptains && typeof body.cachedCaptains === 'object') ? body.cachedCaptains : null;

      const auth = await ensureTurboPortalToken(cfg, body.email, body.password, body.token, false);
      if (!auth.token) return sendJson(res, 400, { success: false, error: auth.error });
      let activeTok = auth.token;

      const tabCounts = {};
      const seenPrimary = new Set();
      const seenExtra = new Set();
      const shipments = [];
      const extraShipments = [];

      const pullSlug = async (slug, isPrimary) => {
        const limit = isPrimary ? maxPages : extraMaxPages;
        let collected = 0;
        for (let page = 1; page <= limit; page++) {
          const r = await callTurboPortalAuthed(cfg, `/shipments/status/${encodeURIComponent(slug)}?page=${page}&per_page=100`, 'POST', {}, body.email, body.password, activeTok);
          if (r.token) activeTok = r.token;
          if (!r.ok || !r.json) break;
          const rn = r.json.response || r.json;
          const fc = Number(rn.feed_count) || 0;
          if (tabCounts[slug] === undefined || fc > tabCounts[slug]) tabCounts[slug] = fc;
          const feed = Array.isArray(rn.feed) ? rn.feed : [];
          if (!feed.length) break;
          for (const item of feed) {
            if (!item || !item.id) continue;
            const idStr = String(item.id);
            const rwName = extractReturnedWarehouseName(item);
            delete item.barcode;
            delete item.captain_photo;
            delete item.returned_warehouse_status;
            if (rwName) item.returned_warehouse_name = rwName;
            item._tab_slug = slug;
            if (isPrimary) {
              if (!seenPrimary.has(idStr)) { seenPrimary.add(idStr); shipments.push(item); }
            } else if (!seenPrimary.has(idStr) && !seenExtra.has(idStr)) {
              seenExtra.add(idStr);
              extraShipments.push(slimObjKeys(item, [
                'id', 'code', 'invoice_number', 'receiver', 'phone1', 'phone2', 'status_text',
                'status_slug', '_tab_slug', 'amount_to_be_collected', 'old_amount_to_collect',
                'returned_reason', 'returned_warehouse_name', 'location', 'current_branch_name',
                'captain_name', 'notes', 'created_at', 'updated_at'
              ]));
            }
          }
          collected += feed.length;
          if (feed.length < 100 || (fc > 0 && collected >= fc) || (isPrimary && shipments.length >= 500)) break;
        }
      };

      await Promise.all([
        ...slugs.map(s => pullSlug(s, true)),
        ...extraSlugs.map(s => pullSlug(s, false))
      ]);

      const cleanExtra = extraShipments.filter(x => !seenPrimary.has(String(x.id)));

      if (enrichDetails && shipments.length) {
        const toEnrich = [];
        for (const item of shipments) {
          const idStr = String(item.id || '');
          const cached = cachedCaptains && cachedCaptains[idStr];
          if (cached && cached.captain_phone_number_1 && (!item.captain_name || String(cached.captain_name || '').toLowerCase() === String(item.captain_name).toLowerCase())) {
            for (const [k, v] of Object.entries(cached)) {
              if (!item[k] && v) item[k] = v;
            }
            continue;
          }
          toEnrich.push(item);
        }
        await runPool(toEnrich, 24, async (item) => {
          try {
            const dr = await callTurboPortalAuthed(cfg, '/order/' + encodeURIComponent(String(item.id)), 'GET', null, body.email, body.password, activeTok);
            if (dr.token) activeTok = dr.token;
            const detData = dr.json && dr.json.data;
            if (detData && detData.shipment) {
              const sh = detData.shipment;
              for (const fk of ['captain_phone_number_1', 'captain_phone_number_2', 'captain_name', 'branch_name', 'state_name', 'city_name', 'ai_state', 'ai_city', 'accepted_date', 'invoice_number', 'return_reason_note', 'captain_notes', 'notes', 'sub_sender', 'second_client', 'order_summary', 'sales']) {
                if (sh[fk] !== undefined && sh[fk] !== null && sh[fk] !== '') item[fk] = sh[fk];
              }
            }
            if (detData && detData.last_delay) {
              item.delay_reason = detData.last_delay.reason || detData.last_delay.note || '';
              item.delay_date = detData.last_delay.delay_date || '';
              if (detData.last_delay.delay_count != null) item.delay_count = detData.last_delay.delay_count;
            }
          } catch (e) {}
        });
      }

      const outObj = { success: true, token: activeTok, count: shipments.length, shipments };
      if (isStatusRoute) {
        outObj.tabCounts = tabCounts;
        outObj.extraShipments = cleanExtra;
      }
      return sendJson(res, 200, outObj);
    }

    return sendJson(res, 404, { success: false, error: 'Not Found' });
  } catch (err) {
    return sendJson(res, 500, { success: false, error: (err && err.message) || 'Internal Server Error' });
  }
}

module.exports = handler;
