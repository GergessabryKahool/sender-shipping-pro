const fs = require('fs');
const path = require('path');

const rawRegions = fs.readFileSync(path.join(__dirname, 'turbo_regions_api.json'), 'utf8').replace(/^\uFEFF/, '');
const fullRegions = JSON.parse(rawRegions);

// Compact DB: { govName: { id: govId, areas: [ [name, statusCode, areaId], ... ] } }
// statusCode: 1 = مغطاة, 2 = نقطة تسليم, 0 = غير مغطاة
const compactDb = {};
let totalAreasCount = 0;
for (const [govName, govObj] of Object.entries(fullRegions)) {
  const seen = new Set();
  const list = [];
  for (const a of (govObj.areas || [])) {
    const nm = String(a.name || '').trim();
    if (!nm || nm === 'nan' || /^\d+$/.test(nm) || seen.has(nm)) continue;
    seen.add(nm);
    const sc = a.status === 'مغطاة' ? 1 : (a.status === 'نقطة تسليم' ? 2 : 0);
    list.push([nm, sc, a.id]);
    totalAreasCount++;
  }
  compactDb[govName] = { id: govObj.id, areas: list };
}

const rawPlacesKb = fs.existsSync(path.join(__dirname, 'egypt_places_kb.json'))
  ? fs.readFileSync(path.join(__dirname, 'egypt_places_kb.json'), 'utf8').replace(/^\uFEFF/, '')
  : '[]';
const verifiedPlacesKb = JSON.parse(rawPlacesKb);
const totalKbAliasesCount = verifiedPlacesKb.reduce((acc, e) => acc + (Array.isArray(e.aliases) ? e.aliases.length : 0), 0);

// Public build defaults only (real local settings always load dynamically via authenticated /api/config)
const publicBuildConfig = {
  baseUrl: 'https://platform.turbo.info',
  mainClientCode: 0,
  subSender: '',
  followPhone: '',
  shipmentType: 1,
  openPkg: 1,
  minAddrLen: 15,
  autoFixPrices: true,
  smartLearnPrices: true,
  deductPaid: false,
  sendConcurrency: 12,
  priceRulesVersion: 2,
  priceRules: [],
  customRegionRules: []
};

let iconB64 = '';
try {
  const localPng = path.join(__dirname, 'app_icon.png');
  if (fs.existsSync(localPng)) {
    iconB64 = fs.readFileSync(localPng).toString('base64');
  } else {
    iconB64 = fs.readFileSync(path.join(process.env.TEMP || '', 'icon_b64.txt'), 'utf8').trim();
  }
} catch (e) {}
const iconDataUri = iconB64 ? `data:image/png;base64,${iconB64}` : '/favicon.ico?v=4';

const html = `<!DOCTYPE html>
<html lang="ar" dir="rtl" data-theme="light">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Sender Shipping Pro v6.0 — منظومة سيندر شيبنج الاحترافية | By Gerges Sabry</title>
  <link rel="icon" type="image/png" sizes="256x256" href="${iconDataUri}" />
  <link rel="shortcut icon" href="/favicon.ico?v=4" />
  <link rel="apple-touch-icon" href="${iconDataUri}" />
  <script defer src="xlsx.full.min.js"></script>
  <style>
    :root {
      --lg-blur: 18px;
      --lg-sat: 165%;
      --lg-radius: 24px;
      --lg-angle: 0deg;
      --lg-ior: 1.50;
      --lg-thickness: 22;
      --lg-fresnel: 0.65;
      --lg-glare-angle: 320deg;
      --lg-glare-opacity: 0.28;
      --lg-overlight-tint: rgba(255, 255, 255, 0.48);
      /* open-glass-ui CSS-first material tokens */
      --ogui-light-angle: 320deg;
      --ogui-glass-blur: var(--lg-blur);
      --ogui-glass-frost: 0.24;
      --ogui-glass-refraction: var(--lg-ior);
      --ogui-rim-intensity: 1;
      --ogui-color-surface: rgba(255, 255, 255, 0.58);
      --ogui-color-border: rgba(255, 255, 255, 0.88);
      --ogui-color-text: #0f172a;
      --bg-main: #eef3f9;
      --bg-elevated: rgba(255, 255, 255, 0.68);
      --bg-card: rgba(255, 255, 255, 0.56);
      --bg-subtle: rgba(248, 251, 255, 0.52);
      --bg-glass: rgba(255, 255, 255, 0.60);
      --glass-surface: linear-gradient(160deg, rgba(255, 255, 255, 0.80) 0%, rgba(248, 251, 255, 0.64) 55%, rgba(255, 255, 255, 0.74) 100%);
      --glass-surface-strong: linear-gradient(160deg, rgba(255, 255, 255, 0.94) 0%, rgba(247, 250, 253, 0.88) 100%);
      --glass-table: rgba(255, 255, 255, 0.84);
      --glass-border: rgba(255, 255, 255, 0.94);
      --glass-border-bottom: rgba(15, 23, 42, 0.07);
      --glass-border-subtle: rgba(15, 23, 42, 0.06);
      --glass-rim: inset 0 1px 0 rgba(255, 255, 255, 0.96), inset 0 -1px 0 rgba(15, 23, 42, 0.04);
      --glass-blur: blur(var(--lg-blur)) saturate(var(--lg-sat)) brightness(1.01);
      --text-main: #0f172a;
      --text-secondary: #334155;
      --text-muted: #64748b;
      --border-color: rgba(15, 23, 42, 0.08);
      --border-strong: rgba(255, 255, 255, 0.78);
      --primary: #007aff;
      --primary-hover: #0066d6;
      --primary-soft: rgba(0, 122, 255, 0.11);
      --accent: #0f766e;
      --emerald: #059669;
      --emerald-soft: rgba(16, 185, 129, 0.13);
      --emerald-text: #065f46;
      --amber: #d97706;
      --amber-soft: rgba(245, 158, 11, 0.14);
      --amber-text: #78350f;
      --rose: #e11d48;
      --rose-soft: rgba(225, 29, 72, 0.11);
      --rose-text: #9f1239;
      --sky: #0284c7;
      --sky-soft: rgba(14, 165, 233, 0.12);
      --shadow-sm: var(--glass-rim), 0 6px 20px -6px rgba(15, 23, 42, 0.08);
      --shadow-md: var(--glass-rim), 0 14px 36px -10px rgba(15, 23, 42, 0.12), 0 2px 6px rgba(15, 23, 42, 0.04);
      --shadow-lg: var(--glass-rim), 0 28px 64px -14px rgba(15, 23, 42, 0.18);
      --radius-sm: 12px;
      --radius-md: 20px;
      --radius-lg: 26px;
      --row-hover: rgba(241, 245, 249, 0.72);
      --row-warn: rgba(245, 158, 11, 0.09);
      --row-warn-hover: rgba(245, 158, 11, 0.16);
      --row-price: rgba(13, 148, 136, 0.08);
      --row-sent: rgba(16, 185, 129, 0.09);
      --thead-bg: rgba(248, 250, 252, 0.86);
      --thead-text: #0f172a;
      --thead-border: rgba(15, 23, 42, 0.08);
      --spring: cubic-bezier(0.22, 1, 0.36, 1);
    }

    html[data-theme="dark"] {
      --ogui-color-surface: rgba(24, 32, 46, 0.48);
      --ogui-color-border: rgba(255, 255, 255, 0.24);
      --ogui-color-text: #f1f5f9;
      --bg-main: #0f1622;
      --bg-elevated: rgba(255, 255, 255, 0.07);
      --bg-card: rgba(22, 30, 44, 0.50);
      --bg-subtle: rgba(255, 255, 255, 0.055);
      --bg-glass: rgba(22, 30, 44, 0.48);
      --glass-surface: linear-gradient(155deg, rgba(30, 41, 59, 0.62) 0%, rgba(19, 27, 40, 0.54) 52%, rgba(26, 36, 52, 0.58) 100%);
      --glass-surface-strong: linear-gradient(155deg, rgba(24, 34, 50, 0.90) 0%, rgba(16, 23, 36, 0.86) 100%);
      --glass-table: rgba(20, 28, 42, 0.78);
      --glass-border: rgba(255, 255, 255, 0.20);
      --glass-border-bottom: rgba(255, 255, 255, 0.08);
      --glass-border-subtle: rgba(255, 255, 255, 0.08);
      --glass-rim: inset 0 1px 0 rgba(255, 255, 255, 0.18), inset 0 -1px 2px rgba(15, 23, 42, 0.28);
      --glass-blur: blur(var(--lg-blur)) saturate(var(--lg-sat)) brightness(1.02);
      --text-main: #f1f5f9;
      --text-secondary: rgba(226, 232, 240, 0.88);
      --text-muted: rgba(168, 182, 204, 0.78);
      --border-color: rgba(255, 255, 255, 0.11);
      --border-strong: rgba(255, 255, 255, 0.20);
      --primary: #3b9cff;
      --primary-hover: #60b2ff;
      --primary-soft: rgba(59, 156, 255, 0.18);
      --accent: #2dd4bf;
      --emerald: #34d399;
      --emerald-soft: rgba(16, 185, 129, 0.18);
      --emerald-text: #86efac;
      --amber: #fbbf24;
      --amber-soft: rgba(245, 158, 11, 0.18);
      --amber-text: #fde68a;
      --rose: #fb7185;
      --rose-soft: rgba(244, 63, 94, 0.18);
      --rose-text: #fecdd3;
      --sky: #38bdf8;
      --sky-soft: rgba(56, 189, 248, 0.18);
      --shadow-sm: var(--glass-rim), 0 8px 24px -6px rgba(8, 12, 20, 0.42);
      --shadow-md: var(--glass-rim), 0 18px 42px -10px rgba(8, 12, 20, 0.52);
      --shadow-lg: var(--glass-rim), 0 32px 72px -14px rgba(8, 12, 20, 0.72);
      --row-hover: rgba(255, 255, 255, 0.06);
      --row-warn: rgba(245, 158, 11, 0.11);
      --row-warn-hover: rgba(245, 158, 11, 0.18);
      --row-price: rgba(45, 212, 191, 0.11);
      --row-sent: rgba(16, 185, 129, 0.11);
      --thead-bg: rgba(22, 31, 47, 0.78);
      --thead-text: #f1f5f9;
      --thead-border: rgba(255, 255, 255, 0.14);
    }

    * {
      box-sizing: border-box;
      font-family: 'Cairo', 'Tajawal', 'Segoe UI Variable Text', 'Segoe UI', -apple-system, BlinkMacSystemFont, Tahoma, sans-serif;
    }
    .kpi-val, .tab-badge, .pill-count, .ps-val, .wallet-amount-badge, .summary-strip-pill, [dir="ltr"] {
      font-variant-numeric: tabular-nums;
    }

    /* Native Windows Chromium select dropdown contrast */
    html[data-theme="dark"] select option {
      background: #0e1a36;
      color: #f8fbff;
    }
    html[data-theme="light"] select option {
      background: #f4f8ff;
      color: #081226;
    }

    @keyframes fadeIn {
      from { opacity: 0; transform: translateY(6px); }
      to { opacity: 1; transform: translateY(0); }
    }
    @keyframes glassPop {
      from { opacity: 0; transform: scale(0.96) translateY(8px); }
      to { opacity: 1; transform: scale(1) translateY(0); }
    }
    @keyframes liquidPulse {
      0%, 100% { box-shadow: 0 0 0 3px rgba(16, 185, 129, 0.34); transform: scale(1); }
      50% { box-shadow: 0 0 0 7px rgba(16, 185, 129, 0.12); transform: scale(1.1); }
    }

    html, body {
      overflow-x: clip;
    }
    body {
      margin: 0;
      padding: 0;
      background: var(--bg-main);
      color: var(--text-main);
      min-height: 100vh;
      display: flex;
      flex-direction: column;
      transition: background 0.35s ease, color 0.25s ease;
      position: relative;
      -webkit-font-smoothing: antialiased;
    }
    button:focus-visible, input:focus-visible, select:focus-visible, textarea:focus-visible, [tabindex]:focus-visible {
      outline: 2px solid var(--primary);
      outline-offset: 2px;
    }

    /* Calm Apple Natural Ambient Wallpapers Behind Liquid Glass */
    body::before {
      content: "";
      position: fixed;
      inset: 0;
      z-index: -2;
      pointer-events: none;
      background:
        radial-gradient(50% 45% at 88% 8%, rgba(56, 189, 248, 0.14) 0%, transparent 66%),
        radial-gradient(46% 44% at 10% 16%, rgba(14, 165, 233, 0.11) 0%, transparent 66%),
        radial-gradient(50% 45% at 74% 82%, rgba(16, 185, 129, 0.10) 0%, transparent 66%),
        radial-gradient(42% 40% at 18% 86%, rgba(148, 163, 184, 0.14) 0%, transparent 66%),
        linear-gradient(140deg, #edf3fa 0%, #f4f7fb 48%, #e9f2f4 85%, #eef4fa 100%);
      transition: background 0.35s ease;
    }
    html[data-theme="dark"] body::before {
      background:
        radial-gradient(48% 46% at 86% 10%, rgba(14, 165, 233, 0.18) 0%, transparent 66%),
        radial-gradient(44% 44% at 12% 16%, rgba(45, 212, 191, 0.12) 0%, transparent 66%),
        radial-gradient(48% 44% at 74% 80%, rgba(16, 185, 129, 0.12) 0%, transparent 66%),
        linear-gradient(140deg, #0b121e 0%, #111b2b 52%, #0e1923 85%, #0f1624 100%);
    }
    body[data-lg-wallpaper="emerald"]::before {
      background:
        radial-gradient(46% 44% at 85% 12%, rgba(16, 185, 129, 0.16) 0%, transparent 65%),
        radial-gradient(44% 42% at 14% 18%, rgba(14, 165, 233, 0.12) 0%, transparent 65%),
        linear-gradient(140deg, #e7f5f0 0%, #eef6fa 52%, #e9f4ef 100%);
    }
    html[data-theme="dark"] body[data-lg-wallpaper="emerald"]::before {
      background:
        radial-gradient(46% 44% at 85% 12%, rgba(16, 185, 129, 0.20) 0%, transparent 65%),
        radial-gradient(44% 42% at 14% 18%, rgba(20, 184, 166, 0.14) 0%, transparent 65%),
        linear-gradient(140deg, #081817 0%, #0d2224 52%, #09171e 100%);
    }
    body[data-lg-wallpaper="indigo"]::before {
      background:
        radial-gradient(46% 44% at 84% 12%, rgba(14, 165, 233, 0.15) 0%, transparent 65%),
        radial-gradient(48% 44% at 24% 82%, rgba(99, 102, 241, 0.11) 0%, transparent 65%),
        linear-gradient(140deg, #ecf1f9 0%, #f1f5fb 52%, #ebf2f8 100%);
    }
    html[data-theme="dark"] body[data-lg-wallpaper="indigo"]::before {
      background:
        radial-gradient(46% 44% at 84% 12%, rgba(56, 189, 248, 0.18) 0%, transparent 65%),
        radial-gradient(44% 42% at 16% 20%, rgba(99, 102, 241, 0.14) 0%, transparent 65%),
        linear-gradient(140deg, #0c1222 0%, #131c33 52%, #0d1629 100%);
    }
    body[data-lg-wallpaper="graphite"]::before {
      background:
        radial-gradient(46% 44% at 82% 14%, rgba(100, 116, 139, 0.12) 0%, transparent 65%),
        radial-gradient(44% 42% at 18% 82%, rgba(14, 165, 233, 0.08) 0%, transparent 65%),
        linear-gradient(140deg, #eef2f6 0%, #f5f7fa 52%, #ebf0f5 100%);
    }
    html[data-theme="dark"] body[data-lg-wallpaper="graphite"]::before {
      background:
        radial-gradient(46% 44% at 82% 14%, rgba(56, 189, 248, 0.11) 0%, transparent 65%),
        linear-gradient(140deg, #0e131b 0%, #151c28 52%, #101620 100%);
    }

    /* Soft Natural Apple Glint behind panels */
    body::after {
      content: "";
      position: fixed;
      inset: 0;
      z-index: -1;
      pointer-events: none;
      background:
        radial-gradient(35% 28% at 50% 34%, rgba(255, 255, 255, 0.24) 0%, transparent 72%),
        radial-gradient(30% 24% at 32% 62%, rgba(186, 230, 253, 0.18) 0%, transparent 72%);
    }
    html[data-theme="dark"] body::after {
      background:
        radial-gradient(36% 28% at 52% 36%, rgba(56, 189, 248, 0.11) 0%, transparent 72%),
        radial-gradient(32% 26% at 26% 62%, rgba(45, 212, 191, 0.09) 0%, transparent 72%);
    }

    /* Micro-contrast crisp typography on translucent dark glass */
    html[data-theme="dark"] .kpi-val,
    html[data-theme="dark"] .brand-title h1,
    html[data-theme="dark"] thead th {
      text-shadow: 0 1px 2px rgba(0, 0, 0, 0.45);
    }

    /* Custom frosted scrollbars */
    ::-webkit-scrollbar { width: 8px; height: 8px; }
    ::-webkit-scrollbar-track { background: transparent; }
    ::-webkit-scrollbar-thumb {
      background: rgba(100, 116, 139, 0.35);
      border-radius: 999px;
    }
    ::-webkit-scrollbar-thumb:hover { background: rgba(100, 116, 139, 0.6); }
    html[data-theme="dark"] ::-webkit-scrollbar-thumb { background: rgba(255, 255, 255, 0.24); }

    /* Specular Surface Highlight, Schlick Fresnel Rim & Directional Glare (4-Library Liquid Glass Engine) */
    .app-navbar, .kpi-card, .control-panel, .wallet-filter-bar, .hero-upload, .drop-hero, .send-progress, .session-banner, liquid-glass {
      position: relative;
      isolation: isolate;
      background: var(--glass-surface);
      backdrop-filter: var(--glass-blur);
      -webkit-backdrop-filter: var(--glass-blur);
      border-top: 1px solid var(--glass-border);
      border-right: 1px solid rgba(255, 255, 255, 0.65);
      border-left: 1px solid rgba(255, 255, 255, 0.45);
      border-bottom: 1px solid var(--glass-border-bottom);
      box-shadow: var(--shadow-md);
    }
    liquid-glass {
      display: block;
      border-radius: var(--lg-radius, 24px);
      overflow: hidden;
    }
    /* open-glass-ui Material Presets: clear (IOR 1.50, 4% frost), regular (1.46, 24%), frosted (1.40, 66%) */
    [data-glass-material="clear"], liquid-glass[material="clear"] {
      --ogui-glass-frost: 0.06;
      --ogui-glass-refraction: 1.50;
      --glass-surface: linear-gradient(145deg, rgba(255, 255, 255, 0.36) 0%, rgba(255, 255, 255, 0.10) 55%, rgba(255, 255, 255, 0.24) 100%);
    }
    html[data-theme="dark"] [data-glass-material="clear"],
    html[data-theme="dark"] liquid-glass[material="clear"] {
      --glass-surface: linear-gradient(145deg, rgba(255, 255, 255, 0.12) 0%, rgba(255, 255, 255, 0.02) 55%, rgba(255, 255, 255, 0.07) 100%);
    }
    [data-glass-material="frosted"], liquid-glass[material="frosted"] {
      --ogui-glass-frost: 0.66;
      --ogui-glass-refraction: 1.40;
      --glass-surface: linear-gradient(145deg, rgba(255, 255, 255, 0.80) 0%, rgba(246, 250, 255, 0.64) 55%, rgba(255, 255, 255, 0.72) 100%);
    }
    html[data-theme="dark"] [data-glass-material="frosted"],
    html[data-theme="dark"] liquid-glass[material="frosted"] {
      --glass-surface: linear-gradient(145deg, rgba(20, 34, 66, 0.72) 0%, rgba(12, 22, 46, 0.56) 55%, rgba(18, 30, 58, 0.66) 100%);
    }
    body.lg-overlight[data-theme="light"] .app-navbar,
    html[data-theme="light"] body.lg-overlight .app-navbar,
    html[data-theme="light"] body.lg-overlight .kpi-card,
    html[data-theme="light"] body.lg-overlight .control-panel,
    html[data-theme="light"] body.lg-overlight .wallet-filter-bar,
    html[data-theme="light"] body.lg-overlight .table-card {
      background: linear-gradient(145deg, rgba(255, 255, 255, 0.78) 0%, rgba(242, 247, 255, 0.56) 100%);
    }
    html[data-theme="dark"] .app-navbar,
    html[data-theme="dark"] .kpi-card,
    html[data-theme="dark"] .control-panel,
    html[data-theme="dark"] .wallet-filter-bar,
    html[data-theme="dark"] .hero-upload,
    html[data-theme="dark"] .drop-hero,
    html[data-theme="dark"] .send-progress,
    html[data-theme="dark"] .session-banner,
    html[data-theme="dark"] liquid-glass {
      border-right-color: rgba(255, 255, 255, 0.28);
      border-left-color: rgba(255, 255, 255, 0.18);
    }

    /* Curvature, Directional Glare (liquid-glass-studio) & Dynamic Pointer Specular Catchlight */
    .app-navbar::before, .kpi-card::before, .control-panel::before, .wallet-filter-bar::before, .hero-upload::before, .drop-hero::before, .modal-box::before, liquid-glass::before {
      content: "";
      position: absolute;
      inset: 0;
      border-radius: inherit;
      pointer-events: none;
      z-index: 0;
      background:
        radial-gradient(380px circle at var(--lx, 75%) var(--ly, 0%), rgba(255, 255, 255, calc(0.20 + var(--lg-glare-opacity, 0.28) * 0.55)), transparent 60%),
        linear-gradient(var(--lg-glare-angle, 320deg), rgba(255, 255, 255, calc(var(--lg-glare-opacity, 0.28) * 0.55)) 0%, rgba(255, 255, 255, 0.03) 38%, transparent 62%),
        radial-gradient(ellipse 80% 45% at 50% 0%, rgba(255, 255, 255, 0.30), transparent 72%);
    }
    html[data-theme="dark"] .app-navbar::before,
    html[data-theme="dark"] .kpi-card::before,
    html[data-theme="dark"] .control-panel::before,
    html[data-theme="dark"] .wallet-filter-bar::before,
    html[data-theme="dark"] .hero-upload::before,
    html[data-theme="dark"] .drop-hero::before,
    html[data-theme="dark"] .modal-box::before,
    html[data-theme="dark"] liquid-glass::before {
      background:
        radial-gradient(380px circle at var(--lx, 75%) var(--ly, 0%), rgba(255, 255, 255, calc(0.10 + var(--lg-glare-opacity, 0.28) * 0.35)), transparent 60%),
        linear-gradient(var(--lg-glare-angle, 320deg), rgba(255, 255, 255, calc(var(--lg-glare-opacity, 0.28) * 0.42)) 0%, rgba(255, 255, 255, 0.02) 38%, transparent 62%),
        radial-gradient(ellipse 80% 45% at 50% 0%, rgba(255, 255, 255, 0.14), transparent 72%);
    }

    /* Dual Masked Schlick Fresnel Specular Rim (rdev/liquid-glass-react + shayann07/liquidglass + open-glass-ui lightAngle) */
    .app-navbar::after, .kpi-card::after, .control-panel::after, .wallet-filter-bar::after, .hero-upload::after, .modal-box::after, liquid-glass::after {
      content: "";
      position: absolute;
      inset: 0;
      border-radius: inherit;
      padding: 1.5px;
      pointer-events: none;
      z-index: 2;
      mix-blend-mode: overlay;
      opacity: calc(0.45 + var(--lg-fresnel, 0.65) * 0.55);
      -webkit-mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0);
      -webkit-mask-composite: xor;
      mask-composite: exclude;
      background: linear-gradient(
        calc(var(--ogui-light-angle, 320deg) + var(--lg-angle, 0deg)),
        rgba(255, 255, 255, 0.06) 0%,
        rgba(255, 255, 255, 0.46) 34%,
        rgba(255, 255, 255, 0.94) 64%,
        rgba(180, 225, 255, 0.55) 82%,
        rgba(255, 255, 255, 0.08) 100%
      );
    }
    .app-navbar > *, .kpi-card > *, .control-panel > *, .wallet-filter-bar > *, .hero-upload > *, .drop-hero > *, .modal-box > *, liquid-glass > * {
      position: relative;
      z-index: 1;
    }

    /* Optical Edge Lensing ONLY on compact floating capsules (prevents distortion/lag on macro panels & tables) */
    @supports (backdrop-filter: url(#liquid-glass-lens)) {
      .toast, .lg-floating-pill, .scroll-top-pill, liquid-glass {
        backdrop-filter: url(#liquid-glass-lens) blur(var(--lg-blur)) saturate(var(--lg-sat)) brightness(1.05);
        -webkit-backdrop-filter: url(#liquid-glass-lens) blur(var(--lg-blur)) saturate(var(--lg-sat)) brightness(1.05);
      }
      body.lg-no-lens .toast,
      body.lg-no-lens .lg-floating-pill,
      body.lg-no-lens .scroll-top-pill,
      body.lg-no-lens liquid-glass {
        backdrop-filter: blur(var(--lg-blur)) saturate(var(--lg-sat)) brightness(1.05);
        -webkit-backdrop-filter: blur(var(--lg-blur)) saturate(var(--lg-sat)) brightness(1.05);
      }
    }

    /* ================= FLOATING 2-TIER LIQUID GLASS NAVBAR ================= */
    .app-navbar {
      position: sticky;
      top: 8px;
      z-index: 100;
      width: calc(100% - 28px);
      max-width: 100%;
      margin: 10px auto 0;
      color: var(--text-main);
      padding: 10px 16px;
      border-radius: 24px;
      display: flex;
      flex-direction: column;
      gap: 9px;
      transition: background 0.3s ease, border-color 0.3s ease, box-shadow 0.3s ease;
    }
    .navbar-top-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      flex-wrap: wrap;
    }
    .navbar-tabs-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      flex-wrap: wrap;
      padding-top: 8px;
      border-top: 1px solid var(--border-color);
    }
    @media (max-width: 768px) {
      .app-navbar {
        width: calc(100% - 14px);
        margin: 8px auto 0;
        padding: 10px 12px;
        border-radius: 20px;
      }
    }

    .brand-group {
      display: flex;
      align-items: center;
      gap: 12px;
    }

    .brand-logo {
      width: 46px;
      height: 46px;
      border-radius: 14px;
      box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.65), 0 8px 22px rgba(0, 122, 255, 0.34);
      border: 1px solid var(--glass-border);
      object-fit: cover;
      background: transparent;
    }

    .brand-title h1 {
      margin: 0;
      font-size: 1.12rem;
      font-weight: 800;
      letter-spacing: -0.2px;
      display: flex;
      align-items: center;
      gap: 8px;
      color: var(--text-main);
    }

    .pro-badge {
      background: linear-gradient(180deg, rgba(56, 189, 248, 0.95) 0%, rgba(0, 122, 255, 0.95) 100%);
      color: #fff;
      font-size: 0.66rem;
      padding: 3px 10px;
      border-radius: 999px;
      font-weight: 800;
      letter-spacing: 0.4px;
      border-top: 1px solid rgba(255, 255, 255, 0.78);
      border-left: 1px solid rgba(255, 255, 255, 0.42);
      border-right: 1px solid rgba(255, 255, 255, 0.42);
      border-bottom: 1px solid rgba(0, 80, 180, 0.35);
      box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.7), 0 4px 14px rgba(0, 122, 255, 0.38);
      text-shadow: 0 1px 1px rgba(0, 0, 0, 0.22);
    }

    .brand-title p {
      margin: 2px 0 0;
      font-size: 0.74rem;
      color: var(--text-secondary);
      font-weight: 600;
    }

    .nav-actions {
      display: flex;
      align-items: center;
      gap: 9px;
      flex-wrap: wrap;
    }

    .net-pill {
      display: inline-flex;
      align-items: center;
      gap: 7px;
      padding: 6px 12px;
      border-radius: 999px;
      font-size: 0.75rem;
      font-weight: 700;
      border: 1px solid var(--glass-border);
      background: var(--bg-subtle);
      backdrop-filter: blur(14px);
      box-shadow: var(--glass-rim);
      transition: background 0.22s ease, border-color 0.22s ease, box-shadow 0.22s ease, color 0.22s ease;
    }
    .net-pill.online {
      border-color: rgba(16, 185, 129, 0.46);
      background: rgba(16, 185, 129, 0.16);
      color: var(--emerald-text);
    }
    .net-pill.offline {
      border-color: rgba(245, 158, 11, 0.50);
      background: rgba(245, 158, 11, 0.18);
      color: var(--amber-text);
    }
    html[data-theme="dark"] .net-pill.online {
      background: rgba(16, 185, 129, 0.20);
      color: #a7f3d0;
    }
    html[data-theme="dark"] .net-pill.offline {
      background: rgba(245, 158, 11, 0.22);
      color: #fde68a;
    }
    .pulse-dot {
      width: 9px;
      height: 9px;
      border-radius: 50%;
      background: #10b981;
      animation: liquidPulse 2.4s infinite ease-in-out;
    }
    .net-pill.offline .pulse-dot {
      background: #f59e0b;
      animation: none;
      box-shadow: 0 0 0 3px rgba(245, 158, 11, 0.28);
    }

    /* ================= LIQUID GLASS CAPSULE BUTTONS ================= */
    .btn {
      border-top: 1.2px solid rgba(255, 255, 255, 0.58);
      border-right: 1px solid rgba(255, 255, 255, 0.36);
      border-left: 1px solid rgba(255, 255, 255, 0.32);
      border-bottom: 1px solid rgba(255, 255, 255, 0.14);
      border-radius: 999px;
      padding: 7px 15px;
      font-weight: 700;
      font-size: 0.81rem;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 6px;
      transition: transform 0.22s var(--spring), box-shadow 0.22s ease, background 0.22s ease, border-color 0.2s ease;
      white-space: nowrap;
      position: relative;
      overflow: hidden;
    }
    .btn:active { transform: scale(0.95); }
    .btn-primary {
      background: linear-gradient(180deg, rgba(50, 156, 255, 0.94) 0%, rgba(0, 122, 255, 0.94) 55%, rgba(0, 95, 214, 0.96) 100%);
      color: #fff;
      box-shadow: inset 0 1.5px 1px rgba(255, 255, 255, 0.62), 0 8px 22px -4px rgba(0, 122, 255, 0.48);
    }
    .btn-primary:hover {
      background: linear-gradient(180deg, rgba(72, 168, 255, 0.98) 0%, rgba(10, 132, 255, 0.98) 55%, rgba(0, 108, 230, 0.98) 100%);
      transform: translateY(-1px);
      box-shadow: inset 0 1.5px 1px rgba(255, 255, 255, 0.72), 0 12px 28px -4px rgba(0, 122, 255, 0.56);
    }
    .btn-emerald {
      background: linear-gradient(180deg, rgba(38, 212, 134, 0.94) 0%, rgba(16, 185, 129, 0.94) 55%, rgba(5, 150, 105, 0.96) 100%);
      color: #fff;
      box-shadow: inset 0 1.5px 1px rgba(255, 255, 255, 0.60), 0 8px 22px -4px rgba(16, 185, 129, 0.44);
    }
    .btn-emerald:hover {
      background: linear-gradient(180deg, rgba(52, 211, 153, 0.98) 0%, rgba(16, 185, 129, 0.98) 55%, rgba(4, 120, 87, 0.98) 100%);
      transform: translateY(-1px);
      box-shadow: inset 0 1.5px 1px rgba(255, 255, 255, 0.72), 0 12px 28px -4px rgba(16, 185, 129, 0.54);
    }
    .btn-amber {
      background: linear-gradient(180deg, rgba(251, 191, 36, 0.96) 0%, rgba(245, 158, 11, 0.96) 55%, rgba(217, 119, 6, 0.96) 100%);
      color: #fff;
      box-shadow: inset 0 1.5px 1px rgba(255, 255, 255, 0.60), 0 8px 22px -4px rgba(245, 158, 11, 0.44);
    }
    .btn-amber:hover {
      transform: translateY(-1px);
      box-shadow: inset 0 1.5px 1px rgba(255, 255, 255, 0.72), 0 12px 28px -4px rgba(245, 158, 11, 0.54);
    }
    .btn-glass {
      background: linear-gradient(160deg, rgba(255, 255, 255, 0.62) 0%, rgba(255, 255, 255, 0.34) 100%);
      color: var(--text-main);
      border-top: 1.2px solid rgba(255, 255, 255, 0.96);
      border-right: 1px solid rgba(255, 255, 255, 0.80);
      border-left: 1px solid rgba(255, 255, 255, 0.65);
      border-bottom: 1px solid rgba(15, 23, 42, 0.08);
      box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.96), 0 4px 14px rgba(15, 35, 90, 0.08);
      backdrop-filter: blur(14px);
    }
    .btn-glass:hover {
      background: linear-gradient(160deg, rgba(255, 255, 255, 0.86) 0%, rgba(255, 255, 255, 0.62) 100%);
      transform: translateY(-1px);
      box-shadow: inset 0 1px 0 rgba(255, 255, 255, 1), 0 8px 20px rgba(0, 122, 255, 0.16);
    }
    html[data-theme="dark"] .btn-glass {
      background: linear-gradient(160deg, rgba(255, 255, 255, 0.18) 0%, rgba(255, 255, 255, 0.06) 100%);
      color: #f8fbff;
      border-top: 1.2px solid rgba(255, 255, 255, 0.42);
      border-right: 1px solid rgba(255, 255, 255, 0.24);
      border-left: 1px solid rgba(255, 255, 255, 0.18);
      border-bottom: 1px solid rgba(255, 255, 255, 0.08);
      box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.32), 0 6px 18px rgba(0, 0, 0, 0.30);
    }
    html[data-theme="dark"] .btn-glass:hover {
      background: linear-gradient(160deg, rgba(255, 255, 255, 0.28) 0%, rgba(255, 255, 255, 0.12) 100%);
      border-top-color: rgba(255, 255, 255, 0.62);
    }
    #themeToggleBtn {
      width: 36px;
      height: 36px;
      padding: 0;
      border-radius: 999px;
      font-size: 1rem;
    }
    .btn-outline {
      background: var(--glass-surface);
      backdrop-filter: blur(12px);
      color: var(--text-main);
      border-top: 1.2px solid var(--glass-border);
      border-right: 1px solid var(--border-strong);
      border-left: 1px solid var(--border-strong);
      border-bottom: 1px solid var(--glass-border-bottom);
      box-shadow: var(--glass-rim), 0 3px 12px rgba(15, 23, 42, 0.06);
    }
    .btn-outline:hover {
      border-color: var(--primary);
      color: var(--primary);
      transform: translateY(-1px);
      box-shadow: var(--glass-rim), 0 8px 18px rgba(0, 122, 255, 0.16);
    }

    /* ================= OFFLINE SYNC QUEUE BANNER ================= */
    .sync-banner {
      width: calc(100% - 24px);
      max-width: 100%;
      margin: 8px auto 0;
      background: linear-gradient(135deg, rgba(14, 165, 233, 0.88), rgba(0, 122, 255, 0.90));
      backdrop-filter: blur(22px) saturate(180%);
      color: #f8fafc;
      padding: 10px 18px;
      border-radius: 20px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      font-size: 0.83rem;
      border: 1px solid rgba(255, 255, 255, 0.36);
      box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.48), 0 10px 26px rgba(0, 122, 255, 0.22);
    }
    .sync-banner .btn-glass {
      background: rgba(255, 255, 255, 0.22);
      color: #fff;
      border-color: rgba(255, 255, 255, 0.38);
      box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.38);
    }

    /* ================= FULL-WIDTH FLUID WORKSPACE ================= */
    .workspace {
      max-width: 100%;
      width: 100%;
      margin: 0 auto;
      padding: 14px 16px 32px;
      display: flex;
      flex-direction: column;
      gap: 14px;
      flex: 1;
    }

    /* ================= HERO UPLOAD DROPZONE ================= */
    .hero-upload, .drop-hero {
      border-radius: var(--radius-lg);
      padding: 36px 24px;
      text-align: center;
      cursor: pointer;
      transition: transform 0.28s var(--spring), border-color 0.22s ease, box-shadow 0.25s ease;
      overflow: hidden;
    }
    .hero-upload:hover, .hero-upload.dragover, .drop-hero:hover, .drop-hero.dragover {
      border-color: var(--emerald);
      transform: translateY(-2px) scale(1.003);
      box-shadow: var(--glass-rim), 0 24px 52px -12px rgba(0, 122, 255, 0.28);
    }
    tfoot tr.settlement-total-row td {
      background: var(--emerald-soft);
      font-weight: 800;
      font-size: 0.88rem;
      border-top: 2px solid var(--emerald);
      padding: 10px 8px;
    }
    .hero-icon-circle {
      width: 72px;
      height: 72px;
      border-radius: 22px;
      background: linear-gradient(160deg, rgba(56, 189, 248, 0.92) 0%, rgba(14, 165, 233, 0.94) 55%, rgba(0, 122, 255, 0.94) 100%);
      color: #f8fafc;
      font-size: 2rem;
      display: flex;
      align-items: center;
      justify-content: center;
      margin: 0 auto 14px;
      border: 1.5px solid rgba(255, 255, 255, 0.62);
      box-shadow: inset 0 1.5px 1px rgba(255, 255, 255, 0.7), 0 12px 28px rgba(14, 165, 233, 0.24);
    }
    .hero-upload h2 {
      margin: 0 0 6px;
      font-size: 1.32rem;
      font-weight: 800;
    }
    .hero-upload p {
      margin: 0;
      color: var(--text-secondary);
      font-size: 0.9rem;
    }
    .hero-features {
      display: flex;
      justify-content: center;
      gap: 10px;
      flex-wrap: wrap;
      margin-top: 18px;
    }
    .hero-chip {
      background: var(--glass-surface-strong);
      border: 1px solid var(--glass-border);
      box-shadow: var(--glass-rim), 0 4px 14px rgba(15, 23, 42, 0.07);
      padding: 6px 14px;
      border-radius: 999px;
      font-size: 0.78rem;
      font-weight: 700;
      color: var(--text-secondary);
      display: inline-flex;
      align-items: center;
      gap: 6px;
    }

    /* ================= KPI RIBBON ================= */
    .kpi-grid {
      display: grid;
      grid-template-columns: repeat(6, 1fr);
      gap: 12px;
    }
    #statsGrid.kpi-grid {
      grid-template-columns: repeat(7, minmax(0, 1fr));
    }
    @media (max-width: 1360px) {
      #statsGrid.kpi-grid { grid-template-columns: repeat(4, 1fr); }
    }
    @media (max-width: 1200px) {
      .kpi-grid { grid-template-columns: repeat(3, 1fr); }
      #statsGrid.kpi-grid { grid-template-columns: repeat(4, 1fr); }
    }
    @media (max-width: 768px) {
      .kpi-grid, #statsGrid.kpi-grid { grid-template-columns: repeat(2, 1fr); }
    }
    .offer-pill-badge {
      display: inline-flex;
      align-items: center;
      gap: 3px;
      padding: 2px 7px;
      border-radius: 9px;
      font-size: 0.67rem;
      font-weight: 800;
      margin-top: 4px;
      background: rgba(124, 58, 237, 0.14);
      color: #6d28d9;
      border: 1px solid rgba(124, 58, 237, 0.34);
    }
    [data-theme="dark"] .offer-pill-badge {
      background: rgba(139, 92, 246, 0.24);
      color: #ddd6fe;
    }
    .kpi-card {
      border-radius: 22px;
      padding: 13px 15px;
      cursor: pointer;
      transition: transform 0.28s var(--spring), box-shadow 0.28s ease, border-color 0.22s ease;
      overflow: hidden;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
    }
    .kpi-card:hover {
      transform: translateY(-3px) scale(1.012);
      box-shadow: var(--shadow-lg);
      border-top-color: rgba(255, 255, 255, 0.92);
    }
    .kpi-top {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-bottom: 5px;
    }
    .kpi-label {
      font-size: 0.76rem;
      font-weight: 700;
      color: var(--text-secondary);
    }
    .kpi-icon {
      width: 34px;
      height: 34px;
      border-radius: 12px;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 1rem;
      border: 1px solid rgba(255, 255, 255, 0.45);
      box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.7);
    }
    html[data-theme="dark"] .kpi-icon {
      border-color: rgba(255, 255, 255, 0.22);
      box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.22);
    }
    .kpi-val {
      font-size: 1.42rem;
      font-weight: 800;
      line-height: 1.15;
      letter-spacing: -0.3px;
    }
    .kpi-sub {
      font-size: 0.71rem;
      color: var(--text-muted);
      margin-top: 3px;
      font-weight: 600;
    }

    /* ================= CONTROL & FILTER BAR ================= */
    .control-panel {
      border-radius: 22px;
      padding: 16px 18px;
      display: flex;
      flex-direction: column;
      gap: 14px;
    }
    .settings-strip {
      display: grid;
      grid-template-columns: repeat(8, minmax(0, 1fr));
      gap: 12px;
      padding-bottom: 14px;
      border-bottom: 1px solid var(--border-color);
    }
    @media (max-width: 1339px) {
      .settings-strip { grid-template-columns: repeat(4, minmax(0, 1fr)); }
    }
    @media (max-width: 760px) {
      .settings-strip { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    }
    .field-box {
      display: flex;
      flex-direction: column;
      gap: 6px;
      min-width: 0;
    }
    .field-box label {
      display: block;
      font-size: 0.73rem;
      font-weight: 700;
      color: var(--text-secondary);
      margin-bottom: 0;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .field-box input, .field-box select {
      width: 100%;
      height: 36px;
      padding: 6px 10px;
      border-radius: 12px;
      border: 1px solid var(--border-strong);
      background: var(--bg-elevated);
      color: var(--text-main);
      font-size: 0.80rem;
      font-weight: 600;
      text-overflow: ellipsis;
      box-shadow: inset 0 1px 2px rgba(15, 23, 42, 0.04);
      transition: border-color 0.18s ease, box-shadow 0.18s ease, background 0.18s ease;
    }
    html[data-theme="dark"] .field-box input, html[data-theme="dark"] .field-box select {
      box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.18), inset 0 -1px 2px rgba(0, 0, 0, 0.25);
    }
    .field-box input:focus, .field-box select:focus {
      outline: none;
      border-color: var(--primary);
      box-shadow: 0 0 0 3px var(--primary-soft);
    }

    .toolbar-row {
      display: flex;
      flex-direction: column;
      align-items: stretch;
      gap: 12px;
    }
    .toolbar-actions-bar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      flex-wrap: wrap;
      padding-top: 12px;
      border-top: 1px solid var(--border-color);
    }
    .toolbar-btn-group {
      display: flex;
      align-items: center;
      gap: 9px;
      flex-wrap: wrap;
    }
    .filter-pills {
      display: flex;
      align-items: center;
      gap: 8px;
      flex-wrap: wrap;
    }
    .filter-pill {
      border-top: 1px solid var(--glass-border);
      border-right: 1px solid var(--border-strong);
      border-left: 1px solid var(--border-strong);
      border-bottom: 1px solid var(--glass-border-bottom);
      background: var(--bg-subtle);
      color: var(--text-secondary);
      padding: 5px 12px;
      border-radius: 999px;
      font-size: 0.78rem;
      font-weight: 700;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      gap: 6px;
      box-shadow: var(--glass-rim);
      transition: transform 0.2s var(--spring), background 0.2s ease, border-color 0.2s ease, color 0.2s ease, box-shadow 0.2s ease;
    }
    .filter-pill:hover {
      border-color: rgba(0, 122, 255, 0.55);
      color: var(--primary);
      transform: translateY(-1px);
    }
    .filter-pill.active {
      background: linear-gradient(180deg, rgba(46, 156, 255, 0.96) 0%, rgba(0, 122, 255, 0.96) 100%);
      color: #fff;
      border-color: rgba(255, 255, 255, 0.52);
      box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.62), 0 6px 18px rgba(0, 122, 255, 0.36);
    }
    .pill-count {
      background: rgba(15, 23, 42, 0.10);
      padding: 1px 7px;
      border-radius: 999px;
      font-size: 0.71rem;
    }
    html[data-theme="dark"] .pill-count { background: rgba(255, 255, 255, 0.16); }
    .filter-pill.active .pill-count { background: rgba(255, 255, 255, 0.28); color: #fff; }

    .search-input-wrap {
      position: relative;
      min-width: 240px;
      flex: 1;
      max-width: 360px;
    }
    .search-input-wrap input {
      width: 100%;
      padding: 7px 38px 7px 14px;
      border-radius: 999px;
      border: 1px solid var(--border-strong);
      background: var(--bg-elevated);
      color: var(--text-main);
      font-size: 0.81rem;
      font-weight: 600;
      box-shadow: var(--glass-rim);
      transition: border-color 0.2s ease, box-shadow 0.2s ease;
    }
    .search-input-wrap input:focus {
      outline: none;
      border-color: var(--primary);
      box-shadow: 0 0 0 3px var(--primary-soft);
    }
    .search-input-wrap .search-icon {
      position: absolute;
      right: 12px;
      top: 50%;
      transform: translateY(-50%);
      color: var(--text-muted);
      pointer-events: none;
    }

    /* ================= FULL-VISIBILITY LIQUID GLASS TABLES ================= */
    .table-card {
      background: var(--glass-table);
      backdrop-filter: blur(20px) saturate(165%);
      -webkit-backdrop-filter: blur(20px) saturate(165%);
      border-top: 1.5px solid var(--glass-border);
      border-right: 1px solid var(--glass-border);
      border-left: 1px solid rgba(255, 255, 255, 0.45);
      border-bottom: 1px solid var(--glass-border-bottom);
      border-radius: 22px;
      box-shadow: var(--shadow-md);
      overflow: hidden;
      display: flex;
      flex-direction: column;
      flex: 1;
    }
    html[data-theme="dark"] .table-card {
      border-left-color: rgba(255, 255, 255, 0.16);
    }
    .table-scroll {
      overflow-x: auto;
      max-height: 70vh;
    }
    table {
      width: 100%;
      border-collapse: collapse;
      font-size: 0.80rem;
    }
    body.lg-compact tbody td {
      padding: 6px 6px;
      font-size: 0.76rem;
    }
    tbody tr.clickable-mission-row {
      cursor: pointer;
    }
    tbody tr.clickable-mission-row:hover {
      background: rgba(0, 122, 255, 0.08);
    }
    tbody tr.clickable-mission-row.is-active-mission {
      background: rgba(0, 122, 255, 0.13);
      box-shadow: inset 3px 0 0 var(--primary);
    }
    table.orders-table, table.wallet-table, table.courier-table, table.settlement-table {
      table-layout: fixed;
      width: 100%;
      min-width: 1060px;
    }
    thead th {
      position: sticky;
      top: 0;
      z-index: 20;
      background: var(--thead-bg);
      backdrop-filter: blur(22px) saturate(210%);
      -webkit-backdrop-filter: blur(22px) saturate(210%);
      color: var(--thead-text);
      padding: 10px 5px;
      font-weight: 800;
      font-size: 0.75rem;
      line-height: 1.3;
      text-align: right;
      white-space: normal;
      word-break: normal;
      overflow-wrap: break-word;
      border-bottom: 1.5px solid var(--thead-border);
      box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.55);
    }
    html[data-theme="dark"] thead th {
      box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.24);
    }
    thead th[style*="emerald-soft"] {
      color: var(--emerald-text) !important;
    }
    tbody td {
      padding: 10px 8px;
      border-bottom: 1px solid var(--border-color);
      vertical-align: top;
      word-break: break-word;
      overflow-wrap: anywhere;
    }
    .cell-stack {
      display: flex;
      flex-direction: column;
      gap: 7px;
    }
    tbody tr { transition: background 0.14s ease; }
    tbody tr:hover { background: var(--row-hover); }
    tbody tr.row-warn { background: var(--row-warn); }
    tbody tr.row-warn:hover { background: var(--row-warn-hover); }
    tbody tr.row-price { background: var(--row-price); }
    tbody tr.row-sent { background: var(--row-sent); }

    .cell-input, .cell-select, .cell-textarea {
      width: 100%;
      padding: 5px 7px;
      border: 1px solid var(--border-strong);
      border-radius: 10px;
      background: var(--bg-elevated);
      color: var(--text-main);
      font-size: 0.77rem;
      font-weight: 600;
      box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.24);
      transition: border-color 0.16s ease, box-shadow 0.16s ease, background 0.16s ease;
    }
    .cell-textarea {
      resize: none;
      min-height: 38px;
      line-height: 1.38;
      white-space: pre-wrap;
      word-break: break-word;
      overflow-y: hidden;
    }
    html[data-theme="light"] .cell-input,
    html[data-theme="light"] .cell-select,
    html[data-theme="light"] .cell-textarea {
      border-color: rgba(15, 23, 42, 0.14);
      box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.85);
    }
    .cell-input:focus, .cell-select:focus, .cell-textarea:focus {
      outline: none;
      border-color: var(--primary);
      box-shadow: 0 0 0 3px var(--primary-soft);
    }

    input[type=number]::-webkit-inner-spin-button,
    input[type=number]::-webkit-outer-spin-button {
      -webkit-appearance: none;
      margin: 0;
    }
    input[type=number] {
      -moz-appearance: textfield;
      appearance: textfield;
    }

    .cell-qty {
      text-align: center !important;
      font-weight: 800 !important;
      font-size: 0.88rem !important;
      padding: 5px 2px !important;
      cursor: text;
    }

    .mini-badge {
      display: inline-flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 3px;
      padding: 3px 7px;
      border-radius: 10px;
      font-size: 0.69rem;
      font-weight: 700;
      margin-top: 4px;
      line-height: 1.38;
      max-width: 100%;
    }
    .badge-ok { background: var(--emerald-soft); color: var(--emerald-text); border: 1px solid rgba(16, 185, 129, 0.30); }
    .badge-warn { background: var(--amber-soft); color: var(--amber-text); border: 1px solid rgba(245, 158, 11, 0.32); }
    .badge-err { background: var(--rose-soft); color: var(--rose-text); border: 1px solid rgba(255, 59, 48, 0.30); }
    .badge-info { background: var(--primary-soft); color: var(--primary); border: 1px solid rgba(0, 122, 255, 0.28); }

    .phone-actions {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 6px;
      margin-top: 2px;
    }
    .icon-btn {
      border: 1px solid var(--border-color);
      background: var(--bg-subtle);
      color: var(--text-secondary);
      border-radius: 8px;
      padding: 2px 6px;
      font-size: 0.69rem;
      font-weight: 700;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      gap: 2px;
      box-shadow: var(--glass-rim);
      transition: transform 0.16s ease, border-color 0.16s ease, color 0.16s ease, background 0.16s ease;
    }
    .icon-btn:hover { border-color: var(--primary); color: var(--primary); transform: translateY(-1px); }
    .icon-btn.wa:hover { border-color: #10b981; color: #10b981; }

    /* ================= LIQUID GLASS MODALS ================= */
    .modal-backdrop {
      position: fixed;
      inset: 0;
      background: rgba(10, 18, 38, 0.42);
      backdrop-filter: blur(8px);
      -webkit-backdrop-filter: blur(8px);
      z-index: 200;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 20px;
    }
    html[data-theme="dark"] .modal-backdrop {
      background: rgba(2, 6, 18, 0.66);
    }
    .modal-box {
      position: relative;
      isolation: isolate;
      background: var(--glass-surface-strong);
      backdrop-filter: blur(26px) saturate(180%);
      -webkit-backdrop-filter: blur(26px) saturate(180%);
      color: var(--text-main);
      width: 100%;
      max-width: 820px;
      max-height: 88vh;
      border-radius: 28px;
      box-shadow: var(--shadow-lg);
      border-top: 1.5px solid var(--glass-border);
      border-right: 1px solid var(--glass-border);
      border-left: 1px solid rgba(255, 255, 255, 0.52);
      border-bottom: 1px solid var(--glass-border-bottom);
      display: flex;
      flex-direction: column;
      overflow: hidden;
      animation: glassPop 0.24s var(--spring);
    }
    .modal-header {
      padding: 15px 22px;
      background: var(--glass-surface);
      color: var(--text-main);
      border-bottom: 1px solid var(--border-color);
      box-shadow: var(--glass-rim);
      display: flex;
      align-items: center;
      justify-content: space-between;
    }
    .modal-body {
      padding: 20px 22px;
      overflow-y: auto;
      display: flex;
      flex-direction: column;
      gap: 18px;
    }
    .modal-footer {
      padding: 14px 22px;
      border-top: 1px solid var(--border-color);
      background: var(--bg-subtle);
      display: flex;
      justify-content: flex-end;
      gap: 10px;
    }

    /* Vodafone Cash & Deposit Verification */
    .deposit-btn {
      border: 1px dashed var(--primary);
      background: var(--primary-soft);
      color: var(--primary);
      padding: 4px 8px;
      border-radius: 999px;
      font-size: 0.70rem;
      font-weight: 700;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      gap: 4px;
      transition: transform 0.18s var(--spring), background 0.18s ease, color 0.18s ease, border-color 0.18s ease;
      max-width: 100%;
      white-space: normal;
      line-height: 1.25;
    }
    .deposit-btn:hover { background: var(--primary); color: #fff; transform: translateY(-1px); }
    .deposit-btn.verified {
      border: 1px solid var(--emerald);
      background: var(--emerald-soft);
      color: var(--emerald-text);
    }
    .deposit-btn.suspect {
      border: 1px solid var(--rose);
      background: var(--rose-soft);
      color: var(--rose-text);
    }
    .deposit-dropzone {
      border: 2px dashed var(--border-strong);
      border-radius: 18px;
      padding: 22px;
      text-align: center;
      cursor: pointer;
      background: var(--bg-subtle);
      transition: border-color 0.2s ease, background 0.2s ease, box-shadow 0.2s ease;
      position: relative;
    }
    .deposit-dropzone:hover, .deposit-dropzone.dragover {
      border-color: var(--primary);
      background: var(--primary-soft);
    }
    .fake-check-card {
      border-radius: 14px;
      padding: 12px 14px;
      font-size: 0.81rem;
      border: 1px solid var(--border-color);
      background: var(--bg-subtle);
      display: flex;
      flex-direction: column;
      gap: 6px;
    }
    .fake-check-card.pass {
      border-color: rgba(16, 185, 129, 0.4);
      background: var(--emerald-soft);
      color: var(--emerald-text);
    }
    .fake-check-card.warn {
      border-color: rgba(245, 158, 11, 0.4);
      background: var(--amber-soft);
      color: var(--amber-text);
    }
    .fake-check-card.alert {
      border-color: rgba(239, 68, 68, 0.4);
      background: var(--rose-soft);
      color: var(--rose-text);
    }
    .receipt-thumb {
      width: 22px;
      height: 22px;
      border-radius: 6px;
      object-fit: cover;
      vertical-align: middle;
      border: 1px solid var(--border-strong);
    }

    .rule-item {
      display: grid;
      grid-template-columns: 145px 125px 92px 92px 130px 1fr auto;
      gap: 8px;
      align-items: center;
      background: var(--bg-subtle);
      padding: 8px 10px;
      border-radius: 12px;
      border: 1px solid var(--border-color);
      margin-bottom: 8px;
    }

    .model-tag {
      display: inline-flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 3px;
      padding: 2px 7px;
      border-radius: 9px;
      font-size: 0.67rem;
      font-weight: 800;
      margin-top: 4px;
      direction: ltr;
      max-width: 100%;
    }
    .model-tag.ip18 {
      background: rgba(139, 92, 246, 0.16);
      color: #6d28d9;
      border: 1px solid rgba(139, 92, 246, 0.36);
    }
    [data-theme="dark"] .model-tag.ip18 {
      background: rgba(139, 92, 246, 0.26);
      color: #ddd6fe;
    }
    .model-tag.ip17 {
      background: rgba(14, 165, 233, 0.15);
      color: #0284c7;
      border: 1px solid rgba(14, 165, 233, 0.36);
    }
    [data-theme="dark"] .model-tag.ip17 {
      background: rgba(14, 165, 233, 0.24);
      color: #bae6fd;
    }
    .model-tag.other {
      background: var(--bg-subtle);
      color: var(--text-secondary);
      border: 1px solid var(--border-strong);
    }
    .learned-badge {
      background: linear-gradient(135deg, rgba(13, 148, 136, 0.14), rgba(0, 122, 255, 0.13));
      color: #0f766e;
      border: 1px solid rgba(13, 148, 136, 0.30);
    }
    [data-theme="dark"] .learned-badge {
      color: #5eead4;
      border-color: rgba(45, 212, 191, 0.36);
    }

    /* ================= SEGMENTED LIQUID PILL VIEW SWITCHER ================= */
    .view-switcher {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      background: rgba(255, 255, 255, 0.32);
      backdrop-filter: blur(16px);
      padding: 4px;
      border-radius: 999px;
      gap: 4px;
      border-top: 1px solid rgba(255, 255, 255, 0.88);
      border-bottom: 1px solid rgba(15, 23, 42, 0.08);
      box-shadow: inset 0 1px 3px rgba(15, 23, 42, 0.09);
    }
    html[data-theme="dark"] .view-switcher {
      background: rgba(0, 0, 0, 0.24);
      border-top: 1px solid rgba(255, 255, 255, 0.16);
      border-bottom: 1px solid rgba(255, 255, 255, 0.10);
      box-shadow: inset 0 1px 4px rgba(0, 0, 0, 0.48);
    }
    .btn-tab {
      background: transparent;
      color: var(--text-secondary);
      border: 1px solid transparent;
      padding: 6px 13px;
      border-radius: 999px;
      font-size: 0.80rem;
      font-weight: 700;
      cursor: pointer;
      display: flex;
      align-items: center;
      gap: 6px;
      white-space: nowrap;
      transition: transform 0.22s var(--spring), background 0.22s ease, color 0.22s ease, border-color 0.22s ease, box-shadow 0.22s ease;
    }
    .btn-tab:hover {
      background: rgba(255, 255, 255, 0.62);
      color: var(--text-main);
    }
    html[data-theme="dark"] .btn-tab {
      color: rgba(241, 245, 249, 0.84);
    }
    html[data-theme="dark"] .btn-tab:hover {
      background: rgba(255, 255, 255, 0.14);
      color: #fff;
    }
    .btn-tab.active {
      background: linear-gradient(180deg, rgba(50, 156, 255, 0.96) 0%, rgba(0, 122, 255, 0.96) 56%, rgba(0, 95, 214, 0.98) 100%);
      color: #fff;
      border-top: 1px solid rgba(255, 255, 255, 0.72);
      border-left: 1px solid rgba(255, 255, 255, 0.38);
      border-right: 1px solid rgba(255, 255, 255, 0.38);
      border-bottom: 1px solid rgba(0, 75, 180, 0.45);
      box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.65), 0 6px 20px -2px rgba(0, 122, 255, 0.48);
    }
    .btn-tab.active:hover {
      background: linear-gradient(180deg, rgba(68, 166, 255, 0.98) 0%, rgba(10, 132, 255, 0.98) 56%, rgba(0, 108, 230, 0.98) 100%);
      color: #fff;
    }
    .tab-badge {
      background: rgba(15, 23, 42, 0.09);
      color: var(--text-main);
      padding: 2px 7px;
      border-radius: 999px;
      font-size: 0.70rem;
      font-weight: 800;
    }
    html[data-theme="dark"] .tab-badge {
      background: rgba(255, 255, 255, 0.18);
      color: #f8fbff;
    }
    .btn-tab.active .tab-badge {
      background: rgba(255, 255, 255, 0.28);
      color: #fff;
    }

    /* ================= WALLET / COURIER / SETTLEMENT GLASS CARDS ================= */
    .wallet-card-container {
      display: flex;
      flex-direction: column;
      gap: 12px;
      animation: fadeIn 0.24s var(--spring);
    }
    .wallet-filter-bar {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      padding: 13px 16px;
      border-radius: 22px;
    }
    .wallet-date-group {
      display: flex;
      align-items: center;
      gap: 8px;
      flex-wrap: wrap;
    }
    .filter-date-field {
      padding: 6px 10px;
      border-radius: 12px;
      font-size: 0.81rem;
      border: 1px solid var(--border-strong);
      background: var(--bg-elevated);
      color: var(--text-main);
      font-weight: 600;
    }
    .preset-pill-group {
      display: flex;
      gap: 4px;
      background: var(--bg-subtle);
      padding: 4px;
      border-radius: 999px;
      border: 1px solid var(--glass-border);
      box-shadow: inset 0 1px 2px rgba(15, 23, 42, 0.06);
    }
    .preset-btn {
      background: transparent;
      border: none;
      padding: 4px 11px;
      border-radius: 999px;
      font-size: 0.75rem;
      font-weight: 700;
      color: var(--text-secondary);
      cursor: pointer;
      transition: background 0.18s ease, color 0.18s ease, box-shadow 0.18s ease;
    }
    .preset-btn:hover {
      background: var(--bg-elevated);
      color: var(--text-main);
    }
    .preset-btn.active {
      background: linear-gradient(180deg, #2e9cff 0%, #007aff 100%);
      color: #fff;
      box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.55), 0 4px 12px rgba(0, 122, 255, 0.34);
    }
    .wallet-amount-badge {
      display: inline-flex;
      align-items: center;
      gap: 3px;
      padding: 3px 9px;
      border-radius: 999px;
      font-weight: 800;
      font-size: 0.80rem;
      background: var(--emerald-soft);
      color: var(--emerald-text);
      border: 1px solid rgba(16, 185, 129, 0.28);
    }
    .wallet-thumb-btn {
      cursor: pointer;
      border: 1px solid var(--border-strong);
      border-radius: 9px;
      padding: 2px;
      background: var(--bg-elevated);
      transition: transform 0.18s var(--spring);
      display: inline-block;
    }
    .wallet-thumb-btn:hover {
      transform: scale(1.16);
      border-color: var(--primary);
    }
    .wallet-thumb-btn img {
      width: 28px;
      height: 28px;
      object-fit: cover;
      border-radius: 6px;
      display: block;
    }

    /* ================= RETRY / PROGRESS / SESSION ================= */
    tbody tr.row-error { background: rgba(255, 59, 48, 0.10); }
    tbody tr.row-error:hover { background: rgba(255, 59, 48, 0.16); }
    .api-err-box { display: flex; flex-direction: column; align-items: center; gap: 4px; }
    .retry-btn {
      border: 1px solid rgba(255, 255, 255, 0.45); cursor: pointer; border-radius: 999px; padding: 4px 9px;
      font-size: 0.71rem; font-weight: 800; color: #fff; white-space: nowrap;
      background: linear-gradient(180deg, #fbbf24 0%, #f59e0b 100%);
      box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.55), 0 4px 12px rgba(245, 158, 11, 0.34);
      transition: transform 0.16s var(--spring);
    }
    .retry-btn:hover { transform: translateY(-1px); }
    .retry-btn:disabled { opacity: 0.5; cursor: not-allowed; transform: none; }
    .attempts-note { font-size: 0.65rem; color: var(--text-muted); font-weight: 600; }
    .send-progress {
      border-radius: 20px;
      padding: 12px 16px;
      margin-bottom: 12px;
    }
    .sp-head { display: flex; align-items: center; gap: 14px; flex-wrap: wrap; margin-bottom: 8px; }
    .sp-title { font-weight: 800; font-size: 0.9rem; flex: 1; }
    .sp-stats { font-weight: 700; font-size: 0.84rem; color: var(--text-secondary); display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
    .sp-ok { color: var(--emerald); } .sp-fail { color: var(--rose); }
    .sp-speed-badge {
      display: inline-flex; align-items: center; gap: 4px;
      background: var(--primary-soft); color: var(--primary);
      border: 1px solid rgba(0, 122, 255, 0.30); border-radius: 999px;
      padding: 3px 10px; font-size: 0.74rem; font-weight: 800;
    }
    .dup-badge {
      display: inline-flex; align-items: center; gap: 3px;
      margin-top: 4px; padding: 2px 7px; border-radius: 8px;
      background: rgba(249, 115, 22, 0.16); color: #fb923c;
      border: 1px solid rgba(249, 115, 22, 0.36);
      font-size: 0.68rem; font-weight: 800;
    }
    html[data-theme="light"] .dup-badge { color: #c2410c; }
    .presend-summary-grid {
      display: grid; grid-template-columns: repeat(auto-fit, minmax(135px, 1fr));
      gap: 10px; margin-bottom: 14px;
    }
    .presend-stat {
      background: var(--bg-subtle); border: 1px solid var(--glass-border);
      border-radius: 14px; padding: 11px 12px; text-align: center;
      box-shadow: var(--glass-rim);
    }
    .presend-stat .ps-lbl { font-size: 0.72rem; color: var(--text-muted); font-weight: 700; }
    .presend-stat .ps-val { font-size: 1.08rem; font-weight: 900; color: var(--text-main); margin-top: 2px; }
    .presend-check-row {
      display: flex; align-items: center; justify-content: space-between; gap: 10px;
      padding: 10px 13px; border-radius: 13px; margin-bottom: 8px;
      border: 1px solid var(--border-color); background: var(--bg-subtle);
      font-size: 0.81rem; font-weight: 700;
    }
    .presend-check-row.warn { background: var(--amber-soft); border-color: var(--amber); color: var(--amber-text); }
    .presend-check-row.danger { background: var(--rose-soft); border-color: var(--rose); color: var(--rose-text); }
    .presend-check-row.sent-resend {
      flex-direction: column;
      align-items: stretch;
      gap: 8px;
      background: rgba(14, 165, 233, 0.14);
      border-color: rgba(14, 165, 233, 0.48);
      color: var(--text-main);
    }
    .presend-sent-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      flex-wrap: wrap;
    }
    .presend-sent-list {
      display: flex;
      flex-direction: column;
      gap: 5px;
      max-height: 165px;
      overflow-y: auto;
      padding: 2px;
    }
    .presend-sent-item {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      padding: 6px 9px;
      border-radius: 9px;
      background: var(--bg-elevated);
      border: 1px solid var(--border-color);
      cursor: pointer;
      font-size: 0.77rem;
      font-weight: 700;
      transition: border-color 0.15s ease, background 0.15s ease;
    }
    .presend-sent-item:hover { border-color: var(--primary); }
    .presend-sent-item input[type="checkbox"] { accent-color: var(--primary); cursor: pointer; flex-shrink: 0; }
    .presend-sent-meta { display: flex; align-items: center; gap: 6px; flex: 1; min-width: 0; flex-wrap: wrap; }
    .presend-sent-cod { color: var(--emerald); font-weight: 800; white-space: nowrap; }
    .sp-bar { height: 8px; border-radius: 999px; background: var(--bg-subtle); overflow: hidden; border: 1px solid var(--border-color); }
    .sp-fill { height: 100%; width: 0%; background: linear-gradient(90deg, #0ea5e9, #10b981); border-radius: 999px; }
    .session-banner {
      display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap;
      border-radius: 20px; padding: 12px 16px;
      margin-bottom: 12px; font-size: 0.85rem;
    }
    .shortcut-hint {
      font-size: 0.72rem;
      color: var(--text-muted);
      margin-top: 0;
      padding-top: 10px;
      border-top: 1px solid var(--border-color);
      font-weight: 600;
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 6px;
      line-height: 1.6;
    }
    .shortcut-hint kbd {
      background: var(--bg-elevated); border: 1px solid var(--border-strong); border-bottom-width: 2px;
      border-radius: 6px; padding: 2px 7px; font-family: monospace; font-size: 0.69rem; margin: 0 2px;
    }

    /* ================= LIQUID GLASS STUDIO, COMMAND PALETTE & UX HELPERS ================= */
    .app-navbar, .control-panel, .wallet-filter-bar, .table-card, .modal-box {
      border-radius: var(--lg-radius, 24px);
    }
    .kpi-card {
      border-radius: calc(var(--lg-radius, 24px) - 2px);
      transition: transform 0.22s var(--spring), box-shadow 0.22s ease, border-color 0.2s ease;
    }
    .kpi-card:hover {
      transform: translateY(-2px);
      box-shadow: var(--shadow-lg);
      border-top-color: rgba(255, 255, 255, 0.92);
    }
    .recon-banner {
      display: flex;
      align-items: center;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 10px;
      padding: 10px 14px;
      border-radius: 14px;
      border: 1px solid var(--border-color);
      background: var(--bg-subtle);
      font-size: 0.80rem;
      font-weight: 700;
    }
    .recon-banner.ok {
      background: var(--emerald-soft);
      border-color: rgba(16, 185, 129, 0.35);
      color: var(--emerald-text);
    }
    .recon-banner.warn {
      background: var(--amber-soft);
      border-color: rgba(245, 158, 11, 0.42);
      color: var(--amber-text);
    }
    @media print {
      body::before, body::after, .app-navbar, .sync-banner, #ordersView, #walletView, #couriersView, #settlementsView, #turboLiveView, #turboCompareView, #turboReturnsView, .scroll-top-pill, .toast {
        display: none !important;
      }
      .modal-backdrop {
        position: static !important;
        background: #fff !important;
        padding: 0 !important;
      }
      .modal-box {
        max-height: none !important;
        box-shadow: none !important;
        border: none !important;
        background: #fff !important;
        color: #000 !important;
      }
      .modal-footer, .modal-header button, #tmdToolbarBar {
        display: none !important;
      }
      #tmdTableContainer {
        max-height: none !important;
        overflow: visible !important;
      }
    }
    .lg-studio-grid {
      display: grid;
      grid-template-columns: repeat(2, 1fr);
      gap: 12px;
    }
    @media (max-width: 720px) {
      .lg-studio-grid { grid-template-columns: 1fr; }
    }
    .lg-ctrl-card {
      background: var(--bg-subtle);
      border: 1px solid var(--border-strong);
      border-radius: 16px;
      padding: 12px 14px;
      box-shadow: var(--glass-rim);
    }
    .lg-ctrl-head {
      display: flex;
      justify-content: space-between;
      align-items: center;
      font-size: 0.80rem;
      font-weight: 800;
      margin-bottom: 6px;
    }
    .lg-ctrl-val {
      font-family: monospace;
      font-size: 0.85rem;
      color: var(--primary);
      background: var(--primary-soft);
      padding: 2px 8px;
      border-radius: 999px;
    }
    .lg-ctrl-card input[type="range"] {
      width: 100%;
      accent-color: var(--primary);
      cursor: pointer;
    }
    .lg-ctrl-desc {
      font-size: 0.72rem;
      color: var(--text-muted);
      margin-top: 4px;
    }
    .lg-preview-stage {
      position: relative;
      border-radius: 20px;
      padding: 28px 20px;
      min-height: 155px;
      overflow: hidden;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 18px;
      flex-wrap: wrap;
      background:
        radial-gradient(circle at 20% 25%, rgba(14, 165, 233, 0.72) 0%, transparent 48%),
        radial-gradient(circle at 80% 70%, rgba(16, 185, 129, 0.68) 0%, transparent 50%),
        linear-gradient(135deg, #0f172a 0%, #1e293b 100%);
      border: 1px solid var(--glass-border);
    }

    /* ================= USER PROFILE CAPSULE, SALES PILLS & AUTH GATE ================= */
    .user-profile-pill {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      padding: 4px 12px 4px 8px;
      border-radius: 999px;
      cursor: pointer;
      background: var(--glass-surface);
      backdrop-filter: blur(16px);
      border-top: 1.2px solid var(--glass-border);
      border-right: 1px solid var(--border-strong);
      border-left: 1px solid var(--border-strong);
      border-bottom: 1px solid var(--glass-border-bottom);
      box-shadow: var(--shadow-sm);
      color: var(--text-main);
      transition: transform 0.2s var(--spring), box-shadow 0.2s ease;
    }
    .user-profile-pill:hover {
      transform: translateY(-1px);
      box-shadow: var(--shadow-md);
    }
    .up-avatar {
      width: 28px;
      height: 28px;
      border-radius: 999px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      font-size: 0.95rem;
      background: var(--primary-soft);
      border: 1px solid rgba(0, 122, 255, 0.28);
    }
    .up-meta {
      display: flex;
      flex-direction: column;
      align-items: flex-start;
      line-height: 1.12;
      text-align: right;
    }
    .up-name {
      font-size: 0.76rem;
      font-weight: 800;
      color: var(--text-main);
    }
    .up-role {
      font-size: 0.65rem;
      font-weight: 700;
      color: var(--text-muted);
    }
    .up-role.admin {
      color: var(--emerald-text);
    }
    .sales-chip {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      padding: 2px 8px;
      border-radius: 999px;
      font-size: 0.72rem;
      font-weight: 800;
      background: var(--sky-soft);
      color: var(--sky);
      border: 1px solid rgba(14, 165, 233, 0.28);
    }
    .auth-gate-backdrop {
      position: fixed;
      inset: 0;
      z-index: 9500;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 20px;
      background: rgba(15, 23, 42, 0.42);
      backdrop-filter: blur(10px) saturate(135%);
      -webkit-backdrop-filter: blur(10px) saturate(135%);
    }
    .auth-gate-card {
      width: 100%;
      max-width: 430px;
      border-radius: 28px;
      padding: 28px 26px 24px;
      background: var(--glass-surface-strong);
      border-top: 1.5px solid var(--glass-border);
      border-right: 1px solid var(--border-strong);
      border-left: 1px solid var(--border-strong);
      border-bottom: 1px solid var(--glass-border-bottom);
      box-shadow: var(--shadow-lg);
      animation: glassPop 0.28s var(--spring);
    }
    .auth-gate-card.shake {
      animation: authShake 0.34s ease;
    }
    @keyframes authShake {
      0%, 100% { transform: translateX(0); }
      25% { transform: translateX(-8px); }
      75% { transform: translateX(8px); }
    }
    .lg-preview-canvas {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      pointer-events: none;
      z-index: 0;
    }
    .lg-preview-pill {
      position: relative;
      z-index: 1;
      isolation: isolate;
      padding: 14px 24px;
      border-radius: var(--lg-radius, 24px);
      color: #fff;
      font-weight: 800;
      font-size: 0.92rem;
      background: rgba(255, 255, 255, 0.14);
      backdrop-filter: url(#liquid-glass-lens) blur(var(--lg-blur)) saturate(var(--lg-sat)) brightness(1.06);
      -webkit-backdrop-filter: url(#liquid-glass-lens) blur(var(--lg-blur)) saturate(var(--lg-sat)) brightness(1.06);
      border: 1px solid rgba(255, 255, 255, 0.45);
      box-shadow: inset 0 1.5px 1px rgba(255, 255, 255, 0.7), 0 14px 36px rgba(0, 0, 0, 0.35);
      text-shadow: 0 2px 10px rgba(0, 0, 0, 0.45);
    }
    .lg-preset-bar {
      display: flex;
      align-items: center;
      gap: 8px;
      flex-wrap: wrap;
    }
    .lg-preset-chip {
      border: 1px solid var(--border-strong);
      background: var(--bg-subtle);
      color: var(--text-main);
      padding: 5px 10px;
      border-radius: 999px;
      font-size: 0.74rem;
      font-weight: 700;
      cursor: pointer;
      box-shadow: var(--glass-rim);
      transition: transform 0.2s var(--spring), background 0.2s ease, border-color 0.2s ease, color 0.2s ease, box-shadow 0.2s ease;
    }
    .lg-preset-chip:hover {
      border-color: var(--primary);
      color: var(--primary);
      transform: translateY(-1px);
    }
    .lg-preset-chip.active {
      background: linear-gradient(180deg, rgba(46, 156, 255, 0.96) 0%, rgba(0, 122, 255, 0.96) 100%);
      color: #fff;
      border-color: rgba(255, 255, 255, 0.52);
    }
    .lg-ctrl-select {
      width: 100%;
      padding: 7px 10px;
      border-radius: 12px;
      border: 1px solid var(--border-strong);
      background: var(--bg-elevated);
      color: var(--text-main);
      font-size: 0.80rem;
      font-weight: 700;
    }
    .lg-lib-badges {
      display: flex;
      align-items: center;
      gap: 6px;
      flex-wrap: wrap;
    }
    .captain-summary-bar {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
      padding: 10px 14px;
      border-radius: 18px;
      background: var(--glass-surface);
      backdrop-filter: var(--glass-blur);
      border: 1px solid var(--glass-border);
      box-shadow: var(--shadow-sm);
    }
    .captain-chip {
      display: inline-flex;
      align-items: center;
      gap: 7px;
      padding: 6px 11px;
      border-radius: 999px;
      background: var(--bg-elevated);
      border: 1px solid var(--border-strong);
      font-size: 0.76rem;
      font-weight: 700;
      box-shadow: var(--glass-rim);
      transition: transform 0.18s var(--spring), border-color 0.18s ease;
    }
    .captain-chip:hover {
      transform: translateY(-1px);
      border-color: var(--primary);
    }
    .cmd-palette-item {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      padding: 9px 12px;
      border-radius: 13px;
      cursor: pointer;
      border: 1px solid transparent;
      background: var(--bg-subtle);
      transition: transform 0.15s ease, background 0.15s ease, border-color 0.15s ease;
    }
    .cmd-palette-item:hover, .cmd-palette-item.active {
      background: var(--primary-soft);
      border-color: var(--primary);
      transform: translateX(-2px);
    }
    .scroll-top-pill {
      position: fixed;
      bottom: 24px;
      right: 24px;
      z-index: 250;
      padding: 9px 15px;
      border-radius: 999px;
      border: 1px solid var(--glass-border);
      background: var(--glass-surface-strong);
      color: var(--text-main);
      font-weight: 800;
      font-size: 0.80rem;
      cursor: pointer;
      box-shadow: var(--shadow-md);
      transition: transform 0.22s var(--spring), border-color 0.22s ease, color 0.22s ease;
    }
    .scroll-top-pill:hover {
      transform: translateY(-3px) scale(1.04);
      border-color: var(--primary);
      color: var(--primary);
    }
    .summary-strip-pill {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      padding: 4px 12px;
      border-radius: 999px;
      font-size: 0.76rem;
      font-weight: 800;
      background: var(--emerald-soft);
      color: var(--emerald-text);
      border: 1px solid rgba(16, 185, 129, 0.35);
    }

    .toast {
      position: fixed;
      bottom: 24px;
      left: 24px;
      z-index: 300;
      color: #fff;
      padding: 11px 22px;
      border-radius: 999px;
      font-weight: 700;
      font-size: 0.84rem;
      border-top: 1.5px solid rgba(255, 255, 255, 0.52);
      border-left: 1px solid rgba(255, 255, 255, 0.34);
      border-right: 1px solid rgba(255, 255, 255, 0.34);
      border-bottom: 1px solid rgba(255, 255, 255, 0.16);
      box-shadow: inset 0 1.5px 1px rgba(255, 255, 255, 0.52), 0 18px 44px -8px rgba(15, 23, 42, 0.38);
      animation: glassPop 0.24s var(--spring);
      transition: opacity 0.25s ease, transform 0.25s ease;
    }
    .hidden { display: none !important; }
    body.auth-locked > *:not(#authGateOverlay):not(#toastBox) {
      display: none !important;
      pointer-events: none !important;
      visibility: hidden !important;
    }
    body.auth-locked {
      overflow: hidden !important;
    }
  </style>
</head>
<body class="auth-locked">
  <!-- Optical Liquid Glass Lensing Filter (Unified 4-Library SDF Snell Refraction + Edge Chromatic Dispersion) -->
  <svg width="0" height="0" style="position:absolute;width:0;height:0;overflow:hidden;pointer-events:none;" aria-hidden="true">
    <defs>
      <filter id="liquid-glass-lens" x="-35%" y="-35%" width="170%" height="170%" color-interpolation-filters="sRGB">
        <feImage id="lgDisplacementImage" x="0" y="0" width="100%" height="100%" result="DISPLACEMENT_MAP" href="" preserveAspectRatio="none" />
        <!-- Extract B channel (bezel edge mask, 0=flat center, 1=curved edge) into Alpha so PNG R/G never premultiplies -->
        <feColorMatrix
          in="DISPLACEMENT_MAP"
          type="matrix"
          values="0 0 0 0 1
                 0 0 0 0 1
                 0 0 0 0 1
                 0 0 1 0 0"
          result="EDGE_INTENSITY"
        />
        <feComponentTransfer in="EDGE_INTENSITY" result="EDGE_MASK">
          <feFuncA id="lgEdgeFuncA" type="table" tableValues="0 0.25 0.68 1" />
        </feComponentTransfer>
        <feOffset in="SourceGraphic" dx="0" dy="0" result="CENTER_ORIGINAL" />

        <feDisplacementMap id="lgDispR" in="SourceGraphic" in2="DISPLACEMENT_MAP" scale="52" xChannelSelector="R" yChannelSelector="G" result="RED_DISPLACED" />
        <feColorMatrix in="RED_DISPLACED" type="matrix" values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0" result="RED_CHANNEL" />

        <feDisplacementMap id="lgDispG" in="SourceGraphic" in2="DISPLACEMENT_MAP" scale="46" xChannelSelector="R" yChannelSelector="G" result="GREEN_DISPLACED" />
        <feColorMatrix in="GREEN_DISPLACED" type="matrix" values="0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0" result="GREEN_CHANNEL" />

        <feDisplacementMap id="lgDispB" in="SourceGraphic" in2="DISPLACEMENT_MAP" scale="40" xChannelSelector="R" yChannelSelector="G" result="BLUE_DISPLACED" />
        <feColorMatrix in="BLUE_DISPLACED" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0" result="BLUE_CHANNEL" />

        <feBlend in="GREEN_CHANNEL" in2="BLUE_CHANNEL" mode="screen" result="GB_COMBINED" />
        <feBlend in="RED_CHANNEL" in2="GB_COMBINED" mode="screen" result="RGB_COMBINED" />
        <feGaussianBlur id="lgAberrationBlur" in="RGB_COMBINED" stdDeviation="0.28" result="ABERRATED_BLURRED" />
        <feComposite in="ABERRATED_BLURRED" in2="EDGE_MASK" operator="in" result="EDGE_ABERRATION" />

        <feComponentTransfer in="EDGE_MASK" result="INVERTED_MASK">
          <feFuncA type="table" tableValues="1 0" />
        </feComponentTransfer>
        <feComposite in="CENTER_ORIGINAL" in2="INVERTED_MASK" operator="in" result="CENTER_CLEAN" />
        <feComposite in="EDGE_ABERRATION" in2="CENTER_CLEAN" operator="over" />
      </filter>
    </defs>
  </svg>

  <!-- TOP NAVBAR (2-Tier Liquid Glass Header) -->
  <header class="app-navbar">
    <div class="navbar-top-row">
      <div class="brand-group">
        <img src="${iconDataUri}" alt="Logo" class="brand-logo" />
        <div class="brand-title">
          <h1>
            Sender Shipping Pro
            <span class="pro-badge">v6.0 • LICENSED</span>
          </h1>
          <p>${totalAreasCount.toLocaleString()} منطقة رسمية • ${totalKbAliasesCount.toLocaleString()} شارع ومعلم • الربط المباشر مع تربو • Copyright © 2026 By Gerges Sabry</p>
        </div>
      </div>

      <div class="nav-actions">
        <div id="netStatusPill" class="net-pill online" title="حالة الاتصال والمزامنة التلقائية">
          <span class="pulse-dot"></span>
          <span id="netStatusText">متصل بالإنترنت (مزامنة تلقائية)</span>
        </div>

        <button type="button" class="btn btn-glass" onclick="openCommandPalette()" title="بحث سريع وأوامر (Ctrl+K)">
          ⌘K بحث سريع
        </button>
        <button type="button" class="btn btn-glass" onclick="openInsightsModal()" title="ملخص الأداء المالي واليومي">
          📊 التقارير
        </button>
        <button type="button" class="btn btn-glass" onclick="document.getElementById('fileInput').click()">
          📂 رفع شيت
        </button>
        <button type="button" class="btn btn-glass" id="btnSyncRegions" onclick="syncRegionsFromApi(false)">
          🔄 المناطق
        </button>
        <button type="button" class="btn btn-glass" id="btnPlacesBrain" onclick="openPlacesBrainModal()" title="ذاكرة الأماكن والشوارع المتعلمة واستيراد المناطق">
          🗺️ الذاكرة <span class="tab-badge" id="placesMemCountBadge" style="margin:0 4px 0 0;">0</span>
        </button>
        <button type="button" class="btn btn-glass" onclick="openLiquidGlassModal()" title="استوديو تخصيص Liquid Glass والمظهر">
          ✨ المظهر
        </button>
        <button type="button" class="btn btn-glass" onclick="openSettingsModal()">
          ⚙️ الإعدادات
        </button>
        <button type="button" class="btn btn-glass" id="themeToggleBtn" onclick="toggleTheme()" title="تبديل الوضع الليلي / النهاري">
          🌙
        </button>
        <button type="button" class="user-profile-pill" id="userProfileNavBtn" onclick="openUserProfileModal()" title="حساب المستخدم وإدارة الباسورد الموحد">
          <span class="up-avatar" id="navProfileAvatar">👤</span>
          <span class="up-meta">
            <span class="up-name" id="navProfileName">حساب المنظومة</span>
            <span class="up-role" id="navProfileRole">مستخدم</span>
          </span>
        </button>
      </div>
    </div>
    <datalist id="salesRepDatalist"></datalist>

    <!-- MAIN VIEW SWITCHER (TABS) -->
    <div class="navbar-tabs-row">
      <div class="view-switcher">
        <button type="button" id="navBtnOrders" class="btn-tab active" onclick="switchMainView('orders')">
          📦 شيت الأوردرات
        </button>
        <button type="button" id="navBtnTurboLive" class="btn-tab" onclick="switchMainView('turbo_live')">
          ☁️ سحب مباشر من تربو <span class="tab-badge" id="turboLiveTotalCountBadge">0</span>
        </button>
        <button type="button" id="navBtnTurboCompare" class="btn-tab" onclick="switchMainView('turbo_compare')">
          🔍 مقارنة شيت مع تربو <span class="tab-badge" id="turboCompareDiffBadge">0</span>
        </button>
        <button type="button" id="navBtnTurboReturns" class="btn-tab" onclick="switchMainView('turbo_returns')">
          ↩️ المرتجعات الحالية <span class="tab-badge" id="turboReturnsCountBadge">0</span>
        </button>
        <button type="button" id="navBtnCouriers" class="btn-tab" onclick="switchMainView('couriers')">
          🚚 شيت تسليم مناديب <span class="tab-badge" id="couriersTotalCountBadge">0</span>
        </button>
        <button type="button" id="navBtnSettlements" class="btn-tab" onclick="switchMainView('settlements')">
          💰 شيت التوريد والتسويات <span class="tab-badge" id="settlementsTotalCountBadge">0</span>
        </button>
        <button type="button" id="navBtnWallet" class="btn-tab" onclick="switchMainView('wallet')">
          👛 سجل المحفظة والأوردرات <span class="tab-badge" id="walletTotalCountBadge">0</span>
        </button>
      </div>
      <div style="font-size:0.74rem;color:var(--text-muted);font-weight:700;" id="navQuickContextHint">
        اضغط على أي مهمة أو سجل لعرض التفاصيل الفورية • Ctrl+K للبحث الشامل
      </div>
    </div>
  </header>

  <!-- OFFLINE QUEUE BANNER -->
  <div id="offlineQueueBanner" class="sync-banner hidden">
    <div>
      ⏳ يوجد <strong id="queueCountText">0</strong> أوردر محفوظ في طابور الإرسال الأوفلاين — سيتم إرسالها فور توفر الإنترنت أو بضغطة زر.
    </div>
    <div style="display:flex;gap:8px;">
      <button class="btn btn-emerald" style="padding:5px 12px;font-size:0.78rem;" onclick="flushOfflineQueue()">🚀 إرسال الطابور الآن</button>
      <button class="btn btn-glass" style="padding:5px 10px;font-size:0.78rem;" onclick="clearOfflineQueue()">مسح الطابور</button>
    </div>
  </div>

  <main class="workspace">
    <input type="file" id="fileInput" accept=".xlsx,.xls,.csv" class="hidden" onchange="handleFile(event)" />

    <!-- ================= ORDERS VIEW ================= -->
    <div id="ordersView">
    <!-- SESSION RESTORE BANNER -->
    <div id="sessionRestoreBanner" class="session-banner hidden">
      <div><strong>📂 لديك شيت محفوظ من آخر جلسة</strong><span id="sessionRestoreInfo"></span></div>
      <div style="display:flex;gap:8px;">
        <button type="button" class="btn btn-primary" onclick="restoreSession()">↩️ استكمال الشيت</button>
        <button type="button" class="btn btn-outline" onclick="dismissSessionBanner()">تجاهل</button>
      </div>
    </div>

    <!-- HERO UPLOAD ZONE -->
    <div id="uploadDropzone" class="hero-upload"
         onclick="document.getElementById('fileInput').click()"
         ondragover="event.preventDefault(); this.classList.add('dragover');"
         ondragleave="this.classList.remove('dragover');"
         ondrop="event.preventDefault(); this.classList.remove('dragover'); if(event.dataTransfer.files.length) handleFile({target:{files:event.dataTransfer.files}});">
      <div class="hero-icon-circle">📦</div>
      <h2>اسحب شيت الأوردرات هنا أو اضغط لاختيار ملف Excel</h2>
      <p>يعمل بالكامل بدون إنترنت (Offline-First) ويقوم بتصحيح المناطق والأسعار وتجهيز شيت الشحن فوراً</p>
      <div class="hero-features">
        <span class="hero-chip">⚡ يعمل 100% بدون إنترنت</span>
        <span class="hero-chip">🗺️ 29 محافظة و ${totalAreasCount.toLocaleString()} منطقة رسمية</span>
        <span class="hero-chip">💰 تصحيح ذكي لأسعار عروض الهدايا والعدسات</span>
        <span class="hero-chip">🔄 مزامنة تلقائية عند عودة الإنترنت</span>
      </div>
    </div>

    <!-- KPI CARDS -->
    <section id="statsGrid" class="kpi-grid hidden">
      <div class="kpi-card" onclick="setFilter('all')">
        <div class="kpi-top">
          <span class="kpi-label">إجمالي الأوردرات</span>
          <span class="kpi-icon" style="background:var(--primary-soft);color:var(--primary);">📦</span>
        </div>
        <div class="kpi-val" id="stTotal">0</div>
        <div class="kpi-sub" id="stTotalPieces">إجمالي القطع: 0</div>
      </div>

      <div class="kpi-card" onclick="setFilter('all')">
        <div class="kpi-top">
          <span class="kpi-label">إجمالي التحصيل (COD)</span>
          <span class="kpi-icon" style="background:var(--sky-soft);color:var(--sky);">💰</span>
        </div>
        <div class="kpi-val" id="stCod" style="color:var(--sky);">0 ج.م</div>
        <div class="kpi-sub">شامل الشحن بعد المراجعة</div>
      </div>

      <div class="kpi-card" onclick="setFilter('all')">
        <div class="kpi-top">
          <span class="kpi-label">مناطق مؤكدة 100%</span>
          <span class="kpi-icon" style="background:var(--emerald-soft);color:var(--emerald);">✅</span>
        </div>
        <div class="kpi-val" id="stHighConf" style="color:var(--emerald);">0</div>
        <div class="kpi-sub" id="stHighPct">دقة المطابقة التلقائية</div>
      </div>

      <div class="kpi-card" onclick="setFilter('warn')">
        <div class="kpi-top">
          <span class="kpi-label">مناطق تحتاج مراجعة</span>
          <span class="kpi-icon" style="background:var(--amber-soft);color:var(--amber);">⚠️</span>
        </div>
        <div class="kpi-val" id="stLowConf" style="color:var(--amber);">0</div>
        <div class="kpi-sub">اضغط لفلترة العناوين الغامضة</div>
      </div>

      <div class="kpi-card" onclick="setFilter('price')">
        <div class="kpi-top">
          <span class="kpi-label">أسعار مصححة / متعلمة</span>
          <span class="kpi-icon" style="background:var(--primary-soft);color:var(--accent);">🧠</span>
        </div>
        <div class="kpi-val" id="stPriceFixed" style="color:var(--accent);">0</div>
        <div class="kpi-sub" id="stPriceFixedSub">يفصل بين 17 و 18 ويتعلم تلقائياً</div>
      </div>

      <div class="kpi-card" id="kpiOffersCard" onclick="setFilter('offers')" style="border:1.5px solid rgba(124,58,237,0.32);">
        <div class="kpi-top">
          <span class="kpi-label">عدد العروض (هدايا)</span>
          <span class="kpi-icon" style="background:rgba(124,58,237,0.14);color:#7c3aed;">🎁</span>
        </div>
        <div class="kpi-val" id="stOffers" style="color:#7c3aed;">0</div>
        <div class="kpi-sub" id="stOffersSub">بدون عرض: 0 • اضغط للفلترة</div>
      </div>

      <div class="kpi-card" onclick="setFilter('uncovered')">
        <div class="kpi-top">
          <span class="kpi-label">حالة الإرسال / التغطية</span>
          <span class="kpi-icon" style="background:var(--emerald-soft);color:var(--emerald);">🚀</span>
        </div>
        <div class="kpi-val" id="stApiSent" style="color:var(--emerald);">0</div>
        <div class="kpi-sub" id="stUncoveredSub">غير مغطاة: 0</div>
      </div>
    </section>

    <!-- CONTROLS & FILTERS -->
    <section id="toolbarCard" class="control-panel hidden">
      <div class="settings-strip">
        <div class="field-box">
          <label>الراسل الفرعي</label>
          <input type="text" id="subSender" value="" placeholder="اسم المتجر..." onchange="saveCurrentConfig()" />
        </div>
        <div class="field-box">
          <label>رقم الشخص المتابع</label>
          <input type="text" id="followPhone" value="" placeholder="010xxxxxxxx" onchange="saveCurrentConfig()" />
        </div>
        <div class="field-box">
          <label>نوع الشحنة</label>
          <select id="shipmentType" onchange="saveCurrentConfig()">
            <option value="1" selected>1 - شحنة عادية (تحصيل)</option>
            <option value="2">2 - طرد مقابل طرد (استبدال)</option>
            <option value="3">3 - مرتجع</option>
          </select>
        </div>
        <div class="field-box">
          <label>مسموح فتح الشحنة</label>
          <select id="openPkg" onchange="saveCurrentConfig()">
            <option value="1" selected>1 - نعم (مسموح بمعاينة)</option>
            <option value="0">0 - لا</option>
          </select>
        </div>
        <div class="field-box">
          <label>تصحيح أسعار العروض (17 ≠ 18)</label>
          <select id="autoPriceFixToggle" onchange="reprocessPrices()">
            <option value="on" selected>مفعل تلقائياً حسب الموديل</option>
            <option value="off">إيقاف (نقل التكلفة الخام)</option>
          </select>
        </div>
        <div class="field-box">
          <label>🧠 التعلّم من تعديل الأسعار</label>
          <select id="smartLearnToggle" onchange="saveCurrentConfig()">
            <option value="on" selected>مفعل (يحفظ سعر كل موديل)</option>
            <option value="off">إيقاف التعلّم التلقائي</option>
          </select>
        </div>
        <div class="field-box">
          <label>خصم (المدفوع) من التحصيل</label>
          <select id="deductPaidToggle" onchange="reprocessPrices()">
            <option value="off" selected>لا تخصم</option>
            <option value="on">نعم (التكلفة - المدفوع)</option>
          </select>
        </div>
        <div class="field-box">
          <label>⚡ سرعة الإرسال (Turbo)</label>
          <select id="sendSpeedSelect" onchange="saveCurrentConfig()">
            <option value="4">عادي (4 معاً — آمن)</option>
            <option value="8">سريع (8 معاً)</option>
            <option value="12" selected>تيربو فائق (12 معاً — موصى به)</option>
            <option value="16">أقصى سرعة (16 معاً)</option>
            <option value="24">قصوى خارقة (24 معاً ⚡⚡)</option>
          </select>
        </div>
      </div>

      <div class="toolbar-row">
        <div class="filter-pills">
          <button class="filter-pill active" id="fAll" onclick="setFilter('all')">
            الكل <span class="pill-count" id="cAll">0</span>
          </button>
          <button class="filter-pill" id="fWarn" onclick="setFilter('warn')">
            ⚠️ مناطق للمراجعة <span class="pill-count" id="cWarn">0</span>
          </button>
          <button class="filter-pill" id="fDepOk" onclick="setFilter('dep_ok')">
            💳 مؤكد العربون <span class="pill-count" id="cDepOk">0</span>
          </button>
          <button class="filter-pill" id="fDepNone" onclick="setFilter('dep_none')">
            ⏳ بدون عربون <span class="pill-count" id="cDepNone">0</span>
          </button>
          <button class="filter-pill" id="fPrice" onclick="setFilter('price')">
            🧠 أسعار مصححة/متعلمة <span class="pill-count" id="cPrice">0</span>
          </button>
          <button class="filter-pill" id="fOffers" onclick="setFilter('offers')" style="border-color:rgba(124,58,237,0.4);color:#7c3aed;">
            🎁 عروض بالهدايا <span class="pill-count" id="cOffers">0</span>
          </button>
          <button class="filter-pill" id="fNoOffers" onclick="setFilter('no_offers')">
            📱 بدون عرض <span class="pill-count" id="cNoOffers">0</span>
          </button>
          <button class="filter-pill hidden" id="fModelWarn" onclick="setFilter('model_warn')" style="border-color:var(--amber);color:var(--amber-text);background:var(--amber-soft);">
            🚨 انتبه فرق سعر (17/18) <span class="pill-count" id="cModelWarn">0</span>
          </button>
          <button class="filter-pill" id="fUncovered" onclick="setFilter('uncovered')">
            🚫 مناطق غير مغطاة <span class="pill-count" id="cUncovered">0</span>
          </button>
          <button class="filter-pill" id="fReady" onclick="setFilter('ready')">
            📤 لم يُرسل بعد <span class="pill-count" id="cReady">0</span>
          </button>
          <button class="filter-pill" id="fFailed" onclick="setFilter('failed')">
            ❌ فشل الإرسال <span class="pill-count" id="cFailed">0</span>
          </button>
          <button class="filter-pill" id="fSent" onclick="setFilter('sent')">
            ✅ تم الإرسال <span class="pill-count" id="cSent">0</span>
          </button>
          <button class="filter-pill hidden" id="fPrev" onclick="setFilter('prev')">
            🛡️ مرسل سابقاً <span class="pill-count" id="cPrev">0</span>
          </button>
          <button class="filter-pill hidden" id="fDup" onclick="setFilter('dup')" style="border-color:#f97316;color:#ea580c;background:rgba(249,115,22,0.10);">
            👯 مكرر بالشيت <span class="pill-count" id="cDup">0</span>
          </button>
          <button class="filter-pill hidden" id="fBadPhone" onclick="setFilter('bad_phone')" style="border-color:var(--rose);color:var(--rose-text);background:var(--rose-soft);">
            📵 هاتف ناقص <span class="pill-count" id="cBadPhone">0</span>
          </button>
        </div>

        <div class="toolbar-actions-bar">
          <div class="search-input-wrap">
            <span class="search-icon">🔍</span>
            <input type="text" id="globalSearchInput" placeholder="ابحث بالاسم، رقم الهاتف، العنوان، المحافظة، الفاتورة، السيلز..." oninput="renderTable()" />
          </div>

          <div class="toolbar-btn-group">
            <select id="ordersSalesFilterSelect" class="cell-select" style="width:auto;min-width:138px;" onchange="renderTable()" title="فلترة الأوردرات حسب السيلز">
              <option value="">🧑‍💼 كل السيلز (sales)</option>
            </select>
            <button type="button" class="btn btn-outline" style="padding:6px 11px;font-size:0.75rem;" onclick="promptBulkAssignSales()" title="تعيين اسم السيلز للأوردرات المحددة دفعة واحدة">🧑‍💼 تعيين سيلز للمحدد</button>
            <span class="summary-strip-pill" id="ordersLiveSummaryPill">📦 المعروض: 0 • المحدد: 0 • 0 ج.م</span>
            <button type="button" class="btn btn-outline" style="padding:6px 12px;font-size:0.76rem;" onclick="selectOnlyReadyRows()" title="تحديد الأوردرات الجاهزة للشحن فقط">✅ الجاهز</button>
            <button type="button" class="btn btn-outline" style="padding:6px 12px;font-size:0.76rem;" onclick="deselectAllRows()" title="إلغاء تحديد الكل">⬜ إلغاء</button>
            <button class="btn btn-outline hidden" id="btnCopySentReport" onclick="copySentSummary()" title="نسخ ملخص الشحنات المرسلة بأكوادها للواتساب أو التقارير">
              📋 نسخ تقرير المرسل (<span id="copySentCount">0</span>)
            </button>
            <button class="btn btn-emerald" onclick="exportSmartShippingExcel()">
              📥 تصدير شيت سمارت شيبنج (.xlsx)
            </button>
            <button class="btn btn-amber hidden" id="btnRetryFailed" onclick="retryAllFailed()" title="إعادة إرسال كل الأوردرات الفاشلة (F8)">
              🔁 إعادة إرسال الفاشل (0)
            </button>
            <button class="btn btn-primary" id="btnSendAllApi" onclick="sendAllToTurboApi()" title="Ctrl + Enter">
              🚀 إرسال المحدد لـ Turbo API
            </button>
          </div>
        </div>
      </div>
      <div class="shortcut-hint">
        ⌨️ اختصارات: <kbd>Ctrl</kbd>+<kbd>K</kbd> بحث شامل وأوامر • <kbd>Ctrl</kbd>+<kbd>F</kbd> بحث بالجدول • <kbd>Ctrl</kbd>+<kbd>Enter</kbd> إرسال المحدد • <kbd>F8</kbd> إعادة إرسال الفاشل • <kbd>Ctrl</kbd>+<kbd>E</kbd> تصدير إكسيل • <kbd>Ctrl</kbd>+<kbd>V</kbd> لصق إيصال • <kbd>Esc</kbd> إغلاق
      </div>
    </section>

    <!-- SEND PROGRESS PANEL -->
    <section id="sendProgressPanel" class="send-progress hidden">
      <div class="sp-head">
        <div class="sp-title" id="spTitle">🚀 جاري إرسال الأوردرات لشركة الشحن...</div>
        <div class="sp-stats">
          <span id="spDone">0</span> / <span id="spTotal">0</span> •
          <span class="sp-ok">✅ <span id="spOk">0</span></span> •
          <span class="sp-fail">❌ <span id="spFail">0</span></span>
          <span id="spSpeed" class="sp-speed-badge hidden"></span>
        </div>
        <button type="button" class="btn btn-outline hidden" id="spCopyReportBtn" onclick="copySentSummary()" style="font-size:0.78rem;padding:5px 10px;">📋 نسخ تقرير الشحنات</button>
        <button type="button" class="btn btn-outline" id="spStopBtn" onclick="requestStopSending()">⏹ إيقاف</button>
        <button type="button" class="btn btn-outline hidden" id="spCloseBtn" onclick="hideSendProgress()">✕ إغلاق</button>
      </div>
      <div class="sp-bar"><div class="sp-fill" id="spFill"></div></div>
    </section>

    <!-- TABLE -->
    <section id="tableWrap" class="table-card hidden">
      <div class="table-scroll">
        <table class="orders-table">
          <thead>
            <tr>
              <th style="width:2.1%;text-align:center;">
                <input type="checkbox" id="selectAllRows" checked onchange="toggleSelectAll(this.checked)" />
              </th>
              <th style="width:2.1%;text-align:center;">#</th>
              <th style="width:12.8%;">اسم المستلم والهاتف</th>
              <th style="width:7.4%;">المحافظة (Turbo)</th>
              <th style="width:12.2%;">المنطقة / المدينة (بحث فوري)</th>
              <th style="width:12.7%;">العنوان التفصيلي</th>
              <th style="width:11.3%;">محتويات الشحنة (تفاصيل الجهاز)</th>
              <th style="width:4.0%;text-align:center;">العدد</th>
              <th style="width:8.4%;">المبلغ المطلوب (COD)</th>
              <th style="width:7.5%;text-align:center;">عربون فودافون كاش</th>
              <th style="width:6.8%;">ملاحظات الشحنة</th>
              <th style="width:6.5%;text-align:center;">الفاتورة والسيلز</th>
              <th style="width:6.2%;text-align:center;">حالة الإرسال</th>
            </tr>
          </thead>
          <tbody id="ordersBody"></tbody>
        </table>
      </div>
    </section>
    </div> <!-- /#ordersView -->

    <!-- ================= WALLET & PERMANENT ORDERS LEDGER VIEW ================= -->
    <div id="walletView" class="wallet-card-container hidden">
      <input type="file" id="walletImportInput" accept=".xlsx,.xls,.csv" multiple class="hidden" onchange="importSheetsToLedger(event)" />

      <!-- WALLET KPI SUMMARY -->
      <section class="kpi-grid" style="grid-template-columns: repeat(4, 1fr);">
        <div class="kpi-card" onclick="setWalletTypeFilter('deposit')">
          <div class="kpi-top">
            <span class="kpi-label">إجمالي العربون المستلم (المحفظة)</span>
            <span class="kpi-icon" style="background:var(--emerald-soft);color:var(--emerald);">💰</span>
          </div>
          <div class="kpi-val" id="wKpiDeposits" style="color:var(--emerald);">0 ج.م</div>
          <div class="kpi-sub" id="wKpiDepCountSub">المبالغ المدفوعة والمؤكدة كاش</div>
        </div>

        <div class="kpi-card" onclick="setWalletTypeFilter('all')">
          <div class="kpi-top">
            <span class="kpi-label">إجمالي قيمة الأوردرات</span>
            <span class="kpi-icon" style="background:var(--sky-soft);color:var(--sky);">📦</span>
          </div>
          <div class="kpi-val" id="wKpiOrdersTotal" style="color:var(--sky);">0 ج.م</div>
          <div class="kpi-sub">شامل العربون والتحصيل</div>
        </div>

        <div class="kpi-card" onclick="setWalletTypeFilter('all')">
          <div class="kpi-top">
            <span class="kpi-label">المتبقي للتحصيل عند التسليم (COD)</span>
            <span class="kpi-icon" style="background:var(--amber-soft);color:var(--amber);">⏳</span>
          </div>
          <div class="kpi-val" id="wKpiRemainingCod" style="color:var(--amber);">0 ج.م</div>
          <div class="kpi-sub">المطلوب تحصيله من العملاء</div>
        </div>

        <div class="kpi-card" onclick="setWalletTypeFilter('all')">
          <div class="kpi-top">
            <span class="kpi-label">إجمالي الأوردرات المسجلة</span>
            <span class="kpi-icon" style="background:var(--primary-soft);color:var(--primary);">🗂️</span>
          </div>
          <div class="kpi-val" id="wKpiCount">0</div>
          <div class="kpi-sub" id="wKpiAvgSub">متوسط العربون: 0 ج</div>
        </div>
      </section>

      <!-- WALLET FILTER & ACTION BAR -->
      <section class="wallet-filter-bar" style="flex-direction:column;align-items:stretch;gap:12px;">
        <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px;">
          <div class="wallet-date-group">
            <span style="font-weight:700;font-size:0.82rem;color:var(--text-secondary);">📅 فلترة بالتاريخ:</span>
            <label style="font-size:0.75rem;color:var(--text-muted);">من</label>
            <input type="date" id="wDateFrom" class="filter-date-field" onchange="onWalletFilterChange()" />
            <label style="font-size:0.75rem;color:var(--text-muted);">إلى</label>
            <input type="date" id="wDateTo" class="filter-date-field" onchange="onWalletFilterChange()" />

            <div class="preset-pill-group">
              <button type="button" class="preset-btn" id="wpToday" onclick="setWalletDatePreset('today')">اليوم</button>
              <button type="button" class="preset-btn" id="wpYesterday" onclick="setWalletDatePreset('yesterday')">أمس</button>
              <button type="button" class="preset-btn" id="wpLast7" onclick="setWalletDatePreset('last7')">آخر 7 أيام</button>
              <button type="button" class="preset-btn" id="wpThisMonth" onclick="setWalletDatePreset('thisMonth')">هذا الشهر</button>
              <button type="button" class="preset-btn active" id="wpAll" onclick="setWalletDatePreset('all')">الكل</button>
            </div>
          </div>

          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
            <span id="dbSaveStatusBadge" class="mini-badge badge-ok" style="margin:0;padding:5px 10px;font-size:0.76rem;">
              💾 الحفظ التلقائي الدائم مفعل (محفوظ على الجهاز)
            </span>
          </div>
        </div>

        <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px;padding-top:8px;border-top:1px solid var(--border-color);">
          <div class="filter-pills">
            <button type="button" class="filter-pill active" id="wtAll" onclick="setWalletTypeFilter('all')">
              الكل <span class="pill-count" id="wcAll">0</span>
            </button>
            <button type="button" class="filter-pill" id="wtDeposit" onclick="setWalletTypeFilter('deposit')">
              💳 بعربون مؤكد <span class="pill-count" id="wcDeposit">0</span>
            </button>
            <button type="button" class="filter-pill" id="wtNoDeposit" onclick="setWalletTypeFilter('no_deposit')">
              📦 بدون عربون <span class="pill-count" id="wcNoDeposit">0</span>
            </button>
            <button type="button" class="filter-pill" id="wtSent" onclick="setWalletTypeFilter('sent')">
              ✅ تم الشحن <span class="pill-count" id="wcSent">0</span>
            </button>
            <button type="button" class="filter-pill" id="wtUnsent" onclick="setWalletTypeFilter('unsent')">
              ⏳ لم يُرسل بعد <span class="pill-count" id="wcUnsent">0</span>
            </button>
            <button type="button" class="filter-pill" id="wtOffers" onclick="setWalletTypeFilter('offers')" style="border-color:rgba(124,58,237,0.4);color:#7c3aed;">
              🎁 عروض <span class="pill-count" id="wcOffers">0</span>
            </button>
          </div>

          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
            <select id="wSalesFilterSelect" class="cell-select" style="width:auto;min-width:140px;" onchange="renderWalletTable()" title="فلترة السجل حسب السيلز">
              <option value="">🧑‍💼 كل السيلز</option>
            </select>
            <input type="text" id="wSearchInput" class="cell-input" placeholder="🔍 بحث بالعميل، الهاتف، الفاتورة، الكود، السيلز..." oninput="renderWalletTable()" style="width:240px;" />
            <button type="button" class="btn btn-outline" onclick="document.getElementById('walletImportInput').click()" title="استيراد شيتات أوردرات أو تقارير شحن سابقة إلى السجل الدائم">
              📂 استيراد شيت للسجل
            </button>
            <button type="button" class="btn btn-outline" onclick="loadLedgerItemsToOrdersSheet()" title="نقل الأوردرات المعروضة حالياً إلى شيت الأوردرات للتعديل أو الإرسال">
              ↩️ فتح في شيت الأوردرات
            </button>
            <button type="button" class="btn btn-emerald" onclick="exportWalletExcel()">📥 تصدير الكشف (.xlsx)</button>
            <button type="button" class="btn btn-primary" onclick="openManualWalletModal()">➕ تسجيل أوردر / إيداع يدوي</button>
          </div>
        </div>
      </section>

      <!-- WALLET LEDGER TABLE -->
      <section class="table-card">
        <div class="table-scroll">
          <table class="wallet-table">
            <thead>
              <tr>
                <th style="width:2.5%;text-align:center;">#</th>
                <th style="width:8.5%;">التاريخ والحالة</th>
                <th style="width:9.5%;">اسم العميل</th>
                <th style="width:8.5%;">الهاتف / المحفظة</th>
                <th style="width:9.0%;">المحافظة والمنطقة</th>
                <th style="width:13.0%;">العنوان التفصيلي</th>
                <th style="width:6.5%;text-align:center;">إجمالي الأوردر</th>
                <th style="width:7.5%;text-align:center;background:var(--emerald-soft);">المبلغ المدفوع (عربون)</th>
                <th style="width:6.5%;text-align:center;">المتبقي (COD)</th>
                <th style="width:8.0%;text-align:center;">الفاتورة / كود العملية</th>
                <th style="width:10.5%;">تفاصيل الشحنة</th>
                <th style="width:4.5%;text-align:center;">الإيصال</th>
                <th style="width:5.5%;text-align:center;">إجراءات</th>
              </tr>
            </thead>
            <tbody id="walletTableBody"></tbody>
          </table>
        </div>
      </section>
    </div> <!-- /#walletView -->

    <!-- ================= COURIER DELIVERY SHEET VIEW (شيت تسليم مناديب) ================= -->
    <div id="couriersView" class="wallet-card-container hidden"
         ondragover="event.preventDefault();"
         ondrop="event.preventDefault(); handleCourierFileDrop(event);">
      <input type="file" id="courierFileInput" accept=".xlsx,.xls,.csv" multiple class="hidden" onchange="handleCourierFileSelect(event)" />

      <!-- COURIER DROPZONE (compact when rows exist, hero when empty) -->
      <div id="courierDropzone" class="drop-hero" style="padding:24px 20px;"
           onclick="document.getElementById('courierFileInput').click()"
           ondragover="event.preventDefault(); this.classList.add('dragover');"
           ondragleave="this.classList.remove('dragover');"
           ondrop="event.preventDefault(); event.stopPropagation(); this.classList.remove('dragover'); handleCourierFileDrop(event);">
        <div style="font-size:2.4rem;margin-bottom:6px;">🚚</div>
        <h2 style="margin:0 0 6px;font-size:1.15rem;">ارفع شيت شركة الشحن (Turbo) لتحويله فوراً إلى شيت تسليم مناديب</h2>
        <p style="margin:0;color:var(--text-secondary);font-size:0.84rem;">
          اسحب ملف الإكسيل أو CSV المستخرج من شركة الشحن هنا — وسيتم استخراج الـ 6 أعمدة المطلوبة بالضبط بمسافات وتنسيق منظم تلقائياً
          (<strong>تاريخ الإرسال • اسم المستلم • رقم الهاتف • المبلغ المطلوب • رقم الكابتن • sales</strong>)
        </p>
        <div style="margin-top:12px;display:flex;gap:10px;justify-content:center;flex-wrap:wrap;" onclick="event.stopPropagation();">
          <button type="button" class="btn btn-emerald" onclick="pullTurboCouriersDirectToSheet()">☁️ سحب شحنات المناديب من تربو مباشرة (بأرقام الكباتن)</button>
          <button type="button" class="btn btn-primary" onclick="document.getElementById('courierFileInput').click()">📂 اختيار ملف شيت شركة الشحن (.xlsx / .csv)</button>
          <button type="button" class="btn btn-outline" onclick="openCourierPasteModal()">📋 لصق بيانات الشيت مباشرة (نص / CSV)</button>
        </div>
      </div>

      <!-- COURIER KPI SUMMARY -->
      <section class="kpi-grid" style="grid-template-columns: repeat(4, 1fr);">
        <div class="kpi-card" onclick="setCourierFilter('all')">
          <div class="kpi-top">
            <span class="kpi-label">إجمالي شحنات التسليم</span>
            <span class="kpi-icon" style="background:var(--primary-soft);color:var(--primary);">📦</span>
          </div>
          <div class="kpi-val" id="cKpiTotal">0</div>
          <div class="kpi-sub" id="cKpiSelectedSub">المحدد للتصدير: 0 شحنة</div>
        </div>

        <div class="kpi-card" onclick="setCourierFilter('all')">
          <div class="kpi-top">
            <span class="kpi-label">إجمالي المطلوب تحصيله (COD)</span>
            <span class="kpi-icon" style="background:var(--emerald-soft);color:var(--emerald);">💰</span>
          </div>
          <div class="kpi-val" id="cKpiCod" style="color:var(--emerald);">0 ج.م</div>
          <div class="kpi-sub">إجمالي تحصيل الشحنات المعروضة</div>
        </div>

        <div class="kpi-card" onclick="setCourierFilter('with_captain')">
          <div class="kpi-top">
            <span class="kpi-label">عدد المناديب (الكباتن)</span>
            <span class="kpi-icon" style="background:var(--sky-soft);color:var(--sky);">🛵</span>
          </div>
          <div class="kpi-val" id="cKpiCaptains" style="color:var(--sky);">0</div>
          <div class="kpi-sub" id="cKpiWithCapSub">شحنات مربوطة بمندوب: 0</div>
        </div>

        <div class="kpi-card" onclick="setCourierFilter('postponed')">
          <div class="kpi-top">
            <span class="kpi-label">مؤجلة / ملاحظات متابعة</span>
            <span class="kpi-icon" style="background:var(--amber-soft);color:var(--amber);">⚠️</span>
          </div>
          <div class="kpi-val" id="cKpiPostponed" style="color:var(--amber);">0</div>
          <div class="kpi-sub">شحنات عليها سبب تأجيل بالتقرير</div>
        </div>
      </section>

      <!-- COURIER ACTION & FILTER BAR -->
      <section class="wallet-filter-bar" style="flex-direction:column;align-items:stretch;gap:12px;">
        <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px;">
          <div class="filter-pills">
            <button type="button" class="filter-pill active" id="cfAll" onclick="setCourierFilter('all')">
              الكل <span class="pill-count" id="ccAll">0</span>
            </button>
            <button type="button" class="filter-pill" id="cfWithCap" onclick="setCourierFilter('with_captain')">
              🛵 معها كابتن <span class="pill-count" id="ccWithCap">0</span>
            </button>
            <button type="button" class="filter-pill" id="cfHanded" onclick="setCourierFilter('handed')">
              ✅ مسلمة للمندوب <span class="pill-count" id="ccHanded">0</span>
            </button>
            <button type="button" class="filter-pill" id="cfNoCap" onclick="setCourierFilter('no_captain')">
              ⏳ بدون كابتن <span class="pill-count" id="ccNoCap">0</span>
            </button>
            <button type="button" class="filter-pill" id="cfPostponed" onclick="setCourierFilter('postponed')">
              ⚠️ مؤجلة <span class="pill-count" id="ccPostponed">0</span>
            </button>
          </div>

          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
            <select id="cSalesFilterSelect" class="cell-select" style="width:auto;min-width:145px;" onchange="renderCourierTable()" title="فلترة حسب السيلز">
              <option value="">🧑‍💼 كل السيلز (sales)</option>
            </select>
            <select id="cCaptainFilterSelect" class="cell-select" style="width:auto;min-width:170px;" onchange="renderCourierTable()" title="فلترة حسب الكابتن">
              <option value="">🛵 كل المناديب (الكباتن)</option>
            </select>
            <button type="button" class="btn btn-outline" style="padding:5px 10px;font-size:0.75rem;" onclick="autoMatchCourierSalesRows()" title="مطابقة وملء عمود sales تلقائياً من الأوردرات والسجل الدائم">⚡ مطابقة السيلز</button>
            <label style="display:flex;align-items:center;gap:5px;font-size:0.78rem;font-weight:700;color:var(--text-secondary);cursor:pointer;background:var(--bg-subtle);padding:5px 10px;border-radius:8px;border:1px solid var(--border-color);">
              <input type="checkbox" id="courierAppendModeCheck" />
              دمج الشيت الجديد مع الحالي (بدل الاستبدال)
            </label>
          </div>
        </div>

        <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px;padding-top:8px;border-top:1px solid var(--border-color);">
          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
            <input type="text" id="cSearchInput" class="cell-input" placeholder="🔍 بحث بالمستلم، الهاتف، الكابتن، أو sales..." oninput="renderCourierTable()" style="width:240px;" />
            <button type="button" class="btn btn-primary" onclick="pullTurboCouriersDirectToSheet()">☁️ سحب من تربو مباشرة</button>
            <button type="button" class="btn btn-outline" onclick="document.getElementById('courierFileInput').click()">📂 رفع شيت شركة الشحن</button>
            <button type="button" class="btn btn-outline" onclick="openCourierPasteModal()">📋 لصق نص / CSV</button>
            <button type="button" class="btn btn-outline" onclick="openAddCourierRowModal()">➕ إضافة شحنة</button>
            <button type="button" class="btn btn-outline" onclick="deduplicateCourierRows()" title="دمج/حذف الصفوف المكررة تلقائياً">👯 إزالة المكرر</button>
            <button type="button" class="btn btn-outline" style="color:var(--rose);" onclick="clearCourierSheet()">🗑 تفريغ الشيت</button>
          </div>

          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
            <button type="button" class="btn btn-outline" onclick="copyCourierPhonesList()" title="نسخ أرقام هواتف العملاء المعروضين">
              📱 نسخ الهواتف
            </button>
            <button type="button" class="btn btn-outline" onclick="copyCourierTableTsv()" title="نسخ الـ 6 أعمدة شاملة عمود sales مباشرة للصق في إكسيل أو واتساب">
              📋 نسخ الجدول
            </button>
            <button type="button" class="btn btn-outline" onclick="exportCourierSheetCsv()" title="تحميل كملف CSV بنفس الأعمدة الـ 6">
              📄 CSV
            </button>
            <button type="button" class="btn btn-emerald" onclick="exportCourierSheetExcel()" style="font-size:0.88rem;padding:9px 18px;">
              📥 تحميل شيت تسليم مناديب (.xlsx)
            </button>
          </div>
        </div>
      </section>

      <!-- CAPTAINS BREAKDOWN SUMMARY STRIP -->
      <section id="courierCaptainsBar" class="captain-summary-bar hidden"></section>

      <!-- COURIER PREVIEW & EDIT TABLE (Exact 5 Output Columns + Status/Actions) -->
      <section class="table-card">
        <div class="table-scroll">
          <table class="courier-table">
            <thead>
              <tr>
                <th style="width:2.5%;text-align:center;">
                  <input type="checkbox" id="courierSelectAllCheck" checked onchange="toggleSelectAllCourier(this.checked)" />
                </th>
                <th style="width:2.5%;text-align:center;">#</th>
                <th style="width:12.0%;">تاريخ الإرسال (A)</th>
                <th style="width:14.0%;">اسم المستلم (B)</th>
                <th style="width:10.5%;">رقم الهاتف (C)</th>
                <th style="width:9.5%;text-align:center;">المبلغ المطلوب (D)</th>
                <th style="width:17.5%;">رقم الكابتن (E)</th>
                <th style="width:10.5%;">sales (F)</th>
                <th style="width:12.5%;">بيانات إضافية</th>
                <th style="width:8.5%;text-align:center;">إجراءات</th>
              </tr>
            </thead>
            <tbody id="courierTableBody"></tbody>
          </table>
        </div>
      </section>
    </div> <!-- /#couriersView -->

    <!-- ================= SETTLEMENT / REQUEST SHEET VIEW (شيت التوريد والتسويات) ================= -->
    <div id="settlementsView" class="wallet-card-container hidden"
         ondragover="event.preventDefault();"
         ondrop="event.preventDefault(); handleSettlementFileDrop(event);">
      <input type="file" id="settlementFileInput" accept=".xlsx,.xls,.csv" multiple class="hidden" onchange="handleSettlementFileSelect(event)" />

      <!-- SETTLEMENT HERO DROPZONE (auto-hides when rows exist; drag & drop works anywhere in view) -->
      <div id="settlementDropzone" class="hero-upload" style="padding:26px 20px;"
           onclick="document.getElementById('settlementFileInput').click()"
           ondragover="event.preventDefault(); this.classList.add('dragover');"
           ondragleave="this.classList.remove('dragover');"
           ondrop="event.preventDefault(); event.stopPropagation(); this.classList.remove('dragover'); handleSettlementFileDrop(event);">
        <div style="font-size:2.4rem;margin-bottom:6px;">💰</div>
        <h2 style="margin:0 0 6px;font-size:1.18rem;">ارفع شيت التوريد / Request من شركة الشحن لتحويله وتجهيزه تلقائياً</h2>
        <p style="margin:0;color:var(--text-secondary);font-size:0.84rem;">
          اسحب ملف <strong>Request_*.xlsx</strong> هنا أو اضغط لاختياره — سيتم ترتيب الـ 8 أعمدة تلقائياً مع معادلة فرق الشحن والعمولة <code>=D2-F2</code> وإجمالي التوريد <code>=SUM(F)</code> بالأسفل
        </p>
        <div style="margin-top:12px;display:flex;gap:10px;justify-content:center;flex-wrap:wrap;" onclick="event.stopPropagation();">
          <button type="button" class="btn btn-emerald" onclick="switchMainView('turbo_live')">☁️ سحب مهمات التحصيلات من تربو مباشرة</button>
          <button type="button" class="btn btn-primary" onclick="document.getElementById('settlementFileInput').click()">📂 اختيار شيت التوريد / Request (.xlsx)</button>
          <button type="button" class="btn btn-outline" onclick="openSettlementPasteModal()">📋 لصق بيانات الشيت مباشرة (نص / CSV)</button>
        </div>
      </div>

      <!-- SETTLEMENT KPI SUMMARY -->
      <section class="kpi-grid" style="grid-template-columns: repeat(4, 1fr);">
        <div class="kpi-card" onclick="setSettlementTab('delivered')">
          <div class="kpi-top">
            <span class="kpi-label">صافي المبلغ المطلوب توريده لك (SUM F)</span>
            <span class="kpi-icon" style="background:var(--emerald-soft);color:var(--emerald);">💰</span>
          </div>
          <div class="kpi-val" id="sKpiNetPayout" style="color:var(--emerald);">0 ج.م</div>
          <div class="kpi-sub" id="sKpiDeliveredCountSub">إجمالي الشحنات المسلّمة: 0 شحنة</div>
        </div>

        <div class="kpi-card" onclick="setSettlementTab('delivered')">
          <div class="kpi-top">
            <span class="kpi-label">إجمالي التحصيل من العملاء (COD)</span>
            <span class="kpi-icon" style="background:var(--sky-soft);color:var(--sky);">📦</span>
          </div>
          <div class="kpi-val" id="sKpiTotalCod" style="color:var(--sky);">0 ج.م</div>
          <div class="kpi-sub" id="sKpiSourceFileSub">قبل خصم الشحن والعمولات</div>
        </div>

        <div class="kpi-card" onclick="setSettlementTab('delivered')">
          <div class="kpi-top">
            <span class="kpi-label">إجمالي المخصوم شحن + عمولة (D - F)</span>
            <span class="kpi-icon" style="background:var(--amber-soft);color:var(--amber);">📉</span>
          </div>
          <div class="kpi-val" id="sKpiTotalDeducted" style="color:var(--amber);">0 ج.م</div>
          <div class="kpi-sub" id="sKpiShippingBreakSub">تكلفة الشحن: 0 ج • فرق العمولة: 0 ج</div>
        </div>

        <div class="kpi-card" onclick="setSettlementTab('transactions')">
          <div class="kpi-top">
            <span class="kpi-label">المرتجعات والمعاملات (شيت 2 و 3)</span>
            <span class="kpi-icon" style="background:var(--primary-soft);color:var(--primary);">🧾</span>
          </div>
          <div class="kpi-val" id="sKpiAdjustments" style="color:var(--primary);">0 ج.م</div>
          <div class="kpi-sub" id="sKpiNetAfterAdjSub">مرتجعات: 0 • معاملات سحب/إيداع: 0</div>
        </div>
      </section>

      <!-- SETTLEMENT ACTION & FILTER BAR -->
      <section class="wallet-filter-bar" style="flex-direction:column;align-items:stretch;gap:12px;">
        <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px;">
          <div class="filter-pills">
            <button type="button" class="filter-pill active" id="sfDelivered" onclick="setSettlementTab('delivered')">
              📦 الشحنات المسلّمة (A..H) <span class="pill-count" id="scDelivered">0</span>
            </button>
            <button type="button" class="filter-pill" id="sfReturns" onclick="setSettlementTab('returns')">
              ↩️ الشحنات المرتجعة <span class="pill-count" id="scReturns">0</span>
            </button>
            <button type="button" class="filter-pill" id="sfTransactions" onclick="setSettlementTab('transactions')">
              💳 المعاملات والخصومات <span class="pill-count" id="scTransactions">0</span>
            </button>
          </div>

          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
            <label style="display:flex;align-items:center;gap:5px;font-size:0.78rem;font-weight:700;color:var(--text-secondary);cursor:pointer;background:var(--bg-subtle);padding:5px 10px;border-radius:8px;border:1px solid var(--border-color);">
              <input type="checkbox" id="settlementFormatReturnsCheck" checked />
              تنسيق شيت المرتجعات تلقائياً (إن وجد)
            </label>
            <label style="display:flex;align-items:center;gap:5px;font-size:0.78rem;font-weight:700;color:var(--text-secondary);cursor:pointer;background:var(--bg-subtle);padding:5px 10px;border-radius:8px;border:1px solid var(--border-color);">
              <input type="checkbox" id="settlementAppendModeCheck" />
              دمج الشيت الجديد مع الحالي
            </label>
          </div>
        </div>

        <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px;padding-top:8px;border-top:1px solid var(--border-color);">
          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
            <input type="text" id="sSearchInput" class="cell-input" placeholder="🔍 بحث بالكود، اسم المستلم، الهاتف، رقم الفاتورة..." oninput="renderSettlementTable()" style="width:260px;" />
            <button type="button" class="btn btn-primary" onclick="switchMainView('turbo_live')">☁️ سحب مهمة من تربو</button>
            <button type="button" class="btn btn-outline" onclick="document.getElementById('settlementFileInput').click()">📂 رفع شيت التوريد (Request)</button>
            <button type="button" class="btn btn-outline" onclick="openSettlementPasteModal()">📋 لصق نص / CSV</button>
            <button type="button" class="btn btn-outline" style="color:var(--rose);" onclick="clearSettlementSheet()">🗑 تفريغ الشيت</button>
          </div>

          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
            <button type="button" class="btn btn-outline" onclick="copySettlementTableTsv()" title="نسخ الجدول المعدّل مباشرة للصق في إكسيل">
              📋 نسخ الجدول
            </button>
            <button type="button" class="btn btn-emerald" onclick="exportSettlementSheetExcel()" style="font-size:0.88rem;padding:9px 18px;">
              📥 تحميل الشيت المعدّل (.xlsx)
            </button>
          </div>
        </div>
      </section>

      <!-- SETTLEMENT PREVIEW & INLINE EDIT TABLE -->
      <section class="table-card">
        <div class="table-scroll">
          <table class="settlement-table">
            <thead id="settlementTableHead"></thead>
            <tbody id="settlementTableBody"></tbody>
            <tfoot id="settlementTableFoot"></tfoot>
          </table>
        </div>
      </section>
    </div> <!-- /#settlementsView -->

    <!-- ================= TURBO LIVE PORTAL SYNC VIEW (سحب المهمات وشيتات المناديب مباشر من تربو) ================= -->
    <div id="turboLiveView" class="wallet-card-container hidden">

      <!-- TOP CONNECTION & ONE-CLICK PULL BAR -->
      <section class="wallet-filter-bar" style="flex-direction:column;align-items:stretch;gap:12px;">
        <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px;">
          <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
            <span style="font-size:1.5rem;">☁️</span>
            <div>
              <div style="font-weight:800;font-size:1.02rem;display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                <span>الربط المباشر مع حساب شركة الشحن (Turbo Portal)</span>
                <span id="tlAuthBadge" class="mini-badge badge-ok" style="margin:0;">🟢 متصل بحساب شركة الشحن (Turbo Portal)</span>
              </div>
              <div style="font-size:0.78rem;color:var(--text-secondary);margin-top:2px;">
                اضغط على أي مهمة تحصيل لسحبها جاهزة بالتظبيط والمعادلة (<code>=D2-F2</code> و <code>=SUM(F)</code>) أو اسحب شيت تسليم المناديب بأرقام الكباتن بضغطة زر
              </div>
            </div>
          </div>

          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
            <button type="button" class="btn btn-primary" id="btnPullAllTurboNow" onclick="syncAllFromTurboPortal(false)" style="padding:9px 18px;font-size:0.88rem;">
              🔄 سحب وتحديث المهمات والمناديب من تربو الآن
            </button>
            <button type="button" class="btn btn-emerald" id="btnQuickPullCouriersTop" onclick="pullTurboCouriersDirectToSheet()" style="padding:9px 16px;font-size:0.85rem;">
              🚚 سحب شيت تسليم المناديب جاهز
            </button>
            <button type="button" class="btn btn-glass" onclick="toggleTurboCredsBar()" title="تعديل بريد أو باسورد حساب تربو">
              🔑 بيانات حساب تربو
            </button>
          </div>
        </div>

        <!-- Collapsible Credentials Strip -->
        <div id="tlCredsBar" class="hidden" style="display:grid;grid-template-columns:1fr 1fr auto;gap:10px;align-items:end;padding-top:10px;border-top:1px solid var(--border-color);">
          <div class="field-box">
            <label>البريد الإلكتروني لحساب تربو (business.turbo.info)</label>
            <input type="text" id="tlEmailInput" placeholder="your-email@example.com" style="direction:ltr;text-align:left;" />
          </div>
          <div class="field-box">
            <label>كلمة المرور لحساب تربو</label>
            <input type="password" id="tlPasswordInput" placeholder="••••••••" style="direction:ltr;text-align:left;" />
          </div>
          <div style="display:flex;gap:8px;">
            <button type="button" class="btn btn-emerald" onclick="saveAndLoginTurboPortal()">💾 حفظ وتجربة الربط</button>
          </div>
        </div>
      </section>

      <!-- TURBO LIVE KPI SUMMARY -->
      <section class="kpi-grid" style="grid-template-columns: repeat(4, 1fr);">
        <div class="kpi-card" onclick="setTurboLiveSubTab('missions'); setTurboMissionFilter('collection');">
          <div class="kpi-top">
            <span class="kpi-label">مهمات تحصيل المبالغ (Requests)</span>
            <span class="kpi-icon" style="background:var(--emerald-soft);color:var(--emerald);">💰</span>
          </div>
          <div class="kpi-val" id="tlKpiCollectionCount" style="color:var(--emerald);">0</div>
          <div class="kpi-sub" id="tlKpiTotalMissionsSub">إجمالي كل المهمات: 0 مهمة</div>
        </div>

        <div class="kpi-card" onclick="setTurboLiveSubTab('missions'); setTurboMissionFilter('collection');">
          <div class="kpi-top">
            <span class="kpi-label">إجمالي صافي مهمات التحصيل</span>
            <span class="kpi-icon" style="background:var(--sky-soft);color:var(--sky);">💵</span>
          </div>
          <div class="kpi-val" id="tlKpiCollectionAmount" style="color:var(--sky);">0 ج.م</div>
          <div class="kpi-sub" id="tlKpiLatestMissionSub">آخر مهمة تحصيل: -</div>
        </div>

        <div class="kpi-card" onclick="setTurboLiveSubTab('couriers')">
          <div class="kpi-top">
            <span class="kpi-label">شحنات جارية مع المناديب الآن</span>
            <span class="kpi-icon" style="background:var(--primary-soft);color:var(--primary);">🚚</span>
          </div>
          <div class="kpi-val" id="tlKpiCourierCount" style="color:var(--primary);">0</div>
          <div class="kpi-sub" id="tlKpiCourierSub">مسلمة للمندوب + مؤجلة مع المندوب</div>
        </div>

        <div class="kpi-card" onclick="setTurboLiveSubTab('couriers')">
          <div class="kpi-top">
            <span class="kpi-label">إجمالي تحصيل المناديب الجاري (COD)</span>
            <span class="kpi-icon" style="background:var(--amber-soft);color:var(--amber);">📦</span>
          </div>
          <div class="kpi-val" id="tlKpiCourierCod" style="color:var(--amber);">0 ج.م</div>
          <div class="kpi-sub">جاهزة للتحميل كشيت تسليم مناديب (6 أعمدة شاملة sales)</div>
        </div>
      </section>

      <!-- SUB-VIEW SWITCHER: MISSIONS VS COURIERS -->
      <section class="wallet-filter-bar" style="flex-direction:column;align-items:stretch;gap:12px;">
        <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px;">
          <div class="filter-pills">
            <button type="button" class="filter-pill active" id="tlSubBtnMissions" onclick="setTurboLiveSubTab('missions')" style="font-size:0.86rem;padding:8px 16px;">
              💰 مهمات التحصيلات والتوريدات (Requests) <span class="pill-count" id="tlSubBadgeMissions">0</span>
            </button>
            <button type="button" class="filter-pill" id="tlSubBtnCouriers" onclick="setTurboLiveSubTab('couriers')" style="font-size:0.86rem;padding:8px 16px;">
              🚚 شحنات وشيت تسليم المناديب المباشر <span class="pill-count" id="tlSubBadgeCouriers">0</span>
            </button>
          </div>

          <div id="tlMissionsBulkActions" style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
            <button type="button" class="btn btn-outline" id="btnFetchAllMissionCounts" onclick="fetchAllVisibleMissionDetails()" title="سحب عدد الشحنات وإجمالي التحصيل والشحن لكل المهمات المعروضة">
              ⚡ كشف شحنات المهمات
            </button>
            <button type="button" class="btn btn-outline hidden" id="btnClearMissionSelection" onclick="clearAllTurboMissionSelections()" title="إلغاء تحديد المهمات">
              ⬜ مسح التحديد (<span id="tmSelectedCountBadge">0</span>)
            </button>
            <button type="button" class="btn btn-outline" id="btnOpenSelectedMissions" onclick="openSelectedMissionsInSettlementTab()" title="دمج وفتح المهمات المحددة في تابة شيت التوريد والتسويات">
              📂 فتح المحدد بالتوريد
            </button>
            <button type="button" class="btn btn-emerald" id="btnDownloadSelectedMissions" onclick="downloadSelectedMissionsReadyExcel()" title="تحميل المهمات المحددة كشيت إكسيل جاهز بالـ 8 أعمدة ومعادلة =D2-F2 و =SUM(F)">
              📥 تحميل المحدد (.xlsx)
            </button>
          </div>

          <div id="tlCouriersBulkActions" class="hidden" style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
            <button type="button" class="btn btn-primary" id="btnRefreshLiveCouriers" onclick="fetchTurboLiveCourierShipments(false)">
              🔄 سحب شحنات المناديب بأرقام الكباتن الآن
            </button>
            <button type="button" class="btn btn-outline" onclick="sendLiveCouriersToCourierTab(false)">
              🚚 فتح في تابة شيت تسليم مناديب
            </button>
            <button type="button" class="btn btn-emerald" onclick="downloadLiveCouriersReadyExcel()">
              📥 تحميل شيت تسليم مناديب جاهز (6 أعمدة .xlsx)
            </button>
          </div>
        </div>

        <!-- MISSIONS FILTER BAR -->
        <div id="tlMissionsFilterRow" style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px;padding-top:8px;border-top:1px solid var(--border-color);">
          <div class="filter-pills">
            <button type="button" class="filter-pill active" id="tmfCollection" onclick="setTurboMissionFilter('collection')">
              💰 مهمات تحصيل المبالغ <span class="pill-count" id="tmcCollection">0</span>
            </button>
            <button type="button" class="filter-pill" id="tmfAll" onclick="setTurboMissionFilter('all')">
              الكل <span class="pill-count" id="tmcAll">0</span>
            </button>
            <button type="button" class="filter-pill" id="tmfReturns" onclick="setTurboMissionFilter('returns')">
              ↩️ مهمات استلام مرتجعات <span class="pill-count" id="tmcReturns">0</span>
            </button>
            <button type="button" class="filter-pill" id="tmfDelivered" onclick="setTurboMissionFilter('delivered')">
              ✅ تم التسليم <span class="pill-count" id="tmcDelivered">0</span>
            </button>
            <button type="button" class="filter-pill" id="tmfPending" onclick="setTurboMissionFilter('pending')">
              ⏳ قيد الانتظار / التوصيل <span class="pill-count" id="tmcPending">0</span>
            </button>
          </div>

          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
            <input type="text" id="tmSearchInput" class="cell-input" placeholder="🔍 ابحث برقم المهمة (مثلاً 2140875)، الفرع، التاريخ، المبلغ..." oninput="renderTurboMissionsTable()" style="width:310px;" />
          </div>
        </div>

        <!-- COURIERS FILTER BAR -->
        <div id="tlCouriersFilterRow" class="hidden" style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px;padding-top:8px;border-top:1px solid var(--border-color);">
          <div style="display:flex;align-items:center;gap:12px;flex-wrap:wrap;">
            <span style="font-size:0.8rem;font-weight:800;color:var(--text-secondary);">حالات الشحنات المطلوب سحبها:</span>
            <label style="display:flex;align-items:center;gap:5px;font-size:0.8rem;font-weight:700;cursor:pointer;">
              <input type="checkbox" id="tlChkOutForDelivery" checked onchange="fetchTurboLiveCourierShipments(false)" />
              🚚 مسلمة للمندوب (Out for Delivery)
            </label>
            <label style="display:flex;align-items:center;gap:5px;font-size:0.8rem;font-weight:700;cursor:pointer;">
              <input type="checkbox" id="tlChkDelayedCaptain" checked onchange="fetchTurboLiveCourierShipments(false)" />
              ⚠️ مؤجلة مع المندوب (Delayed with Captain)
            </label>
            <label style="display:flex;align-items:center;gap:5px;font-size:0.8rem;font-weight:700;cursor:pointer;">
              <input type="checkbox" id="tlChkInProgress" onchange="fetchTurboLiveCourierShipments(false)" />
              ⚙️ قيد التنفيذ (بالفرع)
            </label>
          </div>

          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
            <select id="tlCourierSalesFilter" class="cell-select" style="width:auto;min-width:140px;" onchange="renderTurboLiveCouriersTable()" title="فلترة حسب السيلز">
              <option value="">🧑‍💼 كل السيلز (sales)</option>
            </select>
            <input type="text" id="tlCourierSearchInput" class="cell-input" placeholder="🔍 ابحث بالمستلم، الهاتف، الكابتن، sales..." oninput="renderTurboLiveCouriersTable()" style="width:260px;" />
          </div>
        </div>
      </section>

      <!-- MISSIONS TABLE -->
      <section id="tlMissionsTableCard" class="table-card">
        <div class="table-scroll">
          <table class="settlement-table">
            <thead>
              <tr>
                <th style="width:3%;text-align:center;">
                  <input type="checkbox" id="tmSelectAllCheck" onchange="toggleSelectAllTurboMissions(this.checked)" />
                </th>
                <th style="width:3%;text-align:center;">#</th>
                <th style="width:11%;text-align:center;">رقم المهمة (Code)</th>
                <th style="width:14%;">نوع المهمة والحالة</th>
                <th style="width:16%;">التاريخ والفرع</th>
                <th style="width:13%;text-align:center;background:var(--emerald-soft);">فيها كام (صافي المهمة)</th>
                <th style="width:21%;">تفاصيل الشحنات والتحصيل جوا المهمة</th>
                <th style="width:19%;text-align:center;">سحب وتحميل الشيت بالتظبيط والمعادلة</th>
              </tr>
            </thead>
            <tbody id="turboMissionsTableBody"></tbody>
          </table>
        </div>
      </section>

      <!-- LIVE COURIERS TABLE -->
      <section id="tlCouriersTableCard" class="table-card hidden">
        <div class="table-scroll">
          <table class="courier-table">
            <thead>
              <tr>
                <th style="width:3%;text-align:center;">#</th>
                <th style="width:12%;">تاريخ الإرسال (A)</th>
                <th style="width:13%;">اسم المستلم (B)</th>
                <th style="width:10.5%;">رقم الهاتف (C)</th>
                <th style="width:9.5%;text-align:center;">المطلوب تحصيله (D)</th>
                <th style="width:16%;">رقم الكابتن (E)</th>
                <th style="width:10%;">sales (F)</th>
                <th style="width:11%;">اسم الكابتن والفرع</th>
                <th style="width:9%;">الحالة / التأجيل</th>
                <th style="width:6%;text-align:center;">واتساب</th>
              </tr>
            </thead>
            <tbody id="turboLiveCouriersTableBody"></tbody>
          </table>
        </div>
      </section>
    </div> <!-- /#turboLiveView -->

    <!-- ================= TURBO SHEET COMPARISON VIEW (مقارنة شيت الأوردرات مع تابات تربو الحية) ================= -->
    <div id="turboCompareView" class="wallet-card-container hidden">
      <input type="file" id="tcFileInput" accept=".xlsx,.xls,.csv" class="hidden" onchange="handleTurboCompareFile(event)" />

      <!-- TOP BAR: UPLOAD SHEET & SELECT TURBO TABS -->
      <section class="wallet-filter-bar" style="flex-direction:column;align-items:stretch;gap:12px;">
        <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px;">
          <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
            <span style="font-size:1.55rem;">🔍</span>
            <div>
              <div style="font-weight:800;font-size:1.02rem;display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                <span>مقارنة شيت الأوردرات مع تابات شركة تربو الحية</span>
                <span id="tcLoadedSheetBadge" class="mini-badge badge-warn" style="margin:0;">📂 لم يتم رفع شيت للمقارنة بعد</span>
                <span id="tcLiveSyncBadge" class="mini-badge badge-info" style="margin:0;">☁️ جاهز للسحب من تربو</span>
              </div>
              <div style="font-size:0.78rem;color:var(--text-secondary);margin-top:2px;">
                ارفع الشيت ليتم سحب تابات تربو الحية ومطابقتها (1-لـ-1 برقم الفاتورة والتليفون) وكشف الأوردرات الناقصة ومكانها الحقيقي في تربو فوراً
              </div>
            </div>
          </div>

          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
            <button type="button" class="btn btn-primary" onclick="document.getElementById('tcFileInput').click()" style="padding:9px 16px;font-size:0.86rem;">
              📂 ارفع شيت للمقارنة (.xlsx)
            </button>
            <button type="button" class="btn btn-glass" onclick="useActiveOrdersSheetForCompare()" title="استخدام الشيت المرفوع حالياً في تابة شيت الأوردرات">
              📦 استخدام الشيت المفتوح
            </button>
            <button type="button" class="btn btn-emerald" id="btnRunTurboCompareNow" onclick="runTurboSheetComparison(false)" style="padding:9px 16px;font-size:0.86rem;">
              🔄 سحب ومقارنة مع تربو الآن
            </button>
            <button type="button" class="btn btn-outline" onclick="exportTurboCompareExcel()" style="padding:9px 14px;font-size:0.84rem;">
              📥 تحميل تقرير المقارنة Excel
            </button>
          </div>
        </div>

        <!-- DRAG & DROP STRIP -->
        <div id="tcUploadZone"
             onclick="document.getElementById('tcFileInput').click()"
             ondragover="event.preventDefault(); this.style.borderColor='var(--primary)'; this.style.background='var(--primary-soft)';"
             ondragleave="this.style.borderColor='var(--border-strong)'; this.style.background='var(--surface-soft)';"
             ondrop="handleTurboCompareDrop(event)"
             style="border:1.5px dashed var(--border-strong);border-radius:16px;padding:12px 16px;background:var(--surface-soft);cursor:pointer;display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:10px;transition:0.2s;">
          <div style="display:flex;align-items:center;gap:10px;">
            <span style="font-size:1.3rem;">📊</span>
            <div>
              <strong style="font-size:0.85rem;" id="tcDropzoneTitle">اسحب شيت الأوردرات وأفلته هنا أو اضغط لاختيار ملف الإكسل</strong>
              <div style="font-size:0.74rem;color:var(--text-muted);">يدعم شيت السيستم (رقم الفاتورة، العميل، المحافظة، التليفون، المتبقي، المندوب، ملحوظة) وأي شيت إكسل آخر</div>
            </div>
          </div>
          <label style="display:inline-flex;align-items:center;gap:6px;font-size:0.77rem;font-weight:700;cursor:pointer;" onclick="event.stopPropagation();">
            <input type="checkbox" id="tcChkOnlyTurboCourier" checked onchange="onTurboCompareOptionChanged()" />
            <span>تصفية أوردرات "شركة تربو" فقط (إن وُجد عمود مندوب)</span>
          </label>
        </div>

        <!-- TURBO TABS CHECKBOXES WITH LIVE COUNTS -->
        <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:10px;padding-top:4px;border-top:1px solid var(--border-color);">
          <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
            <span style="font-size:0.8rem;font-weight:800;color:var(--text-main);">📌 تابات تربو المطلوب المقارنة معها:</span>
            <label class="mini-badge badge-info" style="cursor:pointer;display:inline-flex;align-items:center;gap:6px;padding:5px 10px;font-size:0.78rem;margin:0;">
              <input type="checkbox" id="tcChkInProgress" checked onchange="onTurboCompareTabsChanged()" />
              <span>قيد التنفيذ</span>
              <strong id="tcCnt_kyd-altnfyth" style="background:rgba(255,255,255,0.65);padding:1px 6px;border-radius:999px;color:#0f172a;">-</strong>
            </label>
            <label class="mini-badge badge-ok" style="cursor:pointer;display:inline-flex;align-items:center;gap:6px;padding:5px 10px;font-size:0.78rem;margin:0;">
              <input type="checkbox" id="tcChkOutForDelivery" checked onchange="onTurboCompareTabsChanged()" />
              <span>مسلمة للمندوب</span>
              <strong id="tcCnt_out-for-delivery" style="background:rgba(255,255,255,0.65);padding:1px 6px;border-radius:999px;color:#0f172a;">-</strong>
            </label>
            <label class="mini-badge badge-warn" style="cursor:pointer;display:inline-flex;align-items:center;gap:6px;padding:5px 10px;font-size:0.78rem;margin:0;">
              <input type="checkbox" id="tcChkDelayed" checked onchange="onTurboCompareTabsChanged()" />
              <span>مؤجلة مع المندوب</span>
              <strong id="tcCnt_delayed-with-captain" style="background:rgba(255,255,255,0.65);padding:1px 6px;border-radius:999px;color:#0f172a;">-</strong>
            </label>
            <label class="mini-badge" style="cursor:pointer;display:inline-flex;align-items:center;gap:6px;padding:5px 10px;font-size:0.76rem;margin:0;background:var(--surface-soft);border:1px solid var(--border-color);">
              <input type="checkbox" id="tcChkPending" onchange="onTurboCompareTabsChanged()" />
              <span>قيد الإنتظار (اختياري)</span>
              <strong id="tcCnt_pending" style="padding:1px 6px;border-radius:999px;">-</strong>
            </label>
            <label class="mini-badge" style="cursor:pointer;display:inline-flex;align-items:center;gap:6px;padding:5px 10px;font-size:0.76rem;margin:0;background:var(--surface-soft);border:1px solid var(--border-color);">
              <input type="checkbox" id="tcChkDelivered" onchange="onTurboCompareTabsChanged()" />
              <span>تم التسليم (اختياري)</span>
              <strong id="tcCnt_delivered" style="padding:1px 6px;border-radius:999px;">-</strong>
            </label>
          </div>
          <div style="font-size:0.74rem;color:var(--text-muted);font-weight:700;">
            💡 الأوردرات الناقصة يتم البحث عنها تلقائياً في باقي تابات تربو (المرتجعات / قيد الإنتظار / التسليم) لكشف سبب غيابها
          </div>
        </div>
      </section>

      <!-- COMPARISON KPI CARDS -->
      <section class="kpi-grid" style="grid-template-columns: repeat(5, 1fr);">
        <div class="kpi-card" onclick="setTurboCompareFilter('all')" style="cursor:pointer;">
          <div class="kpi-top">
            <span class="kpi-label">أوردرات الشيت المرفوع</span>
            <span class="kpi-icon" style="background:var(--primary-soft);color:var(--primary);">📄</span>
          </div>
          <div class="kpi-val" id="tcKpiSheetTotal">0</div>
          <div class="kpi-sub" id="tcKpiSheetSub">في انتظار رفع الشيت</div>
        </div>

        <div class="kpi-card" onclick="setTurboCompareFilter('all')" style="cursor:pointer;">
          <div class="kpi-top">
            <span class="kpi-label">أوردرات تابات تربو المحددة</span>
            <span class="kpi-icon" style="background:var(--sky-soft);color:var(--sky);">☁️</span>
          </div>
          <div class="kpi-val" id="tcKpiTurboTotal" style="color:var(--sky);">0</div>
          <div class="kpi-sub" id="tcKpiTurboSub">قيد التنفيذ: 0 • مندوب: 0 • مؤجل: 0</div>
        </div>

        <div class="kpi-card" onclick="setTurboCompareFilter('missing_turbo')" style="cursor:pointer;">
          <div class="kpi-top">
            <span class="kpi-label">ناقص من التابات (بالشيت فقط)</span>
            <span class="kpi-icon" style="background:var(--rose-soft);color:var(--rose);">🔴</span>
          </div>
          <div class="kpi-val" id="tcKpiMissingInTurbo" style="color:var(--rose);">0</div>
          <div class="kpi-sub" id="tcKpiMissingSub">مع كشف مكانها الفعلي بتربو</div>
        </div>

        <div class="kpi-card" onclick="setTurboCompareFilter('extra_turbo')" style="cursor:pointer;">
          <div class="kpi-top">
            <span class="kpi-label">زيادة في تربو (غير موجود بالشيت)</span>
            <span class="kpi-icon" style="background:var(--amber-soft);color:var(--amber);">🟠</span>
          </div>
          <div class="kpi-val" id="tcKpiExtraInTurbo" style="color:var(--amber);">0</div>
          <div class="kpi-sub" id="tcKpiExtraSub">شحنات نشطة بتربو خارج الشيت</div>
        </div>

        <div class="kpi-card" onclick="setTurboCompareFilter('matched')" style="cursor:pointer;">
          <div class="kpi-top">
            <span class="kpi-label">متطابق في الطرفين</span>
            <span class="kpi-icon" style="background:var(--emerald-soft);color:var(--emerald);">✅</span>
          </div>
          <div class="kpi-val" id="tcKpiMatched" style="color:var(--emerald);">0</div>
          <div class="kpi-sub" id="tcKpiWarningsSub">تنبيهات مبالغ/محافظات: 0</div>
        </div>
      </section>

      <!-- FILTER PILLS & SEARCH -->
      <section class="wallet-filter-bar" style="justify-content:space-between;gap:10px;flex-wrap:wrap;">
        <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
          <button type="button" id="tcfDiffs" class="btn-tab active" onclick="setTurboCompareFilter('diffs')">
            🔥 كل الفروقات فقط (<span id="tcfCntDiffs">0</span>)
          </button>
          <button type="button" id="tcfMissingTurbo" class="btn-tab" onclick="setTurboCompareFilter('missing_turbo')">
            🔴 في الشيت ومش في التابات (<span id="tcfCntMissing">0</span>)
          </button>
          <button type="button" id="tcfExtraTurbo" class="btn-tab" onclick="setTurboCompareFilter('extra_turbo')">
            🟠 في تربو ومش في الشيت (<span id="tcfCntExtra">0</span>)
          </button>
          <button type="button" id="tcfWarnings" class="btn-tab" onclick="setTurboCompareFilter('warnings')">
            ⚠️ تنبيهات فرق مبلغ/محافظة (<span id="tcfCntWarn">0</span>)
          </button>
          <button type="button" id="tcfMatched" class="btn-tab" onclick="setTurboCompareFilter('matched')">
            ✅ المتطابق (<span id="tcfCntMatched">0</span>)
          </button>
          <button type="button" id="tcfAll" class="btn-tab" onclick="setTurboCompareFilter('all')">
            📋 الكل (<span id="tcfCntAll">0</span>)
          </button>
        </div>
        <div style="display:flex;align-items:center;gap:8px;min-width:260px;flex:1;max-width:360px;">
          <input type="text" id="tcSearchInput" class="cell-input" placeholder="🔍 بحث برقم الفاتورة، الكود، الاسم، الهاتف، المحافظة..." oninput="renderTurboCompareTable()" />
        </div>
      </section>

      <!-- COMPARISON RESULTS TABLE -->
      <section class="table-card">
        <div class="table-scroll">
          <table class="courier-table">
            <thead>
              <tr>
                <th style="width:3%;text-align:center;">#</th>
                <th style="width:12%;">حالة المقارنة</th>
                <th style="width:7%;text-align:center;">الفاتورة</th>
                <th style="width:8.5%;text-align:center;">كود تربو</th>
                <th style="width:13%;">العميل والتليفون</th>
                <th style="width:12%;">المحافظة والعنوان</th>
                <th style="width:8%;text-align:center;">مبلغ الشيت</th>
                <th style="width:8%;text-align:center;">مبلغ تربو</th>
                <th style="width:11%;">التابة / مكانها الفعلي بتربو</th>
                <th style="width:17.5%;">المندوب وسبب الاختلاف أو التأجيل</th>
              </tr>
            </thead>
            <tbody id="turboCompareTableBody">
              <tr>
                <td colspan="10" style="text-align:center;padding:38px 16px;color:var(--text-muted);font-weight:700;">
                  📂 ارفع شيت الأوردرات من الأعلى (أو اضغط "استخدام الشيت المفتوح") ليتم سحب أوردرات تربو الحية وإظهار المقارنة والفروقات فوراً.
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </div> <!-- /#turboCompareView -->

    <!-- ================= TURBO CURRENT RETURNS VIEW (تابة المرتجعات الحالية في شركة تربو) ================= -->
    <div id="turboReturnsView" class="wallet-card-container hidden">

      <!-- TOP HEADER & SYNC BAR -->
      <section class="wallet-filter-bar" style="flex-direction:column;align-items:stretch;gap:12px;">
        <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px;">
          <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
            <span style="font-size:1.55rem;">↩️</span>
            <div>
              <div style="font-weight:800;font-size:1.02rem;display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                <span>متابعة المرتجعات الحالية في شركة تربو</span>
                <span id="trLiveSyncBadge" class="mini-badge badge-info" style="margin:0;">☁️ اتصال مباشر بحساب تربو</span>
              </div>
              <div style="font-size:0.78rem;color:var(--text-secondary);margin-top:2px;">
                يعرض كل الشحنات الموجودة حالياً في (مرتجعات في الشركة / مخزن المرتجعات / معدومة / مفقودة / معاد إرسالها) مع سبب الارتجاع وبيانات الكابتن والسيلز
              </div>
            </div>
          </div>

          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
            <button type="button" class="btn btn-primary" id="btnPullTurboReturnsNow" onclick="fetchTurboCurrentReturns(false)" style="padding:9px 18px;font-size:0.86rem;">
              🔄 سحب وتحديث المرتجعات الحالية من تربو
            </button>
            <button type="button" class="btn btn-outline" onclick="fetchTurboDeliveredReturnsArchive()" id="btnLoadDeliveredReturns" style="padding:9px 14px;font-size:0.83rem;" title="جلب أرشيف المرتجعات التي وصلت إليكم بالفعل">
              📦 جلب مرتجعات وصلتني
            </button>
            <button type="button" class="btn btn-emerald" onclick="exportTurboReturnsExcel()" style="padding:9px 16px;font-size:0.84rem;">
              📥 تحميل شيت المرتجعات Excel
            </button>
          </div>
        </div>
      </section>

      <!-- RETURNS KPI SUMMARY -->
      <section class="kpi-grid" style="grid-template-columns: repeat(4, 1fr);">
        <div class="kpi-card" onclick="setTurboReturnsFilter('in_company')" style="cursor:pointer;">
          <div class="kpi-top">
            <span class="kpi-label">مرتجعات حالية في الشركة</span>
            <span class="kpi-icon" style="background:var(--rose-soft);color:var(--rose);">↩️</span>
          </div>
          <div class="kpi-val" id="trKpiInCompanyCount" style="color:var(--rose);">0</div>
          <div class="kpi-sub" id="trKpiInCompanySub">في مخازن وفروع تربو حالياً</div>
        </div>

        <div class="kpi-card" onclick="setTurboReturnsFilter('in_company')" style="cursor:pointer;">
          <div class="kpi-top">
            <span class="kpi-label">إجمالي قيمة المرتجعات الحالية</span>
            <span class="kpi-icon" style="background:var(--amber-soft);color:var(--amber);">💰</span>
          </div>
          <div class="kpi-val" id="trKpiTotalValue" style="color:var(--amber);">0 ج</div>
          <div class="kpi-sub" id="trKpiTotalValueSub">قيمة التحصيل الأصلية للشحنات</div>
        </div>

        <div class="kpi-card" onclick="setTurboReturnsFilter('alerts')" style="cursor:pointer;">
          <div class="kpi-top">
            <span class="kpi-label">مرتجعات معدومة / مفقودة</span>
            <span class="kpi-icon" style="background:var(--rose-soft);color:var(--rose);">⚠️</span>
          </div>
          <div class="kpi-val" id="trKpiAlertCount">0</div>
          <div class="kpi-sub" id="trKpiAlertSub">تحتاج مراجعة وتعويض مع الشركة</div>
        </div>

        <div class="kpi-card" onclick="setTurboReturnsFilter('reshipped')" style="cursor:pointer;">
          <div class="kpi-top">
            <span class="kpi-label">مرتجعات مُعاد إرسالها</span>
            <span class="kpi-icon" style="background:var(--sky-soft);color:var(--sky);">🔁</span>
          </div>
          <div class="kpi-val" id="trKpiReshippedCount" style="color:var(--sky);">0</div>
          <div class="kpi-sub" id="trKpiReshippedSub">تم إعادة شحنها للعملاء</div>
        </div>
      </section>

      <!-- FILTER BAR -->
      <section class="wallet-filter-bar" style="justify-content:space-between;gap:10px;flex-wrap:wrap;">
        <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
          <button type="button" id="trfActive" class="btn-tab active" onclick="setTurboReturnsFilter('in_company')">
            🔴 مرتجعات في الشركة حالياً (<span id="trfCntActive">0</span>)
          </button>
          <button type="button" id="trfAlert" class="btn-tab" onclick="setTurboReturnsFilter('alerts')">
            ⚠️ معدومة / مفقودة (<span id="trfCntAlert">0</span>)
          </button>
          <button type="button" id="trfReshipped" class="btn-tab" onclick="setTurboReturnsFilter('reshipped')">
            🔁 معاد إرسالها (<span id="trfCntReshipped">0</span>)
          </button>
          <button type="button" id="trfDeliveredReturns" class="btn-tab" onclick="setTurboReturnsFilter('delivered_returns')">
            📦 مرتجعات وصلتني (<span id="trfCntDelivered">0</span>)
          </button>
          <button type="button" id="trfAll" class="btn-tab" onclick="setTurboReturnsFilter('all')">
            📋 الكل (<span id="trfCntAll">0</span>)
          </button>
        </div>

        <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;flex:1;justify-content:flex-end;">
          <select id="trGovFilterSelect" class="cell-select" style="width:auto;min-width:140px;" onchange="renderTurboReturnsTable()">
            <option value="">كل المحافظات</option>
          </select>
          <input type="text" id="trSearchInput" class="cell-input" style="max-width:290px;" placeholder="🔍 بحث بالكود، الفاتورة، العميل، الهاتف، السبب، السيلز..." oninput="renderTurboReturnsTable()" />
        </div>
      </section>

      <!-- CURRENT RETURNS TABLE -->
      <section class="table-card">
        <div class="table-scroll">
          <table class="courier-table">
            <thead>
              <tr>
                <th style="width:3%;text-align:center;">#</th>
                <th style="width:9.5%;text-align:center;">كود تربو / الفاتورة</th>
                <th style="width:11%;">تاريخ الشحن والتحديث</th>
                <th style="width:14%;">العميل ورقم الهاتف</th>
                <th style="width:13%;">المحافظة والفرع الحالي</th>
                <th style="width:8.5%;text-align:center;">قيمة الأوردر</th>
                <th style="width:8.5%;text-align:center;">sales</th>
                <th style="width:11.5%;">المندوب ورقمه</th>
                <th style="width:15%;">حالة المرتجع وسبب الارتجاع</th>
                <th style="width:6%;text-align:center;">متابعة</th>
              </tr>
            </thead>
            <tbody id="turboReturnsTableBody">
              <tr>
                <td colspan="10" style="text-align:center;padding:36px 16px;color:var(--text-muted);font-weight:700;">
                  ⏳ اضغط على "سحب وتحديث المرتجعات الحالية من تربو" لجلب المرتجعات الجارية فوراً.
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </div> <!-- /#turboReturnsView -->

    <!-- COPYRIGHT & LICENSE FOOTER BAR -->
    <footer class="app-copyright-footer" style="margin-top:18px;padding:10px 16px;border-radius:16px;background:var(--glass-surface);border:1px solid var(--border-color);display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px;font-size:0.75rem;color:var(--text-muted);">
      <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
        <span>🛡️ <strong style="color:var(--text-main);">Sender Shipping Pro v6.0</strong></span>
        <span>•</span>
        <span>All Rights Reserved • <strong style="color:var(--primary);">Copyright © 2026 By Gerges Sabry</strong></span>
      </div>
      <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
        <span id="footerActiveSerialBadge" class="mini-badge badge-ok" style="margin:0;font-family:monospace;">🔑 مرخّص</span>
      </div>
    </footer>
  </main>

  <!-- TURBO MISSION DETAILS & READY SHEET PREVIEW MODAL -->
  <div id="turboMissionDetailModal" class="modal-backdrop hidden" onclick="if(event.target===this) closeTurboMissionDetailModal();">
    <div class="modal-box" style="max-width:1160px;">
      <div class="modal-header" style="gap:10px;flex-wrap:wrap;">
        <h3 id="tmdModalTitle" style="margin:0;font-size:1.05rem;display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
          💰 تفاصيل مهمة تربو
        </h3>
        <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
          <button type="button" class="btn btn-glass" id="tmdForceRefreshBtn" style="padding:5px 12px;font-size:0.77rem;" onclick="refreshCurrentModalMission()" title="إعادة سحب تفاصيل هذه المهمة مباشرة من سيرفر تربو">🔄 تحديث من تربو</button>
          <button type="button" class="btn btn-glass" style="padding:5px 12px;font-size:0.77rem;" onclick="window.print()" title="طباعة كشف المهمة أو حفظه PDF">🖨️ طباعة</button>
          <button type="button" class="btn btn-glass" style="padding:4px 10px;" onclick="closeTurboMissionDetailModal()">✕</button>
        </div>
      </div>
      <div class="modal-body" style="gap:12px;">
        <div class="presend-summary-grid" style="grid-template-columns:repeat(4,1fr);margin-bottom:0;">
          <div class="presend-stat">
            <div class="ps-lbl">📦 الشحنات في المهمة</div>
            <div class="ps-val" id="tmdStatCount" style="color:var(--primary);">0</div>
          </div>
          <div class="presend-stat">
            <div class="ps-lbl">💰 إجمالي التحصيل (COD)</div>
            <div class="ps-val" id="tmdStatCod" style="color:var(--sky);">0 ج.م</div>
          </div>
          <div class="presend-stat">
            <div class="ps-lbl">📉 إجمالي الشحن والعمولة (=D-F)</div>
            <div class="ps-val" id="tmdStatDiff" style="color:var(--amber);">0 ج.م</div>
          </div>
          <div class="presend-stat">
            <div class="ps-lbl">✅ صافي المبلغ المطلوب توريده لك (=SUM F)</div>
            <div class="ps-val" id="tmdStatNet" style="color:var(--emerald);">0 ج.م</div>
          </div>
        </div>

        <!-- CASH RECONCILIATION BANNER -->
        <div id="tmdReconBanner" class="recon-banner hidden"></div>

        <!-- SEARCH & FILTER INSIDE MISSION DETAILS -->
        <div id="tmdToolbarBar" style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;">
          <div class="filter-pills">
            <button type="button" class="filter-pill active" id="tmdTabAll" onclick="setTmdModalFilter('all')">الكل <span class="pill-count" id="tmdCntAll">0</span></button>
            <button type="button" class="filter-pill" id="tmdTabDelivered" onclick="setTmdModalFilter('delivered')">✅ مسلّمة <span class="pill-count" id="tmdCntDelivered">0</span></button>
            <button type="button" class="filter-pill" id="tmdTabReturned" onclick="setTmdModalFilter('returned')">↩️ مرتجعات <span class="pill-count" id="tmdCntReturned">0</span></button>
            <button type="button" class="filter-pill" id="tmdTabTrx" onclick="setTmdModalFilter('trx')">💳 المعاملات <span class="pill-count" id="tmdCntTrx">0</span></button>
          </div>
          <input type="text" id="tmdSearchInput" class="cell-input" style="max-width:300px;" placeholder="🔍 ابحث باسم العميل، الهاتف، الكود، الفاتورة..." oninput="renderTurboMissionDetailBody()" />
        </div>

        <div id="tmdTableContainer" style="max-height:48vh;overflow-y:auto;border:1px solid var(--border-color);border-radius:14px;"></div>
      </div>
      <div class="modal-footer" style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;">
        <div style="font-size:0.78rem;color:var(--text-secondary);">
          ✨ الشيت الجاهز بيتحمل متنسق بالـ 8 أعمدة + معادلة <code>=D2-F2</code> لكل صف + معادلة الإجمالي <code>=SUM(F)</code> بالأسفل.
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <button type="button" class="btn btn-outline" onclick="closeTurboMissionDetailModal()">إغلاق</button>
          <button type="button" class="btn btn-primary" id="tmdOpenInTabBtn" onclick="openCurrentModalMissionInSettlementTab()">📂 فتح وتعديل في تابة شيت التوريد</button>
          <button type="button" class="btn btn-emerald" id="tmdDownloadExcelBtn" onclick="downloadCurrentModalMissionExcel()">📥 تحميل شيت المهمة جاهز بالمعادلة (.xlsx)</button>
        </div>
      </div>
    </div>
  </div>

  <!-- PASTE RAW SETTLEMENT CSV / TSV MODAL -->
  <div id="settlementPasteModal" class="modal-backdrop hidden" onclick="if(event.target===this) closeSettlementPasteModal();">
    <div class="modal-box" style="max-width:720px;">
      <div class="modal-header">
        <h3 style="margin:0;font-size:1.02rem;">📋 لصق شيت التوريد / Request مباشرة (CSV أو نسخ من إكسيل)</h3>
        <button class="btn btn-glass" style="padding:4px 10px;" onclick="closeSettlementPasteModal()">✕</button>
      </div>
      <div class="modal-body">
        <div style="font-size:0.82rem;color:var(--text-secondary);margin-bottom:8px;">
          الصق البيانات شاملة سطر العناوين الأول (<code>الكود,الراسل الفرعى,الفرع,الكابتن,اسم المستلم...</code>):
        </div>
        <textarea id="settlementPasteTextarea" rows="10" class="cell-input" style="width:100%;font-family:monospace;font-size:0.78rem;direction:ltr;text-align:left;line-height:1.5;" placeholder="الكود,الراسل الفرعى,الفرع,الكابتن,اسم المستلم,رقم هاتف المستلم..."></textarea>
      </div>
      <div class="modal-footer" style="display:flex;justify-content:flex-end;gap:8px;">
        <button class="btn btn-outline" onclick="closeSettlementPasteModal()">إلغاء</button>
        <button class="btn btn-emerald" onclick="processPastedSettlementText()">⚡ تعديل وتجهيز شيت التوريد</button>
      </div>
    </div>
  </div>

  <!-- PASTE RAW COURIER CSV / TSV MODAL -->
  <div id="courierPasteModal" class="modal-backdrop hidden" onclick="if(event.target===this) closeCourierPasteModal();">
    <div class="modal-box" style="max-width:720px;">
      <div class="modal-header">
        <h3 style="margin:0;font-size:1.02rem;">📋 لصق شيت شركة الشحن مباشرة (CSV أو نسخ من إكسيل)</h3>
        <button class="btn btn-glass" style="padding:4px 10px;" onclick="closeCourierPasteModal()">✕</button>
      </div>
      <div class="modal-body">
        <div style="font-size:0.82rem;color:var(--text-secondary);margin-bottom:8px;">
          الصق البيانات كما هي شاملة سطر العناوين الأول (<code>تاريخ الإرسال,تاريخ التسليم المتوقع,الكود,اسم المستلم...</code>):
        </div>
        <textarea id="courierPasteTextarea" rows="10" class="cell-input" style="width:100%;font-family:monospace;font-size:0.78rem;direction:ltr;text-align:left;line-height:1.5;" placeholder="تاريخ الإرسال,تاريخ التسليم المتوقع,الكود,اسم المستلم..."></textarea>
      </div>
      <div class="modal-footer" style="display:flex;justify-content:flex-end;gap:8px;">
        <button class="btn btn-outline" onclick="closeCourierPasteModal()">إلغاء</button>
        <button class="btn btn-emerald" onclick="processPastedCourierText()">⚡ تحويل واستخراج شيت المناديب</button>
      </div>
    </div>
  </div>

  <!-- RECEIPT FULLSCREEN LIGHTBOX MODAL -->
  <div id="receiptLightboxModal" class="modal-backdrop hidden" onclick="if(event.target===this) closeReceiptLightbox();">
    <div class="modal-box" style="max-width:650px;text-align:center;">
      <div class="modal-header">
        <h3 id="receiptLightboxTitle" style="margin:0;font-size:1rem;">🖼️ معاينة إيصال تحويل المحفظة</h3>
        <button class="btn btn-glass" style="padding:4px 10px;" onclick="closeReceiptLightbox()">✕</button>
      </div>
      <div class="modal-body" style="padding:16px;">
        <img id="receiptLightboxImg" src="" alt="إيصال التحويل" style="max-width:100%;max-height:75vh;border-radius:10px;box-shadow:0 8px 30px rgba(0,0,0,0.5);border:1px solid var(--border-strong);" />
        <div id="receiptLightboxInfo" style="margin-top:12px;font-size:0.85rem;color:var(--text-secondary);font-weight:600;"></div>
      </div>
      <div class="modal-footer" style="display:flex;justify-content:flex-end;">
        <button class="btn btn-glass" onclick="closeReceiptLightbox()">إغلاق</button>
      </div>
    </div>
  </div>

  <!-- MANUAL / EDIT WALLET & ORDER ENTRY MODAL -->
  <div id="manualWalletModal" class="modal-backdrop hidden">
    <div class="modal-box" style="max-width:640px;">
      <div class="modal-header">
        <h3 id="manModalTitle" style="margin:0;font-size:1.05rem;">➕ تسجيل أوردر / إيداع يدوي في السجل الدائم</h3>
        <button class="btn btn-glass" style="padding:4px 10px;" onclick="closeManualWalletModal()">✕</button>
      </div>
      <div class="modal-body">
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
          <div class="field-box">
            <label>اسم العميل *</label>
            <input type="text" id="manCustName" placeholder="محمد أحمد..." />
          </div>
          <div class="field-box">
            <label>رقم هاتف العميل *</label>
            <input type="text" id="manCustPhone" placeholder="01xxxxxxxxx" />
          </div>
          <div class="field-box">
            <label>المبلغ المدفوع كعربون (ج.م)</label>
            <input type="number" id="manDepositAmount" value="200" oninput="onManAmountsInput()" />
          </div>
          <div class="field-box">
            <label>المتبقي للتحصيل عند الاستلام COD (ج.م)</label>
            <input type="number" id="manRemainingCod" placeholder="مثال: 6500" oninput="onManAmountsInput()" />
          </div>
          <div class="field-box">
            <label>إجمالي قيمة الأوردر (شامل العربون)</label>
            <input type="number" id="manOrderTotal" placeholder="يحسب تلقائياً" />
          </div>
          <div class="field-box">
            <label>تاريخ الأوردر</label>
            <input type="date" id="manDateStr" />
          </div>
          <div class="field-box">
            <label>المحافظة</label>
            <input type="text" id="manGov" placeholder="القاهرة..." />
          </div>
          <div class="field-box">
            <label>المنطقة / المدينة</label>
            <input type="text" id="manCity" placeholder="المعادي..." />
          </div>
          <div class="field-box" style="grid-column: span 2;">
            <label>العنوان التفصيلي</label>
            <input type="text" id="manAddress" placeholder="شارع..." />
          </div>
          <div class="field-box">
            <label>رقم الفاتورة</label>
            <input type="text" id="manInv" placeholder="مثال: 575" />
          </div>
          <div class="field-box">
            <label>كود عملية التحويل / المحفظة</label>
            <input type="text" id="manTrxId" placeholder="كود العملية أو رقم المحفظة" />
          </div>
          <div class="field-box">
            <label>رقم المحفظة المحول منها</label>
            <input type="text" id="manSenderPhone" placeholder="01xxxxxxxxx" />
          </div>
          <div class="field-box">
            <label>حالة الشحن / كود الشحنة</label>
            <input type="text" id="manApiCode" placeholder="كود Turbo (إن وجد)" />
          </div>
          <div class="field-box" style="grid-column: span 2;">
            <label>تفاصيل الشحنة / الجهاز</label>
            <input type="text" id="manContent" placeholder="Iphone 17 Pro Max..." />
          </div>
          <div class="field-box" style="grid-column: span 2;">
            <label>ملاحظات</label>
            <input type="text" id="manNotes" placeholder="ملاحظات إضافية..." />
          </div>
          <div class="field-box" style="grid-column: span 2;">
            <label>صورة إيصال التحويل (اختياري — اضغط للاختيار أو الصق بـ Ctrl+V)</label>
            <div style="display:flex;align-items:center;gap:10px;">
              <input type="file" id="manReceiptFileInput" accept="image/*" class="hidden" onchange="handleManReceiptFile(event)" />
              <button type="button" class="btn btn-outline" onclick="document.getElementById('manReceiptFileInput').click()">📎 اختيار صورة إيصال</button>
              <span id="manReceiptStatus" style="font-size:0.78rem;color:var(--text-muted);">لا يوجد إيصال مرفق</span>
              <button type="button" id="manClearReceiptBtn" class="btn btn-outline hidden" style="padding:4px 8px;font-size:0.74rem;color:var(--rose);" onclick="clearManReceipt()">✕ مسح الإيصال</button>
            </div>
          </div>
        </div>
      </div>
      <div class="modal-footer" style="display:flex;justify-content:flex-end;gap:8px;">
        <button class="btn btn-outline" onclick="closeManualWalletModal()">إلغاء</button>
        <button class="btn btn-emerald" onclick="saveManualWalletEntry()">💾 حفظ في السجل الدائم</button>
      </div>
    </div>
  </div>

  <!-- SETTINGS MODAL -->
  <div id="settingsModal" class="modal-backdrop hidden">
    <div class="modal-box" style="max-width:980px;">
      <div class="modal-header">
        <h3 style="margin:0;font-size:1.05rem;">⚙️ إعدادات الربط وذاكرة الأسعار الذكية (17 ≠ 18) والمناطق</h3>
        <button class="btn btn-glass" style="padding:4px 10px;" onclick="closeSettingsModal()">✕</button>
      </div>
      <div class="modal-body">
        <div style="display:grid;grid-template-columns:2fr 1fr 1fr 1.2fr 1.2fr;gap:10px;">
          <div class="field-box">
            <label>مفتاح الربط (Turbo API Key)</label>
            <input type="text" id="cfgApiKey" />
          </div>
          <div class="field-box">
            <label>كود العميل (main_client_code)</label>
            <input type="number" id="cfgClientCode" />
          </div>
          <div class="field-box">
            <label>أقل طول للعنوان</label>
            <input type="number" id="cfgMinAddr" value="15" />
          </div>
          <div class="field-box">
            <label>بريد حساب تربو (لسحب المهمات والمناديب)</label>
            <input type="text" id="cfgTurboEmail" style="direction:ltr;text-align:left;" />
          </div>
          <div class="field-box">
            <label>باسورد حساب تربو</label>
            <input type="password" id="cfgTurboPassword" style="direction:ltr;text-align:left;" />
          </div>
        </div>

        <div style="background:var(--bg-subtle);border:1px solid rgba(124,58,237,0.3);border-radius:10px;padding:12px 14px;">
          <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:8px;">
            <div>
              <h4 style="margin:0;font-size:0.93rem;display:flex;align-items:center;gap:6px;">
                🧠 الذاكرة الذكية المتعلمة من تعديلاتك للأسعار
                <span id="learnedRulesCountBadge" class="mini-badge learned-badge" style="margin:0;">0 قاعدة متعلمة</span>
              </h4>
              <div style="font-size:0.75rem;color:var(--text-muted);margin-top:2px;">
                أي تعديل تعمله في سعر أوردر بالجدول يحفظه البرنامج هنا تلقائياً لموديل الجهاز نفسه فقط (سعر 17 مستقل تماماً عن 18 وعن Atfly).
              </div>
            </div>
            <div style="display:flex;gap:6px;flex-wrap:wrap;">
              <button type="button" class="btn btn-outline" style="padding:4px 10px;font-size:0.75rem;" onclick="addManualLearnedRuleRow()">+ تعليم سعر موديل يدوياً</button>
              <button type="button" class="btn btn-outline" style="padding:4px 10px;font-size:0.75rem;color:var(--rose-text);border-color:var(--rose);" onclick="clearAllLearnedRules()">🗑 مسح الذاكرة المتعلمة</button>
            </div>
          </div>
          <div id="learnedPriceRulesContainer"></div>
        </div>

        <div>
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
            <h4 style="margin:0;font-size:0.92rem;">💰 قواعد تصحيح الأسعار الأساسية (مفصولة حسب الموديل 17 / 18 ونوع العرض)</h4>
            <button class="btn btn-outline" style="padding:4px 10px;font-size:0.76rem;" onclick="addPriceRuleRow()">+ إضافة قاعدة سعر</button>
          </div>
          <div id="priceRulesContainer"></div>
        </div>

        <div>
          <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:8px;">
            <h4 style="margin:0;font-size:0.92rem;">📌 قواعد المناطق المخصصة والأماكن المتعلمة</h4>
            <div style="display:flex;gap:6px;flex-wrap:wrap;">
              <button type="button" class="btn btn-primary" style="padding:4px 12px;font-size:0.76rem;" onclick="closeSettingsModal(); openPlacesBrainModal();">🗺️ فتح ذاكرة الأماكن والشوارع</button>
              <button type="button" class="btn btn-outline" style="padding:4px 10px;font-size:0.76rem;" onclick="addCustomRegionRule()">+ تثبيت منطقة جديدة</button>
            </div>
          </div>
          <div id="customRegionRulesContainer"></div>
        </div>
      </div>
      <div class="modal-footer" style="justify-content:space-between;flex-wrap:wrap;gap:8px;">
        <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
          <input type="file" id="fullBackupRestoreInput" accept=".json" class="hidden" onchange="restoreFullBackupJson(event)" />
          <button type="button" class="btn btn-outline" style="font-size:0.78rem;" onclick="downloadFullBackupJson()" title="حفظ نسخة احتياطية كاملة للإعدادات والسجل والأسعار والأماكن المتعلمة">
            💾 نسخة احتياطية كاملة (.json)
          </button>
          <button type="button" class="btn btn-outline" style="font-size:0.78rem;" onclick="document.getElementById('fullBackupRestoreInput').click()">
            📂 استعادة نسخة احتياطية
          </button>
        </div>
        <div style="display:flex;gap:8px;">
          <button class="btn btn-outline" onclick="closeSettingsModal()">إلغاء</button>
          <button class="btn btn-emerald" onclick="saveSettingsFromModal()">💾 حفظ وتطبيق الإعدادات</button>
        </div>
      </div>
    </div>
  </div>

  <!-- LIQUID GLASS STUDIO MODAL (Unified 4-Library Optical Engine) -->
  <div id="liquidGlassModal" class="modal-backdrop hidden" onclick="if(event.target===this) closeLiquidGlassModal();">
    <div class="modal-box" style="max-width:860px;">
      <div class="modal-header" style="gap:10px;flex-wrap:wrap;">
        <div style="display:flex;flex-direction:column;gap:5px;">
          <h3 style="margin:0;font-size:1.05rem;display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
            ✨ استوديو تخصيص Liquid Glass الموحّد
          </h3>
          <div class="lg-lib-badges">
            <span class="pro-badge" style="font-size:0.62rem;">open-glass-ui</span>
            <span class="pro-badge" style="font-size:0.62rem;">rdev/liquid-glass-react</span>
            <span class="pro-badge" style="font-size:0.62rem;">shayann07/liquidglass</span>
            <span class="pro-badge" style="font-size:0.62rem;">iyinchao/liquid-glass-studio</span>
          </div>
        </div>
        <button type="button" class="btn btn-glass" style="padding:5px 12px;" onclick="closeLiquidGlassModal()">✕</button>
      </div>
      <div class="modal-body" style="gap:14px;">
        <div class="lg-preview-stage" id="lgPreviewStage">
          <canvas id="lgWebglCanvas" class="lg-preview-canvas"></canvas>
          <liquid-glass class="lg-preview-pill" material="clear" interactive="true">✨ Sender Shipping Pro v6.0 — By Gerges Sabry</liquid-glass>
          <liquid-glass class="lg-preview-pill" material="regular" style="font-size:0.80rem;padding:10px 18px;">WebGL2 + SDF Dispersion + Elastic Glass</liquid-glass>
        </div>

        <div class="lg-preset-bar" id="lgPresetBar">
          <span style="font-size:0.78rem;font-weight:800;color:var(--text-secondary);">🎨 قوالب جاهزة:</span>
          <button type="button" class="lg-preset-chip active" data-lg-preset="ios26" onclick="applyLiquidGlassPreset('ios26')">🍏 Apple iOS 26</button>
          <button type="button" class="lg-preset-chip" data-lg-preset="clear" onclick="applyLiquidGlassPreset('clear')">💧 Clear Lens</button>
          <button type="button" class="lg-preset-chip" data-lg-preset="regular" onclick="applyLiquidGlassPreset('regular')">🪟 Regular UI</button>
          <button type="button" class="lg-preset-chip" data-lg-preset="frosted" onclick="applyLiquidGlassPreset('frosted')">❄️ Frosted Pro</button>
          <button type="button" class="lg-preset-chip" data-lg-preset="prism" onclick="applyLiquidGlassPreset('prism')">💎 Crystal Prism</button>
          <button type="button" class="lg-preset-chip" data-lg-preset="obsidian" onclick="applyLiquidGlassPreset('obsidian')">🌑 Dark Obsidian</button>
        </div>

        <div class="lg-studio-grid">
          <div class="lg-ctrl-card">
            <div class="lg-ctrl-head">
              <span>Glass Material (open-glass-ui)</span>
              <span class="lg-ctrl-val" id="lgValMaterial">regular</span>
            </div>
            <select id="lgSelMaterial" class="lg-ctrl-select" onchange="onLiquidGlassSliderInput()">
              <option value="clear">Clear (زجاج صافي فائق اللمعان — IOR 1.50)</option>
              <option value="regular" selected>Regular (متوازن افتراضي — IOR 1.46)</option>
              <option value="frosted">Frosted (مصنفر عالي الوضوح — IOR 1.40)</option>
            </select>
            <div class="lg-ctrl-desc">يتحكم في درجة التعتيم والوضوح عبر طبقات open-glass-ui</div>
          </div>

          <div class="lg-ctrl-card">
            <div class="lg-ctrl-head">
              <span>Refraction Mode (liquid-glass-react)</span>
              <span class="lg-ctrl-val" id="lgValMode">shader</span>
            </div>
            <select id="lgSelMode" class="lg-ctrl-select" onchange="onLiquidGlassSliderInput()">
              <option value="shader" selected>Shader SDF (انكسار فيزيائي دقيق)</option>
              <option value="standard">Standard (انكسار ناعم متدرج)</option>
              <option value="polar">Polar (تموّج قطبي شعاعي)</option>
              <option value="prominent">Prominent (حواف بارزة فقاعية)</option>
            </select>
            <div class="lg-ctrl-desc">نمط خريطة الإزاحة البصرية للعدسة</div>
          </div>

          <div class="lg-ctrl-card">
            <div class="lg-ctrl-head">
              <span>Bevel Height Profile (liquid-glass-studio)</span>
              <span class="lg-ctrl-val" id="lgValProfile">squircle</span>
            </div>
            <select id="lgSelProfile" class="lg-ctrl-select" onchange="onLiquidGlassSliderInput()">
              <option value="squircle" selected>Convex Squircle (منحنى Apple فائق النعومة)</option>
              <option value="circle">Convex Circle (عدسة دائرية محدبة)</option>
              <option value="concave">Concave (انحناء مقعر للداخل)</option>
              <option value="lip">Lip S-Curve (شفة زجاجية مزدوجة)</option>
            </select>
            <div class="lg-ctrl-desc">معادلة ميلان حافة الزجاج حسب shayann07 و iyinchao</div>
          </div>

          <div class="lg-ctrl-card">
            <div class="lg-ctrl-head">
              <span>Refractive Index / IOR (معامل الانكسار)</span>
              <span class="lg-ctrl-val" id="lgValIor">1.50</span>
            </div>
            <input type="range" id="lgRngIor" min="1.15" max="2.00" step="0.01" oninput="onLiquidGlassSliderInput()" />
            <div class="lg-ctrl-desc">معامل سنيل (Snell) لانحناء الضوء وانعكاس الحافة</div>
          </div>

          <div class="lg-ctrl-card">
            <div class="lg-ctrl-head">
              <span>Bezel Thickness (سماكة الحافة)</span>
              <span class="lg-ctrl-val" id="lgValThick">22</span>
            </div>
            <input type="range" id="lgRngThick" min="6" max="45" step="1" oninput="onLiquidGlassSliderInput()" />
            <div class="lg-ctrl-desc">عمق منطقة الانكسار المحيطة بالكروت</div>
          </div>

          <div class="lg-ctrl-card">
            <div class="lg-ctrl-head">
              <span>Displacement Scale (شدة الانكسار)</span>
              <span class="lg-ctrl-val" id="lgValDisp">52</span>
            </div>
            <input type="range" id="lgRngDisp" min="0" max="150" step="1" oninput="onLiquidGlassSliderInput()" />
            <div class="lg-ctrl-desc">يتحكم في قوة انحناء الضوء على الحواف</div>
          </div>

          <div class="lg-ctrl-card">
            <div class="lg-ctrl-head">
              <span>Blur Amount (درجة الضبابية)</span>
              <span class="lg-ctrl-val" id="lgValBlur">0.45</span>
            </div>
            <input type="range" id="lgRngBlur" min="0" max="1" step="0.02" oninput="onLiquidGlassSliderInput()" />
            <div class="lg-ctrl-desc">يتحكم في نعومة الزجاج المصنفر بالخلفية</div>
          </div>

          <div class="lg-ctrl-card">
            <div class="lg-ctrl-head">
              <span>Saturation (تشبع الألوان)</span>
              <span class="lg-ctrl-val" id="lgValSat">165%</span>
            </div>
            <input type="range" id="lgRngSat" min="100" max="280" step="5" oninput="onLiquidGlassSliderInput()" />
            <div class="lg-ctrl-desc">يتحكم في حيوية الألوان خلف الزجاج</div>
          </div>

          <div class="lg-ctrl-card">
            <div class="lg-ctrl-head">
              <span>Chromatic Dispersion (الانحراف اللوني)</span>
              <span class="lg-ctrl-val" id="lgValAberr">2</span>
            </div>
            <input type="range" id="lgRngAberr" min="0" max="10" step="0.5" oninput="onLiquidGlassSliderInput()" />
            <div class="lg-ctrl-desc">فصل طيف RGB على الحواف مثل عدسة Apple</div>
          </div>

          <div class="lg-ctrl-card">
            <div class="lg-ctrl-head">
              <span>Schlick Fresnel Rim (بريق الحواف)</span>
              <span class="lg-ctrl-val" id="lgValFresnel">0.65</span>
            </div>
            <input type="range" id="lgRngFresnel" min="0" max="1.5" step="0.05" oninput="onLiquidGlassSliderInput()" />
            <div class="lg-ctrl-desc">شدة لمعان الحافة المضاءة بمعادلة فرينل</div>
          </div>

          <div class="lg-ctrl-card">
            <div class="lg-ctrl-head">
              <span>Glare Angle (زاوية الإضاءة)</span>
              <span class="lg-ctrl-val" id="lgValGlareAngle">320°</span>
            </div>
            <input type="range" id="lgRngGlareAngle" min="0" max="360" step="5" oninput="onLiquidGlassSliderInput()" />
            <div class="lg-ctrl-desc">اتجاه سقوط الضوء والانحراف اللماعي على الزجاج</div>
          </div>

          <div class="lg-ctrl-card">
            <div class="lg-ctrl-head">
              <span>Glare Intensity (قوة اللمعة)</span>
              <span class="lg-ctrl-val" id="lgValGlareInt">0.28</span>
            </div>
            <input type="range" id="lgRngGlareInt" min="0" max="1" step="0.02" oninput="onLiquidGlassSliderInput()" />
            <div class="lg-ctrl-desc">كثافة الانعكاس السطحي فوق الكروت</div>
          </div>

          <div class="lg-ctrl-card">
            <div class="lg-ctrl-head">
              <span>Elasticity (المرونة المغناطيسية)</span>
              <span class="lg-ctrl-val" id="lgValElast">0.15</span>
            </div>
            <input type="range" id="lgRngElast" min="0" max="0.5" step="0.05" oninput="onLiquidGlassSliderInput()" />
            <div class="lg-ctrl-desc">استجابة البطاقات والأزرار لحركة الماوس</div>
          </div>

          <div class="lg-ctrl-card">
            <div class="lg-ctrl-head">
              <span>Corner Radius (استدارة الحواف)</span>
              <span class="lg-ctrl-val" id="lgValRadius">24px</span>
            </div>
            <input type="range" id="lgRngRadius" min="10" max="34" step="1" oninput="onLiquidGlassSliderInput()" />
            <div class="lg-ctrl-desc">تدوير حواف الكروت والأشرطة</div>
          </div>
        </div>

        <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;">
          <div class="lg-ctrl-card">
            <div class="lg-ctrl-head">
              <span>خلفية الإضاءة المحيطة (Wallpaper)</span>
              <span class="lg-ctrl-val" id="lgValWallpaper">oceanic</span>
            </div>
            <select id="lgSelWallpaper" class="lg-ctrl-select" onchange="onLiquidGlassSliderInput()">
              <option value="oceanic">Oceanic Blue (أزرق أبل الكلاسيكي)</option>
              <option value="emerald">Aurora Emerald (زمردي هادئ)</option>
              <option value="indigo">Royal Indigo (بنفسجي ليلي)</option>
              <option value="graphite">Graphite Minimal (جرافيت مريح للعين)</option>
            </select>
            <div class="lg-ctrl-desc">يتكامل مع شفافية الكروت لرفع وضوح النصوص والأرقام</div>
          </div>
          <div class="lg-ctrl-card" style="display:flex;flex-direction:column;justify-content:space-between;gap:8px;">
            <label style="display:flex;align-items:center;gap:8px;font-size:0.82rem;font-weight:700;cursor:pointer;">
              <input type="checkbox" id="lgChkCompactTables" onchange="onLiquidGlassSliderInput()" />
              الوضع المضغوط للجداول (عرض صفوف أكثر في الشاشة)
            </label>
            <label style="display:flex;align-items:center;gap:8px;font-size:0.82rem;font-weight:700;cursor:pointer;">
              <input type="checkbox" id="lgChkShaderLens" checked onchange="onLiquidGlassSliderInput()" />
              تفعيل عدسة الـ SDF Shader على الكبسولات العائمة
            </label>
            <label style="display:flex;align-items:center;gap:8px;font-size:0.82rem;font-weight:700;cursor:pointer;">
              <input type="checkbox" id="lgChkOverLight" onchange="onLiquidGlassSliderInput()" />
              Over Light (تعتيم خفيف لوضوح أعلى بالوضع النهاري)
            </label>
          </div>
        </div>
      </div>
      <div class="modal-footer" style="justify-content:space-between;">
        <button type="button" class="btn btn-outline" onclick="resetLiquidGlassSettings()">🔄 استعادة الافتراضي</button>
        <button type="button" class="btn btn-emerald" onclick="closeLiquidGlassModal()">✅ تم الحفظ</button>
      </div>
    </div>
  </div>

  <!-- OPERATIONS & FINANCIAL INSIGHTS MODAL -->
  <div id="insightsModal" class="modal-backdrop hidden" onclick="if(event.target===this) closeInsightsModal();">
    <div class="modal-box" style="max-width:960px;">
      <div class="modal-header">
        <h3 style="margin:0;font-size:1.05rem;">📊 ملخص الأداء المالي واليومي (تقارير فورية)</h3>
        <button type="button" class="btn btn-glass" style="padding:4px 10px;" onclick="closeInsightsModal()">✕</button>
      </div>
      <div class="modal-body" id="insightsModalBody" style="gap:14px;"></div>
      <div class="modal-footer" style="justify-content:space-between;">
        <span style="font-size:0.77rem;color:var(--text-muted);">يتم التجميع تلقائياً من السجل الدائم، مهمات تربو، وشحنات المناديب الحالية.</span>
        <button type="button" class="btn btn-primary" onclick="closeInsightsModal()">✔ إغلاق</button>
      </div>
    </div>
  </div>

  <!-- CUSTOMER HISTORY QUICK-PEEK MODAL -->
  <div id="customerHistoryModal" class="modal-backdrop hidden" onclick="if(event.target===this) closeCustomerHistoryModal();">
    <div class="modal-box" style="max-width:780px;">
      <div class="modal-header">
        <h3 id="chModalTitle" style="margin:0;font-size:1.02rem;">🔍 سجل طلبات العميل السابق</h3>
        <button type="button" class="btn btn-glass" style="padding:4px 10px;" onclick="closeCustomerHistoryModal()">✕</button>
      </div>
      <div class="modal-body" id="chModalBody" style="gap:10px;max-height:62vh;overflow-y:auto;"></div>
      <div class="modal-footer">
        <button type="button" class="btn btn-outline" onclick="closeCustomerHistoryModal()">إغلاق</button>
      </div>
    </div>
  </div>

  <!-- COMMAND PALETTE & GLOBAL QUICK SEARCH MODAL (Ctrl+K) -->
  <div id="commandPaletteModal" class="modal-backdrop hidden" onclick="if(event.target===this) closeCommandPalette();">
    <div class="modal-box" style="max-width:640px;">
      <div class="modal-header" style="padding:12px 16px;">
        <div style="display:flex;align-items:center;gap:8px;width:100%;">
          <span style="font-size:1.1rem;">⌘</span>
          <input type="text" id="cmdPaletteInput" class="cell-input" style="font-size:0.92rem;padding:8px 12px;" placeholder="اكتب اسم عميل، رقم هاتف، فاتورة، أو اختر أمر سريع..." oninput="renderCommandPaletteResults()" />
          <button type="button" class="btn btn-glass" style="padding:5px 10px;" onclick="closeCommandPalette()">Esc</button>
        </div>
      </div>
      <div class="modal-body" id="cmdPaletteResults" style="max-height:58vh;gap:8px;padding:14px 16px;"></div>
    </div>
  </div>

  <!-- ADD COURIER ROW MODAL -->
  <div id="addCourierRowModal" class="modal-backdrop hidden" onclick="if(event.target===this) closeAddCourierRowModal();">
    <div class="modal-box" style="max-width:520px;">
      <div class="modal-header">
        <h3 style="margin:0;font-size:1.02rem;">➕ إضافة شحنة لشيت المناديب يدوياً</h3>
        <button type="button" class="btn btn-glass" style="padding:4px 10px;" onclick="closeAddCourierRowModal()">✕</button>
      </div>
      <div class="modal-body" style="gap:10px;">
        <div class="field-box">
          <label>تاريخ الإرسال</label>
          <input type="text" id="addCourDate" style="direction:ltr;text-align:left;" />
        </div>
        <div class="field-box">
          <label>اسم المستلم *</label>
          <input type="text" id="addCourName" placeholder="محمد أحمد..." />
        </div>
        <div class="field-box">
          <label>رقم الهاتف *</label>
          <input type="text" id="addCourPhone" placeholder="01xxxxxxxxx" style="direction:ltr;text-align:left;" />
        </div>
        <div class="field-box">
          <label>المبلغ المطلوب *</label>
          <input type="number" id="addCourCod" placeholder="7500" />
        </div>
        <div class="field-box">
          <label>رقم الكابتن (مثال: +201125476859 - -)</label>
          <input type="text" id="addCourCapPhone" placeholder="+201xxxxxxxxx - -" style="direction:ltr;text-align:left;" />
        </div>
        <div class="field-box">
          <label>اسم الكابتن (اختياري)</label>
          <input type="text" id="addCourCapName" placeholder="اسم المندوب..." />
        </div>
        <div class="field-box">
          <label>السيلز المسؤول (sales)</label>
          <input type="text" id="addCourSales" list="salesRepDatalist" placeholder="مثال: بيشوي غاندي / Noor / فادي..." />
        </div>
      </div>
      <div class="modal-footer">
        <button type="button" class="btn btn-outline" onclick="closeAddCourierRowModal()">إلغاء</button>
        <button type="button" class="btn btn-emerald" onclick="saveNewCourierRowFromModal()">💾 إضافة للشيت</button>
      </div>
    </div>
  </div>

  <!-- FLOATING SCROLL TO TOP GLASS PILL -->
  <button type="button" id="scrollTopGlassBtn" class="scroll-top-pill hidden" onclick="window.scrollTo({top:0,behavior:'smooth'})" title="العودة للأعلى">
    ⬆️ للأعلى
  </button>

  
  <!-- DEPOSIT & RECEIPT VERIFICATION MODAL -->
  <div id="depositModal" class="modal-backdrop hidden">
    <div class="modal-box" style="max-width:880px;">
      <div class="modal-header">
        <h3 id="depModalTitle" style="margin:0;font-size:1.05rem;display:flex;align-items:center;gap:8px;">
          💳 إثبات وتأكيد عربون فودافون كاش
        </h3>
        <button class="btn btn-glass" style="padding:4px 10px;" onclick="closeDepositModal()">✕</button>
      </div>

      <div class="modal-body" style="gap:16px;">
        <div style="display:grid;grid-template-columns:1.15fr 1fr;gap:18px;">
          
          <!-- LEFT: Screenshot Upload, Paste & Analysis -->
          <div style="display:flex;flex-direction:column;gap:10px;">
            <div style="font-size:0.82rem;font-weight:700;color:var(--text-secondary);display:flex;justify-content:space-between;align-items:center;">
              <span>📸 لقطة شاشة التحويل (اسكرين فودافون كاش)</span>
              <span style="font-size:0.72rem;color:var(--primary);font-weight:700;">(يدعم Ctrl+V للصق المباشر)</span>
            </div>

            <div id="depDropzone" class="deposit-dropzone"
                 onclick="document.getElementById('depFileInput').click()"
                 ondragover="event.preventDefault(); this.classList.add('dragover');"
                 ondragleave="this.classList.remove('dragover');"
                 ondrop="event.preventDefault(); this.classList.remove('dragover'); handleDepositImageDrop(event);">
              <input type="file" id="depFileInput" accept="image/*" class="hidden" onchange="handleDepositImageFile(event)" />
              <div id="depDropPrompt">
                <div style="font-size:2.2rem;margin-bottom:6px;">📲</div>
                <div style="font-weight:800;font-size:0.92rem;margin-bottom:4px;">اضغط لاختيار صورة الإيصال أو اسحبها هنا</div>
                <div style="font-size:0.76rem;color:var(--text-muted);">أو انسخ الصورة من محادثة الواتساب واضغط <kbd style="background:var(--border-strong);padding:2px 6px;border-radius:4px;font-weight:bold;">Ctrl+V</kbd></div>
              </div>
              <div id="depImgPreviewWrap" class="hidden" style="position:relative;">
                <img id="depImgPreview" style="max-height:260px;max-width:100%;border-radius:8px;box-shadow:var(--shadow-sm);object-fit:contain;" />
                <button type="button" class="btn btn-outline" style="position:absolute;top:6px;left:6px;padding:3px 8px;font-size:0.72rem;background:rgba(0,0,0,0.7);color:#fff;border:none;" onclick="event.stopPropagation(); clearDepositImage();">✕ إزالة الصورة</button>
              </div>
            </div>

            <!-- FAKE CHECK / ANALYSIS CARD -->
            <div id="depAnalysisCard" class="fake-check-card hidden">
              <div style="display:flex;align-items:center;justify-content:space-between;">
                <strong id="depAnalysisTitle" style="font-size:0.86rem;">🔍 فحص الإيصال وكشف التزييف</strong>
                <span id="depConfidenceBadge" class="mini-badge">95%</span>
              </div>
              <div id="depAnalysisReasons" style="font-size:0.77rem;line-height:1.55;"></div>
            </div>
          </div>

          <!-- RIGHT: Order Details & Confirmation -->
          <div style="display:flex;flex-direction:column;gap:12px;">
            <div style="background:var(--bg-subtle);padding:10px 12px;border-radius:8px;border:1px solid var(--border-color);font-size:0.8rem;">
              <div>العميل: <strong id="depCustomerName">-</strong></div>
              <div style="margin-top:2px;">رقم المستلم: <span id="depCustomerPhone" style="font-family:monospace;direction:ltr;">-</span></div>
              <div style="margin-top:2px;">إجمالي الأوردر: <strong id="depOrderCost">-</strong> ج.م</div>
            </div>

            <div class="field-box">
              <label>قيمة العربون المحول (ج.م) *</label>
              <input type="number" id="depAmountInput" value="200" oninput="updateDepositAnalysisLive()" />
            </div>

            <div class="field-box">
              <label>رقم المحفظة المحول منها (اختياري)</label>
              <input type="text" id="depSenderPhoneInput" placeholder="مثال: 01012345678" oninput="updateDepositAnalysisLive()" />
            </div>

            <div class="field-box">
              <label>كود العملية / الرقم المرجعي (اختياري)</label>
              <input type="text" id="depTrxCodeInput" placeholder="يستخرج تلقائياً أو اكتبه يدوياً" oninput="updateDepositAnalysisLive()" />
            </div>

            <div class="field-box">
              <label>نص رسالة التحويل (اختياري - انسخ رسالة فودافون هنا)</label>
              <textarea id="depTextInput" rows="2" class="cell-input" style="font-size:0.78rem;resize:vertical;" placeholder="انسخ نص الرسالة هنا لتحليله وتعبئة البيانات تلقائياً..." oninput="parsePastedDepositText(this.value)"></textarea>
            </div>

            <div style="display:flex;align-items:center;gap:8px;margin-top:4px;">
              <input type="checkbox" id="depDeductCodCheck" checked />
              <label for="depDeductCodCheck" style="font-size:0.79rem;font-weight:700;color:var(--text-secondary);cursor:pointer;">
                خصم العربون تلقائياً من المبلغ المطلوب تحصيله (COD)
              </label>
            </div>
          </div>

        </div>
      </div>

      <div class="modal-footer" style="justify-content:space-between;">
        <button class="btn btn-outline" style="color:var(--rose-text);border-color:var(--rose);" onclick="removeDepositProof()">
          🗑 إلغاء الإثبات
        </button>
        <div style="display:flex;gap:8px;">
          <button class="btn btn-outline" onclick="bypassAndConfirmDeposit()">
            ⏭️ تخطي واعتماد يدوي
          </button>
          <button class="btn btn-emerald" onclick="saveAndConfirmDeposit()">
            💾 تأكيد واعتماد العربون
          </button>
        </div>
      </div>
    </div>
  </div>

  <!-- PRE-SEND AUDIT & CONFIRMATION MODAL -->
  <div id="preSendModal" class="modal-backdrop hidden" onclick="if(event.target===this) closePreSendModal(false);">
    <div class="modal-box" style="max-width:580px;">
      <div class="modal-header">
        <h3 style="margin:0;font-size:1.05rem;">🚀 مراجعة سريعة قبل الإرسال لـ Turbo API</h3>
        <button type="button" class="btn btn-glass" style="padding:4px 10px;" onclick="closePreSendModal(false)">✕</button>
      </div>
      <div class="modal-body">
        <div class="presend-summary-grid">
          <div class="presend-stat">
            <div class="ps-lbl">أوردرات مختارة</div>
            <div class="ps-val" id="psSelectedCount">0</div>
          </div>
          <div class="presend-stat">
            <div class="ps-lbl">سيُرسل الآن</div>
            <div class="ps-val" id="psReadyFinalCount" style="color:var(--emerald);">0</div>
          </div>
          <div class="presend-stat">
            <div class="ps-lbl">إجمالي التحصيل (COD)</div>
            <div class="ps-val" id="psTotalCod" style="color:var(--primary);">0 ج.م</div>
          </div>
          <div class="presend-stat">
            <div class="ps-lbl">سرعة الإرسال</div>
            <div class="ps-val" id="psSpeedText">12 معاً ⚡</div>
          </div>
        </div>

        <div id="psAlertsBox">
          <div class="presend-check-row sent-resend hidden" id="psSentWrap">
            <div class="presend-sent-head">
              <span>🔁 <strong id="psSentCount">0</strong> أوردر حالته "تم الإرسال" بالفعل — اختر منه لإعادة الإرسال (<span id="psSentPickedCount">0</span> مختار)</span>
              <label style="cursor:pointer;display:flex;align-items:center;gap:5px;white-space:nowrap;">
                <input type="checkbox" id="psIncludeSentAll" onchange="toggleAllPreSendSent(this.checked)" /> اختيار الكل
              </label>
            </div>
            <div id="psSentList" class="presend-sent-list"></div>
          </div>
          <div class="presend-check-row warn hidden" id="psPrevWrap">
            <span>🛡️ <strong id="psPrevCount">0</strong> أوردر تم إرسالهم من قبل (نفس الهاتف والفاتورة)</span>
            <label style="cursor:pointer;display:flex;align-items:center;gap:5px;white-space:nowrap;">
              <input type="checkbox" id="psSkipPrev" checked onchange="updatePreSendPreview()" /> تخطيهم (موصى به)
            </label>
          </div>
          <div class="presend-check-row warn hidden" id="psAmbWrap">
            <span>⏱️ <strong id="psAmbCount">0</strong> أوردر انتهت مهلتهم سابقاً (راجع حسابك أولاً)</span>
            <label style="cursor:pointer;display:flex;align-items:center;gap:5px;white-space:nowrap;">
              <input type="checkbox" id="psSkipAmb" checked onchange="updatePreSendPreview()" /> تخطيهم الآن
            </label>
          </div>
          <div class="presend-check-row warn hidden" id="psDupWrap">
            <span>👯 <strong id="psDupCount">0</strong> أوردر برقم هاتف مكرر داخل نفس الشيت</span>
            <label style="cursor:pointer;display:flex;align-items:center;gap:5px;white-space:nowrap;">
              <input type="checkbox" id="psSkipDup" onchange="updatePreSendPreview()" /> استبعاد المكرر
            </label>
          </div>
          <div class="presend-check-row danger hidden" id="psUncovWrap">
            <span>🚫 <strong id="psUncovCount">0</strong> أوردر في منطقة غير مغطاة بشركة الشحن</span>
            <label style="cursor:pointer;display:flex;align-items:center;gap:5px;white-space:nowrap;">
              <input type="checkbox" id="psSkipUncov" checked onchange="updatePreSendPreview()" /> استبعاد غير المغطاة
            </label>
          </div>
          <div class="presend-check-row danger hidden" id="psBadPhoneWrap">
            <span>📵 <strong id="psBadPhoneCount">0</strong> أوردر برقم هاتف ناقص أو غير صحيح</span>
            <label style="cursor:pointer;display:flex;align-items:center;gap:5px;white-space:nowrap;">
              <input type="checkbox" id="psSkipBadPhone" onchange="updatePreSendPreview()" /> استبعاد الهواتف الناقصة
            </label>
          </div>
          <div class="presend-check-row warn hidden" id="psModelWarnWrap">
            <span>🚨 تنبيه: يوجد <strong id="psModelWarnCount">0</strong> أوردر به اشتباه فرق سعر بين موديل 17 و 18 — تأكد منها لو لزم الأمر.</span>
          </div>
        </div>
        <div id="psCleanOkNote" class="presend-check-row hidden" style="background:var(--emerald-soft);border-color:var(--emerald);color:var(--emerald-text);">
          <span>✅ ممتاز! كل الأوردرات المختارة مراجعة وجاهزة للإرسال السريع بدون أي تنبيهات.</span>
        </div>
      </div>
      <div class="modal-footer" style="display:flex;justify-content:flex-end;gap:8px;">
        <button type="button" class="btn btn-outline" onclick="closePreSendModal(false)">إلغاء</button>
        <button type="button" class="btn btn-primary" id="psConfirmBtn" onclick="closePreSendModal(true)">🚀 ابدأ الإرسال السريع الآن (Enter)</button>
      </div>
    </div>
  </div>

  <!-- SMART PLACES, STREETS & REGIONS LEARNING BRAIN MODAL -->
  <div id="placesBrainModal" class="modal-backdrop hidden" onclick="if(event.target===this) closePlacesBrainModal();">
    <div class="modal-box" style="max-width:960px;">
      <div class="modal-header">
        <h3 style="margin:0;font-size:1.05rem;display:flex;align-items:center;gap:8px;">
          🗺️ ذاكرة الأماكن والشوارع والمناطق الذكية
          <span class="pro-badge" style="font-size:0.7rem;">تعلم تلقائي + داتا شوارع مصر</span>
        </h3>
        <button type="button" class="btn btn-glass" style="padding:4px 10px;" onclick="closePlacesBrainModal()">✕</button>
      </div>
      <div class="modal-body" style="gap:10px;">
        <!-- Top Stats -->
        <div class="presend-summary-grid" style="grid-template-columns:repeat(4,1fr);margin-bottom:2px;">
          <div class="presend-stat">
            <div class="ps-lbl">📍 مناطق Turbo الرسمية</div>
            <div class="ps-val" id="pbTurboCount" style="color:var(--primary);">${totalAreasCount.toLocaleString()}</div>
          </div>
          <div class="presend-stat">
            <div class="ps-lbl">🏙️ شوارع ومعالم مصرية مدمجة</div>
            <div class="ps-val" id="pbKbCount" style="color:var(--sky);">${totalKbAliasesCount.toLocaleString()}</div>
          </div>
          <div class="presend-stat">
            <div class="ps-lbl">🧠 أماكن وشوارع متعلمة ومحفوظة</div>
            <div class="ps-val" id="pbLearnedTotalCount" style="color:var(--emerald);">0</div>
          </div>
          <div class="presend-stat">
            <div class="ps-lbl">⚠️ عناوين تحتاج تعليم حالياً</div>
            <div class="ps-val" id="pbUnmatchedCount" style="color:var(--amber);">0</div>
          </div>
        </div>

        <!-- Unmatched Addresses Quick Teach Panel -->
        <div id="pbUnmatchedSection" style="background:rgba(245,158,11,0.08);border:1px solid rgba(245,158,11,0.35);border-radius:14px;padding:10px 12px;">
          <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:6px;">
            <div style="font-size:0.86rem;font-weight:800;color:var(--amber-text);">🚨 عناوين غامضة تحتاج تعليم سريع (من الشيت الحالي والسجل)</div>
            <span style="font-size:0.73rem;color:var(--text-muted);">اختر المحافظة والمنطقة واضغط "علّم" ليحفظها البرنامج للأبد</span>
          </div>
          <div id="pbUnmatchedList" style="max-height:165px;overflow-y:auto;display:flex;flex-direction:column;gap:6px;"></div>
        </div>

        <!-- Live Address Tester -->
        <div style="background:var(--bg-subtle);border:1px solid var(--border-color);border-radius:14px;padding:10px 12px;">
          <div style="font-size:0.86rem;font-weight:800;margin-bottom:6px;">🧪 فحص ومطابقة أي عنوان أو شارع فوراً</div>
          <div style="display:grid;grid-template-columns:2fr 165px;gap:8px;align-items:center;">
            <input type="text" id="pbTestAddr" class="cell-input" placeholder="اكتب أي عنوان أو اسم شارع لتجربته (مثال: طوسون ش 25 / المريش شارع الحروبات / 6 اكتوبر ميدان فودافون)..." oninput="runLiveAddressTest()" />
            <select id="pbTestGov" class="cell-select" onchange="runLiveAddressTest()">
              <option value="">-- بدون تحديد محافظة --</option>
            </select>
          </div>
          <div id="pbTestOutput" style="margin-top:6px;font-size:0.8rem;color:var(--text-secondary);min-height:22px;">اكتب عنواناً بالأعلى لرؤية النتيجة الفورية وطريقة استخراج الشارع والمنطقة.</div>
        </div>

        <!-- Add Single Street/Place Form -->
        <div style="background:var(--bg-subtle);border:1px solid var(--border-color);border-radius:14px;padding:10px 12px;">
          <div style="font-size:0.86rem;font-weight:800;margin-bottom:6px;">➕ تعليم وحفظ شارع أو مكان جديد</div>
          <div style="display:grid;grid-template-columns:1.5fr 165px 1fr 110px auto;gap:8px;align-items:center;">
            <input type="text" id="pbAddPhrase" class="cell-input" placeholder="اسم الشارع أو الحي أو المعلم (مثال: شارع حسان بن ثابت)" />
            <select id="pbAddGov" class="cell-select" onchange="populateAreaSelectForGov(this.value, 'pbAddArea')"></select>
            <select id="pbAddArea" class="cell-select"></select>
            <select id="pbAddKind" class="cell-select">
              <option value="street">🛣️ شارع</option>
              <option value="district">🏘️ حي / قرية</option>
              <option value="landmark">📍 معلم / ميدان</option>
            </select>
            <button type="button" class="btn btn-emerald" onclick="addLearnedPlaceManual()" style="padding:7px 14px;font-size:0.8rem;">+ حفظ</button>
          </div>
        </div>

        <!-- Bulk Import + History Mining Actions -->
        <div style="background:var(--bg-subtle);border:1px solid rgba(0,122,255,0.28);border-radius:14px;padding:10px 12px;">
          <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:6px;">
            <div style="font-size:0.86rem;font-weight:800;">📥 تغذية واستيراد داتا أماكن وشوارع دفعة واحدة + التعلم من السجل</div>
            <div style="display:flex;gap:6px;flex-wrap:wrap;">
              <input type="file" id="pbBulkFileInput" class="hidden" accept=".xlsx,.xls,.csv,.txt,.json" onchange="importPlacesBulkFile(event)" />
              <button type="button" class="btn btn-glass" style="padding:5px 11px;font-size:0.76rem;" onclick="document.getElementById('pbBulkFileInput').click()">📂 رفع ملف شوارع (Excel / CSV / JSON)</button>
              <button type="button" class="btn btn-primary" style="padding:5px 11px;font-size:0.76rem;" onclick="minePlacesFromHistory(false)">⚡ تعلم شامل (السجل + شحنات تربو)</button>
              <button type="button" class="btn btn-emerald" style="padding:5px 11px;font-size:0.76rem;" onclick="reapplyLocationMatchingToCurrentSheet()">🔄 إعادة مطابقة الشيت المفتوح</button>
              <button type="button" class="btn btn-glass" style="padding:5px 11px;font-size:0.76rem;" onclick="exportLearnedPlacesJson()">📤 تصدير الذاكرة</button>
            </div>
          </div>
          <textarea id="pbBulkText" rows="2" class="cell-input" style="font-size:0.78rem;resize:vertical;" placeholder="الصق هنا أي قائمة شوارع أو أماكن (كل سطر: اسم الشارع أو المنطقة | المحافظة | المنطقة الرسمية في تربو)&#10;مثال: شارع الحروبات | الأقصر | المريس"></textarea>
          <div style="display:flex;justify-content:space-between;align-items:center;margin-top:6px;gap:8px;flex-wrap:wrap;">
            <span style="font-size:0.72rem;color:var(--text-muted);">أي تعديل يدوي تعمله في منطقة أي أوردر بالجدول يتعلمه البرنامج ويحفظه هنا تلقائياً فوراً.</span>
            <button type="button" class="btn btn-outline" style="padding:5px 12px;font-size:0.78rem;" onclick="importPlacesFromTextarea()">📥 استيراد النص المُلصق</button>
          </div>
        </div>

        <!-- Learned List & Search -->
        <div>
          <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:8px;">
            <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;flex:1;">
              <input type="text" id="pbSearchInput" class="cell-input" style="max-width:260px;" placeholder="🔍 ابحث في الشوارع والأماكن المحفوظة..." oninput="renderPlacesBrainList()" />
              <select id="pbSourceFilter" class="cell-select" style="width:auto;min-width:135px;" onchange="renderPlacesBrainList()">
                <option value="all">كل المصادر</option>
                <option value="manual">📌 يدوي / مثبت</option>
                <option value="turbo_live">☁️ شحنات تربو الحية</option>
                <option value="confirmed">✅ مؤكد عند الإرسال</option>
                <option value="history">⚡ سجل الطلبات</option>
                <option value="import">📥 مستورد</option>
              </select>
            </div>
            <button type="button" class="btn btn-outline" style="padding:5px 11px;font-size:0.75rem;color:var(--rose-text);border-color:var(--rose);" onclick="clearAllLearnedPlaces()">🗑 مسح الذاكرة المكتسبة</button>
          </div>
          <div id="pbRulesList" style="max-height:240px;overflow-y:auto;display:flex;flex-direction:column;gap:6px;padding:2px;"></div>
        </div>
      </div>
      <div class="modal-footer">
        <button type="button" class="btn btn-primary" onclick="closePlacesBrainModal()">✔ إغلاق</button>
      </div>
    </div>
  </div>

  <!-- UNIFIED SERIAL ACTIVATION + AUTH LOGIN GATE (HARDENED SERVER-VERIFIED APPLE LIQUID GLASS) -->
  <div id="authGateOverlay" class="auth-gate-backdrop">
    <div class="auth-gate-card" id="authGateCard">
      <div style="text-align:center;margin-bottom:14px;">
        <img src="${iconDataUri}" alt="Logo" style="width:58px;height:58px;border-radius:16px;box-shadow:var(--shadow-sm);border:1px solid var(--glass-border);margin-bottom:10px;" />
        <h2 style="margin:0 0 4px;font-size:1.25rem;font-weight:900;color:var(--text-main);display:flex;align-items:center;justify-content:center;gap:8px;">
          <span>Sender Shipping Pro</span>
          <span class="mini-badge badge-info" style="margin:0;font-size:0.68rem;">v6.0</span>
        </h2>
        <p id="authGateSubtitle" style="margin:0;font-size:0.79rem;color:var(--text-secondary);">حماية مزدوجة: تفعيل السيريال + تسجيل الدخول الآمن</p>
      </div>

      <div id="authFileBlockNotice" class="mini-badge badge-err hidden" style="justify-content:center;padding:12px;font-size:0.82rem;text-align:center;line-height:1.6;margin-bottom:10px;">
        ⚠️ لأمان المنظومة، لا يمكن فتح البرنامج مباشرة كملف HTML.<br/>
        شغّل البرنامج من أيقونة <strong>Sender_Shipping_Pro.exe</strong> أو <strong>Smart_Shipping_Desktop.exe</strong> فقط.
      </div>

      <!-- STEP 1: SERIAL NUMBER ACTIVATION PANEL (ENFORCED SERVER-SIDE BEFORE LOGIN) -->
      <form id="serialGatePanel" onsubmit="submitSerialActivation(event)" style="display:flex;flex-direction:column;gap:12px;">
        <div class="mini-badge badge-warn" style="justify-content:center;padding:8px 12px;font-size:0.78rem;text-align:center;margin:0;">
          🔑 الخطوة 1: أدخل سيريال التفعيل (Serial Number) لتشغيل المنظومة
        </div>
        <div class="field-box">
          <label>سيريال التفعيل (Serial Key)</label>
          <input type="text" id="serialKeyInput" autocomplete="off" spellcheck="false" placeholder="SSP-XXXX-XXXX-XXXX-XXXX" oninput="formatSerialKeyInputLive(this)" style="direction:ltr;text-align:center;font-family:monospace;font-size:1.02rem;font-weight:800;letter-spacing:1.4px;text-transform:uppercase;" required />
        </div>
        <div id="serialGateError" class="mini-badge badge-err hidden" style="justify-content:center;padding:8px 12px;font-size:0.8rem;text-align:center;margin:0;"></div>
        <button type="submit" id="serialActivateBtn" class="btn btn-emerald" style="width:100%;justify-content:center;padding:11px;font-size:0.94rem;margin-top:2px;">
          🔑 تفعيل السيريال والمتابعة للدخول
        </button>
        <div style="font-size:0.72rem;color:var(--text-muted);text-align:center;line-height:1.5;border-top:1px solid var(--border-color);padding-top:10px;">
          <span id="serialGateBindingNote">التفعيل مشفّر بـ PBKDF2-HMAC-SHA256 ومرتبط ببصمة هذا الجهاز والمكان (لا يُطلب مجدداً بعد التفعيل)</span><br/>
          <strong>Copyright © 2026 By Gerges Sabry • Sender Shipping Pro v6.0</strong>
        </div>
      </form>

      <!-- STEP 2: USERNAME & PASSWORD LOGIN PANEL (UNLOCKED ONLY AFTER VALID SERIAL) -->
      <form id="loginGatePanel" class="hidden" onsubmit="submitAuthLogin(event)">
        <div id="authActiveSerialPill" class="mini-badge badge-ok" style="justify-content:space-between;padding:6px 10px;font-size:0.74rem;margin-bottom:8px;gap:8px;">
          <span id="authActiveSerialText" style="font-family:monospace;">🔑 مرخّص</span>
          <button type="button" class="btn btn-glass" style="padding:2px 8px;font-size:0.70rem;" onclick="deactivateMachineLicense()" title="إلغاء التفعيل وإدخال سيريال آخر">🔄 تغيير السيريال</button>
        </div>
        <div id="authSavedHintBadge" class="mini-badge badge-ok hidden" style="justify-content:space-between;padding:7px 11px;font-size:0.76rem;margin-bottom:10px;gap:8px;">
          <span>🔐 كلمة المرور محفوظة ومشفرة لهذا الجهاز</span>
          <button type="button" id="authForgetSavedBtn" class="btn btn-glass" style="padding:2px 8px;font-size:0.71rem;color:var(--rose);" onclick="forgetSavedAuthCreds()">🗑️ مسح المحفوظ</button>
        </div>
        <div id="authFormFieldsWrap" style="display:flex;flex-direction:column;gap:12px;">
          <div class="field-box">
            <label>اسم المستخدم</label>
            <input type="text" id="authLoginUser" autocomplete="username" placeholder="أدخل اسم المستخدم..." oninput="onAuthFieldInput('user')" style="direction:ltr;text-align:left;font-weight:700;" required />
          </div>
          <div class="field-box">
            <label>كلمة المرور</label>
            <div style="display:flex;gap:6px;align-items:center;">
              <input type="password" id="authLoginPass" autocomplete="current-password" placeholder="أدخل كلمة المرور..." oninput="onAuthFieldInput('pass')" onfocus="onAuthPassFocus(this)" style="direction:ltr;text-align:left;font-weight:700;flex:1;" required />
              <button type="button" class="btn btn-glass" id="authPassEyeBtn" style="padding:7px 11px;font-size:0.82rem;" onclick="toggleAuthPassVisibility('authLoginPass', this)">👁️</button>
            </div>
          </div>
          <label style="display:flex;align-items:center;gap:7px;font-size:0.79rem;font-weight:700;color:var(--text-secondary);cursor:pointer;">
            <input type="checkbox" id="authRememberPassCheck" />
            حفظ اليوزر والباسورد على هذا الجهاز (دخول سريع بالضغط فقط)
          </label>
          <div id="authLoginError" class="mini-badge badge-err hidden" style="justify-content:center;padding:8px 12px;font-size:0.8rem;text-align:center;"></div>
          <button type="submit" id="authLoginSubmitBtn" class="btn btn-primary" style="width:100%;justify-content:center;padding:11px;font-size:0.94rem;margin-top:4px;">🔓 دخول إلى المنظومة</button>
          <div style="font-size:0.72rem;color:var(--text-muted);text-align:center;line-height:1.5;border-top:1px solid var(--border-color);padding-top:10px;margin-top:2px;">
            حماية مشفرة PBKDF2-SHA256 + Windows DPAPI • <strong>Copyright © 2026 By Gerges Sabry</strong>
          </div>
        </div>
      </form>
    </div>
  </div>

  <!-- USER PROFILE & ADMIN PASSWORD CONTROL MODAL -->
  <div id="userProfileModal" class="modal-backdrop hidden" onclick="if(event.target===this) closeUserProfileModal();">
    <div class="modal-box" style="max-width:700px;">
      <div class="modal-header">
        <h3 style="margin:0;font-size:1.05rem;display:flex;align-items:center;gap:8px;">
          <span id="upModalHeaderIcon">👤</span>
          <span>الملف الشخصي وصلاحيات الحساب</span>
          <span id="upModalRoleBadge" class="mini-badge badge-info" style="margin:0;">مستخدم</span>
        </h3>
        <button type="button" class="btn btn-glass" style="padding:4px 10px;" onclick="closeUserProfileModal()">✕</button>
      </div>
      <div class="modal-body" style="gap:14px;">
        <!-- Hero Profile Card -->
        <div class="lg-ctrl-card" style="display:flex;align-items:center;justify-content:space-between;gap:14px;flex-wrap:wrap;">
          <div style="display:flex;align-items:center;gap:14px;">
            <div id="upHeroAvatar" style="width:58px;height:58px;border-radius:18px;display:flex;align-items:center;justify-content:center;font-size:1.85rem;background:var(--primary-soft);border:1.5px solid rgba(0,122,255,0.28);box-shadow:var(--shadow-sm);">👤</div>
            <div>
              <div id="upHeroName" style="font-size:1.05rem;font-weight:800;color:var(--text-main);">حساب المنظومة</div>
              <div id="upHeroTitle" style="font-size:0.8rem;color:var(--text-secondary);margin-top:2px;">فريق التشغيل والشحن</div>
              <div id="upHeroMeta" style="font-size:0.72rem;color:var(--text-muted);margin-top:4px;font-family:monospace;" dir="ltr"></div>
            </div>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button type="button" class="btn btn-glass" onclick="lockAndLogoutSession()" style="font-size:0.78rem;color:var(--rose);">🔒 قفل وتبديل الحساب</button>
          </div>
        </div>

        <!-- Quick Live Stats -->
        <div class="presend-summary-grid" style="grid-template-columns:repeat(3,1fr);margin:0;">
          <div class="presend-stat">
            <div class="ps-lbl">📦 إجمالي السجل الدائم</div>
            <div class="ps-val" id="upStatOrders" style="color:var(--primary);">0</div>
          </div>
          <div class="presend-stat">
            <div class="ps-lbl">🧑‍💼 السيلز المسجلين</div>
            <div class="ps-val" id="upStatSales" style="color:var(--sky);">0</div>
          </div>
          <div class="presend-stat">
            <div class="ps-lbl">🚚 شحنات المناديب</div>
            <div class="ps-val" id="upStatCouriers" style="color:var(--emerald);">0</div>
          </div>
        </div>

        <!-- Profile Info Editor -->
        <div class="lg-ctrl-card">
          <div style="font-weight:800;font-size:0.88rem;margin-bottom:10px;">🪪 تفاصيل البروفايل المعروضة</div>
          <div style="display:grid;grid-template-columns:1fr 1fr 95px;gap:10px;">
            <div class="field-box">
              <label>الاسم المعروض</label>
              <input type="text" id="upEditDisplayName" placeholder="اسم المتجر أو المدير" />
            </div>
            <div class="field-box">
              <label>المسمى الوظيفي / الوصف</label>
              <input type="text" id="upEditTitle" placeholder="إدارة الشحن والمبيعات" />
            </div>
            <div class="field-box">
              <label>الأيقونة</label>
              <select id="upEditAvatar">
                <option value="👑">👑</option>
                <option value="👤">👤</option>
                <option value="📦">📦</option>
                <option value="🚀">🚀</option>
                <option value="💼">💼</option>
                <option value="🛡️">🛡️</option>
              </select>
            </div>
          </div>
        </div>

        <!-- Admin-Only Unified Password & Security Panel -->
        <div id="upAdminSecuritySection" class="lg-ctrl-card" style="border-color:rgba(16,185,129,0.34);">
          <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:10px;">
            <div style="font-weight:800;font-size:0.90rem;color:var(--emerald-text);">🔐 إعدادات كلمة المرور الموحدة (صلاحية الأدمن)</div>
            <span class="mini-badge badge-ok" style="margin:0;">🛡️ شاشة الدخول الإلزامية مفعّلة دائماً</span>
          </div>
          <div style="margin-bottom:10px;padding:8px 10px;border-radius:12px;background:var(--amber-soft);border:1px solid rgba(245,158,11,0.32);">
            <div class="field-box" style="margin:0;">
              <label style="color:var(--amber-text);font-weight:800;">🔑 كلمة مرور الأدمن الحالية (مطلوبة فقط عند تعديل اليوزر أو الباسورد)</label>
              <div style="display:flex;gap:6px;">
                <input type="password" id="upCurrentAdminPassInput" placeholder="اكتب باسورد الأدمن الحالي لتأكيد التعديل..." style="direction:ltr;text-align:left;flex:1;" />
                <button type="button" class="btn btn-glass" style="padding:5px 9px;" onclick="toggleAuthPassVisibility('upCurrentAdminPassInput', this)">👁️</button>
              </div>
            </div>
          </div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
            <div class="field-box">
              <label>اسم المستخدم الموحد (للفريق)</label>
              <input type="text" id="upUnifiedUserInput" style="direction:ltr;text-align:left;font-weight:700;" />
            </div>
            <div class="field-box">
              <label>كلمة المرور الموحدة الجديدة (للفريق)</label>
              <div style="display:flex;gap:6px;">
                <input type="password" id="upUnifiedPassInput" placeholder="اتركه فارغاً للإبقاء على الحالي..." style="direction:ltr;text-align:left;flex:1;" />
                <button type="button" class="btn btn-glass" style="padding:5px 9px;" onclick="toggleAuthPassVisibility('upUnifiedPassInput', this)">👁️</button>
              </div>
            </div>
            <div class="field-box">
              <label>اسم مستخدم الأدمن (Admin)</label>
              <input type="text" id="upAdminUserInput" style="direction:ltr;text-align:left;font-weight:700;" />
            </div>
            <div class="field-box">
              <label>كلمة مرور الأدمن الجديدة</label>
              <div style="display:flex;gap:6px;">
                <input type="password" id="upAdminPassInput" placeholder="اتركه فارغاً للإبقاء على الحالي..." style="direction:ltr;text-align:left;flex:1;" />
                <button type="button" class="btn btn-glass" style="padding:5px 9px;" onclick="toggleAuthPassVisibility('upAdminPassInput', this)">👁️</button>
              </div>
            </div>
          </div>
          <div style="font-size:0.74rem;color:var(--text-muted);margin-top:8px;">
            تُحفظ كلمات المرور بتشفير PBKDF2-HMAC-SHA256 داخل <code>config.json</code> (بدون نصوص مكشوفة) وتعمل عند نقل المجلد لأي جهاز آخر.
          </div>

          <!-- ADMIN SERIAL LICENSING MANAGER -->
          <div style="margin-top:14px;padding-top:12px;border-top:1.5px dashed var(--border-strong);">
            <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:10px;">
              <div style="font-weight:800;font-size:0.90rem;color:var(--primary);">🔑 إدارة سيريالات التفعيل (Serial License Manager)</div>
              <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
                <span id="upTrustedDevicesBadge" class="mini-badge hidden" style="margin:0;font-size:0.73rem;">📍 الأجهزة المحفوظة: 0</span>
                <span id="upLicenseActiveBadge" class="mini-badge badge-ok" style="margin:0;font-family:monospace;">نشط</span>
              </div>
            </div>

            <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px;margin-bottom:10px;padding:8px 10px;border-radius:10px;background:var(--surface-soft);border:1px solid var(--border-color);">
              <label style="display:inline-flex;align-items:center;gap:6px;font-size:0.78rem;font-weight:700;cursor:pointer;">
                <input type="checkbox" id="upLicReqEveryLaunch" />
                <span>طلب السيريال في كل مرة يُفتح فيها البرنامج (بدلاً من حفظ بصمة الجهاز والمكان)</span>
              </label>
              <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
                <button type="button" id="upClearDevicesBtn" class="btn btn-glass hidden" style="padding:4px 10px;font-size:0.74rem;color:var(--rose);" onclick="adminManageLicense('clear_devices')">🧹 مسح بصمات الأجهزة</button>
                <button type="button" class="btn btn-glass" style="padding:4px 10px;font-size:0.74rem;" onclick="adminManageLicense('set_policy')">💾 حفظ السياسة</button>
              </div>
            </div>

            <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin-bottom:10px;">
              <input type="text" id="upCustomSerialLabel" class="cell-input" style="max-width:155px;font-size:0.78rem;" placeholder="اسم الجهاز/العميل (اختياري)" />
              <input type="text" id="upCustomSerialInput" class="cell-input" style="max-width:210px;font-size:0.78rem;direction:ltr;font-family:monospace;" placeholder="سيريال مخصص أو اتركه للتوليد التلقائي" />
              <button type="button" class="btn btn-emerald" style="padding:6px 11px;font-size:0.76rem;" onclick="adminManageLicense('add')">➕ توليد / إضافة سيريال</button>
              <button type="button" class="btn btn-outline" style="padding:6px 11px;font-size:0.76rem;color:var(--rose-text);border-color:var(--rose);" onclick="adminManageLicense('regenerate_all')">♻️ تغيير كل الـ 10 سيريالات</button>
            </div>

            <!-- One-time Generated Serial Reveal Box -->
            <div id="upGeneratedSerialsBox" class="hidden" style="margin-bottom:10px;padding:10px 12px;border-radius:12px;background:var(--emerald-soft);border:1.5px solid var(--emerald);">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:6px;">
                <strong style="font-size:0.80rem;color:var(--emerald-text);">✅ احفظ السيريال الجديد الآن (لن يظهر مرة أخرى بعد الإغلاق):</strong>
                <button type="button" class="btn btn-emerald" style="padding:3px 10px;font-size:0.73rem;" onclick="copyGeneratedSerialsText()">📋 نسخ الكل</button>
              </div>
              <pre id="upGeneratedSerialsPre" style="margin:0;direction:ltr;text-align:left;font-family:monospace;font-size:0.80rem;white-space:pre-wrap;color:var(--text-main);background:rgba(255,255,255,0.65);padding:8px;border-radius:8px;"></pre>
            </div>

            <div id="upLicenseSlotsList" style="max-height:220px;overflow-y:auto;display:flex;flex-direction:column;gap:6px;padding:2px;"></div>
          </div>
        </div>

        <!-- Locked Notice for Non-Admin Staff -->
        <div id="upStaffLockedNotice" class="lg-ctrl-card hidden" style="text-align:center;padding:16px;">
          <div style="font-size:0.86rem;font-weight:800;color:var(--text-main);margin-bottom:6px;">🔒 خانة تغيير كلمة المرور الموحدة متاحة للأدمن فقط</div>
          <div style="font-size:0.78rem;color:var(--text-muted);margin-bottom:10px;">أنت مسجل الآن بحساب العمل الموحد. لتغيير الباسورد الموحد ادخل بحساب الأدمن.</div>
          <button type="button" class="btn btn-primary" style="padding:6px 14px;font-size:0.79rem;" onclick="switchToAdminLogin()">👑 التبديل لحساب الأدمن الآن</button>
        </div>
      </div>
      <div class="modal-footer" style="justify-content:space-between;flex-wrap:wrap;gap:8px;">
        <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
          <button type="button" class="btn btn-outline" onclick="closeUserProfileModal()">إغلاق</button>
          <span style="font-size:0.72rem;color:var(--text-muted);font-weight:700;">Sender Shipping Pro v6.0 • © 2026 By Gerges Sabry</span>
        </div>
        <button type="button" class="btn btn-emerald" id="upSaveProfileBtn" onclick="saveUserProfileAndAuthSettings()">💾 حفظ التعديلات</button>
      </div>
    </div>
  </div>

  <div id="toastBox" class="toast hidden"></div>

<script>
// ================= EMBEDDED TURBO API DATABASE (29 Govs, ${totalAreasCount} Areas) =================
let TURBO_DB = ${JSON.stringify(compactDb)};
const EGYPT_PLACES_KB = ${JSON.stringify(verifiedPlacesKb)};
let APP_CONFIG = ${JSON.stringify(publicBuildConfig)};
let API_BASE = (typeof location !== 'undefined' && location.protocol === 'file:') ? 'http://127.0.0.1:48921' : '';
let isDesktopServerAlive = true;

// ================= HARDENED SESSION AUTH ENGINE & FETCH INTERCEPTOR =================
const AUTH_TAB_TOKEN_KEY = 'smart_shipping_tab_auth_v2';
const _authVault = {
  token: '',
  bootId: '',
  unlocked: false,
  role: 'staff',
  username: '',
  hasSavedCreds: false,
  savedUsername: '',
  profile: null,
  staffProfile: null,
  observerAttached: false,
  postLoginDone: false
};
let currentAuthSession = { unlocked: false, role: 'staff', username: '', loginAt: '' };

function getAuthSessionToken() {
  return _authVault.token || '';
}

// ================= PERSISTENT WEB DEVICE & PLACE FINGERPRINT VAULT =================
const WEB_DEVICE_LIC_LS_KEY = 'ssp_web_device_lic_v6';
const WEB_DEVICE_IDB_NAME = 'ssp_device_vault_v6';
const WEB_DEVICE_IDB_STORE = 'kv';
let _webDeviceFp = '';
let _webDeviceLicToken = '';
let _webDeviceVaultPromise = null;

function collectStableHardwareTraits() {
  let gpuVendor = '';
  let gpuRenderer = '';
  try {
    const cvs = document.createElement('canvas');
    const gl = cvs.getContext('webgl') || cvs.getContext('experimental-webgl');
    if (gl) {
      const dbg = gl.getExtension('WEBGL_debug_renderer_info');
      if (dbg) {
        gpuVendor = String(gl.getParameter(dbg.UNMASKED_VENDOR_WEBGL) || '');
        gpuRenderer = String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || '');
      } else {
        gpuVendor = String(gl.getParameter(gl.VENDOR) || '');
        gpuRenderer = String(gl.getParameter(gl.RENDERER) || '');
      }
    }
  } catch (e) {}
  let tz = '';
  try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) {}
  const langBase = String(navigator.language || '').split('-')[0].toLowerCase();
  const plat = String((navigator.userAgentData && navigator.userAgentData.platform) || navigator.platform || '').toLowerCase();
  return [
    'v6',
    plat,
    String(navigator.hardwareConcurrency || ''),
    String(navigator.deviceMemory || ''),
    String(navigator.maxTouchPoints || 0),
    tz,
    langBase,
    gpuVendor.trim().toLowerCase(),
    gpuRenderer.trim().toLowerCase()
  ].join('|');
}

function fallbackHashHex(str) {
  let h1 = 0x811c9dc5, h2 = 0x9e3779b9;
  for (let i = 0; i < str.length; i++) {
    const c = str.charCodeAt(i);
    h1 = Math.imul(h1 ^ c, 0x01000193);
    h2 = Math.imul(h2 ^ (c + i), 0x85ebca6b);
  }
  return ('00000000' + (h1 >>> 0).toString(16)).slice(-8) + ('00000000' + (h2 >>> 0).toString(16)).slice(-8);
}

async function computeWebHardwareFingerprint() {
  const raw = collectStableHardwareTraits();
  try {
    if (window.crypto && window.crypto.subtle && typeof TextEncoder === 'function') {
      const buf = await window.crypto.subtle.digest('SHA-256', new TextEncoder().encode(raw));
      return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('');
    }
  } catch (e) {}
  return fallbackHashHex(raw);
}

function openDeviceVaultIdb() {
  return new Promise((resolve) => {
    try {
      if (typeof indexedDB === 'undefined') return resolve(null);
      const req = indexedDB.open(WEB_DEVICE_IDB_NAME, 1);
      req.onupgradeneeded = () => {
        try {
          if (!req.result.objectStoreNames.contains(WEB_DEVICE_IDB_STORE)) {
            req.result.createObjectStore(WEB_DEVICE_IDB_STORE);
          }
        } catch (e) {}
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch (e) { resolve(null); }
  });
}

async function readIdbDeviceLic() {
  const db = await openDeviceVaultIdb();
  if (!db) return '';
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(WEB_DEVICE_IDB_STORE, 'readonly');
      const r = tx.objectStore(WEB_DEVICE_IDB_STORE).get('device_lic');
      r.onsuccess = () => resolve(typeof r.result === 'string' ? r.result : '');
      r.onerror = () => resolve('');
    } catch (e) { resolve(''); }
  });
}

async function writeIdbDeviceLic(val) {
  const db = await openDeviceVaultIdb();
  if (!db) return;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(WEB_DEVICE_IDB_STORE, 'readwrite');
      if (val) tx.objectStore(WEB_DEVICE_IDB_STORE).put(val, 'device_lic');
      else tx.objectStore(WEB_DEVICE_IDB_STORE).delete('device_lic');
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch (e) { resolve(); }
  });
}

async function saveWebDeviceLic(tok) {
  const clean = String(tok || '').trim();
  _webDeviceLicToken = clean;
  try {
    if (clean) localStorage.setItem(WEB_DEVICE_LIC_LS_KEY, clean);
    else localStorage.removeItem(WEB_DEVICE_LIC_LS_KEY);
  } catch (e) {}
  await writeIdbDeviceLic(clean);
}

async function clearWebDeviceLic() {
  await saveWebDeviceLic('');
}

async function ensureWebDeviceVaultReady() {
  if (_webDeviceFp) return;
  if (!_webDeviceVaultPromise) {
    _webDeviceVaultPromise = (async () => {
      _webDeviceFp = await computeWebHardwareFingerprint();
      let lsTok = '';
      try { lsTok = String(localStorage.getItem(WEB_DEVICE_LIC_LS_KEY) || '').trim(); } catch (e) {}
      let idbTok = '';
      try { idbTok = await readIdbDeviceLic(); } catch (e) {}
      const best = lsTok || idbTok || '';
      _webDeviceLicToken = best;
      if (best && !lsTok) { try { localStorage.setItem(WEB_DEVICE_LIC_LS_KEY, best); } catch (e) {} }
      if (best && !idbTok) { try { await writeIdbDeviceLic(best); } catch (e) {} }
    })().catch(() => {});
  }
  await _webDeviceVaultPromise;
}

function getSafeLocalStorageConfig(cfg) {
  const src = cfg || {};
  return {
    baseUrl: src.baseUrl || 'https://platform.turbo.info',
    mainClientCode: src.mainClientCode || 0,
    subSender: src.subSender || '',
    followPhone: src.followPhone || '',
    shipmentType: src.shipmentType ?? 1,
    openPkg: src.openPkg ?? 1,
    minAddrLen: src.minAddrLen || 15,
    autoFixPrices: src.autoFixPrices !== false,
    smartLearnPrices: src.smartLearnPrices !== false,
    deductPaid: !!src.deductPaid,
    sendConcurrency: src.sendConcurrency || 12,
    priceRulesVersion: src.priceRulesVersion || 2,
    priceRules: Array.isArray(src.priceRules) ? src.priceRules : [],
    customRegionRules: Array.isArray(src.customRegionRules) ? src.customRegionRules : []
  };
}

function wipeSensitiveClientStateOnLock() {
  _authVault.token = '';
  _authVault.unlocked = false;
  _authVault.role = 'staff';
  _authVault.username = '';
  _authVault.postLoginDone = false;
  currentAuthSession = { unlocked: false, role: 'staff', username: '', loginAt: '' };
  try { sessionStorage.removeItem(AUTH_TAB_TOKEN_KEY); } catch (e) {}
  try { localStorage.removeItem('smart_shipping_auth_session_v1'); } catch (e) {}
  if (typeof APP_CONFIG === 'object' && APP_CONFIG) {
    delete APP_CONFIG.apiKey;
    delete APP_CONFIG.turboPassword;
    delete APP_CONFIG.turboEmail;
    delete APP_CONFIG.auth;
  }
  _dbLoaded = false;
  SERVER_DB = { version: 2, placesEngineVersion: 2, updatedAt: '', walletTransactions: [], courierRows: [], settlementState: null, lastSession: null, sentRegistry: {}, offlineQueue: [], learnedPriceRules: [], learnedPlaceRules: [], knownSalesReps: [], turboLiveCache: null, turboReturnsCache: null, minedTurboMissionSigs: {} };
  walletTransactions = [];
  courierRows = [];
  convertedRows = [];
  rawSourceRows = [];
  offlineQueue = [];
  turboPortalToken = '';
  turboLiveMissions = [];
  turboMissionDetailsMap = {};
  turboLiveCouriers = [];
  if (typeof resetTurboCompareAndReturnsOnLock === 'function') resetTurboCompareAndReturnsOnLock();
  if (typeof document !== 'undefined' && document.body) {
    document.body.classList.add('auth-locked');
    document.getElementById('authGateOverlay')?.classList.remove('hidden');
  }
}

if (typeof window !== 'undefined' && typeof window.fetch === 'function') {
  const _origFetch = window.fetch.bind(window);
  window.fetch = async function (input, init) {
    const urlStr = typeof input === 'string' ? input : (input && input.url ? input.url : '');
    const isLocalApi = urlStr.startsWith('/api/') || (API_BASE && urlStr.startsWith(API_BASE + '/api/'));
    if (isLocalApi) {
      const nextInit = Object.assign({}, init || {});
      const headers = new Headers(nextInit.headers || {});
      const tok = getAuthSessionToken();
      if (tok && !headers.has('X-Auth-Token')) {
        headers.set('X-Auth-Token', tok);
      }
      if (_webDeviceFp && !headers.has('X-Device-FP')) {
        headers.set('X-Device-FP', _webDeviceFp);
      }
      const isLicAwareRoute = urlStr.includes('/api/auth/status') || urlStr.includes('/api/auth/login') || urlStr.includes('/api/license/');
      if (_webDeviceLicToken && isLicAwareRoute && !headers.has('X-Device-Lic')) {
        headers.set('X-Device-Lic', _webDeviceLicToken);
      }
      nextInit.headers = headers;
      const resp = await _origFetch(input, nextInit);
      const isPublicAuth = urlStr.includes('/api/auth/') || urlStr.includes('/api/license/') || urlStr.includes('/api/ping') || urlStr.includes('/api/net-check') || urlStr.includes('/api/exit');
      if (resp.status === 401 && !isPublicAuth && _authVault.unlocked) {
        wipeSensitiveClientStateOnLock();
        refreshAuthGateFromServer();
        showToast('🔒 انتهت صلاحية الجلسة — يرجى تسجيل الدخول مرة أخرى', '#dc2626');
      } else if (resp.status === 403 && !isPublicAuth && _authVault.unlocked) {
        try {
          const clone = resp.clone();
          const j = await clone.json();
          if (j && j.licenseRequired) {
            clearWebDeviceLic();
            wipeSensitiveClientStateOnLock();
            refreshAuthGateFromServer();
            showToast('🔑 تم إيقاف أو تغيير سيريال التفعيل — أدخل سيريالاً صالحاً', '#dc2626');
          }
        } catch (e) {}
      }
      return resp;
    }
    return _origFetch(input, init);
  };
}

async function fetchWithTimeout(url, options, timeoutMs) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs || 18000);
  try {
    const opts = Object.assign({}, options || {}, { signal: ctrl.signal });
    return await fetch(url, opts);
  } finally {
    clearTimeout(timer);
  }
}

function isLoopbackDesktopHost() {
  if (typeof location === 'undefined') return true;
  if (location.protocol === 'file:') return true;
  return location.hostname === '127.0.0.1' || location.hostname === 'localhost';
}

async function ensureDesktopBackendAlive() {
  try {
    const r = await fetchWithTimeout(API_BASE + '/api/ping', { cache: 'no-store' }, 2500);
    if (r.ok) {
      isDesktopServerAlive = true;
      return true;
    }
  } catch (e) {}

  if (!isLoopbackDesktopHost()) {
    isDesktopServerAlive = false;
    return false;
  }

  const candidates = Array.from({ length: 10 }, (_, i) => 'http://127.0.0.1:' + (48921 + i));
  const checks = await Promise.all(candidates.map(async base => {
    try {
      const r = await fetchWithTimeout(base + '/api/ping', { cache: 'no-store' }, 1200);
      if (r.ok) return base;
    } catch (e) {}
    return null;
  }));
  const found = checks.find(Boolean);
  if (found) {
    API_BASE = (location.origin === found) ? '' : found;
    isDesktopServerAlive = true;
    return true;
  }
  isDesktopServerAlive = false;
  return false;
}

let rawSourceRows = [];
let convertedRows = [];
let activeFilter = 'all';
let isOnlineNow = navigator.onLine;
let offlineQueue = [];
let learnedPriceRules = [];
let learnedPlaceRules = [];
var LEARNED_PLACES_KEY = 'smart_shipping_learned_places_v1';

function showToast(msg, bg = '#1e293b') {
  const t = document.getElementById('toastBox');
  t.textContent = msg;
  t.style.background = bg;
  t.classList.remove('hidden');
  clearTimeout(window._toastTimer);
  window._toastTimer = setTimeout(() => t.classList.add('hidden'), 4200);
}

// Theme Management
function applyTheme(theme) {
  document.documentElement.setAttribute('data-theme', theme);
  const btn = document.getElementById('themeToggleBtn');
  if (btn) btn.textContent = theme === 'dark' ? '☀️' : '🌙';
  localStorage.setItem('smart_shipping_theme', theme);
}

function toggleTheme() {
  const cur = document.documentElement.getAttribute('data-theme') || 'light';
  applyTheme(cur === 'dark' ? 'light' : 'dark');
}

// ================= UNIFIED PERMANENT DISK DATABASE ENGINE =================
let SERVER_DB = {
  version: 2,
  placesEngineVersion: 2,
  updatedAt: '',
  walletTransactions: [],
  courierRows: [],
  settlementState: null,
  lastSession: null,
  sentRegistry: {},
  offlineQueue: [],
  learnedPriceRules: [],
  learnedPlaceRules: [],
  knownSalesReps: [],
  turboLiveCache: null,
  turboReturnsCache: null,
  minedTurboMissionSigs: {}
};
let _dbSaveTimer = null;
let _dbLoaded = false;

function updateDbStatusBadge(state, detail) {
  const badge = document.getElementById('dbSaveStatusBadge');
  if (!badge) return;
  if (state === 'saving') {
    badge.className = 'mini-badge badge-info';
    badge.textContent = '⏳ جاري حفظ التعديلات على الجهاز...';
  } else if (state === 'error') {
    badge.className = 'mini-badge badge-warn';
    badge.textContent = '⚠️ محفوظ مؤقتاً بالمتصفح (تأكد من تشغيل البرنامج)';
  } else {
    badge.className = 'mini-badge badge-ok';
    badge.textContent = '💾 محفوظ تلقائياً على القرص' + (detail ? ' • ' + detail : '');
  }
}

async function loadDatabaseFromDisk() {
  let diskData = null;
  try {
    const resp = await fetch(API_BASE + '/api/database');
    if (resp.ok) {
      diskData = await resp.json();
    }
  } catch (e) {}

  if (diskData && typeof diskData === 'object') {
    SERVER_DB.version = diskData.version || 2;
    SERVER_DB.placesEngineVersion = Number(diskData.placesEngineVersion) || 1;
    SERVER_DB.updatedAt = diskData.updatedAt || '';
    SERVER_DB.walletTransactions = Array.isArray(diskData.walletTransactions) ? diskData.walletTransactions : [];
    SERVER_DB.courierRows = Array.isArray(diskData.courierRows) ? diskData.courierRows : [];
    SERVER_DB.settlementState = (diskData.settlementState && typeof diskData.settlementState === 'object') ? diskData.settlementState : null;
    SERVER_DB.lastSession = (diskData.lastSession && Array.isArray(diskData.lastSession.rows)) ? diskData.lastSession : null;
    SERVER_DB.sentRegistry = (diskData.sentRegistry && typeof diskData.sentRegistry === 'object') ? diskData.sentRegistry : {};
    SERVER_DB.offlineQueue = Array.isArray(diskData.offlineQueue) ? diskData.offlineQueue : [];
    SERVER_DB.learnedPriceRules = Array.isArray(diskData.learnedPriceRules) ? diskData.learnedPriceRules : [];
    SERVER_DB.learnedPlaceRules = Array.isArray(diskData.learnedPlaceRules) ? diskData.learnedPlaceRules : [];
    SERVER_DB.knownSalesReps = Array.isArray(diskData.knownSalesReps) ? diskData.knownSalesReps : [];
    SERVER_DB.turboLiveCache = (diskData.turboLiveCache && typeof diskData.turboLiveCache === 'object') ? diskData.turboLiveCache : null;
    SERVER_DB.turboReturnsCache = (diskData.turboReturnsCache && typeof diskData.turboReturnsCache === 'object') ? diskData.turboReturnsCache : null;
    SERVER_DB.minedTurboMissionSigs = (diskData.minedTurboMissionSigs && typeof diskData.minedTurboMissionSigs === 'object') ? diskData.minedTurboMissionSigs : {};
  }

  // Merge any legacy browser localStorage items using O(1) Map lookup
  let dirtyFromLocal = false;
  try {
    const localWallet = JSON.parse(localStorage.getItem('smart_shipping_wallet_ledger') || '[]');
    if (Array.isArray(localWallet) && localWallet.length > 0) {
      const byIdIdx = new Map();
      const byKeyIdx = new Map();
      for (let i = 0; i < SERVER_DB.walletTransactions.length; i++) {
        const x = SERVER_DB.walletTransactions[i];
        if (!x) continue;
        if (x.id) byIdIdx.set(x.id, i);
        if (x.orderKey) byKeyIdx.set(x.orderKey, i);
      }
      for (const item of localWallet) {
        if (!item) continue;
        const key = item.orderKey || buildOrderLedgerKey(item);
        item.orderKey = key;
        let existingIdx = (item.id && byIdIdx.has(item.id)) ? byIdIdx.get(item.id) : -1;
        if (existingIdx < 0 && key && byKeyIdx.has(key)) existingIdx = byKeyIdx.get(key);
        if (existingIdx < 0) {
          const newIdx = SERVER_DB.walletTransactions.length;
          SERVER_DB.walletTransactions.push(item);
          if (item.id) byIdIdx.set(item.id, newIdx);
          if (key) byKeyIdx.set(key, newIdx);
          dirtyFromLocal = true;
        } else {
          const ex = SERVER_DB.walletTransactions[existingIdx];
          if (String(item.updatedAt || '') > String(ex.updatedAt || '')) {
            SERVER_DB.walletTransactions[existingIdx] = Object.assign({}, ex, item, {
              receiptImg: item.receiptImg || ex.receiptImg || ''
            });
            dirtyFromLocal = true;
          }
        }
      }
    }
  } catch (e) {}

  try {
    const localReg = JSON.parse(localStorage.getItem('smart_shipping_sent_registry_v1') || '{}');
    if (localReg && typeof localReg === 'object') {
      for (const [k, v] of Object.entries(localReg)) {
        if (!SERVER_DB.sentRegistry[k]) {
          SERVER_DB.sentRegistry[k] = v;
          dirtyFromLocal = true;
        }
      }
    }
  } catch (e) {}

  try {
    const localQueue = JSON.parse(localStorage.getItem('smart_shipping_offline_queue') || '[]');
    if (Array.isArray(localQueue) && localQueue.length > 0 && SERVER_DB.offlineQueue.length === 0) {
      SERVER_DB.offlineQueue = localQueue;
      dirtyFromLocal = true;
    }
  } catch (e) {}

  try {
    const localSess = JSON.parse(localStorage.getItem('smart_shipping_session_v1') || 'null');
    if (localSess && Array.isArray(localSess.rows) && localSess.rows.length > 0) {
      if (!SERVER_DB.lastSession || String(localSess.savedAt || '') > String(SERVER_DB.lastSession.savedAt || '')) {
        SERVER_DB.lastSession = localSess;
        dirtyFromLocal = true;
      }
    }
  } catch (e) {}

  walletTransactions = SERVER_DB.walletTransactions;
  courierRows = SERVER_DB.courierRows || [];
  if (SERVER_DB.settlementState && typeof SERVER_DB.settlementState === 'object') {
    settlementState = Object.assign({
      sourceFileName: '',
      deliveredRows: [],
      returnRows: [],
      trxRows: [],
      rawReturnsHeaders: null,
      rawReturnsAoa: null,
      rawTrxAoa: null
    }, SERVER_DB.settlementState);
  }
  offlineQueue = SERVER_DB.offlineQueue;
  learnedPriceRules = Array.isArray(SERVER_DB.learnedPriceRules) ? SERVER_DB.learnedPriceRules : [];
  learnedPlaceRules = Array.isArray(SERVER_DB.learnedPlaceRules) ? SERVER_DB.learnedPlaceRules : [];
  if (typeof invalidateLearnedPlaceLookup === 'function') invalidateLearnedPlaceLookup();
  try {
    const localPlaces = JSON.parse(localStorage.getItem(LEARNED_PLACES_KEY) || '[]');
    if (Array.isArray(localPlaces) && localPlaces.length > 0 && typeof mergeLearnedPlaceRuleIntoMemory === 'function') {
      const beforePlaces = learnedPlaceRules.length;
      for (const lp of localPlaces) {
        if (lp && lp.phrase && lp.gov && lp.area) mergeLearnedPlaceRuleIntoMemory(lp);
      }
      if (learnedPlaceRules.length !== beforePlaces) dirtyFromLocal = true;
    }
  } catch (e) {}
  _dbLoaded = true;

  // Ensure any rows in lastSession are also represented in the permanent ledger
  if (SERVER_DB.lastSession && Array.isArray(SERVER_DB.lastSession.rows)) {
    const beforeLen = walletTransactions.length;
    for (const r of SERVER_DB.lastSession.rows) {
      syncOrderToLedger(r, true);
    }
    if (walletTransactions.length !== beforeLen) dirtyFromLocal = true;
  }

  sortWalletTransactions();
  if (typeof rebuildWalletLookupIndexes === 'function') rebuildWalletLookupIndexes();
  if (typeof restoreTurboLiveCacheFromDb === 'function') {
    const cacheSlimmed = restoreTurboLiveCacheFromDb();
    if (cacheSlimmed) dirtyFromLocal = true;
  }
  if (typeof restoreTurboReturnsCacheFromDb === 'function') {
    restoreTurboReturnsCacheFromDb();
  }

  // Upgrade location engine (v2) only when needed; defer regex compilation until address matching
  const needsPlaceUpgrade = (SERVER_DB.placesEngineVersion < 2) || (learnedPlaceRules.length === 0 && walletTransactions.length > 0);
  if (needsPlaceUpgrade) {
    if (typeof sanitizeAndRescopeLearnedPlaces === 'function') {
      const sanitized = sanitizeAndRescopeLearnedPlaces();
      if (sanitized > 0) dirtyFromLocal = true;
    }
    if (typeof minePlacesFromHistory === 'function') {
      const minedCount = minePlacesFromHistory(true);
      if (minedCount > 0) console.log('Places Brain v2 auto-mined:', minedCount);
    }
    SERVER_DB.placesEngineVersion = 2;
    dirtyFromLocal = true;
  }
  if (typeof rebuildLocationIdLookup === 'function') rebuildLocationIdLookup();
  if (LOCATION_INDEX) LOCATION_INDEX.learnedEntriesDirty = true;

  updateWalletBadgeCount();
  updateCourierBadgeCount();
  updateSettlementBadgeCount();
  if (typeof updateTurboLiveBadgeCount === 'function') updateTurboLiveBadgeCount();
  if (typeof updateTurboReturnsBadgeCount === 'function') updateTurboReturnsBadgeCount();
  if (typeof updatePlacesBadgeCount === 'function') updatePlacesBadgeCount();
  updateDbStatusBadge('ok', walletTransactions.length + ' أوردر مسجل');

  if (dirtyFromLocal) {
    scheduleDbSave();
  }
}

let _lastLocalStorageMirrorMs = 0;

function scheduleDbSave() {
  clearTimeout(_dbSaveTimer);
  _dbSaveTimer = setTimeout(() => { saveDatabaseToDisk(true); }, 450);
}

async function saveDatabaseToDisk(immediate) {
  if (!_authVault.unlocked || !_dbLoaded) return false;
  if (!immediate) {
    scheduleDbSave();
    return;
  }
  clearTimeout(_dbSaveTimer);
  _dbSaveTimer = null;

  SERVER_DB.updatedAt = new Date().toISOString();
  SERVER_DB.walletTransactions = walletTransactions;
  SERVER_DB.courierRows = courierRows;
  SERVER_DB.settlementState = settlementState;
  SERVER_DB.offlineQueue = offlineQueue;
  SERVER_DB.learnedPriceRules = learnedPriceRules;
  SERVER_DB.learnedPlaceRules = learnedPlaceRules;
  SERVER_DB.knownSalesReps = getAllKnownSalesNames();

  updateWalletBadgeCount();
  updateCourierBadgeCount();
  updateSettlementBadgeCount();
  if (typeof updatePlacesBadgeCount === 'function') updatePlacesBadgeCount();

  // Mirror lightweight backup to localStorage throttled (max once per 20s to avoid UI jank)
  const nowMs = Date.now();
  if (nowMs - _lastLocalStorageMirrorMs > 20000) {
    _lastLocalStorageMirrorMs = nowMs;
    try {
      localStorage.setItem(LEARNED_PLACES_KEY, JSON.stringify(learnedPlaceRules));
    } catch (e) {}
    try {
      const slimWallet = walletTransactions.slice(0, 600).map(t => {
        if (t.receiptImg && t.receiptImg.startsWith('data:')) {
          return Object.assign({}, t, { receiptImg: '' });
        }
        return t;
      });
      localStorage.setItem('smart_shipping_wallet_ledger', JSON.stringify(slimWallet));
    } catch (e) {}
  }

  updateDbStatusBadge('saving');
  try {
    const resp = await fetch(API_BASE + '/api/database', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(SERVER_DB)
    });
    if (resp.ok) {
      const resJson = await resp.json();
      if (resJson && resJson.success) {
        const tm = new Date().toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' });
        updateDbStatusBadge('ok', 'آخر حفظ ' + tm + ' (' + walletTransactions.length + ' سجل)');
        return true;
      }
    }
    updateDbStatusBadge('error');
  } catch (e) {
    updateDbStatusBadge('error');
  }
  return false;
}

// Keepalive connection to local desktop server so it never closes while window is open
function startDesktopKeepAlive() {
  const isDesktopLocal = isLoopbackDesktopHost();
  if (!isDesktopLocal) {
    isDesktopServerAlive = navigator.onLine !== false;
    window.addEventListener('beforeunload', () => {
      try {
        if (_dbLoaded && _authVault.unlocked) {
          if (convertedRows.length > 0) {
            SERVER_DB.lastSession = { savedAt: new Date().toISOString(), rows: convertedRows };
          }
          SERVER_DB.updatedAt = new Date().toISOString();
          SERVER_DB.walletTransactions = walletTransactions;
          SERVER_DB.courierRows = courierRows;
          SERVER_DB.settlementState = settlementState;
          SERVER_DB.offlineQueue = offlineQueue;
          SERVER_DB.learnedPriceRules = learnedPriceRules;
          const blob = new Blob([JSON.stringify(SERVER_DB)], { type: 'application/json' });
          if (navigator.sendBeacon) navigator.sendBeacon(API_BASE + '/api/database', blob);
        }
      } catch (e) {}
    });
    return;
  }

  const sendPing = () => {
    fetch(API_BASE + '/api/ping', { cache: 'no-store' })
      .then(r => {
        if (r && r.ok) {
          if (!isDesktopServerAlive) {
            isDesktopServerAlive = true;
            updateNetStatusUI();
            if (_dbLoaded) saveDatabaseToDisk(true);
          }
        }
      })
      .catch(() => {});
  };

  setInterval(sendPing, 5000);

  // Dedicated Web Worker timer resists Chromium background/minimized window throttling
  try {
    const workerCode = "setInterval(function(){ postMessage('t'); }, 8000);";
    const wBlob = new Blob([workerCode], { type: 'application/javascript' });
    const wUrl = URL.createObjectURL(wBlob);
    const keepWorker = new Worker(wUrl);
    keepWorker.onmessage = sendPing;
    window._keepAliveWorker = keepWorker;
  } catch (e) {}

  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) sendPing();
  });
  window.addEventListener('focus', sendPing);

  // Flush any pending DB changes to disk BEFORE notifying backend to exit
  window.addEventListener('beforeunload', () => {
    try {
      if (_dbLoaded) {
        if (convertedRows.length > 0) {
          SERVER_DB.lastSession = { savedAt: new Date().toISOString(), rows: convertedRows };
        }
        SERVER_DB.updatedAt = new Date().toISOString();
        SERVER_DB.walletTransactions = walletTransactions;
        SERVER_DB.courierRows = courierRows;
        SERVER_DB.settlementState = settlementState;
        SERVER_DB.offlineQueue = offlineQueue;
        SERVER_DB.learnedPriceRules = learnedPriceRules;
        const blob = new Blob([JSON.stringify(SERVER_DB)], { type: 'application/json' });
        if (navigator.sendBeacon) {
          navigator.sendBeacon(API_BASE + '/api/database', blob);
        }
      }
    } catch (e) {}
    try {
      if (navigator.sendBeacon) {
        navigator.sendBeacon(API_BASE + '/api/exit');
      } else {
        fetch(API_BASE + '/api/exit', { method: 'POST', keepalive: true }).catch(() => {});
      }
    } catch (e) {}
  });
}

// Online / Offline Detection & Auto-Sync
async function checkNetworkAndAutoSync() {
  const wasServerDown = !isDesktopServerAlive;
  let online = navigator.onLine;
  if (!isLoopbackDesktopHost()) {
    isDesktopServerAlive = online;
  } else if (online) {
    try {
      const r = await fetchWithTimeout(API_BASE + '/api/net-check', { cache: 'no-store' }, 3500);
      if (r.ok) {
        isDesktopServerAlive = true;
        const d = await r.json();
        online = !!d.online;
      }
    } catch (e) {
      const found = await ensureDesktopBackendAlive();
      if (found) {
        try {
          const r2 = await fetchWithTimeout(API_BASE + '/api/net-check', { cache: 'no-store' }, 3500);
          if (r2.ok) {
            const d2 = await r2.json();
            online = !!d2.online;
          }
        } catch (e2) {}
      }
    }
  }
  const wasOffline = !isOnlineNow;
  isOnlineNow = online;
  updateNetStatusUI();

  if (wasServerDown && isDesktopServerAlive && _dbLoaded) {
    saveDatabaseToDisk(true);
  }

  if (isOnlineNow && wasOffline && isDesktopServerAlive) {
    showToast('🌐 عاد الاتصال بالإنترنت! جاري المزامنة التلقائية...', '#059669');
    await syncRegionsFromApi(true);
    if (offlineQueue.length > 0) {
      await flushOfflineQueue();
    }
    autoRetryTransientFailures();
  }
}

function updateNetStatusUI() {
  const pill = document.getElementById('netStatusPill');
  const txt = document.getElementById('netStatusText');
  if (!pill || !txt) return;
  const totalAreas = Object.values(TURBO_DB).reduce((acc, g) => acc + (g.areas ? g.areas.length : 0), 0);
  if (!isDesktopServerAlive) {
    pill.className = 'net-pill offline';
    txt.textContent = '⚠️ السيرفر المحلي متوقف • شغّل Smart_Shipping_Desktop.exe';
  } else if (isOnlineNow) {
    pill.className = 'net-pill online';
    txt.textContent = \`متصل بالإنترنت • \${totalAreas.toLocaleString()} منطقة محدثة\`;
  } else {
    pill.className = 'net-pill offline';
    txt.textContent = \`وضع أوفلاين (يعمل بدون نت • \${totalAreas.toLocaleString()} منطقة مخزنة)\`;
  }
  renderOfflineQueueBanner();
}

function loadOfflineQueue() {
  if (Array.isArray(SERVER_DB.offlineQueue)) {
    offlineQueue = SERVER_DB.offlineQueue;
  }
  renderOfflineQueueBanner();
}

function saveOfflineQueue() {
  SERVER_DB.offlineQueue = offlineQueue;
  try {
    localStorage.setItem('smart_shipping_offline_queue', JSON.stringify(offlineQueue));
  } catch (e) {}
  renderOfflineQueueBanner();
  scheduleDbSave();
}

function renderOfflineQueueBanner() {
  const banner = document.getElementById('offlineQueueBanner');
  const cnt = document.getElementById('queueCountText');
  if (!banner || !cnt) return;
  if (offlineQueue.length > 0) {
    cnt.textContent = offlineQueue.length;
    banner.classList.remove('hidden');
  } else {
    banner.classList.add('hidden');
  }
}

function clearOfflineQueue() {
  offlineQueue = [];
  saveOfflineQueue();
  showToast('تم مسح طابور الإرسال الأوفلاين', '#475569');
}

async function flushOfflineQueue() {
  if (offlineQueue.length === 0) return;
  if (!isOnlineNow) {
    showToast('⚠️ لا يوجد اتصال بالإنترنت حالياً، سيبقى الطابور محفوظاً لحين توفر النت', '#d97706');
    return;
  }
  const backendOk = await ensureDesktopBackendAlive();
  if (!backendOk) {
    showToast('⚠️ السيرفر المحلي للبرنامج متوقف — افتح البرنامج من Smart_Shipping_Desktop.exe لإرسال الطابور', '#dc2626');
    return;
  }
  const toSend = [...offlineQueue];
  offlineQueue = [];
  saveOfflineQueue();
  let okCount = 0;
  let qNext = 0;
  const failedPayloads = [];
  const qWorkerCount = Math.min(4, toSend.length);
  await Promise.all(Array.from({ length: qWorkerCount }, async () => {
    while (qNext < toSend.length) {
      const idx = qNext++;
      const payload = toSend[idx];
      try {
        const resp = await fetchWithTimeout(API_BASE + '/api/add-order', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        }, 20000);
        const resJson = await resp.json();
        const isSuccess = (resJson && (resJson.success === 1 || resJson.success === true || (resJson.status === 200 && !resJson.error_msg && !resJson.errors)));
        if (resp.ok && isSuccess) {
          okCount++;
          const qRow = convertedRows.find(x => x.apiStatus === 'queued' && x.phone1 === payload.phone1 && String(x.inv || '') === String(payload.invoice_number || ''));
          if (qRow) {
            const qd = resJson.data || {};
            const qCode = resJson.code || resJson.order_id || resJson.id || qd.code || qd.id || '';
            qRow.apiStatus = 'sent';
            qRow.apiCode = qCode;
            qRow.apiMessage = qCode ? '(#' + qCode + ')' : '';
            qRow.sentAt = new Date().toISOString();
            registerSentOrder(qRow, qCode, { deferDiskSave: true });
            syncOrderToLedger(qRow, true);
          }
        } else {
          failedPayloads.push(payload);
        }
      } catch (e) {
        failedPayloads.push(payload);
      }
    }
  }));
  for (const fp of failedPayloads) offlineQueue.push(fp);
  saveOfflineQueue();
  await saveDatabaseToDisk(true);
  if (convertedRows.length) renderTable();
  if (okCount > 0) {
    showToast(\`✅ تمت مزامنة وإرسال \${okCount} أوردر من الطابور بسرعة!\`, '#059669');
  }
}

async function completePostLoginBoot() {
  if (_authVault.postLoginDone) return;
  _authVault.postLoginDone = true;

  try {
    const savedLocal = localStorage.getItem('smart_shipping_config_v2');
    if (savedLocal) {
      const parsedLocal = JSON.parse(savedLocal);
      delete parsedLocal.apiKey;
      delete parsedLocal.turboPassword;
      delete parsedLocal.auth;
      APP_CONFIG = Object.assign({}, APP_CONFIG, parsedLocal);
    }
  } catch (e) {}

  await Promise.all([
    loadDatabaseFromDisk(),
    (async () => {
      try {
        const resp = await fetch(API_BASE + '/api/config');
        if (resp.ok) {
          const serverCfg = await resp.json();
          APP_CONFIG = Object.assign({}, APP_CONFIG, serverCfg);
        }
      } catch (e) {}
    })()
  ]);

  if (APP_CONFIG.mainClientCode === 1 || APP_CONFIG.mainClientCode === '1') {
    APP_CONFIG.mainClientCode = 0;
  }

  loadOfflineQueue();
  checkSavedSession();
  await mergeAndUpgradePriceMemory();

  if (!TURBO_DB || Object.keys(TURBO_DB).length === 0) {
    try {
      const regResp = await fetch(API_BASE + '/api/regions');
      if (regResp.ok) {
        const fullReg = await regResp.json();
        if (fullReg && Object.keys(fullReg).length > 0) {
          const nextDb = {};
          for (const [g, info] of Object.entries(fullReg)) {
            nextDb[g] = {
              id: info.id,
              areas: (info.areas || []).filter(a => {
                const nm = String(a.name || '').trim();
                return nm && nm !== 'nan' && !/^\\d+$/.test(nm);
              }).map(a => [
                String(a.name).trim(),
                a.status === 'مغطاة' ? 1 : (a.status === 'نقطة تسليم' ? 2 : 0),
                a.id
              ])
            };
          }
          TURBO_DB = nextDb;
          if (typeof _validAreaCache !== 'undefined' && _validAreaCache) _validAreaCache.clear();
          if (typeof LOCATION_INDEX !== 'undefined' && LOCATION_INDEX) {
            LOCATION_INDEX.staticBuilt = false;
            LOCATION_INDEX.learnedEntriesDirty = true;
          }
          if (typeof rebuildLocationIdLookup === 'function') rebuildLocationIdLookup();
        }
      }
    } catch (e) {}
  }

  applyConfigToToolbar();
  updateNavbarProfileUI();
  refreshSalesFilterSelects();
  if (typeof updatePlacesBadgeCount === 'function') updatePlacesBadgeCount();

  try {
    const savedView = localStorage.getItem('smart_shipping_active_view');
    if (savedView && ['orders', 'turbo_live', 'turbo_compare', 'turbo_returns', 'couriers', 'settlements', 'wallet'].includes(savedView) && savedView !== 'orders') {
      switchMainView(savedView);
    }
  } catch (e) {}

  checkNetworkAndAutoSync().then(() => {
    const lastSyncDate = localStorage.getItem('smart_shipping_last_sync_date');
    const todayStr = new Date().toISOString().slice(0, 10);
    if (isOnlineNow && lastSyncDate !== todayStr) {
      syncRegionsFromApi(true);
    }
  }).catch(() => {});
}

async function initApp() {
  const savedTheme = localStorage.getItem('smart_shipping_theme') || 'light';
  applyTheme(savedTheme);

  const isFileProto = (typeof location !== 'undefined' && location.protocol === 'file:');
  if (isFileProto) {
    document.getElementById('authFileBlockNotice')?.classList.remove('hidden');
    document.getElementById('serialGatePanel')?.classList.add('hidden');
    document.getElementById('loginGatePanel')?.classList.add('hidden');
    return;
  }

  startDesktopKeepAlive();
  const gateOk = await initAuthGate();
  if (!gateOk) {
    const okBackend = await ensureDesktopBackendAlive();
    if (!okBackend) {
      const errEl = document.getElementById('authLoginError');
      if (errEl) {
        errEl.textContent = '⚠️ السيرفر المحلي متوقف — افتح البرنامج من Smart_Shipping_Desktop.exe';
        errEl.classList.remove('hidden');
      }
      updateNetStatusUI();
      return;
    }
    await initAuthGate();
  }

  window.addEventListener('online', () => { if (_authVault.unlocked) checkNetworkAndAutoSync(); });
  window.addEventListener('offline', () => { isOnlineNow = false; updateNetStatusUI(); });
  setInterval(() => { if (_authVault.unlocked) checkNetworkAndAutoSync(); }, 15000);
}

function getConfiguredConcurrency() {
  const sel = document.getElementById('sendSpeedSelect');
  const raw = sel && sel.value ? Number(sel.value) : Number(APP_CONFIG.sendConcurrency);
  const val = raw || 12;
  return Math.max(1, Math.min(24, val));
}

function applyConfigToToolbar() {
  document.getElementById('subSender').value = APP_CONFIG.subSender || '';
  document.getElementById('followPhone').value = APP_CONFIG.followPhone || '';
  document.getElementById('shipmentType').value = String(APP_CONFIG.shipmentType ?? 1);
  document.getElementById('openPkg').value = String(APP_CONFIG.openPkg ?? 1);
  document.getElementById('autoPriceFixToggle').value = APP_CONFIG.autoFixPrices !== false ? 'on' : 'off';
  if (document.getElementById('smartLearnToggle')) {
    document.getElementById('smartLearnToggle').value = APP_CONFIG.smartLearnPrices !== false ? 'on' : 'off';
  }
  document.getElementById('deductPaidToggle').value = APP_CONFIG.deductPaid ? 'on' : 'off';
  const spd = String(Math.max(1, Math.min(24, Number(APP_CONFIG.sendConcurrency) || 12)));
  if (document.getElementById('sendSpeedSelect')) {
    document.getElementById('sendSpeedSelect').value = spd;
  }
  BULK_SEND_CONCURRENCY = Number(spd) || 12;
}

async function saveCurrentConfig() {
  if (!_authVault.unlocked) return;
  APP_CONFIG.subSender = document.getElementById('subSender').value.trim();
  APP_CONFIG.followPhone = document.getElementById('followPhone').value.trim();
  APP_CONFIG.shipmentType = Number(document.getElementById('shipmentType').value);
  APP_CONFIG.openPkg = Number(document.getElementById('openPkg').value);
  APP_CONFIG.autoFixPrices = document.getElementById('autoPriceFixToggle').value === 'on';
  if (document.getElementById('smartLearnToggle')) {
    APP_CONFIG.smartLearnPrices = document.getElementById('smartLearnToggle').value === 'on';
  }
  APP_CONFIG.deductPaid = document.getElementById('deductPaidToggle').value === 'on';
  if (document.getElementById('sendSpeedSelect')) {
    const c = Math.max(1, Math.min(24, Number(document.getElementById('sendSpeedSelect').value) || 12));
    APP_CONFIG.sendConcurrency = c;
    BULK_SEND_CONCURRENCY = c;
  }
  APP_CONFIG.learnedPriceRules = learnedPriceRules;
  APP_CONFIG.knownSalesReps = getAllKnownSalesNames();

  try {
    localStorage.setItem('smart_shipping_config_v2', JSON.stringify(getSafeLocalStorageConfig(APP_CONFIG)));
    localStorage.setItem('smart_shipping_learned_prices_v1', JSON.stringify(learnedPriceRules));
  } catch (e) {}
  try {
    const payload = Object.assign({}, APP_CONFIG);
    delete payload.auth;
    delete payload.hasTurboPassword;
    await fetch(API_BASE + '/api/config', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
  } catch (e) {}
}

// ================= UNIFIED AUTH GATE, USER PROFILE & DYNAMIC SALES ENGINE =================
let _lockoutTimerHandle = null;

function getAuthConfig() {
  const cur = (APP_CONFIG && APP_CONFIG.auth && typeof APP_CONFIG.auth === 'object') ? APP_CONFIG.auth : {};
  const def = {
    enabled: true,
    unifiedUsername: 'staff',
    adminUsername: 'admin',
    profile: {
      displayName: 'Admin',
      title: 'المدير العام',
      avatarEmoji: '👑'
    },
    staffProfile: {
      displayName: 'فريق العمل الموحد',
      title: 'تشغيل الأوردرات والمناديب',
      avatarEmoji: '👤'
    }
  };
  return {
    enabled: true,
    unifiedUsername: String(cur.unifiedUsername || def.unifiedUsername).trim() || def.unifiedUsername,
    adminUsername: String(cur.adminUsername || def.adminUsername).trim() || def.adminUsername,
    profile: Object.assign({}, _authVault.profile || def.profile, cur.profile || {}),
    staffProfile: Object.assign({}, _authVault.staffProfile || def.staffProfile, cur.staffProfile || {})
  };
}

function toggleAuthPassVisibility(inputId, btn) {
  const inp = document.getElementById(inputId);
  if (!inp) return;
  if (inputId === 'authLoginPass' && inp.dataset.usingSaved === '1') {
    showToast('🔐 كلمة المرور المحفوظة مشفرة ومحمية — اكتب كلمة مرور جديدة لتغييرها', '#0284c7');
    return;
  }
  const toText = inp.type === 'password';
  inp.type = toText ? 'text' : 'password';
  if (btn) btn.textContent = toText ? '🙈' : '👁️';
}

function onAuthPassFocus(inp) {
  if (inp && inp.dataset.usingSaved === '1') {
    try { inp.select(); } catch (e) {}
  }
}

function onAuthFieldInput(kind) {
  const passEl = document.getElementById('authLoginPass');
  if (!passEl) return;
  if (passEl.dataset.usingSaved === '1') {
    passEl.dataset.usingSaved = '';
    if (kind === 'user') passEl.value = '';
    document.getElementById('authSavedHintBadge')?.classList.add('hidden');
  }
}

function attachAuthLockObserver() {
  if (_authVault.observerAttached || typeof MutationObserver === 'undefined' || typeof document === 'undefined') return;
  _authVault.observerAttached = true;
  const enforce = () => {
    if (_authVault.unlocked) return;
    if (!document.body.classList.contains('auth-locked')) {
      document.body.classList.add('auth-locked');
    }
    const ov = document.getElementById('authGateOverlay');
    if (ov) {
      if (ov.classList.contains('hidden')) ov.classList.remove('hidden');
      if (ov.style.display === 'none') ov.style.display = 'flex';
      if (ov.style.visibility === 'hidden') ov.style.visibility = 'visible';
    }
  };
  try {
    const obs = new MutationObserver(enforce);
    obs.observe(document.body, { attributes: true, childList: true, attributeFilter: ['class', 'style'] });
    const ov = document.getElementById('authGateOverlay');
    if (ov) obs.observe(ov, { attributes: true, attributeFilter: ['class', 'style'] });
  } catch (e) {}
}

let _serialLockoutTimerHandle = null;
let _lastGeneratedSerialsClipboard = '';

function formatSerialKeyInputLive(inp) {
  if (!inp) return;
  const raw = String(inp.value || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  let body = raw;
  let prefix = '';
  if (body.startsWith('SSP')) {
    prefix = 'SSP';
    body = body.slice(3);
  }
  const chunks = [];
  for (let i = 0; i < body.length && i < 16; i += 4) {
    chunks.push(body.slice(i, i + 4));
  }
  const formatted = prefix ? (chunks.length ? (prefix + '-' + chunks.join('-')) : prefix) : chunks.join('-');
  if (inp.value !== formatted) inp.value = formatted;
}

function updateActiveLicenseBadges(serialId, serialHint, placeBound) {
  const baseTxt = serialHint ? ('🔑 ' + serialHint + (serialId ? ' (' + serialId + ')' : '')) : '🔑 مرخّص';
  const txt = (placeBound && !isLoopbackDesktopHost()) ? (baseTxt + ' • 📍 بصمة الجهاز والمكان محفوظة') : baseTxt;
  const el1 = document.getElementById('authActiveSerialText');
  if (el1) el1.textContent = txt;
  const el2 = document.getElementById('footerActiveSerialBadge');
  if (el2) el2.textContent = baseTxt;
  const el3 = document.getElementById('upLicenseActiveBadge');
  if (el3) el3.textContent = baseTxt;
}

function applyAuthStatusToLoginUI(statusData) {
  const data = statusData || {};
  _authVault.bootId = data.bootId || '';
  _authVault.licensed = !!data.licensed;
  _authVault.activeSerialId = data.activeSerialId || '';
  _authVault.activeSerialHint = data.activeSerialHint || '';
  _authVault.placeBound = !!data.placeBound;
  _authVault.hasSavedCreds = !!data.hasSavedCreds;
  _authVault.savedUsername = data.savedUsername || '';
  if (data.profile) _authVault.profile = data.profile;
  if (data.staffProfile) _authVault.staffProfile = data.staffProfile;

  if (data.licensed && data.deviceLicToken) {
    saveWebDeviceLic(data.deviceLicToken);
  } else if (data.success && !data.licensed) {
    clearWebDeviceLic();
  }

  const bindNoteEl = document.getElementById('serialGateBindingNote');
  if (bindNoteEl) {
    bindNoteEl.textContent = isLoopbackDesktopHost()
      ? 'التفعيل مشفّر بـ PBKDF2-HMAC-SHA256 ومرتبط ببصمة هذا الجهاز عبر Windows DPAPI'
      : 'التفعيل مشفّر بـ PBKDF2-HMAC-SHA256 ويحفظ بصمة الجهاز والمكان تلقائياً (لا يُطلب مجدداً على نفس الجهاز)';
  }

  const serialPanel = document.getElementById('serialGatePanel');
  const loginPanel = document.getElementById('loginGatePanel');
  const subEl = document.getElementById('authGateSubtitle');

  if (!_authVault.licensed) {
    serialPanel?.classList.remove('hidden');
    loginPanel?.classList.add('hidden');
    if (subEl) subEl.textContent = 'تفعيل البرنامج بالسيريال (Serial Activation) • Sender Shipping Pro v6.0';
    const sInp = document.getElementById('serialKeyInput');
    const sBtn = document.getElementById('serialActivateBtn');
    const sErr = document.getElementById('serialGateError');
    clearInterval(_serialLockoutTimerHandle);
    let sRem = Number(data.serialLockoutSeconds) || 0;
    if (sRem > 0 && sBtn && sErr) {
      const tickS = () => {
        if (sRem <= 0) {
          clearInterval(_serialLockoutTimerHandle);
          sBtn.disabled = false;
          sErr.classList.add('hidden');
          return;
        }
        sBtn.disabled = true;
        sErr.textContent = '🔒 تم حظر محاولات التفعيل مؤقتاً — أعد المحاولة خلال ' + sRem + ' ثانية';
        sErr.classList.remove('hidden');
        sRem--;
      };
      tickS();
      _serialLockoutTimerHandle = setInterval(tickS, 1000);
    } else if (sInp) {
      setTimeout(() => sInp.focus(), 60);
    }
    return;
  }

  serialPanel?.classList.add('hidden');
  loginPanel?.classList.remove('hidden');
  if (subEl) subEl.textContent = 'الخطوة 2: تسجيل الدخول باليوزر وكلمة المرور • Sender Shipping Pro v6.0';
  updateActiveLicenseBadges(_authVault.activeSerialId, _authVault.activeSerialHint, _authVault.placeBound);

  const uEl = document.getElementById('authLoginUser');
  const pEl = document.getElementById('authLoginPass');
  const remEl = document.getElementById('authRememberPassCheck');
  const hintEl = document.getElementById('authSavedHintBadge');
  const submitBtn = document.getElementById('authLoginSubmitBtn');
  const errEl = document.getElementById('authLoginError');

  if (data.hasSavedCreds && data.savedUsername) {
    if (uEl && (!uEl.value || uEl.dataset.autofilled === '1' || uEl.value === data.savedUsername)) {
      uEl.value = data.savedUsername;
      uEl.dataset.autofilled = '1';
    }
    if (pEl) {
      pEl.value = '••••••••••••';
      pEl.type = 'password';
      pEl.dataset.usingSaved = '1';
    }
    if (remEl) remEl.checked = true;
    hintEl?.classList.remove('hidden');
    setTimeout(() => submitBtn?.focus(), 60);
  } else {
    if (pEl) {
      pEl.value = '';
      pEl.dataset.usingSaved = '';
    }
    if (remEl) remEl.checked = false;
    hintEl?.classList.add('hidden');
    setTimeout(() => {
      if (uEl && !uEl.value) uEl.focus();
      else pEl?.focus();
    }, 60);
  }

  clearInterval(_lockoutTimerHandle);
  let remSec = Number(data.lockoutSeconds) || 0;
  if (remSec > 0 && submitBtn && errEl) {
    const updateCd = () => {
      if (remSec <= 0) {
        clearInterval(_lockoutTimerHandle);
        submitBtn.disabled = false;
        errEl.classList.add('hidden');
        return;
      }
      submitBtn.disabled = true;
      errEl.textContent = '🔒 تم قفل الدخول مؤقتاً للحماية — أعد المحاولة خلال ' + remSec + ' ثانية';
      errEl.classList.remove('hidden');
      remSec--;
    };
    updateCd();
    _lockoutTimerHandle = setInterval(updateCd, 1000);
  }
}

async function submitSerialActivation(e) {
  if (e && e.preventDefault) e.preventDefault();
  const inp = document.getElementById('serialKeyInput');
  const errEl = document.getElementById('serialGateError');
  const btn = document.getElementById('serialActivateBtn');
  const card = document.getElementById('authGateCard');
  const serial = (inp?.value || '').trim();
  if (!serial || serial.length < 8) {
    if (errEl) {
      errEl.textContent = '⚠️ أدخل سيريال التفعيل كاملاً (مثال: SSP-XXXX-XXXX-XXXX-XXXX)';
      errEl.classList.remove('hidden');
    }
    return;
  }
  if (btn) { btn.disabled = true; btn.textContent = '⏳ جاري التحقق المشفّر من السيريال...'; }
  try {
    await ensureWebDeviceVaultReady();
    const resp = await fetchWithTimeout(API_BASE + '/api/license/activate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ serial })
    }, 8000);
    const data = await resp.json().catch(() => ({}));
    if (!resp.ok || !data || !data.success) {
      if (errEl) {
        errEl.textContent = '❌ ' + ((data && data.error) || 'السيريال غير صحيح');
        errEl.classList.remove('hidden');
      }
      if (card) {
        card.classList.remove('shake');
        void card.offsetWidth;
        card.classList.add('shake');
      }
      if (data && data.lockedOut && data.retryAfterSec) {
        applyAuthStatusToLoginUI({ licensed: false, serialLockoutSeconds: data.retryAfterSec });
      }
      return;
    }
    if (data.deviceLicToken) {
      await saveWebDeviceLic(data.deviceLicToken);
    }
    errEl?.classList.add('hidden');
    if (inp) inp.value = '';
    const extraMsg = (data.placeBound && !isLoopbackDesktopHost()) ? ' — تم حفظ بصمة الجهاز والمكان' : '';
    showToast('✅ تم تفعيل Sender Shipping Pro بنجاح (' + (data.serialHint || '') + ')' + extraMsg + '!', '#059669');
    await refreshAuthGateFromServer();
  } catch (err) {
    if (errEl) {
      errEl.textContent = '⚠️ تعذر الاتصال بسيرفر المنظومة — تأكد من الإنترنت وأعد المحاولة';
      errEl.classList.remove('hidden');
    }
  } finally {
    if (btn) { btn.disabled = false; btn.textContent = '🔑 تفعيل السيريال والمتابعة للدخول'; }
  }
}

async function deactivateMachineLicense() {
  if (!confirm('هل تريد إلغاء تفعيل السيريال وبصمة هذا الجهاز وإدخال سيريال جديد؟')) return;
  try {
    await ensureWebDeviceVaultReady();
    await fetchWithTimeout(API_BASE + '/api/license/deactivate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{}'
    }, 4000);
  } catch (e) {}
  await clearWebDeviceLic();
  wipeSensitiveClientStateOnLock();
  await refreshAuthGateFromServer();
  showToast('🔑 تم إلغاء تفعيل الجهاز ومسح بصمته — أدخل سيريالاً جديداً للتشغيل', '#475569');
}

async function loadAdminLicenseSlots() {
  const listEl = document.getElementById('upLicenseSlotsList');
  if (!listEl) return;
  listEl.innerHTML = '<div style="text-align:center;padding:12px;font-size:0.78rem;color:var(--text-muted);">⏳ جاري تحميل قائمة السيريالات...</div>';
  try {
    const resp = await fetchWithTimeout(API_BASE + '/api/license/list', { cache: 'no-store' }, 5000);
    const data = await resp.json().catch(() => ({}));
    if (!resp.ok || !data || !data.success) {
      listEl.innerHTML = '<div style="text-align:center;padding:10px;color:var(--rose);font-size:0.78rem;">' + escHtmlSafe((data && data.error) || 'تعذر تحميل السيريالات') + '</div>';
      return;
    }
    const chk = document.getElementById('upLicReqEveryLaunch');
    if (chk) chk.checked = !!data.requireEveryLaunch;
    const devBadge = document.getElementById('upTrustedDevicesBadge');
    const clrBtn = document.getElementById('upClearDevicesBtn');
    if (typeof data.trustedDevicesCount === 'number') {
      if (devBadge) { devBadge.textContent = '📍 بصمات محفوظة: ' + data.trustedDevicesCount; devBadge.classList.remove('hidden'); }
      if (clrBtn) clrBtn.classList.remove('hidden');
    } else {
      devBadge?.classList.add('hidden');
      clrBtn?.classList.add('hidden');
    }
    updateActiveLicenseBadges(data.activeSerialId, data.activeSerialHint, _authVault.placeBound);
    renderAdminLicenseSlots(data.serials || [], data.activeSerialId || '');
  } catch (e) {
    listEl.innerHTML = '<div style="text-align:center;padding:10px;color:var(--rose);font-size:0.78rem;">تعذر الاتصال بالسيرفر</div>';
  }
}

function renderAdminLicenseSlots(slots, activeId) {
  const listEl = document.getElementById('upLicenseSlotsList');
  if (!listEl) return;
  if (!slots || !slots.length) {
    listEl.innerHTML = '<div style="text-align:center;padding:10px;color:var(--text-muted);font-size:0.78rem;">لا توجد سيريالات</div>';
    return;
  }
  listEl.innerHTML = slots.map(s => {
    const isCur = activeId && s.id === activeId;
    const en = s.enabled !== false;
    const idSafe = escHtmlSafe(s.id);
    return '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;padding:7px 10px;border-radius:10px;background:var(--surface-soft);border:1px solid ' + (isCur ? 'var(--emerald)' : 'var(--border-color)') + ';">' +
      '<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">' +
        '<span class="mini-badge ' + (en ? 'badge-ok' : 'badge-err') + '" style="margin:0;font-family:monospace;">' + idSafe + '</span>' +
        '<strong style="font-family:monospace;font-size:0.79rem;direction:ltr;">' + escHtmlSafe(s.hint || 'SSP-••••') + '</strong>' +
        '<span style="font-size:0.76rem;font-weight:700;color:var(--text-secondary);">' + escHtmlSafe(s.label || '') + '</span>' +
        (isCur ? '<span class="mini-badge badge-info" style="margin:0;font-size:0.68rem;">💻 الجهاز الحالي</span>' : '') +
        (!en ? '<span class="mini-badge badge-err" style="margin:0;font-size:0.68rem;">معطّل</span>' : '') +
      '</div>' +
      '<div style="display:flex;align-items:center;gap:4px;flex-wrap:wrap;">' +
        '<button type="button" class="btn btn-glass" style="padding:3px 7px;font-size:0.71rem;" onclick="adminManageLicense(\\'replace\\', \\'' + idSafe + '\\')" title="توليد سيريال جديد لهذا الترخيص وإلغاء القديم">🔄 تغيير</button>' +
        '<button type="button" class="btn btn-glass" style="padding:3px 7px;font-size:0.71rem;" onclick="adminManageLicense(\\'toggle\\', \\'' + idSafe + '\\')">' + (en ? '⛔ تعطيل' : '✅ تفعيل') + '</button>' +
        '<button type="button" class="btn btn-glass" style="padding:3px 7px;font-size:0.71rem;" onclick="adminManageLicense(\\'rename\\', \\'' + idSafe + '\\')">🏷️</button>' +
        '<button type="button" class="btn btn-glass" style="padding:3px 7px;font-size:0.71rem;color:var(--rose);" onclick="adminManageLicense(\\'delete\\', \\'' + idSafe + '\\')">🗑️</button>' +
      '</div>' +
    '</div>';
  }).join('');
}

async function adminManageLicense(action, serialId) {
  const curPass = String(document.getElementById('upCurrentAdminPassInput')?.value || '');
  if (!curPass) {
    showToast('⚠️ اكتب كلمة مرور الأدمن الحالية بالأعلى أولاً لتأكيد إدارة السيريالات!', '#dc2626');
    document.getElementById('upCurrentAdminPassInput')?.focus();
    return;
  }
  const payload = { action, currentAdminPassword: curPass };
  if (serialId) payload.serialId = serialId;

  if (action === 'add') {
    payload.serial = (document.getElementById('upCustomSerialInput')?.value || '').trim();
    payload.label = (document.getElementById('upCustomSerialLabel')?.value || '').trim();
  } else if (action === 'replace') {
    const custom = prompt('اكتب السيريال الجديد لـ ' + serialId + ' أو اتركه فارغاً لتوليد سيريال عشوائي قوي تلقائياً:', '');
    if (custom === null) return;
    payload.serial = custom.trim();
  } else if (action === 'rename') {
    const lbl = prompt('اكتب اسم أو وصف الترخيص لـ ' + serialId + ' (مثال: جهاز فرع المبيعات):', '');
    if (lbl === null || !lbl.trim()) return;
    payload.label = lbl.trim();
  } else if (action === 'delete') {
    if (!confirm('هل تريد حذف الترخيص ' + serialId + ' نهائياً؟ أي جهاز يعمل به سيتوقف فوراً.')) return;
  } else if (action === 'regenerate_all') {
    if (!confirm('⚠️ تنبيه: سيتم توليد 10 سيريالات جديدة بالكامل وإيقاف كل السيريالات القديمة فوراً! هل تريد المتابعة؟')) return;
    payload.count = 10;
  } else if (action === 'set_policy') {
    payload.requireEveryLaunch = !!document.getElementById('upLicReqEveryLaunch')?.checked;
  } else if (action === 'clear_devices') {
    if (!confirm('هل تريد مسح جميع بصمات الأجهزة والأماكن المحفوظة على الويب؟ سيُطلب السيريال مجدداً على كل الأجهزة الأخرى (عدا جهازك الحالي).')) return;
  }

  try {
    const resp = await fetchWithTimeout(API_BASE + '/api/license/manage', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    }, 8000);
    const data = await resp.json().catch(() => ({}));
    if (!resp.ok || !data || !data.success) {
      showToast('❌ ' + ((data && data.error) || 'تعذر تنفيذ التعديل'), '#dc2626');
      return;
    }

    if (action === 'add') {
      if (document.getElementById('upCustomSerialInput')) document.getElementById('upCustomSerialInput').value = '';
      if (document.getElementById('upCustomSerialLabel')) document.getElementById('upCustomSerialLabel').value = '';
    }

    const revealBox = document.getElementById('upGeneratedSerialsBox');
    const revealPre = document.getElementById('upGeneratedSerialsPre');
    if (data.generatedSerials && Array.isArray(data.generatedSerials) && revealBox && revealPre) {
      const txt = data.generatedSerials.map(x => x.id + ': ' + x.serial).join('\\n');
      _lastGeneratedSerialsClipboard = txt;
      revealPre.textContent = txt;
      revealBox.classList.remove('hidden');
    } else if (data.generatedSerial && revealBox && revealPre) {
      _lastGeneratedSerialsClipboard = data.generatedSerial;
      revealPre.textContent = data.generatedSerial;
      revealBox.classList.remove('hidden');
    }

    if (data.deviceLicToken) {
      await saveWebDeviceLic(data.deviceLicToken);
    }
    const devBadge = document.getElementById('upTrustedDevicesBadge');
    if (devBadge && typeof data.trustedDevicesCount === 'number') {
      devBadge.textContent = '📍 بصمات محفوظة: ' + data.trustedDevicesCount;
    }

    renderAdminLicenseSlots(data.serials || [], _authVault.activeSerialId);
    showToast('✅ تم تحديث السيريالات وحفظها مشفّرة بنجاح!', '#059669');
  } catch (e) {
    showToast('❌ تعذر الاتصال بالسيرفر', '#dc2626');
  }
}

function copyGeneratedSerialsText() {
  if (!_lastGeneratedSerialsClipboard) return;
  navigator.clipboard.writeText(_lastGeneratedSerialsClipboard).then(() => {
    showToast('📋 تم نسخ السيريالات الجديدة — احفظها في مكان آمن!', '#059669');
  }).catch(() => {});
}

async function refreshAuthGateFromServer() {
  try {
    await ensureWebDeviceVaultReady();
    const r = await fetchWithTimeout(API_BASE + '/api/auth/status', { cache: 'no-store' }, 4000);
    if (r.ok) {
      const st = await r.json();
      applyAuthStatusToLoginUI(st);
      return st;
    }
  } catch (e) {}
  return null;
}

async function initAuthGate() {
  attachAuthLockObserver();
  await ensureWebDeviceVaultReady();
  try { localStorage.removeItem('smart_shipping_auth_session_v1'); } catch (e) {}

  let tabTok = '';
  let tabBoot = '';
  try {
    const savedTab = JSON.parse(sessionStorage.getItem(AUTH_TAB_TOKEN_KEY) || 'null');
    if (savedTab && savedTab.token) {
      tabTok = savedTab.token;
      tabBoot = savedTab.bootId || '';
    }
  } catch (e) {}

  let statusData = null;
  try {
    const hdrs = tabTok ? { 'X-Auth-Token': tabTok } : {};
    const resp = await fetchWithTimeout(API_BASE + '/api/auth/status', { headers: hdrs, cache: 'no-store' }, 4000);
    if (resp.ok) statusData = await resp.json();
  } catch (e) {}

  if (!statusData) {
    wipeSensitiveClientStateOnLock();
    applyAuthStatusToLoginUI({});
    return false;
  }

  if (statusData && statusData.licensed && statusData.authenticated && tabTok && statusData.bootId === tabBoot) {
    _authVault.token = tabTok;
    _authVault.bootId = statusData.bootId;
    _authVault.licensed = true;
    _authVault.activeSerialId = statusData.activeSerialId || '';
    _authVault.activeSerialHint = statusData.activeSerialHint || '';
    _authVault.unlocked = true;
    _authVault.role = statusData.role || 'staff';
    _authVault.username = statusData.username || '';
    _authVault.profile = statusData.profile || null;
    _authVault.staffProfile = statusData.staffProfile || null;
    updateActiveLicenseBadges(_authVault.activeSerialId, _authVault.activeSerialHint);
    currentAuthSession = {
      unlocked: true,
      role: _authVault.role,
      username: _authVault.username,
      loginAt: new Date().toISOString()
    };
    document.body.classList.remove('auth-locked');
    document.getElementById('authGateOverlay')?.classList.add('hidden');
    setTimeout(() => { if (typeof applyLiquidGlassConfig === 'function') applyLiquidGlassConfig({ force: true }); }, 40);
    await completePostLoginBoot();
    return true;
  }

  wipeSensitiveClientStateOnLock();
  applyAuthStatusToLoginUI(statusData || {});
  return true;
}

async function forgetSavedAuthCreds() {
  try {
    await fetchWithTimeout(API_BASE + '/api/auth/forget-saved', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' }, 3000);
  } catch (e) {}
  const uEl = document.getElementById('authLoginUser');
  const pEl = document.getElementById('authLoginPass');
  const remEl = document.getElementById('authRememberPassCheck');
  if (pEl) { pEl.value = ''; pEl.dataset.usingSaved = ''; }
  if (uEl) { uEl.value = ''; uEl.dataset.autofilled = ''; }
  if (remEl) remEl.checked = false;
  document.getElementById('authSavedHintBadge')?.classList.add('hidden');
  showToast('🗑️ تم مسح اسم المستخدم وكلمة المرور المحفوظين من هذا الجهاز', '#475569');
  uEl?.focus();
}

async function submitAuthLogin(e) {
  if (e && e.preventDefault) e.preventDefault();
  const uEl = document.getElementById('authLoginUser');
  const pEl = document.getElementById('authLoginPass');
  const u = (uEl?.value || '').trim();
  const usingSaved = pEl?.dataset?.usingSaved === '1';
  const p = usingSaved ? '' : String(pEl?.value || '');
  const rem = !!document.getElementById('authRememberPassCheck')?.checked;
  const errEl = document.getElementById('authLoginError');
  const card = document.getElementById('authGateCard');
  const btn = document.getElementById('authLoginSubmitBtn');

  if (!u || (!usingSaved && !p)) {
    if (errEl) {
      errEl.textContent = '⚠️ أدخل اسم المستخدم وكلمة المرور';
      errEl.classList.remove('hidden');
    }
    return;
  }

  if (btn) { btn.disabled = true; btn.textContent = '⏳ جاري التحقق الأمني...'; }
  try {
    const resp = await fetchWithTimeout(API_BASE + '/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        username: u,
        password: p,
        useSavedPassword: usingSaved,
        rememberPassword: rem
      })
    }, 8000);
    const data = await resp.json().catch(() => ({}));

    if (!resp.ok || !data || !data.success || !data.token) {
      if (data && data.savedExpired && pEl) {
        pEl.value = '';
        pEl.dataset.usingSaved = '';
        document.getElementById('authSavedHintBadge')?.classList.add('hidden');
      }
      if (errEl) {
        errEl.textContent = '❌ ' + ((data && data.error) || 'اسم المستخدم أو كلمة المرور غير صحيحة');
        errEl.classList.remove('hidden');
      }
      if (card) {
        card.classList.remove('shake');
        void card.offsetWidth;
        card.classList.add('shake');
      }
      if (data && data.lockedOut && data.retryAfterSec) {
        applyAuthStatusToLoginUI({ lockoutSeconds: data.retryAfterSec, hasSavedCreds: _authVault.hasSavedCreds, savedUsername: _authVault.savedUsername });
      }
      return;
    }

    errEl?.classList.add('hidden');
    clearInterval(_lockoutTimerHandle);
    _authVault.token = data.token;
    _authVault.bootId = data.bootId || '';
    _authVault.unlocked = true;
    _authVault.role = data.role || 'staff';
    _authVault.username = data.username || u;
    _authVault.hasSavedCreds = !!data.hasSavedCreds;
    _authVault.savedUsername = data.savedUsername || '';
    _authVault.profile = data.profile || null;
    _authVault.staffProfile = data.staffProfile || null;

    currentAuthSession = {
      unlocked: true,
      role: _authVault.role,
      username: _authVault.username,
      loginAt: new Date().toISOString()
    };
    try {
      sessionStorage.setItem(AUTH_TAB_TOKEN_KEY, JSON.stringify({ token: data.token, bootId: data.bootId || '' }));
    } catch (err) {}

    if (pEl) { pEl.value = ''; pEl.dataset.usingSaved = ''; pEl.type = 'password'; }
    document.body.classList.remove('auth-locked');
    document.getElementById('authGateOverlay')?.classList.add('hidden');
    setTimeout(() => { if (typeof applyLiquidGlassConfig === 'function') applyLiquidGlassConfig({ force: true }); }, 40);

    await completePostLoginBoot();
    showToast(_authVault.role === 'admin' ? '👑 مرحباً بك بصلاحية الأدمن الكاملة!' : '✅ تم تسجيل الدخول بنجاح!', '#059669');
  } catch (err) {
    if (errEl) {
      errEl.textContent = '⚠️ تعذر الاتصال بسيرفر البرنامج المحلي';
      errEl.classList.remove('hidden');
    }
  } finally {
    if (btn) { btn.disabled = false; btn.textContent = '🔓 دخول إلى المنظومة'; }
  }
}

function updateNavbarProfileUI() {
  const cfg = getAuthConfig();
  const isAdmin = currentAuthSession.role === 'admin';
  const prof = isAdmin ? cfg.profile : cfg.staffProfile;
  const av = document.getElementById('navProfileAvatar');
  const nm = document.getElementById('navProfileName');
  const rl = document.getElementById('navProfileRole');
  if (av) av.textContent = prof.avatarEmoji || (isAdmin ? '👑' : '👤');
  if (nm) nm.textContent = prof.displayName || (isAdmin ? 'الإدارة' : 'فريق العمل');
  if (rl) {
    rl.textContent = isAdmin ? 'Admin • أدمن' : 'حساب موحد';
    rl.classList.toggle('admin', isAdmin);
  }
}

function openUserProfileModal() {
  const cfg = getAuthConfig();
  const isAdmin = currentAuthSession.role === 'admin';
  const prof = isAdmin ? cfg.profile : cfg.staffProfile;

  const setTxt = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v; };
  setTxt('upModalHeaderIcon', prof.avatarEmoji || (isAdmin ? '👑' : '👤'));
  setTxt('upHeroAvatar', prof.avatarEmoji || (isAdmin ? '👑' : '👤'));
  setTxt('upHeroName', prof.displayName || '-');
  setTxt('upHeroTitle', prof.title || '-');
  setTxt('upHeroMeta', '@' + (currentAuthSession.username || (isAdmin ? cfg.adminUsername : cfg.unifiedUsername)) + (currentAuthSession.loginAt ? (' • ' + formatCourierSentDateTime(currentAuthSession.loginAt)) : ''));

  const roleBadge = document.getElementById('upModalRoleBadge');
  if (roleBadge) {
    roleBadge.className = 'mini-badge ' + (isAdmin ? 'badge-ok' : 'badge-info');
    roleBadge.textContent = isAdmin ? '👑 Admin (صلاحية كاملة)' : '👤 حساب العمل الموحد';
  }

  setTxt('upStatOrders', (walletTransactions || []).length.toLocaleString());
  setTxt('upStatSales', getAllKnownSalesNames().length);
  setTxt('upStatCouriers', (courierRows || []).length.toLocaleString());

  if (document.getElementById('upEditDisplayName')) document.getElementById('upEditDisplayName').value = prof.displayName || '';
  if (document.getElementById('upEditTitle')) document.getElementById('upEditTitle').value = prof.title || '';
  if (document.getElementById('upEditAvatar')) document.getElementById('upEditAvatar').value = prof.avatarEmoji || (isAdmin ? '👑' : '👤');

  const adminSec = document.getElementById('upAdminSecuritySection');
  const staffNotice = document.getElementById('upStaffLockedNotice');
  if (adminSec) adminSec.classList.toggle('hidden', !isAdmin);
  if (staffNotice) staffNotice.classList.toggle('hidden', isAdmin);

  if (isAdmin) {
    if (document.getElementById('upCurrentAdminPassInput')) document.getElementById('upCurrentAdminPassInput').value = '';
    if (document.getElementById('upUnifiedUserInput')) document.getElementById('upUnifiedUserInput').value = cfg.unifiedUsername;
    if (document.getElementById('upUnifiedPassInput')) document.getElementById('upUnifiedPassInput').value = '';
    if (document.getElementById('upAdminUserInput')) document.getElementById('upAdminUserInput').value = cfg.adminUsername;
    if (document.getElementById('upAdminPassInput')) document.getElementById('upAdminPassInput').value = '';
    document.getElementById('upGeneratedSerialsBox')?.classList.add('hidden');
    loadAdminLicenseSlots();
  }

  document.getElementById('userProfileModal')?.classList.remove('hidden');
}

function closeUserProfileModal() {
  document.getElementById('userProfileModal')?.classList.add('hidden');
}

async function saveUserProfileAndAuthSettings() {
  const cfg = getAuthConfig();
  const isAdmin = currentAuthSession.role === 'admin';
  const nextProfile = {
    displayName: (document.getElementById('upEditDisplayName')?.value || '').trim() || (isAdmin ? 'المدير العام' : 'فريق العمل الموحد'),
    title: (document.getElementById('upEditTitle')?.value || '').trim() || (isAdmin ? 'مدير منظومة الشحن' : 'تشغيل الأوردرات والمناديب'),
    avatarEmoji: document.getElementById('upEditAvatar')?.value || (isAdmin ? '👑' : '👤')
  };

  if (!isAdmin) {
    cfg.staffProfile = nextProfile;
    try {
      const resp = await fetch(API_BASE + '/api/auth/update-profile', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ staffProfile: nextProfile })
      });
      const res = await resp.json();
      if (resp.ok && res.success && res.auth) APP_CONFIG.auth = res.auth;
    } catch (e) {}
    updateNavbarProfileUI();
    closeUserProfileModal();
    showToast('💾 تم تحديث بيانات البروفايل بنجاح!', '#059669');
    return;
  }

  const curAdminPass = String(document.getElementById('upCurrentAdminPassInput')?.value || '');
  const uUser = (document.getElementById('upUnifiedUserInput')?.value || '').trim();
  const uPass = String(document.getElementById('upUnifiedPassInput')?.value || '');
  const aUser = (document.getElementById('upAdminUserInput')?.value || '').trim();
  const aPass = String(document.getElementById('upAdminPassInput')?.value || '');

  const changingCreds = !!(uPass || aPass || (uUser && uUser !== cfg.unifiedUsername) || (aUser && aUser !== cfg.adminUsername));
  if (changingCreds && !curAdminPass) {
    showToast('⚠️ اكتب كلمة مرور الأدمن الحالية لتأكيد تغيير اليوزر أو الباسورد!', '#dc2626');
    document.getElementById('upCurrentAdminPassInput')?.focus();
    return;
  }

  try {
    const resp = await fetch(API_BASE + '/api/auth/update', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        currentAdminPassword: curAdminPass,
        unifiedUsername: uUser || cfg.unifiedUsername,
        unifiedPassword: uPass,
        adminUsername: aUser || cfg.adminUsername,
        adminPassword: aPass,
        profile: nextProfile,
        staffProfile: cfg.staffProfile
      })
    });
    const res = await resp.json().catch(() => ({}));
    if (!resp.ok || !res.success) {
      showToast('❌ ' + ((res && res.error) || 'تعذر حفظ التعديلات'), '#dc2626');
      return;
    }
    if (res.auth) APP_CONFIG.auth = res.auth;
    if (res.username) {
      _authVault.username = res.username;
      currentAuthSession.username = res.username;
    }
    updateNavbarProfileUI();
    closeUserProfileModal();
    showToast('🔐 تم حفظ بيانات الحساب والتشفير الآمن داخل config.json بنجاح!', '#059669');
  } catch (err) {
    showToast('❌ تعذر الاتصال بالسيرفر المحلي', '#dc2626');
  }
}

async function lockAndLogoutSession(prefillUser) {
  closeUserProfileModal();
  const bodyEl = document.getElementById('ordersBody');
  if (bodyEl) bodyEl.innerHTML = '';
  try {
    await fetchWithTimeout(API_BASE + '/api/auth/logout', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' }, 3000);
  } catch (e) {}
  wipeSensitiveClientStateOnLock();
  const st = await refreshAuthGateFromServer();
  if (prefillUser) {
    const uEl = document.getElementById('authLoginUser');
    const pEl = document.getElementById('authLoginPass');
    if (uEl) { uEl.value = prefillUser; uEl.dataset.autofilled = ''; }
    if (pEl) { pEl.value = ''; pEl.dataset.usingSaved = ''; }
    document.getElementById('authSavedHintBadge')?.classList.add('hidden');
    setTimeout(() => pEl?.focus(), 70);
  } else if (!st) {
    setTimeout(() => document.getElementById('authLoginPass')?.focus(), 70);
  }
}

function switchToAdminLogin() {
  const adminU = getAuthConfig().adminUsername;
  lockAndLogoutSession(adminU);
}

// Dynamic Sales Extraction, Learning & Resolution Engine (zero hardcoded closed list)
function normalizeSalesName(val) {
  if (val === null || val === undefined) return '';
  let s = String(val).replace(/^[\\s\\-:|,/]+|[\\s\\-:|,/]+$/g, '').replace(/\\s+/g, ' ').trim();
  s = s.replace(/^(?:sales|سيلز|اسم\\s*السيلز|البائع|المسوق|الموظف|كود\\s*المستخدم)\\s*[:\\-=]\\s*/i, '').trim();
  if (!s || s === '-' || /^nan$/i.test(s) || /^null$/i.test(s) || /^undefined$/i.test(s)) return '';
  if (/^\\+?\\d[\\d\\s\\-]{6,}$/.test(s)) return '';
  if (/^\\d{2,4}[\\/\\-]\\d{1,2}[\\/\\-]\\d{1,4}/.test(s)) return '';
  return s;
}

function getAllKnownSalesNames() {
  const byKey = new Map();
  const add = v => {
    const clean = normalizeSalesName(v);
    if (!clean) return;
    const k = normAr(clean).toLowerCase();
    if (!k) return;
    if (!byKey.has(k)) byKey.set(k, clean);
  };
  for (const s of (Array.isArray(SERVER_DB.knownSalesReps) ? SERVER_DB.knownSalesReps : [])) add(s);
  for (const s of (Array.isArray(APP_CONFIG?.knownSalesReps) ? APP_CONFIG.knownSalesReps : [])) add(s);
  for (const r of (Array.isArray(convertedRows) ? convertedRows : [])) if (r?.sales) add(r.sales);
  for (const t of (Array.isArray(walletTransactions) ? walletTransactions : [])) if (t?.sales) add(t.sales);
  for (const c of (Array.isArray(courierRows) ? courierRows : [])) if (c?.sales) add(c.sales);
  for (const lc of (Array.isArray(turboLiveCouriers) ? turboLiveCouriers : [])) if (lc?.sales) add(lc.sales);
  return Array.from(byKey.values()).sort((a, b) => a.localeCompare(b, 'ar'));
}

function rememberSalesName(name, skipSave) {
  const clean = normalizeSalesName(name);
  if (!clean) return '';
  if (!Array.isArray(SERVER_DB.knownSalesReps)) SERVER_DB.knownSalesReps = [];
  const k = normAr(clean).toLowerCase();
  const exists = SERVER_DB.knownSalesReps.some(x => normAr(x).toLowerCase() === k);
  if (!exists) {
    SERVER_DB.knownSalesReps.push(clean);
    APP_CONFIG.knownSalesReps = getAllKnownSalesNames();
    refreshSalesFilterSelects();
    if (!skipSave) scheduleDbSave();
  }
  return clean;
}

function refreshSalesFilterSelects() {
  const names = getAllKnownSalesNames();
  const dl = document.getElementById('salesRepDatalist');
  if (dl) {
    dl.innerHTML = names.map(n => '<option value="' + escHtmlSafe(n) + '"></option>').join('');
  }
  const fillSelect = (id, allLabel) => {
    const sel = document.getElementById(id);
    if (!sel) return;
    const cur = sel.value;
    sel.innerHTML =
      '<option value="">' + allLabel + '</option>' +
      '<option value="__UNASSIGNED__">⚠️ بدون سيلز</option>' +
      names.map(n => '<option value="' + escHtmlSafe(n) + '">🧑‍💼 ' + escHtmlSafe(n) + '</option>').join('');
    if (cur && (cur === '__UNASSIGNED__' || names.includes(cur))) sel.value = cur;
  };
  fillSelect('ordersSalesFilterSelect', '🧑‍💼 كل السيلز (sales)');
  fillSelect('wSalesFilterSelect', '🧑‍💼 كل السيلز');
  fillSelect('cSalesFilterSelect', '🧑‍💼 كل السيلز (sales)');
  fillSelect('tlCourierSalesFilter', '🧑‍💼 كل السيلز (sales)');
}

function extractSalesFromOrderRow(rawRow, noteText, contentText, customerText) {
  const r = {};
  if (rawRow && typeof rawRow === 'object') {
    for (const k of Object.keys(rawRow)) r[String(k).trim()] = rawRow[k];
  }

  // 1) Explicit Sales headers (including dynamic custom sheet headers)
  const explicitCols = [
    'sales', 'Sales', 'SALES', 'السيلز', 'سيلز', 'اسم السيلز', 'كود السيلز',
    'البائع', 'اسم البائع', 'المسوق', 'الموظف', 'مسؤول المبيعات', 'sales_name', 'salesperson', 'sales_rep'
  ];
  for (const col of explicitCols) {
    const val = normalizeSalesName(r[col]);
    if (val) return rememberSalesName(val, true);
  }

  // 2) Secondary sheet columns where teams often write the sales rep name
  const subSenderVal = normalizeSalesName(r['الراسل الفرعي'] ?? r['الراسل الفرعى'] ?? r['sub_sender'] ?? '');
  const storeNameNorm = normAr(document.getElementById('subSender')?.value || APP_CONFIG?.subSender || '');
  if (subSenderVal && normAr(subSenderVal) !== storeNameNorm) {
    return rememberSalesName(subSenderVal, true);
  }

  const userCodeCols = ['كود المستخدم', 'اسم المستخدم', 'المستخدم', 'بواسطة', 'انشئ بواسطة', 'أنشئ بواسطة', 'رد المتابعة'];
  const nonSalesPhrases = /تم التاكيد|تاكيد|لا يرد|مغلق|مرفوض|الغاء|ملغي|تحصيل|شحن|توصيل|مجان|هديه|استبدال|مرتجع|عميل اكد|تعديل|عنوان|مسجل/;
  for (const col of userCodeCols) {
    const rawVal = r[col];
    const val = normalizeSalesName(rawVal);
    if (!val || val.length < 2 || val.length > 36) continue;
    if (col === 'رد المتابعة' && nonSalesPhrases.test(normAr(val))) continue;
    if (/^[a-zA-Z\\u0621-\\u064A]/.test(val)) {
      return rememberSalesName(val, true);
    }
  }

  // 3) Tagged markers inside notes / content / receiver (e.g. "[sales: Noor]", "سيلز: بيشوي غاندي", "تبع فادي")
  const combinedTexts = [noteText, r['ملحوظة'], r['ملاحظات'], contentText, customerText].map(x => String(x || '')).filter(Boolean);
  for (const txt of combinedTexts) {
    const tagMatch = txt.match(/(?:^|[\\s\\n|,/(\\[])(?:sales|سيلز|بائع|البائع|مسوق|المسوق|تبع|من\\s*طرف)\\s*[:\\-=]\\s*([^\\n|,\\])\\/]{2,34})/i);
    if (tagMatch && tagMatch[1]) {
      const cleaned = normalizeSalesName(tagMatch[1]);
      if (cleaned && !nonSalesPhrases.test(normAr(cleaned))) {
        return rememberSalesName(cleaned, true);
      }
    }
  }

  // 4) Match any previously seen/learned Sales rep name anywhere in notes or follow-up text (longer names first)
  const known = getAllKnownSalesNames().sort((a, b) => b.length - a.length);
  if (known.length) {
    const searchPool = normAr([noteText, r['ملحوظة'], r['ملاحظات'], r['رد المتابعة']].filter(Boolean).join(' | ')).toLowerCase();
    for (const rep of known) {
      const repNorm = normAr(rep).toLowerCase();
      if (repNorm.length < 2) continue;
      if (searchPool.includes(repNorm)) return rep;
    }
  }

  return '';
}

let _salesLookupCache = { ts: 0, sig: '', byCode: new Map(), byInv: new Map(), byPhone: new Map(), byName: new Map() };

function invalidateSalesLookupCache() {
  _salesLookupCache.ts = 0;
  _salesLookupCache.sig = '';
}

function getSalesLookupIndexes() {
  const convLen = Array.isArray(convertedRows) ? convertedRows.length : 0;
  const walLen = Array.isArray(walletTransactions) ? walletTransactions.length : 0;
  const reg = loadSentRegistry();
  const regCount = Object.keys(reg).length;
  const sig = convLen + ':' + walLen + ':' + regCount;
  const now = Date.now();
  if (_salesLookupCache.sig === sig && (now - _salesLookupCache.ts) < 600) {
    return _salesLookupCache;
  }
  const byCode = new Map();
  const byInv = new Map();
  const byPhone = new Map();
  const byName = new Map();

  const indexPool = (arr) => {
    if (!Array.isArray(arr)) return;
    for (let i = 0; i < arr.length; i++) {
      const x = arr[i];
      if (!x || !x.sales) continue;
      const s = normalizeSalesName(x.sales);
      if (!s) continue;
      const code = String(x.apiCode || x.turboCode || '').trim();
      if (code && !byCode.has(code)) byCode.set(code, s);
      const inv = String(x.inv || '').trim();
      if (inv && !byInv.has(inv)) byInv.set(inv, s);
      const ph10 = normalizePhone10(x.phone1 || x.customerPhone || x.receiverPhone || '');
      const nm = normAr(x.name || x.customerName || x.receiverName || '');
      if (ph10) {
        let list = byPhone.get(ph10);
        if (!list) { list = []; byPhone.set(ph10, list); }
        list.push({ sales: s, nm });
      }
      if (nm && nm.length >= 4 && !byName.has(nm)) byName.set(nm, s);
    }
  };

  indexPool(convertedRows);
  indexPool(walletTransactions);

  for (const k of Object.keys(reg)) {
    const entry = reg[k];
    if (!entry || !entry.sales) continue;
    const s = normalizeSalesName(entry.sales);
    if (!s) continue;
    const code = String(entry.code || '').trim();
    if (code && !byCode.has(code)) byCode.set(code, s);
    const barIdx = k.indexOf('|');
    if (barIdx > 0) {
      const ph10 = k.slice(0, barIdx);
      if (ph10 && !byPhone.has(ph10)) byPhone.set(ph10, [{ sales: s, nm: '' }]);
    }
  }

  _salesLookupCache = { ts: now, sig, byCode, byInv, byPhone, byName };
  return _salesLookupCache;
}

function resolveOrderSalesName(candidate, lookupIdx) {
  if (!candidate || typeof candidate !== 'object') return '';
  const direct = normalizeSalesName(candidate.sales || candidate.salesName || '');
  if (direct) return rememberSalesName(direct, true);

  const inline = extractSalesFromOrderRow(
    {
      notes: candidate.notes || candidate.note || candidate.captain_notes || '',
      sub_sender: candidate.sub_sender || candidate.second_client || '',
      'ملحوظة': candidate.notes || candidate.captainNotes || candidate.postponeReason || '',
      'بواسطة': candidate.created_by || ''
    },
    candidate.notes || candidate.note || candidate.captainNotes || '',
    candidate.content || candidate.order_summary || '',
    candidate.receiverName || candidate.name || ''
  );
  if (inline) return inline;

  const idx = lookupIdx || getSalesLookupIndexes();
  const code = String(candidate.turboCode || candidate.apiCode || candidate.code || '').trim();
  if (code && idx.byCode.has(code)) return idx.byCode.get(code);

  const inv = String(candidate.inv || candidate.invoice_number || '').trim();
  if (inv && idx.byInv.has(inv)) return idx.byInv.get(inv);

  const ph10 = normalizePhone10(candidate.receiverPhone || candidate.phone1 || candidate.phone || '');
  const nm = normAr(candidate.receiverName || candidate.name || '');
  if (ph10 && idx.byPhone.has(ph10)) {
    const phoneMatches = idx.byPhone.get(ph10);
    if (phoneMatches.length === 1) return phoneMatches[0].sales;
    if (phoneMatches.length > 1) {
      const exactName = nm ? phoneMatches.find(x => x.nm === nm) : null;
      return (exactName || phoneMatches[0]).sales;
    }
  }
  if (nm && nm.length >= 4 && idx.byName.has(nm)) {
    return idx.byName.get(nm);
  }
  return '';
}

function promptBulkAssignSales() {
  const selected = convertedRows.filter(r => r.selected);
  if (!selected.length) {
    showToast('⚠️ حدد أوردرات أولاً ثم اضغط تعيين السيلز!', '#d97706');
    return;
  }
  const knownHint = getAllKnownSalesNames().slice(0, 6).join(' / ');
  const typed = prompt(
    'أدخل اسم السيلز المسؤول لتعيينه على (' + selected.length + ') أوردر محدد:' +
    (knownHint ? ('\\n(مثال: ' + knownHint + ')') : ''),
    ''
  );
  if (typed === null) return;
  const clean = normalizeSalesName(typed);
  if (!clean) {
    if (!confirm('هل تريد مسح اسم السيلز من الأوردرات المحددة؟')) return;
  }
  if (clean) rememberSalesName(clean, true);
  selected.forEach(r => {
    r.sales = clean;
    syncOrderToLedger(r, true);
  });
  saveDatabaseToDisk(true);
  renderTable();
  showToast(clean ? ('✅ تم تعيين السيلز (' + clean + ') لـ ' + selected.length + ' أوردر بنجاح!') : ('🧹 تم مسح اسم السيلز لـ ' + selected.length + ' أوردر'), '#059669');
}

// ================= ARABIC NORMALIZATION, STREET KNOWLEDGE & SELF-LEARNING ENGINE =================
function normAr(str) {
  if (!str) return "";
  let s = String(str).trim();
  const arNums = "٠١٢٣٤٥٦٧٨٩";
  const faNums = "۰۱۲۳۴۵۶۷۸۹";
  for (let i = 0; i < 10; i++) {
    s = s.replace(new RegExp(arNums[i], "g"), String(i)).replace(new RegExp(faNums[i], "g"), String(i));
  }
  s = s
    .replace(/[\\u064B-\\u065F\\u0670\\u0640]/g, "")
    .replace(/[أإآٱ]/g, "ا")
    .replace(/ة/g, "ه")
    .replace(/[ىئ]/g, "ي")
    .replace(/ؤ/g, "و")
    .replace(/([\\u0621-\\u064A])(\\d)/g, "$1 $2")
    .replace(/(\\d)([\\u0621-\\u064A])/g, "$1 $2")
    .replace(/[-_،,.;:/\\\\()\\[\\]]+/g, " ")
    .replace(/(^|\\s)ش\\.?(?=\\s|\\d|$)/g, "$1شارع ")
    .replace(/(^|\\s)قريت(?=\\s|$)/g, "$1قريه")
    .replace(/(^|\\s)مدينت(?=\\s|$)/g, "$1مدينه")
    .replace(/(^|\\s)عزبت(?=\\s|$)/g, "$1عزبه")
    .replace(/(^|\\s)منطقت(?=\\s|$)/g, "$1منطقه")
    .replace(/(^|\\s)(كفر)(?=[\\u0621-\\u064A]{3,})/g, "$1$2 ")
    .replace(/\\b(كومباوند|كمبواند|كماوند|كومبوند|كمباوند)\\b/g, "كمبوند")
    .replace(/\\bعبد\\s+ال/g, "عبدال")
    .replace(/\\bابو\\s+/g, "ابو")
    .replace(/\\bدير\\s+مواس\\b/g, "ديرمواس")
    .replace(/\\bحوش\\s*عيسي\\b/g, "حوش عيسي")
    .replace(/\\b(كومشين|كوماوشيم|كوم\\s+اشيم)\\b/g, "كوم اوشيم")
    .replace(/\\bالمساكين\\b/g, "المساكن")
    .replace(/\\bبني\\s+/g, "بني ")
    .replace(/\\bميت\\s+/g, "ميت ")
    .replace(/\\bكفر\\s+/g, "كفر ")
    .replace(/\\bنجع\\s+/g, "نجع ")
    .replace(/\\bعزبه\\s+/g, "عزبه ")
    .replace(/\\s+/g, " ")
    .trim();
  return s;
}

function stripAl(word) {
  if (word.startsWith("ال") && word.length >= 4) return word.slice(2);
  return word;
}

function normNoAl(str) {
  return normAr(str).split(" ").filter(Boolean).map(stripAl).join(" ");
}

function normNoSpace(str) {
  return normNoAl(str).replace(/\\s+/g, "");
}

function editDistance(a, b) {
  if (Math.abs(a.length - b.length) > 1) return 99;
  const m = a.length, n = b.length;
  const dp = Array.from({ length: m + 1 }, () => Array(n + 1).fill(0));
  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        dp[i][j] = Math.min(dp[i][j], dp[i - 2][j - 2] + 1);
      }
    }
  }
  return dp[m][n];
}

const GOV_MAP = {
  "القاهره": "القاهرة", "القاهرة": "القاهرة", "قاهره": "القاهرة",
  "الجيزه": "الجيزة", "الجيزة": "الجيزة", "جيزه": "الجيزة",
  "اطراف القاهره والجيزه": "أطراف القاهرة والجيزة", "أطراف القاهرة والجيزة": "أطراف القاهرة والجيزة",
  "الاسكندريه": "الإسكندرية", "الاسكندرية": "الإسكندرية", "اسكندريه": "الإسكندرية", "اسكندرية": "الإسكندرية", "الإسكندرية": "الإسكندرية",
  "الاسماعيليه": "الإسماعيلية", "الاسماعيلية": "الإسماعيلية", "اسماعيليه": "الإسماعيلية", "الإسماعيلية": "الإسماعيلية",
  "اسيوط": "أسيوط", "أسيوط": "أسيوط",
  "اسوان": "أسوان", "أسوان": "أسوان",
  "الاقصر": "الأقصر", "اقصر": "الأقصر", "الأقصر": "الأقصر",
  "بنى سويف": "بني سويف", "بني سويف": "بني سويف",
  "المنوفيه": "المنوفية", "المنوفية": "المنوفية", "منوفيه": "المنوفية",
  "الشرقيه": "الشرقية", "الشرقية": "الشرقية", "شرقيه": "الشرقية",
  "الدقهليه": "الدقهلية", "الدقهلية": "الدقهلية", "دقهليه": "الدقهلية",
  "القليوبيه": "القليوبية", "القليوبية": "القليوبية", "قليوبيه": "القليوبية",
  "الغربيه": "الغربية", "الغربية": "الغربية", "غربيه": "الغربية",
  "البحيره": "البحيرة", "البحيرة": "البحيرة", "بحيره": "البحيرة",
  "كفرالشيخ": "كفر الشيخ", "كفر الشيخ": "كفر الشيخ",
  "مرسي مطروح": "مطروح", "مرسى مطروح": "مطروح", "مطروح": "مطروح", "مصر مطروح": "مطروح",
  "البحر الاحمر": "البحر الأحمر", "البحر الأحمر": "البحر الأحمر", "الغردقه": "البحر الأحمر", "الغردقة": "البحر الأحمر",
  "جنوب سيناء": "جنوب سيناء", "شمال سيناء": "شمال سيناء",
  "الوادي الجديد": "الوادي الجديد", "الوادى الجديد": "الوادي الجديد",
  "بورسعيد": "بورسعيد", "بور سعيد": "بورسعيد",
  "دمياط": "دمياط", "السويس": "السويس", "الفيوم": "الفيوم",
  "المنيا": "المنيا", "سوهاج": "سوهاج", "قنا": "قنا"
};

const GOV_DEFAULTS = {
  "القاهرة": "وسط البلد",
  "الجيزة": "ميدان الجيزة",
  "أطراف القاهرة والجيزة": "6 أكتوبر الحي المتميز",
  "الإسكندرية": "محرم بك",
  "الدقهلية": "مركز المنصورة",
  "الشرقية": "الزقازيق",
  "المنوفية": "شبين الكوم",
  "القليوبية": "بنها",
  "الغربية": "طنطا",
  "البحيرة": "دمنهور",
  "كفر الشيخ": "كفر الشيخ",
  "دمياط": "دمياط",
  "بورسعيد": "حي الشرق",
  "الإسماعيلية": "المحطة الجديدة",
  "السويس": "حى الأربعين",
  "الفيوم": "مدينة الفيوم",
  "بني سويف": "مركز بني سويف",
  "المنيا": "مركز المنيا",
  "أسيوط": "قري مركز اسيوط",
  "سوهاج": "مركز سوهاج",
  "قنا": "مركز قنا",
  "الأقصر": "المدينة المنورة",
  "أسوان": "مركز اسوان",
  "البحر الأحمر": "الغردقة",
  "مطروح": "مرسي مطروح",
  "جنوب سيناء": "شرم الشيخ",
  "شمال سيناء": "العريش",
  "الوادي الجديد": "الخارجة"
};

const AMBIGUOUS_SINGLE_NAMES = new Set([
  "الروضه", "السلام", "المنشيه", "الزهور", "الامل", "العباسيه", "الشهداء",
  "المستقبل", "دار السلام", "الجديده", "سيدي غازي", "سيدي عبدالرحمن",
  "السادات", "الشيخ زايد", "العرب", "الشرق", "الحريه", "التعاون", "النصر",
  "الصفا", "المروه", "المعصره", "الحسينيه", "الابراهيميه", "شبرا", "بدر",
  "الاربعين", "فيصل", "اكتوبر", "مايو", "العريش", "المطار", "الجزيره",
  "الواحات", "عرابي", "الناصريه", "الحمراوي", "سنهور", "صان الحجر",
  "برمبال", "منشيه النور", "سنديون", "دمرو", "طوخ", "كفر العرب",
  "ابوصير", "ابو صير", "بني حسن", "منشاه", "المنشاه", "نزله", "السلخانه"
]);

const COMMON_SHARED_STREETS = new Set([
  "شارع البحر", "شارع المحطه", "شارع الجمهوريه", "شارع الجيش", "شارع الثوره",
  "شارع السلام", "شارع التحرير", "شارع النيل", "شارع جمال عبدالناصر",
  "شارع سعد زغلول", "شارع احمد عرابي", "شارع بورسعيد", "شارع السادات",
  "شارع صلاح سالم", "شارع المدارس", "شارع الجلاء", "شارع السودان",
  "شارع المستشفي", "شارع السنترال", "شارع السوق", "شارع المسجد", "شارع الجامع",
  "البنك الاهلي", "البنك الاهلي الاوقاف", "دار مصر", "سكن مصر", "ابني بيتك",
  "ميدان الساعه", "ميدان المحطه", "الموقف", "وسط البلد", "الكورنيش", "الشون",
  "الحي الاول", "الحي الثاني", "الحي الثالث", "الحي الرابع", "الحي الخامس",
  "الحي السادس", "الحي السابع", "الحي الثامن", "الحي العاشر", "السوق القديم"
]);

const GENERIC_SCOPED_PREFIX_RE = /^(?:شارع|ميدان|مسجد|جامع|مستشفي|مدرسه|بنك|البنك|اوقاف|الاوقاف|محطه|موقف|كنيسه|مول|نادي|سنترال|سوق|مخبز|كليه|معهد|محكمه|شركه|مصنع|دار مصر|سكن مصر|جنه|ابني بيتك|بيت الوطن|تعاونيات|الحي|المنطقه|المجاوره|القطاع|الاسكان|مساكن|حي |امام |بجوار |خلف |عند |ورا |جنب |جمب )/;

const STOP_PLACE_PHRASES = new Set([
  "بدون عنوان", "غير محدد", "لا يوجد", "العنوان", "العنوان بالتفصيل",
  "المحافظه", "المنطقه", "الشارع", "الشارع الرئيسي", "شارع رئيسي",
  "شارع عمومي", "الشقه", "العماره", "الدور", "مصر", "شحن", "اوردر",
  "التسليم", "عند الموقف", "امام المسجد", "بجوار المسجد"
]);

let LOCATION_INDEX = {
  govAreas: {},
  kbEntries: [],
  learnedEntries: [],
  multiGovNames: new Set(),
  idToLoc: {},
  idToGov: {},
  builtForVersion: 0,
  staticBuilt: false,
  learnedEntriesDirty: true
};

function rebuildLocationIdLookup() {
  const nextIdToLoc = {};
  const nextIdToGov = {};
  for (const [g, info] of Object.entries(TURBO_DB || {})) {
    if (!g || g === "شحن دولي") continue;
    if (info && info.id != null) nextIdToGov[String(info.id)] = g;
    for (const entry of (info?.areas || [])) {
      if (entry && entry[2] != null) nextIdToLoc[String(entry[2])] = { gov: g, area: entry[0] };
    }
  }
  if (!LOCATION_INDEX) {
    LOCATION_INDEX = { govAreas: {}, kbEntries: [], learnedEntries: [], multiGovNames: new Set(), idToLoc: nextIdToLoc, idToGov: nextIdToGov, builtForVersion: 0, staticBuilt: false, learnedEntriesDirty: true };
  } else {
    LOCATION_INDEX.idToLoc = nextIdToLoc;
    LOCATION_INDEX.idToGov = nextIdToGov;
  }
}

function ensureFullLocationIndexReady() {
  if (!LOCATION_INDEX || !LOCATION_INDEX.staticBuilt) {
    rebuildLocationIndex(false);
    return;
  }
  if (LOCATION_INDEX.learnedEntriesDirty) {
    rebuildLocationIndex(true);
  }
}

function escapeRegExpSafe(str) {
  return String(str || "").replace(/[.*+?^\${}()|[\\]\\\\]/g, "\\\\$&");
}

function buildPatternTokenList(rawName) {
  const cn = normAr(rawName);
  if (!cn || cn.length < 2) return [];
  const subParts = String(rawName).split(/[-–.،/()]/).map(s => normAr(s)).filter(s => s.length >= 3);
  const coreParts = [cn, ...subParts].map(p => p.replace(/^(مركز|مدينه|قريه|عزبه|حي|منطقه|كومبوند|كمبوند)\\s+/, "").trim()).filter(p => p.length >= 3);
  return Array.from(new Set([cn, ...subParts, ...coreParts]));
}

function rebuildLocationIndex(onlyLearned) {
  if (onlyLearned && (!LOCATION_INDEX || !LOCATION_INDEX.staticBuilt)) {
    rebuildLocationIdLookup();
    LOCATION_INDEX.learnedEntriesDirty = true;
    return;
  }
  const skipStatic = !!onlyLearned && LOCATION_INDEX && LOCATION_INDEX.staticBuilt && LOCATION_INDEX.builtForVersion > 0;
  let nextGovAreas = LOCATION_INDEX.govAreas;
  let nextKb = LOCATION_INDEX.kbEntries;
  let nextMultiGovNames = LOCATION_INDEX.multiGovNames || new Set();
  let nextIdToLoc = LOCATION_INDEX.idToLoc || {};
  let nextIdToGov = LOCATION_INDEX.idToGov || {};

  if (!skipStatic) {
    const GENERIC_SKIP = new Set([
      "مركز", "مدينه", "قريه", "عزبه", "حي", "منطقه", "شارع", "ميدان",
      "كوبري", "موقف", "محطه", "الموقف", "المحطه", "البلد", "الجديده",
      "القديمه", "الشرقيه", "الغربيه", "البحريه", "القبليه", "اول", "ثان", "قسم"
    ]);
    nextGovAreas = {};
    nextIdToLoc = {};
    nextIdToGov = {};
    const nameGovMap = new Map();
    const recordNameGov = (nmNoAl, g) => {
      if (!nmNoAl || nmNoAl.length < 3) return;
      if (!nameGovMap.has(nmNoAl)) nameGovMap.set(nmNoAl, new Set());
      nameGovMap.get(nmNoAl).add(g);
    };

    for (const [g, info] of Object.entries(TURBO_DB || {})) {
      if (!g || g === "شحن دولي") continue;
      if (info && info.id != null) nextIdToGov[String(info.id)] = g;
      const list = [];
      for (const entry of (info.areas || [])) {
        const c = entry[0], statusCode = entry[1], areaId = entry[2];
        if (areaId != null) nextIdToLoc[String(areaId)] = { gov: g, area: c };
        if (!c || /^\\d+$/.test(c)) continue;
        const cn = normAr(c);
        if (cn.length < 3) continue;
        const allPatterns = buildPatternTokenList(c)
          .filter(p => !GENERIC_SKIP.has(p))
          .map(p => {
            const pNoAl = normNoAl(p);
            const escaped = escapeRegExpSafe(pNoAl);
            recordNameGov(pNoAl, g);
            return {
              pat: p,
              patNoAl: pNoAl,
              noSpace: pNoAl.replace(/\\s+/g, ""),
              words: pNoAl.split(" ").filter(Boolean),
              re: pNoAl ? new RegExp(\`(^|\\\\s)\${escaped}(\\\\s|$)\`) : null
            };
          })
          .filter(x => x.patNoAl.length >= 3 && x.re);
        if (!allPatterns.length) continue;
        list.push({
          gov: g,
          city: c,
          statusCode,
          cn,
          cnNoAl: normNoAl(c),
          patterns: allPatterns
        });
      }
      nextGovAreas[g] = list;
    }

    nextKb = [];
    for (const kb of (typeof EGYPT_PLACES_KB !== "undefined" && Array.isArray(EGYPT_PLACES_KB) ? EGYPT_PLACES_KB : [])) {
      if (!kb || !kb.gov || !kb.area || !Array.isArray(kb.aliases)) continue;
      const validCity = ensureValidArea(kb.gov, kb.area);
      const pats = kb.aliases.map(al => {
        const an = normAr(al);
        const aNoAl = normNoAl(al);
        if (!aNoAl || aNoAl.length < 3) return null;
        recordNameGov(aNoAl, kb.gov);
        return {
          alias: an,
          aliasNoAl: aNoAl,
          noSpace: aNoAl.replace(/\\s+/g, ""),
          words: aNoAl.split(" ").filter(Boolean),
          re: new RegExp(\`(^|\\\\s)\${escapeRegExpSafe(aNoAl)}(\\\\s|$)\`)
        };
      }).filter(Boolean);
      if (!pats.length) continue;
      nextKb.push({
        gov: kb.gov,
        area: validCity,
        ifGov: Array.isArray(kb.ifGov) ? kb.ifGov : null,
        patterns: pats
      });
    }

    nextMultiGovNames = new Set(AMBIGUOUS_SINGLE_NAMES);
    for (const [nm, govSet] of nameGovMap.entries()) {
      if (govSet.size >= 2) nextMultiGovNames.add(nm);
    }
  }

  const nextLearned = [];
  for (const lr of (Array.isArray(learnedPlaceRules) ? learnedPlaceRules : [])) {
    if (!lr || !lr.phrase || !lr.gov || !lr.area) continue;
    const nPhrase = normAr(lr.phrase);
    const noAl = normNoAl(lr.phrase);
    if (!noAl || noAl.length < 3) continue;
    const autoScoped = COMMON_SHARED_STREETS.has(nPhrase)
      || noAl.length <= 6
      || GENERIC_SCOPED_PREFIX_RE.test(nPhrase)
      || nextMultiGovNames.has(noAl)
      || nextMultiGovNames.has(nPhrase);
    nextLearned.push({
      rule: lr,
      nPhrase,
      noAl,
      noSpace: noAl.replace(/\\s+/g, ""),
      re: new RegExp(\`(^|\\\\s)\${escapeRegExpSafe(noAl)}(\\\\s|$)\`),
      words: noAl.split(" ").filter(Boolean),
      isGenericPrefix: GENERIC_SCOPED_PREFIX_RE.test(nPhrase),
      scopeGov: lr.scopeGov || (autoScoped ? lr.gov : "")
    });
  }
  nextLearned.sort((a, b) => (b.noAl.length - a.noAl.length) || ((b.rule.hits || 1) - (a.rule.hits || 1)));

  LOCATION_INDEX = {
    govAreas: nextGovAreas,
    kbEntries: nextKb,
    learnedEntries: nextLearned,
    multiGovNames: nextMultiGovNames,
    idToLoc: nextIdToLoc,
    idToGov: nextIdToGov,
    builtForVersion: (LOCATION_INDEX.builtForVersion || 0) + 1,
    staticBuilt: true,
    learnedEntriesDirty: false
  };
}

function cleanBoilerplate(addr) {
  return String(addr || "")
    .replace(/العنوان بالتفصيل\\s*[:：.]?/g, " ")
    .replace(/العنوان التفصيلي\\s*[:：.]?/g, " ")
    .replace(/العنوان\\s*[:：.]?/g, " ")
    .replace(/العنون\\s*[:：.]?/g, " ")
    .replace(/المحافظ[ةه]\\s*[:：.]?/g, " ")
    .replace(/رقم الهاتف\\s*[:：.]?\\s*\\d+/g, " ")
    .replace(/^[\\s:：]+/, "")
    .replace(/\\s+:/g, " ");
}

function splitPrimaryAndLandmark(addr) {
  const n = normAr(cleanBoilerplate(addr));
  const splitRe = /(^|\\s)(بجوار|جوار|جنب|جمب|امام|خلف|ورا|وراء|قصاد|مقابل|تحت|اعلي|اسفل|عند|في وش|بجانب|شقه|الدور|عماره)(?=\\s|$)/;
  const m = n.match(splitRe);
  let primary = n;
  let landmark = "";
  if (m && typeof m.index === "number" && m.index >= 4) {
    const pos = m.index + (m[1] ? m[1].length : 0);
    if (pos >= 4) {
      primary = n.slice(0, pos).trim();
      landmark = n.slice(pos).trim();
    }
  }

  // Extract names directly following landmark entity nouns (e.g. "امام مدرسه اللوزي" -> "لوزي")
  // so village names matching a school/mosque/shop landmark name don't hijack the primary area!
  const landmarkEntities = new Set();
  const entityRe = /(?:مدرسه|مسجد|جامع|صيدليه|عياده|مستشفي|محل|شركه|مطعم|كافيه|كفتريا|سوبر ماركت|هايبر|بنك|فندق|مخبز|فرن|موقف)\\s+([\\u0621-\\u064A]+(?:\\s+[\\u0621-\\u064A]+)?)/g;
  const scanTarget = landmark || n;
  let em;
  while ((em = entityRe.exec(scanTarget)) !== null) {
    const entPhrase = normNoAl(em[1]);
    if (entPhrase && entPhrase.length >= 3) {
      landmarkEntities.add(entPhrase);
      for (const w of entPhrase.split(" ")) {
        if (w.length >= 4) landmarkEntities.add(w);
      }
    }
  }
  return { primary, landmark, full: n, landmarkEntities };
}

let _validAreaCache = new Map();

function ensureValidArea(gov, desiredArea) {
  const areas = TURBO_DB[gov]?.areas;
  if (!areas || !areas.length) return desiredArea;
  const cacheKey = gov + '|' + desiredArea;
  const cached = _validAreaCache.get(cacheKey);
  if (cached !== undefined) return cached;

  let res = desiredArea;
  let foundExact = false;
  for (let i = 0; i < areas.length; i++) {
    if (areas[i][0] === desiredArea) {
      res = desiredArea;
      foundExact = true;
      break;
    }
  }
  if (!foundExact) {
    const nDesired = normAr(desiredArea);
    let matchInc = '';
    let matchEq = '';
    for (let i = 0; i < areas.length; i++) {
      const cand = areas[i][0];
      const na = normAr(cand);
      if (na === nDesired) { matchEq = cand; break; }
      if (!matchInc && na.includes(nDesired)) matchInc = cand;
    }
    res = matchEq || matchInc || areas[0][0] || desiredArea;
  }
  if (_validAreaCache.size > 4000) _validAreaCache.clear();
  _validAreaCache.set(cacheKey, res);
  return res;
}

function detectExplicitGovOverride(primaryNoAl, full) {
  // Explicit "محافظه <X>" label in address
  const explicitMatch = full.match(/محافظه\\s+([\\u0621-\\u064A]+(?:\\s+[\\u0621-\\u064A]+)?)/);
  if (explicitMatch) {
    const cand = normAr(explicitMatch[1]);
    for (const [k, v] of Object.entries(GOV_MAP)) {
      if (cand === normAr(k) || cand.startsWith(normAr(k) + " ")) return v;
    }
  }
  // Explicit governorate right at start of primary address (skip streets/roads named after govs)
  for (const [k, v] of Object.entries(GOV_MAP)) {
    const kn = normNoAl(k);
    if (!kn || kn.length < 3) continue;
    if (primaryNoAl === kn || primaryNoAl.startsWith(kn + " ")) {
      if (kn === "قاهره" && primaryNoAl.startsWith("قاهره جديده")) return "أطراف القاهرة والجيزة";
      return v;
    }
  }
  return "";
}

function fuzzyWordsMatch(phraseWords, targetTokens, minWordLen) {
  const minLen = minWordLen || 5;
  if (!phraseWords.length || !targetTokens.length) return false;
  if (phraseWords.length === 1) {
    const w = phraseWords[0];
    if (w.length < 5) return false;
    return targetTokens.some(t => t.length >= 5 && editDistance(t, w) <= 1);
  }
  // Multi-word phrase fuzzy match (e.g. "محلي كبري" vs "محله كبري", "برق الغز" vs "برق العز")
  let hits = 0;
  for (const pw of phraseWords) {
    if (pw.length < 3) continue;
    const ok = targetTokens.some(t => t === pw || (pw.length >= minLen && t.length >= minLen && editDistance(t, pw) <= 1));
    if (ok) hits++;
  }
  return hits === phraseWords.length && phraseWords.length >= 2;
}

function isSharedOrGenericPlacePhrase(phrase, gov) {
  const n = normAr(phrase);
  const noAl = normNoAl(phrase);
  if (!noAl || noAl.length <= 6) return true;
  if (COMMON_SHARED_STREETS.has(n) || COMMON_SHARED_STREETS.has(noAl)) return true;
  if (GENERIC_SCOPED_PREFIX_RE.test(n)) return true;
  const multi = LOCATION_INDEX && LOCATION_INDEX.multiGovNames;
  if (multi && (multi.has(noAl) || multi.has(n))) return true;
  if (gov && noAl === normNoAl(gov)) return true;
  return false;
}

function resolveGovAndCity(rawGov, rawAddr) {
  ensureFullLocationIndexReady();

  let govInput = rawGov ? String(rawGov).trim() : "";
  if (govInput === "-") govInput = "";
  let govClean = GOV_MAP[govInput] || GOV_MAP[normAr(govInput)] || govInput;

  const { primary, landmark, full, landmarkEntities } = splitPrimaryAndLandmark(rawAddr);
  const primaryNoAl = normNoAl(primary);
  const fullNoAl = normNoAl(full);
  const primaryNoSpace = primaryNoAl.replace(/\\s+/g, "");
  const fullNoSpace = fullNoAl.replace(/\\s+/g, "");

  // 1) Explicit User Custom Region Rules (Pin Rules)
  if (Array.isArray(APP_CONFIG.customRegionRules) && APP_CONFIG.customRegionRules.length > 0) {
    let bestPin = null, bestPinLen = -1;
    for (const cr of APP_CONFIG.customRegionRules) {
      if (!cr.keyword || !cr.gov || !cr.area) continue;
      const kw = normAr(cr.keyword);
      const kwNoAl = normNoAl(cr.keyword);
      if (kw && (full.includes(kw) || (kwNoAl.length >= 4 && fullNoAl.includes(kwNoAl)))) {
        const len = kw.length + (primary.includes(kw) ? 50 : 0);
        if (len > bestPinLen) { bestPinLen = len; bestPin = cr; }
      }
    }
    if (bestPin) {
      return {
        gov: bestPin.gov,
        city: ensureValidArea(bestPin.gov, bestPin.area),
        confidence: "high",
        note: \`📌 قاعدة مخصصة (\${bestPin.keyword})\`,
        matchSource: "custom",
        matchPhrase: bestPin.keyword
      };
    }
  }

  // Detect governorate if missing or explicitly contradicted at start of address
  const govOverride = detectExplicitGovOverride(primaryNoAl, full);
  if (!TURBO_DB[govClean] && govOverride) {
    govClean = govOverride;
  } else if (!TURBO_DB[govClean]) {
    for (const [k, v] of Object.entries(GOV_MAP)) {
      const kn = normNoAl(k);
      if (kn && new RegExp(\`(^|\\\\s)(?!شارع |طريق |ميدان |كوبري |موقف )\${escapeRegExpSafe(kn)}(\\\\s|$)\`).test(fullNoAl)) {
        govClean = v;
        break;
      }
    }
  } else if (govOverride && govOverride !== govClean) {
    const isGreaterCairoPair = ["القاهرة", "الجيزة", "أطراف القاهرة والجيزة"].includes(govClean) && ["القاهرة", "الجيزة", "أطراف القاهرة والجيزة"].includes(govOverride);
    if (!isGreaterCairoPair) {
      govClean = govOverride;
    }
  }

  const GENERIC_WORDS = new Set([
    "مركز", "مدينه", "قريه", "عزبه", "حي", "منطقه", "شارع", "ميدان",
    "كوبري", "موقف", "محطه", "الموقف", "المحطه", "البلد", "الجديده",
    "القديمه", "الشرقيه", "الغربيه", "البحريه", "القبليه", "اول", "ثان", "قسم"
  ]);
  const primaryTokens = primaryNoAl.split(" ").filter(w => w.length >= 3 && !GENERIC_WORDS.has(w));
  const fullTokens = fullNoAl.split(" ").filter(w => w.length >= 3 && !GENERIC_WORDS.has(w));

  // 2) Self-Learned Place & Street Rules (User corrections + Turbo Live + History + Imports)
  if (LOCATION_INDEX.learnedEntries.length > 0) {
    let bestLearned = null, bestLearnedScore = 0;
    const hasValidInputGov = !!(govClean && TURBO_DB[govClean]);
    for (const le of LOCATION_INDEX.learnedEntries) {
      const isSameCluster = !govClean
        || (govClean === le.rule.gov)
        || (["القاهرة", "الجيزة", "القليوبية"].includes(govClean) && le.rule.gov === "أطراف القاهرة والجيزة");

      // Scoped rules never cross governorates
      if (le.scopeGov && govClean && !isSameCluster) continue;

      const isManualRule = le.rule.source === "manual" || le.rule.source === "import";
      if (hasValidInputGov && !isSameCluster) {
        const strongMultiConfirm = (Number(le.rule.hits) || 1) >= 2 && le.words.length >= 2 && !le.isGenericPrefix;
        if (!isManualRule && !strongMultiConfirm) continue;
        if (le.isGenericPrefix) continue;
      }

      let sc = 0;
      if (le.re.test(primaryNoAl)) sc = 220 + le.noAl.length * 4;
      else if (le.re.test(fullNoAl)) sc = 135 + le.noAl.length * 2;
      else if (le.noSpace.length >= 6 && primaryNoSpace.includes(le.noSpace)) sc = 195 + le.noSpace.length * 3;
      else if (isSameCluster && le.words.length >= 2 && fuzzyWordsMatch(le.words, primaryTokens, 4)) {
        sc = 165 + le.noAl.length * 2;
      } else if (isSameCluster && le.words.length >= 2 && fuzzyWordsMatch(le.words, fullTokens, 4)) {
        sc = 148 + le.noAl.length * 2;
      }

      if (!sc) continue;
      if (govClean && le.rule.gov === govClean) sc += 35;
      if (isManualRule) sc += 25;
      else if (le.rule.source === "turbo_live") sc += 14;
      sc += Math.min(20, (Number(le.rule.hits) || 1) * 2);
      if (sc > bestLearnedScore) {
        bestLearnedScore = sc;
        bestLearned = le;
      }
    }
    const bestLearnedIsAutoDefault = bestLearned && bestLearned.rule.source !== "manual" && bestLearned.rule.source !== "import"
      && GOV_DEFAULTS[bestLearned.rule.gov] === bestLearned.rule.area;
    if (bestLearned && bestLearnedScore >= 145 && !bestLearnedIsAutoDefault) {
      // If auto-learned (non-manual) rule matched, let curated Gazetteer in same governorate verify non-default areas if needed
      const canUseDirectly = (bestLearned.rule.source === "manual" || bestLearned.rule.source === "import");
      if (canUseDirectly) {
        const govChanged = govClean && govClean !== bestLearned.rule.gov;
        return {
          gov: bestLearned.rule.gov,
          city: ensureValidArea(bestLearned.rule.gov, bestLearned.rule.area),
          confidence: "high",
          note: govChanged ? \`🧠 متعلم (\${bestLearned.rule.phrase}) -> \${bestLearned.rule.gov}\` : \`🧠 من ذاكرة الأماكن (\${bestLearned.rule.phrase})\`,
          matchSource: "learned",
          matchPhrase: bestLearned.rule.phrase
        };
      }
      // Remember candidate so curated gazetteer can override stale history/confirmed guesses if it finds a specific KB match
      var _softLearnedCandidate = bestLearned;
    } else if (bestLearned && bestLearnedScore >= 145) {
      var _softLearnedCandidate = bestLearned;
    }
  }

  function evaluateScope(allowedGovSet, isGlobalRescue) {
    let bestMatch = null;
    let bestScore = 0;
    const minFuzzyLen = isGlobalRescue ? 5 : 4;

    // Score verified Egypt Places & Streets Gazetteer (KB)
    for (const kb of LOCATION_INDEX.kbEntries) {
      if (allowedGovSet && !allowedGovSet.has(kb.gov)) continue;
      if (kb.ifGov) {
        if (isGlobalRescue) continue;
        if (govClean && !kb.ifGov.includes(govClean)) continue;
        if (!govClean && !kb.ifGov.includes("")) continue;
      }

      for (const pat of kb.patterns) {
        if (isGlobalRescue && (AMBIGUOUS_SINGLE_NAMES.has(pat.aliasNoAl) || LOCATION_INDEX.multiGovNames.has(pat.aliasNoAl) || GENERIC_SCOPED_PREFIX_RE.test(pat.alias) || GENERIC_SCOPED_PREFIX_RE.test(pat.aliasNoAl))) continue;
        let sc = 0;
        let inPrimary = false;
        if (pat.re.test(primaryNoAl)) {
          sc = 138 + pat.aliasNoAl.length * 4 + (pat.words.length - 1) * 14;
          inPrimary = true;
        } else if (pat.noSpace.length >= 6 && primaryNoSpace.includes(pat.noSpace)) {
          sc = 130 + pat.noSpace.length * 3;
          inPrimary = true;
        } else if (pat.re.test(fullNoAl)) {
          sc = 58 + pat.aliasNoAl.length * 2 + (pat.words.length - 1) * 10;
          if (landmarkEntities.has(pat.aliasNoAl)) sc -= 85;
        } else if (fuzzyWordsMatch(pat.words, primaryTokens, minFuzzyLen)) {
          sc = 104 + pat.aliasNoAl.length * 2 + (pat.words.length - 1) * 10;
          inPrimary = true;
        }
        if (sc <= 0) continue;
        if (kb.gov === govClean) sc += 35;
        else if (["القاهرة", "الجيزة", "القليوبية"].includes(govClean) && kb.gov === "أطراف القاهرة والجيزة") sc += 20;
        if (inPrimary && pat.words.length >= 2) sc += 8;

        if (sc > bestScore) {
          bestScore = sc;
          bestMatch = { gov: kb.gov, city: kb.area, statusCode: 1, matchSource: "gazetteer", matchPhrase: pat.alias };
        }
      }
    }

    // Score official Turbo Areas directly across allowedGovSet
    const govKeys = allowedGovSet ? Array.from(allowedGovSet) : Object.keys(LOCATION_INDEX.govAreas);
    for (const g of govKeys) {
      const areaList = LOCATION_INDEX.govAreas[g] || [];
      for (const item of areaList) {
        let maxItemScore = 0;
        let matchedPat = "";
        for (const p of item.patterns) {
          if (isGlobalRescue && (AMBIGUOUS_SINGLE_NAMES.has(p.patNoAl) || LOCATION_INDEX.multiGovNames.has(p.patNoAl) || GENERIC_SCOPED_PREFIX_RE.test(p.pat) || GENERIC_SCOPED_PREFIX_RE.test(p.patNoAl) || p.patNoAl === "بنك اهلي" || (p.words.length === 1 && p.patNoAl.length < 5))) continue;
          let sc = 0;
          if (p.re.test(primaryNoAl)) {
            sc = 140 + p.patNoAl.length * 4 + (p.words.length - 1) * 14;
            if (p.patNoAl === item.cnNoAl) sc += 22;
          } else if (p.noSpace.length >= 6 && primaryNoSpace.includes(p.noSpace)) {
            sc = 132 + p.noSpace.length * 3;
          } else if (p.re.test(fullNoAl)) {
            sc = 56 + p.patNoAl.length * 2 + (p.words.length - 1) * 10;
            if (landmarkEntities.has(p.patNoAl)) sc -= 85;
          } else if (fuzzyWordsMatch(p.words, primaryTokens, minFuzzyLen)) {
            sc = 100 + p.patNoAl.length * 2 + (p.words.length - 1) * 10;
          } else if (!isGlobalRescue && p.words.length === 1 && p.patNoAl.length >= minFuzzyLen) {
            if (fullTokens.some(t => t.length >= minFuzzyLen && editDistance(t, p.patNoAl) <= 1)) {
              sc = 64 + p.patNoAl.length * 2;
              if (landmarkEntities.has(p.patNoAl)) sc -= 85;
            }
          }
          if (sc > 0) {
            if (item.statusCode === 1) sc += 8;
            else if (item.statusCode === 0) sc -= 18;
            if (g === govClean) sc += 35;
            else if (["القاهرة", "الجيزة", "القليوبية"].includes(govClean) && g === "أطراف القاهرة والجيزة") sc += 18;
          }
          if (sc > maxItemScore) { maxItemScore = sc; matchedPat = p.pat; }
        }
        if (maxItemScore > bestScore) {
          bestScore = maxItemScore;
          bestMatch = { gov: g, city: item.city, statusCode: item.statusCode, matchSource: "turbo_db", matchPhrase: matchedPat };
        }
      }
    }
    return { bestMatch, bestScore };
  }

  // Pass 1: Local Governorate + Greater Cairo Neighbor Scope
  let finalMatch = null;
  let finalScore = 0;
  if (TURBO_DB[govClean]) {
    const scope = new Set([govClean]);
    if (["القاهرة", "الجيزة", "القليوبية"].includes(govClean)) {
      scope.add("أطراف القاهرة والجيزة");
    }
    const localRes = evaluateScope(scope, false);
    finalMatch = localRes.bestMatch;
    finalScore = localRes.bestScore;
  }

  // Pass 2: Full-Egypt Cross-Governorate Rescue (only if local scope failed to find a clear match)
  const rescueThreshold = TURBO_DB[govClean] ? 138 : 100;
  if (!finalMatch || finalScore < 85) {
    const globalRes = evaluateScope(null, true);
    if (globalRes.bestMatch && globalRes.bestScore >= rescueThreshold && globalRes.bestScore > finalScore) {
      finalMatch = globalRes.bestMatch;
      finalScore = globalRes.bestScore;
    }
  }

  // If curated gazetteer or official turbo_db found a specific non-default match, prefer it over soft auto-learned defaults
  if (typeof _softLearnedCandidate !== "undefined" && _softLearnedCandidate) {
    const soft = _softLearnedCandidate;
    const officialFoundSpecific = finalMatch && finalScore >= 120 && finalMatch.city !== GOV_DEFAULTS[finalMatch.gov];
    if (!officialFoundSpecific) {
      const govChanged = govClean && govClean !== soft.rule.gov;
      return {
        gov: soft.rule.gov,
        city: ensureValidArea(soft.rule.gov, soft.rule.area),
        confidence: "high",
        note: govChanged ? \`🧠 متعلم (\${soft.rule.phrase}) -> \${soft.rule.gov}\` : \`🧠 من ذاكرة الأماكن (\${soft.rule.phrase})\`,
        matchSource: "learned",
        matchPhrase: soft.rule.phrase
      };
    }
  }

  if (finalMatch && finalScore >= 75) {
    const govChanged = govClean && govClean !== finalMatch.gov;
    return {
      gov: finalMatch.gov,
      city: finalMatch.city,
      confidence: finalScore >= 108 ? "high" : "medium",
      note: govChanged ? \`تم التصحيح تلقائياً إلى \${finalMatch.gov}\` : "",
      matchSource: finalMatch.matchSource,
      matchPhrase: finalMatch.matchPhrase
    };
  }

  const fGov = TURBO_DB[govClean] ? govClean : "القاهرة";
  const fCity = ensureValidArea(fGov, GOV_DEFAULTS[fGov] || (TURBO_DB[fGov]?.areas[0]?.[0] || "وسط البلد"));
  const gn = normNoAl(fGov);
  const mentionsGovCenter = primaryNoAl.includes("مدينه " + gn) || primaryNoAl.includes("مركز " + gn) || primaryNoAl === gn;

  return {
    gov: fGov,
    city: fCity,
    confidence: mentionsGovCenter ? "high" : "low",
    note: mentionsGovCenter ? "" : "⚠️ راجع المنطقة (لم يُذكر المركز بوضوح)",
    matchSource: "default",
    matchPhrase: fCity
  };
}

// ================= CONTINUOUS SELF-LEARNING PLACES & STREETS BRAIN =================
function updatePlacesBadgeCount() {
  const cnt = Array.isArray(learnedPlaceRules) ? learnedPlaceRules.length : 0;
  const b1 = document.getElementById("placesMemCountBadge");
  if (b1) b1.textContent = cnt;
  const b2 = document.getElementById("pbLearnedTotalCount");
  if (b2) b2.textContent = cnt.toLocaleString();
}

function isUsablePlacePhrase(phrase, gov, city) {
  const n = normAr(phrase);
  const noAl = normNoAl(phrase);
  if (!noAl || noAl.length < 4 || /^\\d+$/.test(noAl)) return false;
  if (STOP_PLACE_PHRASES.has(n) || STOP_PLACE_PHRASES.has(noAl)) return false;
  if (noAl === normNoAl(gov) || noAl === normNoAl(city)) return false;
  const words = noAl.split(" ").filter(Boolean);
  if (words.length === 1 && words[0].length < 5) return false;
  if (/^(عماره|شقه|دور|الدور|برج|محل|منزل|بيت|تليفون|موبايل)\\s*\\d*/.test(n) && words.length <= 2) return false;
  return true;
}

function stripLeadingGovFromText(txt, gov) {
  let s = normAr(txt);
  if (!s) return "";
  const allGovTokens = Object.keys(GOV_MAP).map(k => normAr(k)).filter(Boolean);
  if (gov) allGovTokens.unshift(normAr(gov));
  for (const gk of allGovTokens) {
    if (s === gk) return "";
    if (s.startsWith(gk + " ")) {
      s = s.slice(gk.length + 1).trim();
      break;
    }
  }
  return s;
}

function extractPlaceSignatures(rawAddr, addr, city, gov) {
  const rawClean = cleanBoilerplate(rawAddr || addr || "");
  const { primary, full } = splitPrimaryAndLandmark(rawClean);
  const cleanPrimary = stripLeadingGovFromText(primary, gov) || primary;
  const cleanFull = stripLeadingGovFromText(full, gov) || full;
  const out = [];
  const seen = new Set();
  const pushSig = (phrase, kind) => {
    const np = normAr(phrase);
    if (!isUsablePlacePhrase(np, gov, city)) return;
    const noAl = normNoAl(np);
    if (seen.has(noAl)) return;
    seen.add(noAl);
    out.push({ phrase: np, kind });
  };

  // 1) Explicit streets (e.g. "شارع حسان بن ثابت", "شارع الحروبات")
  const streetRe = /(?:^|\\s)((?:شارع)\\s+[\\u0621-\\u064A0-9]+(?:\\s+[\\u0621-\\u064A0-9]+){0,3})(?=\\s+(?:متفرع|امام|بجوار|عند|خلف|جمب|جنب|عماره|شقه|دور|برج)|\\s*$)/g;
  let sm;
  while ((sm = streetRe.exec(cleanFull)) !== null) {
    const sPhrase = sm[1].replace(/\\s+\\d{2,}$/, "").trim();
    pushSig(sPhrase, "street");
  }

  // 2) Named districts, villages, compounds, roads, gates, bridges, stations
  const areaRe = /(?:^|\\s)((?:ميدان|حي|منطقه|قريه|كفر|عزبه|نجع|كمبوند|مساكن|ابراج|كوبري|كوبرى|موقف|محطه|تقسيم|طريق|كورنيش|محور|بوابه|مدخل|دار مصر|سكن مصر|جنه مصر|ابني بيتك|بيت الوطن|الكيلو)\\s+[\\u0621-\\u064A0-9]+(?:\\s+[\\u0621-\\u064A0-9]+){0,2})/g;
  let am;
  while ((am = areaRe.exec(cleanFull)) !== null) {
    pushSig(am[1].trim(), "district");
  }

  // 3) Clean landmarks without glued prepositions ("خلف مسجد ابو عمر" -> "مسجد ابو عمر")
  const lmRe = /(?:^|\\s)((?:مسجد|جامع|مستشفي|مدرسه|كنيسه|مول|نادي|سنترال|معهد|كليه|محكمه|شركه|مصنع|مستودع|مجمع)\\s+[\\u0621-\\u064A]+(?:\\s+[\\u0621-\\u064A]+){0,2})(?=\\s|$)/g;
  let lm;
  while ((lm = lmRe.exec(cleanFull)) !== null) {
    pushSig(lm[1].trim(), "landmark");
  }

  // 4) Concise primary location stem (even on long addresses: take first 2..4 non-building words)
  const trimmedPrimary = cleanPrimary
    .replace(/\\b(عماره|شقه|دور|الدور|رقم|بجوار|امام|خلف|عند|ورا|جنب|جمب)\\s*\\d*/g, " ")
    .replace(/\\b\\d+\\b/g, " ")
    .replace(/\\s+/g, " ")
    .trim();
  const pw = trimmedPrimary.split(" ").filter(Boolean);
  if (pw.length >= 1 && pw.length <= 4 && trimmedPrimary.length >= 5 && trimmedPrimary.length <= 36) {
    pushSig(trimmedPrimary, out.length ? "district" : "landmark");
  } else if (pw.length > 4) {
    const head2 = pw.slice(0, 2).join(" ");
    const head3 = pw.slice(0, 3).join(" ");
    if (head3.length >= 6 && head3.length <= 34) pushSig(head3, "district");
    if (head2.length >= 6 && head2.length <= 28) pushSig(head2, "district");
  }

  return out;
}

let _learnedLookupArrRef = null;
let _learnedLookupLen = -1;
let _learnedRuleByNoAlGov = new Map();
let _learnedRuleByNoAlFirst = new Map();

function invalidateLearnedPlaceLookup() {
  _learnedLookupArrRef = null;
  _learnedLookupLen = -1;
}

function ensureLearnedPlaceLookup() {
  if (_learnedLookupArrRef === learnedPlaceRules && _learnedLookupLen === learnedPlaceRules.length) {
    return;
  }
  _learnedRuleByNoAlGov = new Map();
  _learnedRuleByNoAlFirst = new Map();
  for (let i = 0; i < learnedPlaceRules.length; i++) {
    const x = learnedPlaceRules[i];
    if (!x || !x.phrase) continue;
    const xNoAl = normNoAl(x.phrase);
    if (!xNoAl) continue;
    const gk = xNoAl + '|' + (x.gov || '');
    if (!_learnedRuleByNoAlGov.has(gk)) _learnedRuleByNoAlGov.set(gk, x);
    if (!_learnedRuleByNoAlFirst.has(xNoAl)) _learnedRuleByNoAlFirst.set(xNoAl, x);
  }
  _learnedLookupArrRef = learnedPlaceRules;
  _learnedLookupLen = learnedPlaceRules.length;
}

function mergeLearnedPlaceRuleIntoMemory(rule) {
  if (!rule || !rule.phrase || !rule.gov || !rule.area) return false;
  if (!TURBO_DB[rule.gov]) return false;
  const validCity = ensureValidArea(rule.gov, rule.area);
  const nPhrase = normAr(rule.phrase);
  const noAl = normNoAl(nPhrase);
  if (!isUsablePlacePhrase(nPhrase, rule.gov, validCity)) return false;

  const isScoped = !!rule.scopeGov || isSharedOrGenericPlacePhrase(nPhrase, rule.gov);
  ensureLearnedPlaceLookup();
  const ex = isScoped
    ? _learnedRuleByNoAlGov.get(noAl + '|' + rule.gov)
    : _learnedRuleByNoAlFirst.get(noAl);

  if (ex) {
    const prevGov = ex.gov;
    const prevNoAl = normNoAl(ex.phrase);
    const shouldOverwriteTarget = (rule.source === "manual" || rule.source === "import")
      || (rule.source === "turbo_live" && ex.source === "history");
    if (shouldOverwriteTarget) {
      ex.gov = rule.gov;
      ex.area = validCity;
      ex.phrase = nPhrase;
      ex.source = rule.source;
    }
    ex.hits = (Number(ex.hits) || 1) + (rule.hits ? 0 : 1);
    ex.updatedAt = rule.updatedAt || new Date().toISOString();
    if (rule.sampleAddr) ex.sampleAddr = rule.sampleAddr;
    if (isScoped || isSharedOrGenericPlacePhrase(ex.phrase, ex.gov)) ex.scopeGov = ex.gov;
    if (ex.gov !== prevGov || normNoAl(ex.phrase) !== prevNoAl) {
      invalidateLearnedPlaceLookup();
    }
    return false;
  }

  const newRule = {
    id: rule.id || ("lp_" + Date.now() + "_" + Math.random().toString(36).slice(2, 6)),
    phrase: nPhrase,
    gov: rule.gov,
    area: validCity,
    kind: rule.kind || "street",
    hits: Number(rule.hits) || 1,
    sampleAddr: String(rule.sampleAddr || "").slice(0, 80),
    source: rule.source || "manual",
    scopeGov: rule.scopeGov || (isScoped ? rule.gov : ""),
    updatedAt: rule.updatedAt || new Date().toISOString()
  };
  learnedPlaceRules.unshift(newRule);

  if (learnedPlaceRules.length > 5000) {
    learnedPlaceRules.sort((a, b) => {
      const rank = s => s === "manual" ? 4 : (s === "import" ? 3 : (s === "turbo_live" ? 2 : 1));
      return (rank(b.source) - rank(a.source)) || ((b.hits || 1) - (a.hits || 1));
    });
    learnedPlaceRules.length = 5000;
    invalidateLearnedPlaceLookup();
  } else {
    _learnedLookupLen = learnedPlaceRules.length;
    const gk = noAl + '|' + newRule.gov;
    if (!_learnedRuleByNoAlGov.has(gk)) _learnedRuleByNoAlGov.set(gk, newRule);
    _learnedRuleByNoAlFirst.set(noAl, newRule);
  }
  return true;
}

function sanitizeAndRescopeLearnedPlaces() {
  ensureFullLocationIndexReady();
  if (!Array.isArray(learnedPlaceRules) || !learnedPlaceRules.length) return 0;
  let fixed = 0;
  const cleaned = [];
  const seenKeys = new Set();

  for (const lr of learnedPlaceRules) {
    if (!lr || !lr.phrase || !lr.gov || !lr.area || !TURBO_DB[lr.gov]) { fixed++; continue; }
    const nPhrase = normAr(lr.phrase);
    const noAl = normNoAl(nPhrase);
    const validArea = ensureValidArea(lr.gov, lr.area);
    if (!isUsablePlacePhrase(nPhrase, lr.gov, validArea)) { fixed++; continue; }

    // Drop stale auto-learned rules that fell back to GOV_DEFAULTS if KB/Turbo DB already knows a specific area for that address
    const isAutoRule = lr.source !== "manual" && lr.source !== "import";
    if (isAutoRule && validArea === GOV_DEFAULTS[lr.gov]) {
      const testAddr = normNoAl(lr.sampleAddr || nPhrase);
      const kbMatch = (LOCATION_INDEX.kbEntries || []).some(kb =>
        kb.gov === lr.gov && kb.area !== validArea && kb.patterns.some(p => p.re.test(testAddr) || (p.noSpace.length >= 6 && testAddr.replace(/\\s+/g, "").includes(p.noSpace)))
      );
      if (kbMatch) { fixed++; continue; }
    }

    const shouldScope = isSharedOrGenericPlacePhrase(nPhrase, lr.gov);
    let nextScope = shouldScope ? lr.gov : (lr.scopeGov || "");
    if (nextScope && nextScope !== lr.gov) nextScope = lr.gov;
    if (nextScope !== (lr.scopeGov || "") || validArea !== lr.area || nPhrase !== lr.phrase) fixed++;

    const dedupKey = noAl + "|" + (nextScope || "*");
    if (seenKeys.has(dedupKey)) { fixed++; continue; }
    seenKeys.add(dedupKey);

    cleaned.push(Object.assign({}, lr, {
      phrase: nPhrase,
      area: validArea,
      scopeGov: nextScope
    }));
  }
  if (fixed > 0) {
    learnedPlaceRules = cleaned;
    SERVER_DB.learnedPlaceRules = learnedPlaceRules;
    invalidateLearnedPlaceLookup();
  }
  return fixed;
}

function learnPlaceFromRow(row, source, opts) {
  opts = opts || {};
  if (!row || !row.gov || !row.city || !TURBO_DB[row.gov]) return { learned: [], propagated: 0 };
  const sigs = extractPlaceSignatures(row.rawAddr, row.addr, row.city, row.gov);
  if (!sigs.length) return { learned: [], propagated: 0 };

  const learned = [];
  for (const s of sigs.slice(0, 3)) {
    mergeLearnedPlaceRuleIntoMemory({
      phrase: s.phrase,
      gov: row.gov,
      area: row.city,
      kind: s.kind,
      sampleAddr: row.rawAddr || row.addr || "",
      source: source || "manual"
    });
    learned.push(s.phrase);
  }

  rebuildLocationIndex(true);
  SERVER_DB.learnedPlaceRules = learnedPlaceRules;
  updatePlacesBadgeCount();

  let propagated = 0;
  if (opts.propagateToSheet && Array.isArray(convertedRows) && convertedRows.length > 1) {
    for (const other of convertedRows) {
      if (!other || other.idx === row.idx || other.apiStatus === "sent" || other.apiStatus === "sending") continue;
      if (other.regionNote === "تم التحديد يدوياً") continue;
      const otherFullNoAl = normNoAl(other.rawAddr || other.addr || "");
      const matched = sigs.some(s => otherFullNoAl.includes(normNoAl(s.phrase)));
      if (matched && (other.gov !== row.gov || other.city !== row.city)) {
        other.gov = row.gov;
        other.city = row.city;
        const st = getAreaStatusLabel(other.gov, other.city);
        other.areaStatusCode = st.code;
        other.areaStatusText = st.text;
        other.confidence = "high";
        other.regionNote = \`🧠 تطبيق تلقائي (\${sigs[0].phrase})\`;
        other.addr = expandShortAddress(other.rawAddr, other.gov, other.city);
        syncOrderToLedger(other, true);
        propagated++;
      }
    }
  }

  if (!opts.deferSave) scheduleDbSave();
  return { learned, propagated };
}

let _minedTurboShipmentIds = new Set();

function mineSingleTurboMissionDetail(detKey, det, idToLoc, idToGov, silent) {
  const shipments = Array.isArray(det?.shipments) ? det.shipments : [];
  if (!shipments.length) return 0;
  if (!SERVER_DB.minedTurboMissionSigs || typeof SERVER_DB.minedTurboMissionSigs !== "object") {
    SERVER_DB.minedTurboMissionSigs = {};
  }
  const missionSig = String(shipments.length) + "|" + String(det.cachedAt || "");
  if (silent && SERVER_DB.minedTurboMissionSigs[detKey] === missionSig) {
    return 0;
  }

  let added = 0;
  for (let i = 0; i < shipments.length; i++) {
    const sh = shipments[i];
    if (!sh || !sh.address) continue;
    if (sh.status_slug === "cancelled") continue;
    const mineKey = sh.id ? ("id:" + sh.id) : (detKey + ":" + (sh.code || sh.address));
    if (silent && _minedTurboShipmentIds.has(mineKey)) continue;
    _minedTurboShipmentIds.add(mineKey);
    const loc = sh.city_id != null ? idToLoc[String(sh.city_id)] : null;
    const gov = (loc && loc.gov) || (sh.state_id != null ? idToGov[String(sh.state_id)] : "");
    const area = (loc && loc.area) || "";
    if (!gov || !area || !TURBO_DB[gov]) continue;

    const raw = String(sh.address || "").trim();
    if (!raw || raw.length < 4) continue;
    const defCity = GOV_DEFAULTS[gov];
    const isDefaultArea = !!(defCity && area === defCity && !normNoAl(raw).includes(normNoAl(defCity)));

    const sigs = extractPlaceSignatures(raw, raw, area, gov);
    for (const s of sigs.slice(0, 4)) {
      const inserted = mergeLearnedPlaceRuleIntoMemory({
        phrase: s.phrase,
        gov,
        area,
        kind: s.kind,
        sampleAddr: raw,
        scopeGov: isDefaultArea ? gov : "",
        source: "turbo_live"
      });
      if (inserted) added++;
    }

    if (sh.ai_city && typeof sh.ai_city === "string") {
      const aiC = normAr(sh.ai_city);
      const aiNoAl = normNoAl(aiC);
      if (aiNoAl && aiNoAl.length >= 4 && aiNoAl !== normNoAl(gov) && aiNoAl !== normNoAl(area)) {
        const insAi = mergeLearnedPlaceRuleIntoMemory({
          phrase: aiC,
          gov,
          area,
          kind: "district",
          sampleAddr: raw,
          scopeGov: isDefaultArea || aiNoAl.length <= 6 ? gov : "",
          source: "turbo_live"
        });
        if (insAi) added++;
      }
    }

    if (sh.landmark && typeof sh.landmark === "string") {
      const lmClean = normAr(sh.landmark);
      if (lmClean.length >= 5) {
        const insLm = mergeLearnedPlaceRuleIntoMemory({
          phrase: lmClean,
          gov,
          area,
          kind: "landmark",
          sampleAddr: raw,
          scopeGov: gov,
          source: "turbo_live"
        });
        if (insLm) added++;
      }
    }
  }
  SERVER_DB.minedTurboMissionSigs[detKey] = missionSig;
  return added;
}

function minePlacesFromTurboLive(silent) {
  if (!LOCATION_INDEX || !LOCATION_INDEX.idToLoc || Object.keys(LOCATION_INDEX.idToLoc).length === 0) {
    if (typeof rebuildLocationIdLookup === "function") rebuildLocationIdLookup();
  }
  const idToLoc = (LOCATION_INDEX && LOCATION_INDEX.idToLoc) || {};
  const idToGov = (LOCATION_INDEX && LOCATION_INDEX.idToGov) || {};
  let added = 0;

  const detMap = (typeof turboMissionDetailsMap !== "undefined" && turboMissionDetailsMap) ? turboMissionDetailsMap : {};
  for (const [detKey, det] of Object.entries(detMap)) {
    added += mineSingleTurboMissionDetail(detKey, det, idToLoc, idToGov, silent);
  }

  if (added > 0) {
    rebuildLocationIndex(true);
    SERVER_DB.learnedPlaceRules = learnedPlaceRules;
    updatePlacesBadgeCount();
    if (!silent) saveDatabaseToDisk(true);
  }
  return added;
}

let _asyncMiningRunId = 0;
async function minePlacesFromTurboLiveAsync() {
  const runId = ++_asyncMiningRunId;
  if (!LOCATION_INDEX || !LOCATION_INDEX.idToLoc || Object.keys(LOCATION_INDEX.idToLoc).length === 0) {
    if (typeof rebuildLocationIdLookup === "function") rebuildLocationIdLookup();
  }
  const idToLoc = (LOCATION_INDEX && LOCATION_INDEX.idToLoc) || {};
  const idToGov = (LOCATION_INDEX && LOCATION_INDEX.idToGov) || {};
  const sigs = (SERVER_DB.minedTurboMissionSigs && typeof SERVER_DB.minedTurboMissionSigs === "object")
    ? SERVER_DB.minedTurboMissionSigs : {};
  const detMap = (typeof turboMissionDetailsMap !== "undefined" && turboMissionDetailsMap) ? turboMissionDetailsMap : {};
  const pendingEntries = [];
  for (const [detKey, det] of Object.entries(detMap)) {
    const shList = Array.isArray(det?.shipments) ? det.shipments : [];
    if (!shList.length) continue;
    const expectedSig = String(shList.length) + "|" + String(det.cachedAt || "");
    if (sigs[detKey] === expectedSig) continue;
    pendingEntries.push([detKey, det]);
  }
  if (!pendingEntries.length) return 0;

  let added = 0;
  const chunkSize = 12;
  for (let i = 0; i < pendingEntries.length; i += chunkSize) {
    if (runId !== _asyncMiningRunId) return added;
    const end = Math.min(pendingEntries.length, i + chunkSize);
    for (let j = i; j < end; j++) {
      added += mineSingleTurboMissionDetail(pendingEntries[j][0], pendingEntries[j][1], idToLoc, idToGov, true);
    }
    if (end < pendingEntries.length) {
      await new Promise(r => setTimeout(r, 12));
    }
  }
  if (runId !== _asyncMiningRunId) return added;
  if (added > 0) {
    rebuildLocationIndex(true);
    SERVER_DB.learnedPlaceRules = learnedPlaceRules;
    updatePlacesBadgeCount();
  }
  return added;
}

function minePlacesFromHistory(silent) {
  let walletAdded = 0;
  let scanned = 0;
  for (const t of (Array.isArray(walletTransactions) ? walletTransactions : [])) {
    if (!t || !t.gov || !t.area || !TURBO_DB[t.gov]) continue;
    if (t.sentStatus !== "sent" && !t.apiCode) continue;
    const raw = String(t.rawAddr || t.address || "").trim();
    if (!raw || raw === "القاهرة - وسط البلد") continue;
    const defCity = GOV_DEFAULTS[t.gov];
    const isDefaultArea = !!(defCity && t.area === defCity && !normNoAl(raw).includes(normNoAl(defCity)));
    scanned++;
    const sigs = extractPlaceSignatures(raw, t.address, t.area, t.gov);
    for (const s of sigs.slice(0, 4)) {
      // If it matched a default area without naming it, only learn strictly scoped street/landmark/district rules
      if (isDefaultArea && s.kind === "landmark" && normNoAl(s.phrase).split(" ").length < 2) continue;
      const inserted = mergeLearnedPlaceRuleIntoMemory({
        phrase: s.phrase,
        gov: t.gov,
        area: t.area,
        kind: s.kind,
        sampleAddr: raw,
        scopeGov: isDefaultArea ? t.gov : "",
        source: "history"
      });
      if (inserted) walletAdded++;
    }
  }

  const turboAdded = minePlacesFromTurboLive(true);
  const added = walletAdded + turboAdded;

  if (added > 0) {
    rebuildLocationIndex(true);
    SERVER_DB.learnedPlaceRules = learnedPlaceRules;
    updatePlacesBadgeCount();
    if (!silent) saveDatabaseToDisk(true);
  }
  if (!silent) {
    renderUnmatchedPlacesQueue();
    if (added > 0) {
      renderPlacesBrainList();
      showToast(\`⚡ تم استخلاص \${added} مكان وشارع جديد! (من السجل: \${walletAdded} • من شحنات تربو الحية: \${turboAdded})\`, "#059669");
    } else {
      showToast(\`ℹ️ كل الأماكن الصالحة من السجل (\${scanned}) وشحنات تربو محفوظة بالفعل في الذاكرة\`, "#0284c7");
    }
  }
  return added;
}

function reapplyLocationMatchingToCurrentSheet() {
  if (!convertedRows || !convertedRows.length) {
    showToast("ℹ️ لا يوجد شيت مفتوح حالياً لإعادة مطابقته", "#d97706");
    return;
  }
  let changed = 0;
  for (const r of convertedRows) {
    if (!r || r.apiStatus === "sent" || r.apiStatus === "sending") continue;
    const prevKey = r.gov + "|" + r.city + "|" + r.confidence;
    const resolved = resolveGovAndCity(r.origGov || r.gov, r.rawAddr || r.addr);
    const areaStatus = getAreaStatusLabel(resolved.gov, resolved.city);
    r.gov = resolved.gov;
    r.city = resolved.city;
    r.confidence = resolved.confidence;
    r.regionNote = resolved.note;
    r.areaStatusCode = areaStatus.code;
    r.areaStatusText = areaStatus.text;
    r.addr = expandShortAddress(r.rawAddr || r.addr, r.gov, r.city);
    syncOrderToLedger(r, true);
    if ((r.gov + "|" + r.city + "|" + r.confidence) !== prevKey) changed++;
  }
  renderTable();
  scheduleDbSave();
  showToast(\`🔄 تمت إعادة مطابقة الشيت بالكامل (تحديث \${changed} أوردر بدقة أعلى)\`, "#059669");
}

// ---------- Places Brain Modal UI ----------
function populateAreaSelectForGov(govName, selectId, selectedArea) {
  const areaSel = document.getElementById(selectId);
  if (!areaSel) return;
  const areas = TURBO_DB[govName]?.areas || [];
  areaSel.innerHTML = areas.map(a => {
    const tag = a[1] === 0 ? " (غير مغطاة)" : (a[1] === 2 ? " (نقطة تسليم)" : "");
    const selAttr = a[0] === selectedArea ? "selected" : "";
    return \`<option value="\${escHtmlSafe(a[0])}" \${selAttr}>\${escHtmlSafe(a[0])}\${tag}</option>\`;
  }).join("");
}

function openPlacesBrainModal() {
  ensureFullLocationIndexReady();
  const modal = document.getElementById("placesBrainModal");
  if (!modal) return;
  const govNames = Object.keys(TURBO_DB).filter(g => g !== "شحن دولي");
  const testGovSel = document.getElementById("pbTestGov");
  if (testGovSel) {
    testGovSel.innerHTML = '<option value="">-- بدون تحديد محافظة --</option>'
      + govNames.map(g => \`<option value="\${escHtmlSafe(g)}">\${escHtmlSafe(g)}</option>\`).join("");
  }
  const addGovSel = document.getElementById("pbAddGov");
  if (addGovSel) {
    const prevGov = addGovSel.value || "القاهرة";
    addGovSel.innerHTML = govNames.map(g => \`<option value="\${escHtmlSafe(g)}" \${g === prevGov ? "selected" : ""}>\${escHtmlSafe(g)}</option>\`).join("");
    const activeGov = addGovSel.value || "القاهرة";
    populateAreaSelectForGov(activeGov, "pbAddArea", GOV_DEFAULTS[activeGov] || "");
  }
  updatePlacesBadgeCount();
  renderUnmatchedPlacesQueue();
  renderPlacesBrainList();
  modal.classList.remove("hidden");
}

function getUnmatchedAddressCandidates() {
  const out = [];
  const seen = new Set();
  if (Array.isArray(convertedRows)) {
    for (const r of convertedRows) {
      if (!r || r.confidence !== "low") continue;
      const addr = String(r.rawAddr || r.addr || "").trim();
      if (!addr || addr.length < 3) continue;
      const key = normNoAl(addr);
      if (seen.has(key)) continue;
      seen.add(key);
      out.push({ source: "sheet", idx: r.idx, addr, gov: r.gov || "القاهرة", area: r.city || "" });
    }
  }
  if (Array.isArray(walletTransactions)) {
    for (const t of walletTransactions.slice(0, 120)) {
      if (out.length >= 15) break;
      const raw = String(t.rawAddr || t.address || "").trim();
      if (!raw || raw.length < 4 || raw === "القاهرة - وسط البلد") continue;
      const key = normNoAl(raw);
      if (seen.has(key)) continue;
      const res = resolveGovAndCity(t.gov || "", raw);
      if (res.confidence === "low") {
        seen.add(key);
        out.push({ source: "wallet", idx: null, addr: raw, gov: t.gov || res.gov, area: t.area || res.city });
      }
    }
  }
  return out.slice(0, 15);
}

let _pbUnmatchedItems = [];
function renderUnmatchedPlacesQueue() {
  const listEl = document.getElementById("pbUnmatchedList");
  const secEl = document.getElementById("pbUnmatchedSection");
  const cntEl = document.getElementById("pbUnmatchedCount");
  _pbUnmatchedItems = getUnmatchedAddressCandidates();
  if (cntEl) cntEl.textContent = _pbUnmatchedItems.length;
  if (!listEl) return;
  if (!_pbUnmatchedItems.length) {
    if (secEl) secEl.style.borderColor = "rgba(16,185,129,0.35)";
    listEl.innerHTML = '<div style="font-size:0.79rem;color:var(--emerald);font-weight:700;padding:6px 4px;">✅ ممتاز! جميع العناوين في الشيت الحالي والسجل الأخير متطابقة بدقة ولا توجد عناوين غامضة تحتاج تعليم.</div>';
    return;
  }
  if (secEl) secEl.style.borderColor = "rgba(245,158,11,0.4)";
  const govNames = Object.keys(TURBO_DB).filter(g => g !== "شحن دولي");
  listEl.innerHTML = _pbUnmatchedItems.map((item, i) => {
    const curGov = TURBO_DB[item.gov] ? item.gov : "القاهرة";
    const govOpts = govNames.map(g => \`<option value="\${escHtmlSafe(g)}" \${g === curGov ? "selected" : ""}>\${escHtmlSafe(g)}</option>\`).join("");
    const areas = TURBO_DB[curGov]?.areas || [];
    const areaOpts = areas.map(a => \`<option value="\${escHtmlSafe(a[0])}" \${a[0] === item.area ? "selected" : ""}>\${escHtmlSafe(a[0])}</option>\`).join("");
    return '<div style="display:grid;grid-template-columns:1.5fr 140px 1fr auto;gap:6px;align-items:center;background:var(--bg-elevated);padding:6px 8px;border-radius:10px;border:1px solid var(--border-color);font-size:0.76rem;">' +
      '<div style="font-weight:700;word-break:break-word;">' +
        '<span class="mini-badge ' + (item.source === "sheet" ? "badge-warn" : "badge-info") + '" style="margin:0 0 0 5px;">' + (item.source === "sheet" ? "الشيت #" + item.idx : "السجل") + '</span>' +
        escHtmlSafe(item.addr) +
      '</div>' +
      '<select id="pbUmGov_' + i + '" class="cell-select" onchange="populateAreaSelectForGov(this.value, \\'pbUmArea_' + i + '\\')">' + govOpts + '</select>' +
      '<select id="pbUmArea_' + i + '" class="cell-select">' + areaOpts + '</select>' +
      '<button type="button" class="btn btn-emerald" style="padding:5px 10px;font-size:0.74rem;white-space:nowrap;" onclick="teachUnmatchedAddress(' + i + ')">🧠 علّم</button>' +
    '</div>';
  }).join("");
}

function teachUnmatchedAddress(i) {
  const item = _pbUnmatchedItems[i];
  if (!item) return;
  const gov = document.getElementById("pbUmGov_" + i)?.value || item.gov;
  const area = document.getElementById("pbUmArea_" + i)?.value || item.area;
  if (!gov || !area) return;
  const res = learnPlaceFromRow({
    idx: item.idx || -1,
    rawAddr: item.addr,
    addr: item.addr,
    gov,
    city: area
  }, "manual", { propagateToSheet: true });
  if (!res.learned.length) {
    mergeLearnedPlaceRuleIntoMemory({ phrase: item.addr, gov, area, kind: "landmark", sampleAddr: item.addr, source: "manual" });
    rebuildLocationIndex(true);
    SERVER_DB.learnedPlaceRules = learnedPlaceRules;
    updatePlacesBadgeCount();
  }
  if (item.idx && convertedRows[item.idx - 1]) {
    const r = convertedRows[item.idx - 1];
    r.gov = gov;
    r.city = area;
    const st = getAreaStatusLabel(gov, area);
    r.areaStatusCode = st.code;
    r.areaStatusText = st.text;
    r.confidence = "high";
    r.regionNote = "🧠 تم التعليم يدوياً";
    r.addr = expandShortAddress(r.rawAddr, gov, area);
    syncOrderToLedger(r, true);
    renderTable();
  }
  saveDatabaseToDisk(true);
  renderUnmatchedPlacesQueue();
  renderPlacesBrainList();
  showToast(\`🧠 تم تعليم وحفظ "\${item.addr}" ← \${gov} - \${area}\`, "#059669");
}

function exportLearnedPlacesJson() {
  if (!learnedPlaceRules || !learnedPlaceRules.length) {
    showToast("⚠️ لا توجد أماكن متعلمة للتصدير بعد", "#d97706");
    return;
  }
  const blob = new Blob([JSON.stringify(learnedPlaceRules, null, 2)], { type: "application/json;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "learned_places_backup_" + new Date().toISOString().slice(0, 10) + ".json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  showToast(\`📤 تم تصدير \${learnedPlaceRules.length} قاعدة مكان بنجاح!\`, "#059669");
}

function closePlacesBrainModal() {
  document.getElementById("placesBrainModal")?.classList.add("hidden");
}

function runLiveAddressTest() {
  const addr = document.getElementById("pbTestAddr")?.value || "";
  const rawGov = document.getElementById("pbTestGov")?.value || "";
  const out = document.getElementById("pbTestOutput");
  if (!out) return;
  if (!addr.trim()) {
    out.innerHTML = 'اكتب عنواناً بالأعلى لرؤية النتيجة الفورية وطريقة استخراج الشارع والمنطقة.';
    return;
  }
  const res = resolveGovAndCity(rawGov, addr);
  const formatted = expandShortAddress(addr, res.gov, res.city);
  const confBadge = res.confidence === "high"
    ? '<span class="mini-badge badge-ok" style="margin:0;">✓ دقة عالية</span>'
    : (res.confidence === "medium"
      ? '<span class="mini-badge badge-info" style="margin:0;">دقة متوسطة</span>'
      : '<span class="mini-badge badge-warn" style="margin:0;">⚠️ تحتاج مراجعة</span>');
  out.innerHTML =
    '<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">' +
      '<span>📍 المحافظة: <strong>' + escHtmlSafe(res.gov) + '</strong></span>' +
      '<span>• المنطقة الرسمية: <strong style="color:var(--emerald);">' + escHtmlSafe(res.city) + '</strong></span>' +
      confBadge +
      (res.note ? '<span style="font-size:0.75rem;color:var(--text-muted);">(' + escHtmlSafe(res.note) + ')</span>' : '') +
    '</div>' +
    '<div style="font-size:0.74rem;color:var(--text-muted);margin-top:4px;">📝 العنوان النهائي للشحن: ' + escHtmlSafe(formatted) + '</div>';
}

function addLearnedPlaceManual() {
  const phrase = (document.getElementById("pbAddPhrase")?.value || "").trim();
  const gov = document.getElementById("pbAddGov")?.value || "";
  const area = document.getElementById("pbAddArea")?.value || "";
  const kind = document.getElementById("pbAddKind")?.value || "street";
  if (!phrase || phrase.length < 3 || !gov || !area) {
    showToast("⚠️ اكتب اسم الشارع أو المكان واختر المحافظة والمنطقة", "#d97706");
    return;
  }
  mergeLearnedPlaceRuleIntoMemory({ phrase, gov, area, kind, source: "manual" });
  rebuildLocationIndex(true);
  SERVER_DB.learnedPlaceRules = learnedPlaceRules;
  updatePlacesBadgeCount();
  renderPlacesBrainList();
  saveDatabaseToDisk(true);
  if (document.getElementById("pbAddPhrase")) document.getElementById("pbAddPhrase").value = "";
  showToast(\`🧠 تم حفظ "\${phrase}" ← \${gov} - \${area}\`, "#059669");
}

function resolveFlexibleGov(rawG) {
  const s = String(rawG || "").trim();
  if (!s) return "";
  if (TURBO_DB[s]) return s;
  const ns = normAr(s);
  if (GOV_MAP[s]) return GOV_MAP[s];
  if (GOV_MAP[ns]) return GOV_MAP[ns];
  return Object.keys(TURBO_DB).find(g => normAr(g) === ns) || "";
}

function ingestPlacePairs(pairs) {
  let added = 0;
  for (const item of pairs) {
    const phrase = String(item.phrase || "").trim();
    if (!phrase || phrase.length < 3) continue;
    let gov = resolveFlexibleGov(item.gov);
    let area = String(item.area || "").trim();
    if (!gov && area) {
      const gRes = resolveGovAndCity("", area + " " + phrase);
      gov = gRes.gov;
    }
    if (!gov) {
      const inferred = resolveGovAndCity("", phrase);
      if (inferred.confidence === "high") {
        gov = inferred.gov;
        if (!area) area = inferred.city;
      }
    }
    if (!gov || !TURBO_DB[gov]) continue;
    if (!area) {
      const aRes = resolveGovAndCity(gov, phrase);
      area = aRes.city;
    }
    const validCity = ensureValidArea(gov, area);
    const isNew = mergeLearnedPlaceRuleIntoMemory({
      phrase,
      gov,
      area: validCity,
      kind: item.kind || "import",
      source: "import"
    });
    if (isNew) added++;
  }
  if (added > 0) {
    rebuildLocationIndex(true);
    SERVER_DB.learnedPlaceRules = learnedPlaceRules;
    updatePlacesBadgeCount();
    renderPlacesBrainList();
    saveDatabaseToDisk(true);
  }
  return added;
}

function importPlacesFromTextarea() {
  const txt = (document.getElementById("pbBulkText")?.value || "").trim();
  if (!txt) { showToast("⚠️ الصق قائمة الشوارع والأماكن أولاً", "#d97706"); return; }
  const lines = txt.split(/\\r?\\n/).map(l => l.trim()).filter(Boolean);
  const pairs = [];
  for (const line of lines) {
    const parts = line.split(/[|،,\t]+/).map(p => p.trim()).filter(Boolean);
    if (parts.length >= 3) {
      pairs.push({ phrase: parts[0], gov: parts[1], area: parts[2] });
    } else if (parts.length === 2) {
      const gCheck = resolveFlexibleGov(parts[1]);
      pairs.push(gCheck ? { phrase: parts[0], gov: gCheck, area: "" } : { phrase: parts[0], gov: "", area: parts[1] });
    } else if (parts.length === 1) {
      pairs.push({ phrase: parts[0], gov: "", area: "" });
    }
  }
  const added = ingestPlacePairs(pairs);
  if (added > 0) {
    document.getElementById("pbBulkText").value = "";
    showToast(\`✅ تم استيراد وحفظ \${added} شارع ومكان جديد بالذاكرة!\`, "#059669");
  } else {
    showToast("⚠️ تأكد من كتابة اسم الشارع متبوعاً بـ | المحافظة | المنطقة", "#d97706");
  }
}

function importPlacesBulkFile(e) {
  const file = e.target.files?.[0];
  if (!file) return;
  const ext = file.name.split(".").pop().toLowerCase();
  const reader = new FileReader();
  reader.onload = function(evt) {
    try {
      const pairs = [];
      if (ext === "json") {
        const arr = JSON.parse(String(evt.target.result || "[]"));
        if (Array.isArray(arr)) {
          for (const x of arr) {
            if (x && (x.phrase || x.keyword || x.street || x.name)) {
              pairs.push({ phrase: x.phrase || x.keyword || x.street || x.name, gov: x.gov || x.governorate || "", area: x.area || x.city || "" });
            }
          }
        }
      } else if (ext === "txt" || ext === "csv") {
        const text = String(evt.target.result || "");
        for (const line of text.split(/\\r?\\n/).map(s => s.trim()).filter(Boolean)) {
          const parts = line.split(/[|،,\t;]+/).map(p => p.trim()).filter(Boolean);
          if (parts.length >= 3) pairs.push({ phrase: parts[0], gov: parts[1], area: parts[2] });
          else if (parts.length === 2) pairs.push({ phrase: parts[0], gov: parts[1], area: "" });
          else if (parts.length === 1) pairs.push({ phrase: parts[0], gov: "", area: "" });
        }
      } else if (typeof XLSX !== "undefined") {
        const wb = XLSX.read(new Uint8Array(evt.target.result), { type: "array" });
        const rows = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { defval: "" });
        for (const r of rows) {
          const p = r["الشارع"] || r["المكان"] || r["المنطقة"] || r["العنوان"] || r["العنوان*"] || r["اسم الشارع"] || r["keyword"] || Object.values(r)[0] || "";
          const g = r["المحافظة"] || r["المحافظة*"] || r["اسم المحافظة"] || r["gov"] || Object.values(r)[1] || "";
          const a = r["المدينة"] || r["المدينة*"] || r["اسم المنطقة"] || r["المنطقة الرسمية"] || r["area"] || Object.values(r)[2] || "";
          pairs.push({ phrase: p, gov: g, area: a });
        }
      }
      const added = ingestPlacePairs(pairs);
      showToast(added > 0 ? \`📥 تم استيراد \${added} شارع ومكان من الملف بنجاح!\` : "⚠️ لم يتم العثور على أماكن جديدة صالحة بالملف", added > 0 ? "#059669" : "#d97706");
    } catch (err) {
      showToast("❌ خطأ بقراءة ملف الأماكن: " + err.message, "#dc2626");
    }
    e.target.value = "";
  };
  if (ext === "json" || ext === "txt" || ext === "csv") reader.readAsText(file, "utf-8");
  else reader.readAsArrayBuffer(file);
}

function deleteLearnedPlaceRule(id) {
  learnedPlaceRules = learnedPlaceRules.filter(x => x.id !== id);
  invalidateLearnedPlaceLookup();
  rebuildLocationIndex(true);
  SERVER_DB.learnedPlaceRules = learnedPlaceRules;
  updatePlacesBadgeCount();
  renderPlacesBrainList();
  scheduleDbSave();
}

function clearAllLearnedPlaces() {
  if (!learnedPlaceRules.length) return;
  if (!confirm("هل تريد مسح كل القواعد المتعلمة للاماكن؟ (البيانات المدمجة لمصر وTurbo لن تتأثر)")) return;
  learnedPlaceRules = [];
  invalidateLearnedPlaceLookup();
  _minedTurboShipmentIds.clear();
  SERVER_DB.minedTurboMissionSigs = {};
  rebuildLocationIndex(true);
  SERVER_DB.learnedPlaceRules = [];
  updatePlacesBadgeCount();
  renderPlacesBrainList();
  saveDatabaseToDisk(true);
  showToast("🗑 تم مسح ذاكرة الأماكن المتعلمة", "#475569");
}

function renderPlacesBrainList() {
  const listEl = document.getElementById("pbRulesList");
  if (!listEl) return;
  const q = normNoAl(document.getElementById("pbSearchInput")?.value || "");
  const srcFilter = document.getElementById("pbSourceFilter")?.value || "all";
  const rows = (learnedPlaceRules || []).filter(lr => {
    if (srcFilter !== "all" && (lr.source || "manual") !== srcFilter) return false;
    if (!q) return true;
    const hay = normNoAl((lr.phrase || "") + " " + (lr.gov || "") + " " + (lr.area || ""));
    return hay.includes(q);
  });
  if (!rows.length) {
    listEl.innerHTML = '<div style="font-size:0.8rem;color:var(--text-muted);padding:10px;text-align:center;">لا توجد أماكن متعلمة مطابقة بعد — عدّل أي منطقة في جدول الأوردرات أو اضغط "⚡ تعلم شامل (السجل + شحنات تربو)" بالأعلى!</div>';
    return;
  }
  const kindLabel = k => k === "street" ? "🛣️ شارع" : (k === "district" ? "🏘️ حي/قرية" : (k === "import" ? "📥 مستورد" : "📍 مكان"));
  const srcTag = s => s === "turbo_live" ? "☁️ تربو" : (s === "history" ? "⚡ سجل" : (s === "confirmed" ? "✅ مرسل" : (s === "import" ? "📥 مستورد" : "📌 يدوي")));
  listEl.innerHTML = rows.slice(0, 150).map(lr =>
    '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;padding:7px 10px;border-radius:10px;background:var(--bg-elevated);border:1px solid var(--border-color);font-size:0.78rem;">' +
      '<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;min-width:0;flex:1;">' +
        '<span class="mini-badge badge-info" style="margin:0;">' + kindLabel(lr.kind) + '</span>' +
        '<span class="mini-badge" style="margin:0;background:var(--bg-subtle);border:1px solid var(--border-color);">' + srcTag(lr.source) + '</span>' +
        '<strong>' + escHtmlSafe(lr.phrase) + '</strong>' +
        '<span style="color:var(--text-muted);">←</span>' +
        '<span style="color:var(--emerald);font-weight:800;">' + escHtmlSafe(lr.gov) + ' • ' + escHtmlSafe(lr.area) + '</span>' +
        (lr.scopeGov ? '<span class="mini-badge" style="margin:0;font-size:0.68rem;background:rgba(14,165,233,0.1);color:var(--sky);">مقيد: ' + escHtmlSafe(lr.scopeGov) + '</span>' : '') +
        (lr.hits > 1 ? '<span class="mini-badge badge-ok" style="margin:0;">×' + lr.hits + '</span>' : '') +
      '</div>' +
      '<button type="button" class="icon-btn" style="color:var(--rose);" data-rule-id="' + escHtmlSafe(lr.id) + '" onclick="deleteLearnedPlaceRule(this.dataset.ruleId)" title="حذف">🗑</button>' +
    '</div>'
  ).join("") + (rows.length > 150 ? '<div style="text-align:center;font-size:0.74rem;color:var(--text-muted);padding:6px;">عرض أول 150 من ' + rows.length + ' — استخدم البحث للتصفية</div>' : '');
}

// ================= SMART MODEL-AWARE & SELF-LEARNING PRICE ENGINE (17 != 18) =================
function toAsciiDigits(str) {
  if (str === null || str === undefined) return '';
  let s = String(str);
  const ar = '٠١٢٣٤٥٦٧٨٩';
  const fa = '۰۱۲۳۴۵۶۷۸۹';
  for (let i = 0; i < 10; i++) {
    s = s.replace(new RegExp(ar[i], 'g'), String(i)).replace(new RegExp(fa[i], 'g'), String(i));
  }
  return s;
}

function extractProductSignature(contentStr) {
  const raw = toAsciiDigits(contentStr || '').trim();
  if (!raw) {
    return {
      modelKey: 'unknown',
      modelFamily: 'other',
      modelLabel: 'طرد عام',
      bundleType: 'device_only',
      bundleLabel: 'جهاز فقط',
      badgeTone: 'other',
      deviceQty: 1
    };
  }

  const parts = raw
    .split(/\\r?\\n|\\s*\\+\\s*(?=[^\\d]|$)/)
    .map(p => p.trim())
    .filter(Boolean);

  const accStartRe = /^(?:راس\\s*شاحن|رأس\\s*شاحن|شاحن|وصله|وصلة|كابل|ايربود|إيربود|سماعه|سماعة|ساعه|ساعة|سبيكر|صب|عدسه|عدسة|جراب|كفر|اسكرين|اسكرينه|سكرين|باور\\s*بانك|هديه|هدية|ماك\\s*سيف|20\\s*w|airpod|jbl)/i;

  let mainItems = [];
  let accItems = [];
  for (const p of parts) {
    const cleanP = normAr(p);
    if (accStartRe.test(p) || accStartRe.test(cleanP)) {
      accItems.push(p);
    } else {
      mainItems.push(p);
    }
  }
  if (mainItems.length === 0 && parts.length > 0) {
    mainItems = [parts[0]];
    accItems = parts.slice(1);
  }

  let deviceQty = 0;
  for (const mItem of mainItems) {
    const qm = mItem.match(/\\((\\d+)\\)\\s*$/);
    deviceQty += qm ? Math.max(1, parseInt(qm[1], 10)) : 1;
  }
  if (deviceQty < 1) deviceQty = 1;

  const mainText = mainItems.join(' ');
  const mainNorm = normAr(mainText).toLowerCase();
  // Strip RAM/Storage/Wattage & trailing (qty) so 16G or 128G is never confused with model numbers
  const mainNoMem = mainNorm
    .replace(/\\b\\d+\\s*(?:gb?|tb|w|جيجا|تيرا)\\b/gi, ' ')
    .replace(/\\(\\s*\\d+\\s*\\)/g, ' ')
    .replace(/\\s+/g, ' ')
    .trim();

  let modelFamily = 'other';
  let modelKey = 'other';
  let modelLabel = 'جهاز آخر';
  let badgeTone = 'other';

  const detectProVariant = (txt) => {
    if (/pro\\s*max|برو\\s*ماكس|بروماكس|برومكس/i.test(txt)) return { key: 'pro_max', label: ' Pro Max' };
    if (/\\bpro\\b|برو/i.test(txt)) return { key: 'pro', label: ' Pro' };
    if (/\\bplus\\b|بلس/i.test(txt)) return { key: 'plus', label: ' Plus' };
    if (/\\bultra\\b|الترا/i.test(txt)) return { key: 'ultra', label: ' Ultra' };
    return { key: 'std', label: '' };
  };

  if (/\\batfly\\b|ات\\s*فلاي|اتفلاي/i.test(mainNorm)) {
    const nm = mainNoMem.match(/\\b(1\\d|2\\d)\\b/);
    const num = nm ? nm[1] : 'x';
    const vr = detectProVariant(mainNorm);
    modelFamily = 'atfly_' + num;
    modelKey = 'atfly_' + num + '_' + vr.key;
    modelLabel = 'Atfly ' + (num !== 'x' ? num : '') + vr.label;
    badgeTone = 'other';
  } else if (/\\bccit\\b|سي\\s*سي\\s*اي\\s*تي/i.test(mainNorm)) {
    const nm = mainNoMem.match(/\\b(1\\d|2\\d)\\b/);
    const num = nm ? nm[1] : 'x';
    const vr = detectProVariant(mainNorm);
    modelFamily = 'ccit_' + num;
    modelKey = 'ccit_' + num + '_' + vr.key;
    modelLabel = 'Ccit ' + (num !== 'x' ? num : '') + vr.label;
    badgeTone = 'other';
  } else if (/\\bm\\s*-?\\s*hours\\b|\\bsamsung\\b|سامسونج|\\bs\\s*(2\\d)\\b/i.test(mainNorm)) {
    const sm = mainNoMem.match(/\\bs\\s*(2\\d)\\b/i);
    const sNum = sm ? sm[1] : 'x';
    const vr = detectProVariant(mainNorm);
    modelFamily = 's_' + sNum;
    modelKey = 's_' + sNum + '_' + vr.key;
    const prefix = /m\\s*-?\\s*hours/i.test(mainText) ? 'm-hours S' : 'S';
    modelLabel = (sNum !== 'x' ? (prefix + sNum) : 'Samsung') + vr.label;
    badgeTone = 'other';
  } else {
    const ipExplicit = mainNoMem.match(/(?:iphone|i\\s*phone|ايفون|يفوان|ايفوان)\\s*(\\d{1,2})\\b/i);
    const ipImplicit = !ipExplicit ? mainNoMem.match(/\\b(1[3-9]|20)\\s*(?:pro|برو|max|ماكس|plus|بلس)\\b/i) : null;
    const gen = ipExplicit ? ipExplicit[1] : (ipImplicit ? ipImplicit[1] : null);
    if (gen) {
      const vr = detectProVariant(mainNorm);
      modelFamily = 'iphone_' + gen;
      modelKey = 'iphone_' + gen + '_' + vr.key;
      modelLabel = 'iPhone ' + gen + vr.label;
      badgeTone = gen === '18' ? 'ip18' : (gen === '17' ? 'ip17' : 'other');
    } else {
      const cleanedCustom = mainNoMem
        .replace(/\\b(?:silver|orange|desert|blue|black|gold|white|green|pink|titanium|sh|اسود|سيلفر|ازرق|برتقالي|ذهبي|ابيض|تيتانيوم)\\b/gi, ' ')
        .replace(/\\s+/g, ' ')
        .trim();
      const slug = (cleanedCustom || mainNorm).replace(/[^a-z0-9\\u0621-\\u064A]+/gi, '_').replace(/^_+|_+$/g, '').slice(0, 32) || 'item';
      modelFamily = 'custom_' + slug;
      modelKey = 'custom_' + slug;
      modelLabel = mainItems[0].replace(/\\(\\s*\\d+\\s*\\)\\s*$/, '').trim().slice(0, 28) || 'جهاز';
      badgeTone = 'other';
    }
  }

  const accJoined = normAr(accItems.join(' ')).toLowerCase();
  const fullNorm = normAr(raw).toLowerCase();
  const hasCharger = /شاحن|20\\s*w|adapter/i.test(accJoined) || /راس\\s*شاحن/i.test(fullNorm);
  const hasAirpods = /ايربود|سماعه|airpod|t110/i.test(accJoined) || /ايربود|سماعه|t110/i.test(fullNorm);
  const hasWatch = /ساعه|watch|mx10/i.test(accJoined) || /ساعه|watch|mx10/i.test(fullNorm);
  const hasSpeaker = /سبيكر|صب|speaker|jbl/i.test(accJoined) || /سبيكر|صب|jbl/i.test(fullNorm);
  const hasLens = /عدسه|lens/i.test(accJoined) || /عدسه\\s*كاميرا/i.test(fullNorm);
  const hasCase = /جراب|كفر|case|ماك\\s*سيف|magsafe/i.test(accJoined) || /جراب/i.test(fullNorm);
  const hasExplicitNoOffer = /(?:بدون|من\\s*غير)\\s*(?:عرض|هدايا|هديه)/i.test(fullNorm);
  const hasBundleKeyword = !hasExplicitNoOffer && /باكدج|عرض\\s*كامل|هدايا\\s*كامله|بالهداي[اه]|بالعرض|مع\\s*العرض|شامل\\s*العرض/i.test(fullNorm);

  const isOffer = hasWatch || hasAirpods || hasSpeaker || hasBundleKeyword;
  const offerCount = isOffer ? Math.max(1, deviceQty || 1) : 0;

  const majorCount = (hasCharger ? 1 : 0) + (hasAirpods ? 1 : 0) + (hasWatch ? 1 : 0) + (hasSpeaker ? 1 : 0);
  let bundleType = 'device_only';
  let bundleLabel = 'جهاز فقط';
  if (majorCount >= 2 || hasBundleKeyword) {
    bundleType = 'full_bundle';
    bundleLabel = 'باكدج كامل';
  } else if (hasCase || hasLens || majorCount === 1) {
    bundleType = 'case_lens';
    bundleLabel = (hasCase && hasLens) ? 'جراب وعدسة' : (hasCase ? 'بالجراب' : (hasLens ? 'بالعدسة' : 'بهدية'));
  }

  return {
    modelKey,
    modelFamily,
    modelLabel,
    bundleType,
    bundleLabel,
    badgeTone,
    deviceQty,
    isOffer,
    offerCount
  };
}

function detectOfferBundleInfo(contentStr, noteStr, existingSig) {
  const sig = existingSig || extractProductSignature(contentStr);
  const noteNorm = normAr(noteStr || '').toLowerCase();
  const contentNorm = normAr(contentStr || '').toLowerCase();
  const combined = (contentNorm + ' ' + noteNorm).trim();
  const explicitlyDenied = /(?:بدون|من\\s*غير)\\s*(?:عرض|هدايا|هديه)/i.test(combined);
  if (explicitlyDenied) return { isOffer: false, offerCount: 0 };
  if (sig && sig.isOffer) return { isOffer: true, offerCount: Math.max(1, sig.offerCount || sig.deviceQty || 1) };
  const noteHasOffer = /بالعرض|بالهداي[اه]|عرض\\s*كامل|مع\\s*العرض|شامل\\s*العرض/.test(noteNorm);
  if (noteHasOffer) return { isOffer: true, offerCount: Math.max(1, (sig && sig.deviceQty) || 1) };
  return { isOffer: false, offerCount: 0 };
}

function extractNotePriceModifier(rawNote, rawAddr) {
  const noteAscii = toAsciiDigits(rawNote || '').trim();
  const noteNorm = normAr(noteAscii);
  let explicitCod = 0;
  let extraShip = 0;

  if (noteNorm) {
    const expM = noteNorm.match(/(?:تحصيل|المطلوب\\s*تحصيله|يتم\\s*تحصيل|اجمالي\\s*التحصيل)\\s*[:：=]?\\s*(\\d{3,5})\\b/);
    if (expM) {
      explicitCod = Number(expM[1]) || 0;
    }

    const isAlreadyPaidNote = /(?:تم\\s*دفع|مدفوع|خصم)\\s*\\d*\\s*(?:مصاريف\\s*)?شحن/.test(noteNorm);
    if (!isAlreadyPaidNote) {
      const plusBefore = noteAscii.match(/\\+\\s*(\\d{2,4})\\s*(?:ج\\.?م?\\.?\\s*)?(?:مصاريف\\s*(?:ال)?شحن|(?:ال)?شحن|فرق\\s*شحن)/i);
      const plusAfter = !plusBefore ? noteAscii.match(/(?:مصاريف\\s*(?:ال)?شحن|فرق\\s*شحن)\\s*\\+\\s*(\\d{2,4})/i) : null;
      const addVerb = (!plusBefore && !plusAfter) ? noteNorm.match(/(?:زود|يضاف|اضافه|زياده)\\s*(\\d{2,4})\\s*(?:ج\\s*)?(?:مصاريف\\s*(?:ال)?شحن|(?:ال)?شحن)/) : null;
      const m = plusBefore || plusAfter || addVerb;
      if (m) {
        const val = Number(m[1]) || 0;
        if (val >= 20 && val <= 1000) extraShip = val;
      }
    }
  }

  return { explicitCod, extraShip };
}

async function mergeAndUpgradePriceMemory() {
  // 1. Merge learnedPriceRules from SERVER_DB, APP_CONFIG, and localStorage (newest updatedAt wins)
  const mergedMap = new Map();
  const ingest = (arr) => {
    if (!Array.isArray(arr)) return;
    for (const item of arr) {
      if (!item || !item.key) continue;
      const prev = mergedMap.get(item.key);
      if (!prev || String(item.updatedAt || '') >= String(prev.updatedAt || '')) {
        mergedMap.set(item.key, Object.assign({}, item));
      }
    }
  };
  try {
    const lsLearned = JSON.parse(localStorage.getItem('smart_shipping_learned_prices_v1') || '[]');
    ingest(lsLearned);
  } catch (e) {}
  ingest(APP_CONFIG.learnedPriceRules);
  ingest(SERVER_DB.learnedPriceRules);

  learnedPriceRules = Array.from(mergedMap.values()).sort((a, b) => String(b.updatedAt || '').localeCompare(String(a.updatedAt || '')));
  SERVER_DB.learnedPriceRules = learnedPriceRules;
  APP_CONFIG.learnedPriceRules = learnedPriceRules;

  // 2. Upgrade static APP_CONFIG.priceRules to Model-Aware v2 (separating 17 vs 18 vs Atfly 18)
  let configChanged = false;
  if (!Array.isArray(APP_CONFIG.priceRules)) {
    APP_CONFIG.priceRules = [];
    configChanged = true;
  }

  for (const r of APP_CONFIG.priceRules) {
    if (!r.modelFilter) {
      // Scope legacy 6600/6560/6115 rules strictly to iPhone 17 so they never affect iPhone 18 or Atfly 18
      if (r.id === 'r1' || Number(r.fromPrice) === 6600) {
        r.modelFilter = 'iphone_17';
        r.bundleFilter = r.bundleFilter || 'full_bundle';
        configChanged = true;
      } else if (r.id === 'r2' || Number(r.fromPrice) === 6560) {
        r.modelFilter = 'iphone_17';
        r.bundleFilter = r.bundleFilter || 'any';
        configChanged = true;
      } else if (r.id === 'r3' || Number(r.fromPrice) === 6115) {
        r.modelFilter = 'iphone_17';
        r.bundleFilter = r.bundleFilter || 'case_lens';
        configChanged = true;
      } else {
        r.modelFilter = 'any';
        r.bundleFilter = r.bundleFilter || 'any';
      }
    }
    if (!r.bundleFilter) r.bundleFilter = 'any';
  }

  if ((Number(APP_CONFIG.priceRulesVersion) || 0) < 2) {
    const requiredModelRules = [
      {
        id: 'r3_case',
        modelFilter: 'iphone_17',
        bundleFilter: 'case_lens',
        fromPrice: 6100,
        toPrice: 6000,
        condition: 'any',
        description: 'عرض آيفون 17 + جراب هدية (6100 ← 6000 ج)',
        enabled: true
      },
      {
        id: 'r_ip18_bundle',
        modelFilter: 'iphone_18',
        bundleFilter: 'full_bundle',
        fromPrice: 7600,
        toPrice: 7500,
        condition: 'any',
        description: 'عرض آيفون 18 + باكدج الهدايا الكامل (7600 ← 7500 ج)',
        enabled: true
      },
      {
        id: 'r_ip18_nobrick',
        modelFilter: 'iphone_18',
        bundleFilter: 'any',
        fromPrice: 7560,
        toPrice: 7500,
        condition: 'any',
        description: 'عرض آيفون 18 + باكدج الهدايا بدون راس شاحن',
        enabled: true
      },
      {
        id: 'r_ip18_caselens',
        modelFilter: 'iphone_18',
        bundleFilter: 'case_lens',
        fromPrice: 7115,
        toPrice: 6800,
        condition: 'any',
        description: 'عرض آيفون 18 + جراب وعدسة هدية (7115 ← 6800 ج)',
        enabled: true
      },
      {
        id: 'r_ip18_case',
        modelFilter: 'iphone_18',
        bundleFilter: 'case_lens',
        fromPrice: 7100,
        toPrice: 6800,
        condition: 'any',
        description: 'عرض آيفون 18 + جراب هدية (7100 ← 6800 ج)',
        enabled: true
      },
      {
        id: 'r_atfly18_bundle',
        modelFilter: 'atfly_18',
        bundleFilter: 'full_bundle',
        fromPrice: 6100,
        toPrice: 6000,
        condition: 'any',
        description: 'عرض Atfly 18 + باكدج الهدايا الكامل (6100 ← 6000 ج)',
        enabled: true
      }
    ];

    for (const req of requiredModelRules) {
      const exists = APP_CONFIG.priceRules.some(
        x => (x.modelFilter === req.modelFilter) && Number(x.fromPrice) === req.fromPrice
      );
      if (!exists) {
        APP_CONFIG.priceRules.push(req);
      }
    }
    APP_CONFIG.priceRulesVersion = 2;
    configChanged = true;
  }

  if (configChanged) {
    try { localStorage.setItem('smart_shipping_config_v2', JSON.stringify(getSafeLocalStorageConfig(APP_CONFIG))); } catch (e) {}
    try {
      const payload = Object.assign({}, APP_CONFIG);
      delete payload.auth;
      delete payload.hasTurboPassword;
      await fetch(API_BASE + '/api/config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
    } catch (e) {}
  }
}

function getExpectedModelBundlePrice(sig) {
  if (!sig || sig.deviceQty !== 1) return 0;
  // 1. Check newest active learned rule for this exact model + bundle first
  const learnedExact = learnedPriceRules.find(
    lr => lr.enabled !== false && (lr.deviceQty || 1) === 1 && lr.modelKey === sig.modelKey && lr.bundleType === sig.bundleType && Number(lr.toPrice) >= 500
  );
  if (learnedExact) return Number(learnedExact.toPrice);

  const learnedFam = learnedPriceRules.find(
    lr => lr.enabled !== false && (lr.deviceQty || 1) === 1 && lr.modelFamily === sig.modelFamily && lr.modelFamily !== 'other' && lr.bundleType === sig.bundleType && Number(lr.toPrice) >= 500
  );
  if (learnedFam) return Number(learnedFam.toPrice);

  // 2. Built-in catalog reference prices (17 vs 18 vs Atfly 18)
  const catalog = {
    iphone_17: { device_only: 6000, case_lens: 6000, full_bundle: 6500 },
    iphone_18: { device_only: 6800, case_lens: 6800, full_bundle: 7500 },
    atfly_18: { device_only: 5500, case_lens: 5500, full_bundle: 6000 },
    ccit_17: { device_only: 5500, case_lens: 5500, full_bundle: 6000 }
  };
  const famMap = catalog[sig.modelFamily];
  if (famMap && famMap[sig.bundleType]) return famMap[sig.bundleType];
  return 0;
}

function detectModelPriceWarning(sig, currentCod, baseCost, noteMod, rowState) {
  if (!sig || sig.deviceQty !== 1) return null;
  const codNum = Number(currentCod) || 0;
  if (codNum < 500) return null;
  if (noteMod && noteMod.explicitCod > 0) return null;

  const depDeductedAmt = (rowState && rowState.depositDeducted) ? (Number(rowState.depositAmount) || 0) : 0;
  const autoDeductAmt = (!depDeductedAmt && document.getElementById('deductPaidToggle')?.value === 'on' && rowState && Number(rowState.paidVal) > 0)
    ? (Number(rowState.paidVal) || 0)
    : 0;
  const extraShip = (noteMod && noteMod.extraShip) ? Number(noteMod.extraShip) : 0;

  const effUnitCod = codNum + depDeductedAmt + autoDeductAmt - extraShip;
  const expectedUnit = getExpectedModelBundlePrice(sig);
  if (!expectedUnit) return null;

  const suggestedFinal = Math.max(0, expectedUnit + extraShip - depDeductedAmt - autoDeductAmt);

  // Cross-model guard: iPhone 18 accidentally priced in iPhone 17 range (<= 6650)
  if (sig.modelFamily === 'iphone_18' && effUnitCod <= 6650 && effUnitCod !== expectedUnit) {
    return {
      expectedCod: suggestedFinal,
      message: 'انتبه: الجهاز ' + sig.modelLabel + ' (وليس 17)! السعر المعتاد ' + suggestedFinal + ' ج'
    };
  }
  // Cross-model guard: iPhone 17 accidentally priced in iPhone 18 range (>= 6800) without explicit تحصيل note
  if (sig.modelFamily === 'iphone_17' && effUnitCod >= 6800 && effUnitCod !== expectedUnit) {
    return {
      expectedCod: suggestedFinal,
      message: 'انتبه: الجهاز ' + sig.modelLabel + ' (وليس 18)! السعر المعتاد ' + suggestedFinal + ' ج'
    };
  }
  // Cross-model guard: Atfly 18 or Ccit 17 accidentally priced in iPhone 18 range (>= 6800)
  if ((sig.modelFamily === 'atfly_18' || sig.modelFamily === 'ccit_17') && effUnitCod >= 6800 && effUnitCod !== expectedUnit) {
    return {
      expectedCod: suggestedFinal,
      message: 'انتبه: الجهاز ' + sig.modelLabel + ' (وليس iPhone 18)! المعتاد ' + suggestedFinal + ' ج'
    };
  }

  return null;
}

function doesRuleMatchProduct(rule, sig, rawContent) {
  const mf = rule.modelFilter || 'any';
  if (mf !== 'any') {
    if (mf.startsWith('kw:')) {
      const kw = normAr(mf.slice(3)).toLowerCase();
      if (kw && !normAr(rawContent || '').toLowerCase().includes(kw)) return false;
    } else if (mf !== sig.modelFamily && mf !== sig.modelKey) {
      return false;
    }
  }
  const bf = rule.bundleFilter || 'any';
  if (bf !== 'any' && bf !== sig.bundleType) {
    return false;
  }
  return true;
}

function calculateSmartPrice(rawCost, rawPaid, rawTotal, rawContent, rawNote, rawAddr) {
  const parseNum = (v) => {
    if (v === null || v === undefined || v === '') return 0;
    const cleaned = toAsciiDigits(v).replace(/[^0-9.-]/g, '');
    const n = parseFloat(cleaned);
    return isNaN(n) ? 0 : Math.round(n);
  };

  const baseCost = parseNum(rawCost);
  const paidVal = parseNum(rawPaid);
  const totalVal = parseNum(rawTotal);

  const sig = extractProductSignature(rawContent);
  const noteMod = extractNotePriceModifier(rawNote, rawAddr);

  let finalCod = baseCost;
  let priceNote = '';
  let wasFixed = false;
  let priceSource = 'raw';
  let matchedRuleKey = '';

  const autoFix = document.getElementById('autoPriceFixToggle')?.value !== 'off';
  const deductPaid = document.getElementById('deductPaidToggle')?.value === 'on';
  const combinedNotes = normAr((rawNote || '') + ' ' + (rawAddr || '') + ' ' + (rawContent || ''));

  if (noteMod.explicitCod > 0) {
    finalCod = noteMod.explicitCod;
    wasFixed = (finalCod !== baseCost);
    priceNote = 'حسب الملاحظة: تحصيل ' + finalCod + ' ج';
    priceSource = 'explicit_note';
  } else if (autoFix && baseCost > 0) {
    // 1. Priority 1: Check Self-Learned Price Memory (exact modelKey first, then modelFamily)
    let matchedLearned = learnedPriceRules.find(
      lr => lr.enabled !== false &&
            Number(lr.fromPrice) === baseCost &&
            (lr.deviceQty || 1) === sig.deviceQty &&
            lr.modelKey === sig.modelKey &&
            lr.bundleType === sig.bundleType
    );
    if (!matchedLearned && sig.modelFamily !== 'other') {
      matchedLearned = learnedPriceRules.find(
        lr => lr.enabled !== false &&
              Number(lr.fromPrice) === baseCost &&
              (lr.deviceQty || 1) === sig.deviceQty &&
              lr.modelKey === lr.modelFamily &&
              lr.modelFamily === sig.modelFamily &&
              lr.bundleType === sig.bundleType
      );
    }

    let ruleMatched = false;
    if (matchedLearned) {
      finalCod = Number(matchedLearned.toPrice);
      wasFixed = (finalCod !== baseCost);
      priceSource = wasFixed ? 'learned' : 'learned_keep';
      matchedRuleKey = matchedLearned.key || '';
      priceNote = '🧠 متعلم (' + (matchedLearned.modelLabel || sig.modelLabel) + ' • ' + (matchedLearned.bundleLabel || sig.bundleLabel) + ')';
      ruleMatched = true;
    } else if (Array.isArray(APP_CONFIG.priceRules) && sig.deviceQty === 1) {
      // 2. Priority 2: Model-specific static rules first, then generic ('any') rules
      const activeRules = APP_CONFIG.priceRules.filter(r => r && r.enabled !== false);
      const orderedRules = [
        ...activeRules.filter(r => r.modelFilter && r.modelFilter !== 'any'),
        ...activeRules.filter(r => !r.modelFilter || r.modelFilter === 'any')
      ];

      for (const rule of orderedRules) {
        if (Number(rule.fromPrice) !== baseCost) continue;
        if (!doesRuleMatchProduct(rule, sig, rawContent)) continue;

        if (rule.condition === 'note_150') {
          if (/150|عدسات|عدسه/.test(combinedNotes) && /150|زود/.test(combinedNotes)) {
            finalCod = Number(rule.toPrice);
            priceNote = rule.description || ('تم تعديل ' + baseCost + ' إلى ' + finalCod);
            wasFixed = (finalCod !== baseCost);
            priceSource = 'rule';
            matchedRuleKey = rule.id || '';
            ruleMatched = true;
            break;
          }
        } else {
          finalCod = Number(rule.toPrice);
          priceNote = rule.description || ('تم تعديل ' + baseCost + ' إلى ' + finalCod);
          wasFixed = (finalCod !== baseCost);
          priceSource = 'rule';
          matchedRuleKey = rule.id || '';
          ruleMatched = true;
          break;
        }
      }
    }

    // 3. Apply explicit extra shipping note (e.g. "+150 مصاريف شحن") without double-adding
    if (noteMod.extraShip > 0) {
      const expectedBase = getExpectedModelBundlePrice(sig);
      const alreadyIncludedInRaw = (!ruleMatched && expectedBase > 0 && baseCost === (expectedBase + noteMod.extraShip));
      if (!alreadyIncludedInRaw) {
        finalCod = finalCod + noteMod.extraShip;
        wasFixed = (finalCod !== baseCost);
        priceNote = (priceNote ? priceNote + ' + ' : 'إضافة ') + 'شحن +' + noteMod.extraShip + ' ج بالملاحظة';
        if (priceSource === 'raw') priceSource = 'ship_note';
      }
    }
  }

  if (deductPaid && paidVal > 0 && paidVal < finalCod) {
    finalCod = finalCod - paidVal;
    priceNote = (priceNote ? priceNote + ' + ' : '') + 'خصم عربون مدفوع (' + paidVal + ' ج)';
    wasFixed = true;
  }

  const modelPriceWarning = detectModelPriceWarning(sig, finalCod, baseCost, noteMod, { paidVal, depositDeducted: false });

  return {
    baseCost,
    paidVal,
    totalVal,
    finalCod,
    wasFixed,
    priceNote,
    priceSource,
    matchedRuleKey,
    sig,
    noteMod,
    modelPriceWarning
  };
}

function upsertLearnedPriceRule(sig, fromPrice, toPrice) {
  const fPrice = Math.round(Number(fromPrice) || 0);
  const tPrice = Math.round(Number(toPrice) || 0);
  const dQty = sig.deviceQty || 1;
  const key = sig.modelKey + '|' + sig.bundleType + '|q' + dQty + '|' + fPrice;

  const existingIdx = learnedPriceRules.findIndex(r => r.key === key);
  const prevSnapshot = existingIdx >= 0 ? Object.assign({}, learnedPriceRules[existingIdx]) : null;

  // Check if a static rule would alter fPrice for this product
  const hasStaticRule = Array.isArray(APP_CONFIG.priceRules) && APP_CONFIG.priceRules.some(
    r => r && r.enabled !== false && Number(r.fromPrice) === fPrice && doesRuleMatchProduct(r, sig, '')
  );

  // If user set price equal to raw system price and no static rule alters it, remove redundant learned rule if any
  if (fPrice === tPrice && !hasStaticRule) {
    if (existingIdx >= 0) {
      learnedPriceRules.splice(existingIdx, 1);
    }
    SERVER_DB.learnedPriceRules = learnedPriceRules;
    APP_CONFIG.learnedPriceRules = learnedPriceRules;
    return { key, prevSnapshot, removed: true, rule: null };
  }

  const nowIso = new Date().toISOString();
  const updatedRule = {
    id: prevSnapshot ? prevSnapshot.id : ('lr_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6)),
    key,
    modelKey: sig.modelKey,
    modelFamily: sig.modelFamily,
    modelLabel: sig.modelLabel,
    bundleType: sig.bundleType,
    bundleLabel: sig.bundleLabel,
    deviceQty: dQty,
    fromPrice: fPrice,
    toPrice: tPrice,
    timesLearned: (prevSnapshot ? (Number(prevSnapshot.timesLearned) || 1) : 0) + 1,
    enabled: true,
    updatedAt: nowIso
  };

  if (existingIdx >= 0) {
    learnedPriceRules.splice(existingIdx, 1);
  }
  learnedPriceRules.unshift(updatedRule);
  SERVER_DB.learnedPriceRules = learnedPriceRules;
  APP_CONFIG.learnedPriceRules = learnedPriceRules;
  return { key, prevSnapshot, removed: false, rule: updatedRule };
}

function formatPhone(val) {
  if (val === null || val === undefined) return "";
  let s = String(val).split(".")[0].replace(/\\D/g, "");
  if (!s) return "";
  if (s.startsWith("2001") && s.length === 13) s = "0" + s.slice(3);
  else if (s.startsWith("20") && s.length === 12) s = "0" + s.slice(2);
  else if (s.startsWith("0020") && s.length === 14) s = "0" + s.slice(4);
  else if (s.length === 10 && /^[1-9]/.test(s)) s = "0" + s;
  return s;
}

function getLocalDateStr(d) {
  const dt = d instanceof Date ? d : new Date();
  const y = dt.getFullYear();
  const m = String(dt.getMonth() + 1).padStart(2, '0');
  const day = String(dt.getDate()).padStart(2, '0');
  return y + '-' + m + '-' + day;
}

function parseOrderDateInfo(rawVal) {
  const now = new Date();
  const fallback = {
    iso: now.toISOString(),
    dateStr: getLocalDateStr(now),
    timeStr: now.toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' })
  };
  if (rawVal === null || rawVal === undefined || rawVal === '') return fallback;

  if (typeof rawVal === 'number' && rawVal > 35000 && rawVal < 70000) {
    const dt = new Date(Math.round((rawVal - 25569) * 86400 * 1000));
    if (!isNaN(dt.getTime())) {
      return {
        iso: dt.toISOString(),
        dateStr: getLocalDateStr(dt),
        timeStr: dt.toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' })
      };
    }
  }

  const s = String(rawVal).trim();
  if (!s || s === '-') return fallback;

  // DD/MM/YYYY or D/M/YYYY (POS sheet format)
  const dmy = s.match(/^(\\d{1,2})[\\/\\-](\\d{1,2})[\\/\\-](\\d{4})(?:\\s+(\\d{1,2}):(\\d{2}))?/);
  if (dmy) {
    const day = String(dmy[1]).padStart(2, '0');
    const mon = String(dmy[2]).padStart(2, '0');
    const yr = dmy[3];
    const hh = dmy[4] ? String(dmy[4]).padStart(2, '0') : '12';
    const mm = dmy[5] ? String(dmy[5]).padStart(2, '0') : '00';
    const dateStr = yr + '-' + mon + '-' + day;
    const dt = new Date(dateStr + 'T' + hh + ':' + mm + ':00');
    return {
      iso: !isNaN(dt.getTime()) ? dt.toISOString() : fallback.iso,
      dateStr: dateStr,
      timeStr: dmy[4] ? (hh + ':' + mm) : ''
    };
  }

  // YYYY-MM-DD HH:mm:ss or ISO
  const ymd = s.match(/^(\\d{4})-(\\d{2})-(\\d{2})(?:[T\\s]+(\\d{1,2}):(\\d{2}))?/);
  if (ymd) {
    const dateStr = ymd[1] + '-' + ymd[2] + '-' + ymd[3];
    const hh = ymd[4] ? String(ymd[4]).padStart(2, '0') : '12';
    const mm = ymd[5] ? String(ymd[5]).padStart(2, '0') : '00';
    const dt = new Date(s.includes('T') ? s : (dateStr + 'T' + hh + ':' + mm + ':00'));
    return {
      iso: !isNaN(dt.getTime()) ? dt.toISOString() : fallback.iso,
      dateStr: dateStr,
      timeStr: ymd[4] ? (hh + ':' + mm) : ''
    };
  }

  return fallback;
}

function buildOrderLedgerKey(obj) {
  if (!obj) return '';
  const rawPh = obj.phone1 || obj.customerPhone || '';
  const p10 = formatPhone(rawPh).replace(/\\D/g, '').slice(-10);
  const inv = String(obj.inv !== undefined ? obj.inv : (obj.invoiceNumber || '')).trim().replace(/\\.0+$/, '');
  const code = String(obj.apiCode || obj.turboCode || '').trim().replace(/\\.0+$/, '');
  const nm = normAr(obj.name || obj.customerName || '').slice(0, 28);
  const dt = String(obj.orderDateStr || obj.dateStr || '').slice(0, 10);

  if (inv && inv !== '-' && inv !== '0' && inv !== 'undefined') {
    return 'inv:' + inv + '|' + (p10 || nm);
  }
  if (code && code !== '-' && code !== '0' && code !== 'undefined') {
    return 'code:' + code;
  }
  if (p10) {
    return 'ph:' + p10 + '|' + nm + '|' + dt;
  }
  return 'nm:' + nm + '|' + dt + '|' + (Number(obj.cod ?? obj.remainingCod) || 0);
}

function parseContentAndQty(contentStr) {
  if (!contentStr) return { content: "", qty: 1 };
  const lines = String(contentStr).split(/\\r?\\n/).map(l => l.trim()).filter(Boolean);
  let totalQty = 0;
  for (const l of lines) {
    const m = l.match(/\\((\\d+)\\)\\s*$/);
    totalQty += m ? parseInt(m[1], 10) : 1;
  }
  return {
    content: lines.join(" + "),
    qty: Math.max(1, totalQty)
  };
}

function expandShortAddress(addr, gov, city) {
  const minLen = Number(APP_CONFIG.minAddrLen) || 15;
  const rawClean = cleanBoilerplate(String(addr || "").split(/\\r?\\n/).map(l => l.trim()).filter(Boolean).join(" - "))
    .replace(/^[\\s:：\\-–،,]+/, "")
    .replace(/\\s+/g, " ")
    .trim();
  if (!rawClean) return \`\${gov} (\${city})\`;
  if (rawClean.length < minLen) {
    const withRegion = \`\${rawClean} - \${gov} (\${city})\`;
    return withRegion.length < minLen ? \`\${withRegion} - \${rawClean}\` : withRegion;
  }
  return rawClean;
}

function getAreaStatusLabel(gov, city) {
  const found = (TURBO_DB[gov]?.areas || []).find(a => a[0] === city);
  if (!found) return { code: 1, text: "مغطاة" };
  if (found[1] === 1) return { code: 1, text: "مغطاة" };
  if (found[1] === 2) return { code: 2, text: "نقطة تسليم" };
  return { code: 0, text: "غير مغطاة" };
}

// ================= FILE UPLOAD & ORDER PROCESSING =================
function handleFile(e) {
  const file = e.target.files[0];
  if (!file) return;

  if (typeof XLSX === 'undefined') {
    showToast('❌ مكتبة قراءة الإكسيل غير محملة، تأكد من وجود ملف xlsx.full.min.js', '#dc2626');
    return;
  }

  const reader = new FileReader();
  reader.onload = function(evt) {
    try {
      const data = new Uint8Array(evt.target.result);
      const wb = XLSX.read(data, { type: 'array' });
      const firstSheet = wb.Sheets[wb.SheetNames[0]];
      const rows = XLSX.utils.sheet_to_json(firstSheet, { defval: "" });
      if (!rows.length) {
        showToast("⚠️ الملف فارغ أو لا يحتوي على صفوف بيانات!", "#dc2626");
        return;
      }
      rawSourceRows = rows;
      processOrders(rows);

      // Collapse big hero dropzone so table gets full view
      document.getElementById('uploadDropzone').classList.add('hidden');
      showToast(\`✅ تم تحميل ومعالجة \${rows.length} أوردر بنجاح (وضع أوفلاين فوري)\`, "#059669");
    } catch (err) {
      showToast("❌ حدث خطأ أثناء قراءة ملف الإكسيل: " + err.message, "#dc2626");
    }
  };
  reader.readAsArrayBuffer(file);
}

function processOrders(rows) {
  ensureFullLocationIndexReady();
  convertedRows = rows.map((r, idx) => {
    const rawName = String(r['العميل'] || r['اسم المستلم*'] || r['اسم المستلم'] || "").trim();
    const rawPhone = r['التليفون'] || r['رقم المستلم*'] || r['رقم الهاتف'] || r['رقم هاتف المستلم'] || "";
    const rawPhone2 = r['تليفون 2'] || r['رقم آخر للمستلم'] || r['رقم المرسل اليه 2'] || "";
    const rawGov = r['المدينة'] || r['المحافظة'] || r['المحافظة*'] || "";
    const rawExplicitArea = String(r['المدينة*'] || r['المنطقة'] || "").trim();
    const rawAddr = String(r['العنوان'] || r['العنوان*'] || "").trim();
    const rawContent = r['المحتوى'] || r['محتويات الشحنة*'] || r['محتوى الطلب'] || "";
    const rawCost = r['التكلفة'] !== undefined && r['التكلفة'] !== "" ? r['التكلفة'] : (r['المبلغ المطلوب تحصيله*'] ?? r['المبلغ المطلوب تحصيله'] ?? r['اجمالى المبلغ المطلوب تحصيله'] ?? r['الاجمالي'] ?? r['الاجمالى'] ?? 0);
    const rawPaid = r['المدفوع'] ?? r['العربون المدفوع (المحفظة)'] ?? 0;
    const rawTotal = r['الاجمالي'] ?? r['الاجمالى'] ?? r['الإجمالي'] ?? r['إجمالي قيمة الأوردر'] ?? 0;
    const rawNote = String(r['ملحوظة'] || r['ملاحظات'] || r['الملاحظات'] || "").trim();
    const rawInv = r['رقم الفاتورة'] !== undefined && r['رقم الفاتورة'] !== "" && r['رقم الفاتورة'] !== "-" ? String(r['رقم الفاتورة']).split('.')[0] : "";
    const rawDate = r['التاريخ'] || r['تاريخ الإرسال'] || r['تاريخ التحويل'] || r['تاريخ الإنشاء'] || "";
    const rawTurboCode = r['الكود'] !== undefined && r['الكود'] !== "" && r['الكود'] !== "-" ? String(r['الكود']).split('.')[0] : "";
    const rawCaptain = String(r['الكابتن'] || "").trim();
    const rawCaptainPhone = String(r['رقم الكابتن'] || "").trim();
    const rawShipState = String(r['حالة الشحنة'] || "").trim();

    const dateInfo = parseOrderDateInfo(rawDate);
    const resolved = resolveGovAndCity(rawGov, rawAddr || rawExplicitArea);
    if (rawExplicitArea && rawExplicitArea !== '-' && TURBO_DB[resolved.gov]?.areas?.some(a => a[0] === rawExplicitArea)) {
      resolved.city = rawExplicitArea;
      resolved.confidence = 'high';
    }
    const areaStatus = getAreaStatusLabel(resolved.gov, resolved.city);
    const { content, qty } = parseContentAndQty(rawContent);
    const phone1 = formatPhone(rawPhone);
    const phone2 = formatPhone(rawPhone2);
    const addrExpanded = expandShortAddress(rawAddr || (resolved.gov + ' - ' + resolved.city), resolved.gov, resolved.city);

    const addrLines = rawAddr.split(/\\r?\\n/).map(l => l.trim()).filter(Boolean);
    const notesArr = [];
    if (rawNote && rawNote !== "nan" && rawNote !== "-") notesArr.push(rawNote);
    if (addrLines.length > 1) notesArr.push(addrLines.slice(1).join(" - "));
    else if (rawAddr.includes("يوم السبت")) notesArr.push("التسليم يوم السبت");
    const finalNote = notesArr.join(" | ");

    const priceInfo = calculateSmartPrice(rawCost, rawPaid, rawTotal, rawContent, finalNote, rawAddr);
    const offerInfo = detectOfferBundleInfo(content || rawContent, finalNote, priceInfo.sig);

    const rowObj = {
      idx: idx + 1,
      selected: true,
      name: rawName,
      phone1,
      phone2,
      origGov: String(rawGov).trim(),
      gov: resolved.gov,
      city: resolved.city,
      confidence: resolved.confidence,
      regionNote: resolved.note,
      areaStatusCode: areaStatus.code,
      areaStatusText: areaStatus.text,
      rawAddr,
      addr: addrExpanded,
      content,
      qty,
      baseCost: priceInfo.baseCost,
      paidVal: priceInfo.paidVal,
      cod: priceInfo.finalCod,
      priceFixed: priceInfo.wasFixed,
      priceNote: priceInfo.priceNote,
      priceSource: priceInfo.priceSource || 'raw',
      modelKey: priceInfo.sig.modelKey,
      modelFamily: priceInfo.sig.modelFamily,
      modelLabel: priceInfo.sig.modelLabel,
      bundleType: priceInfo.sig.bundleType,
      bundleLabel: priceInfo.sig.bundleLabel,
      modelTone: priceInfo.sig.badgeTone,
      isOffer: offerInfo.isOffer,
      offerCount: offerInfo.offerCount,
      modelPriceWarning: priceInfo.modelPriceWarning || null,
      manualPriceLock: false,
      note: finalNote,
      inv: rawInv,
      orderDateIso: dateInfo.iso,
      orderDateStr: dateInfo.dateStr,
      orderTimeStr: dateInfo.timeStr,
      captainName: rawCaptain && rawCaptain !== '-' ? rawCaptain : '',
      captainPhone: rawCaptainPhone && rawCaptainPhone !== '-' ? rawCaptainPhone : '',
      shipmentState: rawShipState && rawShipState !== '-' ? rawShipState : '',
      sales: extractSalesFromOrderRow(r, finalNote, rawContent, rawName),
      apiStatus: (rawTurboCode || r['تاريخ الإرسال']) ? "sent" : "ready",
      apiCode: rawTurboCode,
      apiMessage: rawTurboCode ? "(#" + rawTurboCode + ")" : "",
      sentAt: r['تاريخ الإرسال'] ? dateInfo.iso : "",
      depositStatus: Number(rawPaid) > 0 ? "verified" : "none",
      depositAmount: Number(rawPaid) > 0 ? Number(rawPaid) : 200,
      depositSenderPhone: "",
      depositTrxId: "",
      depositReceiptImg: "",
      depositText: "",
      depositDeducted: false,
      depositAnalysis: null
    };

    rowObj.orderKey = buildOrderLedgerKey(rowObj);

    // Restore previously confirmed deposit/receipt/sent info if this order is already in the permanent ledger
    const existingLedger = walletTransactions.find(t => t.orderKey && t.orderKey === rowObj.orderKey);
    if (existingLedger) {
      if (Number(existingLedger.depositPaid) > 0 && rowObj.depositStatus !== 'verified') {
        rowObj.depositStatus = 'verified';
        rowObj.depositAmount = Number(existingLedger.depositPaid);
        rowObj.paidVal = Number(existingLedger.depositPaid);
      }
      if (existingLedger.senderWalletPhone) rowObj.depositSenderPhone = existingLedger.senderWalletPhone;
      if (existingLedger.trxId) rowObj.depositTrxId = existingLedger.trxId;
      if (existingLedger.receiptImg) rowObj.depositReceiptImg = existingLedger.receiptImg;
      if (existingLedger.depositText) rowObj.depositText = existingLedger.depositText;
      if (existingLedger.apiCode && !rowObj.apiCode) rowObj.apiCode = existingLedger.apiCode;
      if (existingLedger.sales && !rowObj.sales) rowObj.sales = existingLedger.sales;
      if (existingLedger.sentStatus === 'sent' && rowObj.apiStatus !== 'sent') {
        rowObj.apiStatus = 'sent';
        rowObj.apiCode = existingLedger.apiCode || '';
        rowObj.apiMessage = existingLedger.apiCode ? '(#' + existingLedger.apiCode + ')' : '';
        rowObj.sentAt = existingLedger.sentAt || existingLedger.date || '';
      }
    }
    if (rowObj.sales) rememberSalesName(rowObj.sales, true);

    return rowObj;
  });

  markRowsPreviouslySent();
  analyzeSheetQuality();
  syncAllCurrentOrdersToLedger();
  refreshSalesFilterSelects();
  saveSessionNow(true);
  warmTurboPool(false);
  document.getElementById("statsGrid").classList.remove("hidden");
  document.getElementById("toolbarCard").classList.remove("hidden");
  document.getElementById("tableWrap").classList.remove("hidden");
  renderTable();
}

function reprocessPrices() {
  saveCurrentConfig();
  for (const row of convertedRows) {
    if (row.apiStatus === 'sent') continue;
    row.manualPriceLock = false;
    delete row._undoLearnSnapshot;
    const p = calculateSmartPrice(row.baseCost, row.paidVal, 0, row.content, row.note, row.rawAddr);
    let nextCod = p.finalCod;
    if (row.depositDeducted && document.getElementById('deductPaidToggle')?.value !== 'on') {
      nextCod = Math.max(0, nextCod - (Number(row.depositAmount) || 0));
    }
    row.cod = nextCod;
    row.priceFixed = p.wasFixed || nextCod !== row.baseCost;
    row.priceNote = p.priceNote;
    row.priceSource = p.priceSource || 'raw';
    row.modelKey = p.sig.modelKey;
    row.modelFamily = p.sig.modelFamily;
    row.modelLabel = p.sig.modelLabel;
    row.bundleType = p.sig.bundleType;
    row.bundleLabel = p.sig.bundleLabel;
    row.modelTone = p.sig.badgeTone;
    const offerInfo = detectOfferBundleInfo(row.content, row.note, p.sig);
    row.isOffer = offerInfo.isOffer;
    row.offerCount = offerInfo.offerCount;
    row.modelPriceWarning = detectModelPriceWarning(p.sig, row.cod, row.baseCost, p.noteMod, row);
    syncOrderToLedger(row, true);
  }
  saveDatabaseToDisk(false);
  renderTable();
}

function setFilter(f) {
  activeFilter = f;
  const map = { all: 'fAll', warn: 'fWarn', price: 'fPrice', offers: 'fOffers', no_offers: 'fNoOffers', model_warn: 'fModelWarn', uncovered: 'fUncovered', dep_ok: 'fDepOk', dep_none: 'fDepNone', ready: 'fReady', failed: 'fFailed', sent: 'fSent', prev: 'fPrev', dup: 'fDup', bad_phone: 'fBadPhone' };
  Object.entries(map).forEach(([k, id]) => document.getElementById(id)?.classList.toggle('active', k === f));
  renderTable();
}

function copyText(txt, label) {
  navigator.clipboard.writeText(txt).then(() => {
    showToast(\`📋 تم نسخ \${label}: \${txt}\`, '#4f46e5');
  }).catch(() => {});
}

function openWhatsApp(phone, name, rowIdx) {
  if (!phone) {
    showToast('⚠️ لا يوجد رقم هاتف لهذا العميل', '#d97706');
    return;
  }
  const cleanPhone = phone.replace(/\\D/g, '');
  const intl = cleanPhone.startsWith('0') ? '2' + cleanPhone : cleanPhone;
  const row = (rowIdx != null && convertedRows[rowIdx - 1]) ? convertedRows[rowIdx - 1] : null;
  const clientName = name || 'العميل';

  let text = '';
  if (row && row.apiStatus === 'sent') {
    const codePart = row.apiCode ? (' كود الشحنة: #' + row.apiCode + '.') : '';
    const itemPart = row.content ? (' (' + row.content + ')') : '';
    text = 'أهلاً بحضرتك أ/ ' + clientName + '، تم تجهيز أوردرك' + itemPart + ' ونقله لشركة الشحن.' + codePart + ' المبلغ المطلوب عند الاستلام: ' + (row.cod || 0) + ' ج.م. شكراً لتعاملك معنا! 🚚✨';
  } else if (row && row.depositStatus === 'verified') {
    text = 'أهلاً بحضرتك أ/ ' + clientName + '، تم تأكيد استلام العربون (' + (row.depositAmount || 0) + ' ج.م) بنجاح وجاري تجهيز وشحن أوردرك. المبلغ المتبقي عند الاستلام: ' + (row.cod || 0) + ' ج.م. 📦✨';
  } else if (row && row.areaStatusCode === 0) {
    text = 'أهلاً بحضرتك أ/ ' + clientName + '، بخصوص أوردر حضرتك، نرجو تأكيد اسم المركز أو المنطقة بدقة لتسليمه لشركة الشحن في أسرع وقت. 📍';
  } else if (row) {
    text = 'أهلاً بحضرتك أ/ ' + clientName + '، بخصوص أوردرك (' + (row.content || 'الطلب') + ')، إجمالي المبلغ المطلوب تحصيله عند الاستلام: ' + (row.cod || 0) + ' ج.م. للتأكيد والشحن يرجى الرد على هذه الرسالة. 📦';
  } else {
    text = 'أهلاً بحضرتك أ/ ' + clientName + '، بخصوص تفاصيل الشحن الخاصة بأوردر حضرتك.';
  }

  const url = 'https://wa.me/' + intl + '?text=' + encodeURIComponent(text);
  window.open(url, '_blank');
}

function copyOrderDetails(idx) {
  const r = convertedRows[idx - 1];
  if (!r) return;
  const lines = [
    'العميل: ' + (r.name || '-'),
    'الهاتف: ' + (r.phone1 || '-') + (r.phone2 ? (' / ' + r.phone2) : ''),
    'المنطقة: ' + (r.gov || '') + ' - ' + (r.city || ''),
    'العنوان: ' + (r.addr || r.rawAddr || '-'),
    'الشحنة: ' + (r.content || '-') + ' (العدد: ' + (r.qty || 1) + ')',
    'المطلوب عند الاستلام: ' + (r.cod || 0) + ' ج.م'
  ];
  if (r.inv) lines.push('الفاتورة: ' + r.inv);
  if (r.apiCode) lines.push('كود الشحن: #' + r.apiCode);
  copyText(lines.join('\\n'), 'تفاصيل الأوردر');
}

function copySentSummary() {
  const sentRows = convertedRows.filter(r => r.apiStatus === 'sent');
  if (!sentRows.length) {
    showToast('⚠️ لا توجد أوردرات مرسلة حالياً لنسخ تقريرها', '#d97706');
    return;
  }
  const totalCod = sentRows.reduce((s, r) => s + (Number(r.cod) || 0), 0);
  const header = '📦 تقرير شحنات (' + sentRows.length + ' أوردر • تحصيل: ' + totalCod.toLocaleString() + ' ج.م):';
  const lines = sentRows.map((r, i) => {
    const codeStr = r.apiCode ? (' | كود: #' + r.apiCode) : '';
    const invStr = r.inv ? (' | ف:' + r.inv) : '';
    return (i + 1) + ') ' + (r.name || '-') + ' | ' + (r.phone1 || '') + ' | ' + (r.gov || '') + '-' + (r.city || '') + ' | ' + (r.cod || 0) + 'ج' + invStr + codeStr;
  });
  copyText(header + '\\n' + lines.join('\\n'), 'تقرير ' + sentRows.length + ' شحنة');
}

function playAudioChime(type) {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);
    const now = ctx.currentTime;
    if (type === 'success') {
      osc.frequency.setValueAtTime(587.33, now);
      osc.frequency.setValueAtTime(880.00, now + 0.12);
      gain.gain.setValueAtTime(0.18, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
      osc.start(now);
      osc.stop(now + 0.45);
    } else if (type === 'error') {
      osc.frequency.setValueAtTime(440, now);
      osc.frequency.setValueAtTime(329.63, now + 0.14);
      gain.gain.setValueAtTime(0.2, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.5);
      osc.start(now);
      osc.stop(now + 0.5);
    }
  } catch (e) {}
}

function selectOnlyReady() {
  let count = 0;
  convertedRows.forEach(r => {
    const ready = (r.apiStatus !== 'sent' && r.areaStatusCode !== 0);
    r.selected = ready;
    if (ready) count++;
  });
  renderTable();
  showToast(\`✅ تم تحديد \${count} أوردر جاهز للشحن\`, '#059669');
}

function selectOnlyFailed() {
  let count = 0;
  convertedRows.forEach(r => {
    const failed = (r.apiStatus === 'error');
    r.selected = failed;
    if (failed) count++;
  });
  renderTable();
  showToast(\`🔁 تم تحديد \${count} أوردر فاشل لإعادة الإرسال\`, '#d97706');
}

function unselectAllOrders() {
  convertedRows.forEach(r => { r.selected = false; });
  renderTable();
  showToast('تم إلغاء تحديد كافة الأوردرات', '#64748b');
}

function computeOrderRowClass(r) {
  if (r.apiStatus === "sent") return "row-sent";
  if (r.apiStatus === "error") return "row-error";
  if (r.confidence === "low" || r.areaStatusCode === 0) return "row-warn";
  if (r.priceFixed) return "row-price";
  return "";
}

function escHtmlSafe(s) {
  return String(s == null ? '' : s)
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function renderApiStatusCellHtml(r) {
  let apiBadge = \`<span class="mini-badge badge-info">جاهز</span>\`;
  if (r.prevSent && r.apiStatus === "ready") {
    const pd = String(r.prevSent.at || '').slice(0, 10);
    apiBadge = \`<span class="mini-badge badge-warn" title="تم إرسال نفس الأوردر (نفس الهاتف والفاتورة) يوم \${pd}\${r.prevSent.code ? ' — كود ' + r.prevSent.code : ''}">🛡️ مرسل سابقاً \${pd}</span>\`;
  }
  if (r.apiStatus === "sending") {
    apiBadge = \`<span class="mini-badge badge-warn">⏳ جاري الإرسال... \${r.apiMessage || ''}</span>\`;
  } else if (r.apiStatus === "sent") {
    const sentTitle = r.sentAt ? 'وقت الإرسال: ' + new Date(r.sentAt).toLocaleString('ar-EG') : '';
    const copyBtnHtml = r.apiCode
      ? \`<button type="button" class="icon-btn" onclick="copyText('\${r.apiCode}', 'كود الشحنة')">📋 نسخ الكود</button>\`
      : '';
    const resendBtnHtml = \`<button type="button" class="icon-btn" onclick="resendSentOrder(\${r.idx})" title="إعادة إرسال هذا الأوردر لشركة الشحن مرة أخرى" \${isBulkSending ? 'disabled' : ''}>🔁 إرسال تاني</button>\`;
    apiBadge = \`<span class="mini-badge badge-ok" style="justify-content:center;" title="\${sentTitle}">✅ تم الإرسال \${r.apiMessage ? '<span dir="ltr" style="unicode-bidi:isolate;font-family:monospace;white-space:nowrap;font-size:0.65rem;">' + r.apiMessage + '</span>' : ''}</span>\`
      + \`<div style="display:flex;gap:4px;flex-wrap:wrap;justify-content:center;margin-top:4px;">\${copyBtnHtml}\${resendBtnHtml}</div>\`;
  } else if (r.apiStatus === "queued") {
    apiBadge = \`<span class="mini-badge badge-warn">⏳ بطابور الأوفلاين</span>
      <div><button type="button" class="retry-btn" style="margin-top:5px;" onclick="flushOfflineQueue()">🚀 أرسل الطابور</button></div>\`;
  } else if (r.apiStatus === "error") {
    const fullMsg = String(r.apiMessage || 'فشل الإرسال').replace(/"/g, '&quot;');
    const rawMsg = String(r.apiRawError || '').replace(/"/g, '&quot;');
    const shortMsg = fullMsg.length > 46 ? fullMsg.slice(0, 46) + '…' : fullMsg;
    apiBadge = \`
      <div class="api-err-box">
        <span class="mini-badge badge-err" title="\${fullMsg}\${rawMsg && rawMsg !== fullMsg ? ' | ' + rawMsg : ''}">❌ \${shortMsg}</span>
        <button type="button" class="retry-btn" onclick="retrySingleOrder(\${r.idx})" \${isBulkSending ? 'disabled' : ''}>🔁 إعادة المحاولة</button>
        \${r.apiAttempts ? \`<span class="attempts-note">محاولات: \${r.apiAttempts}\${r.apiAmbiguous ? ' • راجع حسابك أولاً' : (r.apiTransient ? ' • خطأ مؤقت' : ' • عدّل البيانات ثم أعد')}</span>\` : ''}
      </div>\`;
  }
  return apiBadge;
}

let _sendCountersRaf = null;
function scheduleSendCountersUpdate() {
  if (_sendCountersRaf !== null) return;
  const run = () => {
    _sendCountersRaf = null;
    updateSendCounters();
  };
  if (typeof requestAnimationFrame === 'function') _sendCountersRaf = requestAnimationFrame(run);
  else _sendCountersRaf = setTimeout(run, 40);
}

function updateRowSendStatusDOM(r, deferCounters) {
  if (!r) return;
  const tr = document.getElementById("orderRow_" + r.idx);
  const cell = document.getElementById("apiCell_" + r.idx);
  if (tr) tr.className = computeOrderRowClass(r);
  if (cell) cell.innerHTML = renderApiStatusCellHtml(r);
  if (deferCounters) scheduleSendCountersUpdate();
  else updateSendCounters();
}

function renderTable() {
  const tbody = document.getElementById("ordersBody");
  tbody.innerHTML = "";

  const total = convertedRows.length;
  const totalPieces = convertedRows.reduce((s, r) => s + (Number(r.qty) || 1), 0);
  const totalCod = convertedRows.reduce((s, r) => s + (Number(r.cod) || 0), 0);
  const warnCount = convertedRows.filter(r => r.confidence === "low").length;
  const highCount = total - warnCount;
  const priceFixedCount = convertedRows.filter(r => r.priceFixed).length;
  const learnedAppliedCount = convertedRows.filter(r => r.priceSource === "learned").length;
  const modelWarnCount = convertedRows.filter(r => !!r.modelPriceWarning).length;
  const uncoveredCount = convertedRows.filter(r => r.areaStatusCode === 0).length;
  const sentCount = convertedRows.filter(r => r.apiStatus === "sent").length;

  let totalOfferCount = 0;
  let offerOrderRowsCount = 0;
  for (const r of convertedRows) {
    if (r.isOffer === undefined) {
      const oi = detectOfferBundleInfo(r.content, r.note);
      r.isOffer = oi.isOffer;
      r.offerCount = oi.offerCount;
    }
    if (r.isOffer) {
      offerOrderRowsCount++;
      totalOfferCount += (Number(r.offerCount) || 1);
    }
  }
  const nonOfferRowsCount = Math.max(0, total - offerOrderRowsCount);

  document.getElementById("stTotal").textContent = total;
  document.getElementById("stTotalPieces").textContent = \`إجمالي القطع: \${totalPieces}\`;
  document.getElementById("stCod").textContent = totalCod.toLocaleString() + " ج.م";
  document.getElementById("stHighConf").textContent = highCount;
  document.getElementById("stHighPct").textContent = total ? \`بنسبة دقة \${Math.round((highCount / total) * 100)}%\` : '';
  document.getElementById("stLowConf").textContent = warnCount;
  document.getElementById("stPriceFixed").textContent = priceFixedCount;
  if (document.getElementById("stPriceFixedSub")) {
    document.getElementById("stPriceFixedSub").textContent = modelWarnCount > 0
      ? \`🚨 تنبيه فرق موديل (17/18): \${modelWarnCount}\`
      : (learnedAppliedCount > 0
        ? \`منها \${learnedAppliedCount} بالذاكرة الذكية • 17 ≠ 18\`
        : \`يفصل بين 17 و 18 ويتعلم تلقائياً (\${learnedPriceRules.length} محفوظ)\`);
  }
  if (document.getElementById("stOffers")) document.getElementById("stOffers").textContent = totalOfferCount;
  if (document.getElementById("stOffersSub")) {
    const pct = total ? Math.round((offerOrderRowsCount / total) * 100) : 0;
    document.getElementById("stOffersSub").textContent = \`بدون عرض: \${nonOfferRowsCount} • نسبة العروض: \${pct}%\`;
  }
  document.getElementById("stApiSent").textContent = sentCount;
  document.getElementById("stUncoveredSub").textContent = \`مناطق غير مغطاة: \${uncoveredCount}\`;

  document.getElementById("cAll").textContent = total;
  document.getElementById("cWarn").textContent = warnCount;
  document.getElementById("cPrice").textContent = priceFixedCount;
  if (document.getElementById("cOffers")) document.getElementById("cOffers").textContent = totalOfferCount;
  if (document.getElementById("cNoOffers")) document.getElementById("cNoOffers").textContent = nonOfferRowsCount;
  if (document.getElementById("cModelWarn")) document.getElementById("cModelWarn").textContent = modelWarnCount;
  if (document.getElementById("fModelWarn")) document.getElementById("fModelWarn").classList.toggle("hidden", modelWarnCount === 0 && activeFilter !== "model_warn");
  document.getElementById("cUncovered").textContent = uncoveredCount;
  const dupCount = convertedRows.filter(r => r.isDupPhone).length;
  const badPhoneCount = convertedRows.filter(r => r.isBadPhone).length;
  if (document.getElementById("cDup")) document.getElementById("cDup").textContent = dupCount;
  if (document.getElementById("fDup")) document.getElementById("fDup").classList.toggle("hidden", dupCount === 0 && activeFilter !== "dup");
  if (document.getElementById("cBadPhone")) document.getElementById("cBadPhone").textContent = badPhoneCount;
  if (document.getElementById("fBadPhone")) document.getElementById("fBadPhone").classList.toggle("hidden", badPhoneCount === 0 && activeFilter !== "bad_phone");
  const depOkCount = convertedRows.filter(r => r.depositStatus === "verified").length;
  const depNoneCount = total - depOkCount;
  if (document.getElementById("cDepOk")) document.getElementById("cDepOk").textContent = depOkCount;
  if (document.getElementById("cDepNone")) document.getElementById("cDepNone").textContent = depNoneCount;
  updateSendCounters();

  const q = normAr(document.getElementById("globalSearchInput")?.value || "");
  const salesFilter = document.getElementById("ordersSalesFilterSelect")?.value || "";
  const allGovs = Object.keys(TURBO_DB);

  const visibleRows = convertedRows.filter(r => {
    if (activeFilter === "warn" && r.confidence !== "low") return false;
    if (activeFilter === "price" && !r.priceFixed && !r.modelPriceWarning) return false;
    if (activeFilter === "offers" && !r.isOffer) return false;
    if (activeFilter === "no_offers" && r.isOffer) return false;
    if (activeFilter === "model_warn" && !r.modelPriceWarning) return false;
    if (activeFilter === "uncovered" && r.areaStatusCode !== 0) return false;
    if (activeFilter === "dep_ok" && r.depositStatus !== "verified") return false;
    if (activeFilter === "dep_none" && r.depositStatus === "verified") return false;
    if (activeFilter === "failed" && r.apiStatus !== "error") return false;
    if (activeFilter === "sent" && r.apiStatus !== "sent") return false;
    if (activeFilter === "ready" && r.apiStatus !== "ready") return false;
    if (activeFilter === "prev" && !(r.prevSent && r.apiStatus !== "sent")) return false;
    if (activeFilter === "dup" && !r.isDupPhone) return false;
    if (activeFilter === "bad_phone" && !r.isBadPhone) return false;
    if (salesFilter === "__UNASSIGNED__" && r.sales) return false;
    if (salesFilter && salesFilter !== "__UNASSIGNED__" && normAr(r.sales || '') !== normAr(salesFilter)) return false;
    if (q) {
      const hay = normAr(\`\${r.name} \${r.phone1} \${r.gov} \${r.city} \${r.addr} \${r.inv} \${r.content} \${r.sales || ''}\`);
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const liveSumEl = document.getElementById("ordersLiveSummaryPill");
  if (liveSumEl) {
    const selVis = visibleRows.filter(r => r.selected);
    const selCod = selVis.reduce((s, r) => s + (Number(r.cod) || 0), 0);
    const visOffers = visibleRows.reduce((s, r) => s + (r.isOffer ? (Number(r.offerCount) || 1) : 0), 0);
    liveSumEl.textContent = \`📦 المعروض: \${visibleRows.length} • 🎁 العروض: \${visOffers} • المحدد: \${selVis.length} • \${selCod.toLocaleString()} ج.م\`;
  }

  for (const r of visibleRows) {
    const tr = document.createElement("tr");
    tr.id = "orderRow_" + r.idx;
    tr.className = computeOrderRowClass(r);

    const govOpts = allGovs.map(g => \`<option value="\${g}" \${g === r.gov ? "selected" : ""}>\${g}</option>\`).join("");
    const citiesForGov = TURBO_DB[r.gov]?.areas || [];
    const cityOpts = citiesForGov.map(a => {
      const tag = a[1] === 0 ? " (غير مغطاة)" : (a[1] === 2 ? " (نقطة تسليم)" : "");
      return \`<option value="\${a[0]}" \${a[0] === r.city ? "selected" : ""}>\${a[0]}\${tag}</option>\`;
    }).join("");

    const covBadge = r.areaStatusCode === 1
      ? \`<span class="mini-badge badge-ok">✔ مغطاة</span>\`
      : (r.areaStatusCode === 2
        ? \`<span class="mini-badge badge-warn">📍 نقطة تسليم</span>\`
        : \`<span class="mini-badge badge-err">🚫 غير مغطاة</span>\`);

    const confBadge = r.confidence === "low"
      ? \`<div class="mini-badge badge-warn">\${r.regionNote || "⚠️ راجع المنطقة"}</div>\`
      : (r.regionNote ? \`<div class="mini-badge badge-info">✨ \${r.regionNote}</div>\` : "");

    const sigInfo = r.modelLabel ? r : extractProductSignature(r.content);
    const mTone = r.modelTone || sigInfo.badgeTone || 'other';
    const mTagText = ((r.modelLabel || sigInfo.modelLabel || 'جهاز') + ' • ' + (r.bundleLabel || sigInfo.bundleLabel || '')).replace(/"/g, '&quot;');
    const offerPillHtml = r.isOffer
      ? \`<span class="offer-pill-badge">🎁 عرض (\${Number(r.offerCount) || 1})</span>\`
      : '';
    const modelTagHtml = \`<div style="display:flex;gap:4px;flex-wrap:wrap;align-items:center;"><div class="model-tag \${mTone}">📱 \${mTagText}</div>\${offerPillHtml}</div>\`;

    const isLearnedBadge = r.priceSource === 'learned';
    const singleOnlyBtn = r._undoLearnSnapshot
      ? \`<button type="button" title="اجعل هذا السعر خاصاً بهذا العميل فقط ولا تعممه على الموديل" onclick="makeEditSingleOrderOnly(\${r.idx})" style="border:none;background:var(--accent);color:#fff;border-radius:4px;padding:1px 6px;cursor:pointer;font-size:0.67rem;white-space:nowrap;">👤 لهذا العميل فقط</button>\`
      : '';

    const fixedPartHtml = r.priceFixed
      ? \`<div class="mini-badge \${isLearnedBadge ? 'learned-badge' : 'badge-info'}" style="display:flex;justify-content:space-between;align-items:center;gap:4px;flex-wrap:wrap;">
           <span>كان <s>\${r.baseCost}</s> (\${r.priceNote || 'تم التصحيح'})</span>
           <span style="display:inline-flex;gap:3px;align-items:center;">
             \${singleOnlyBtn}
             <button type="button" title="استرجاع السعر الأصلي للسيستم (\${r.baseCost} ج)" onclick="revertRowPrice(\${r.idx})" style="border:none;background:var(--primary);color:#fff;border-radius:4px;padding:1px 6px;cursor:pointer;font-size:0.68rem;">↩</button>
           </span>
         </div>\`
      : (r.baseCost === 4815
        ? \`<div class="mini-badge badge-warn">
             <button type="button" onclick="setRowPrice(\${r.idx}, 4950, 'العدسة بـ 150 ج')" style="border:none;background:#d97706;color:#fff;border-radius:4px;padding:1px 6px;cursor:pointer;font-size:0.68rem;">اجعله 4950 (عدسة 150)</button>
           </div>\`
        : (singleOnlyBtn ? \`<div style="margin-top:4px;">\${singleOnlyBtn}</div>\` : ''));

    const modelWarnHtml = r.modelPriceWarning
      ? \`<div class="mini-badge badge-warn" style="display:flex;justify-content:space-between;align-items:center;gap:4px;border:1px solid var(--amber);">
           <span>🚨 \${r.modelPriceWarning.message}</span>
           <button type="button" onclick="applyModelWarningFix(\${r.idx}, \${r.modelPriceWarning.expectedCod})" style="border:none;background:#d97706;color:#fff;border-radius:4px;padding:2px 6px;cursor:pointer;font-size:0.68rem;font-weight:800;white-space:nowrap;">اجعله \${r.modelPriceWarning.expectedCod}</button>
         </div>\`
      : '';

    const priceDiffHtml = fixedPartHtml + modelWarnHtml;
    const apiBadge = renderApiStatusCellHtml(r);

    const escCell = v => String(v == null ? '' : v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    const escAttr = v => escCell(v).replace(/"/g, '&quot;');
    const safeName = String(r.name || '').replace(/"/g, '&quot;');

    const phoneWarnHtml = (r.isDupPhone ? ('<div class="dup-badge">👯 مكرر ' + (r.dupPhoneCount || 2) + ' مرات بالشيت</div>') : '')
      + (r.isBadPhone ? '<div class="mini-badge badge-err">📵 راجع صيغة الهاتف</div>' : '');

    tr.innerHTML = \`
      <td style="text-align:center;">
        <input type="checkbox" \${r.selected ? "checked" : ""} onchange="convertedRows[\${r.idx - 1}].selected = this.checked; scheduleSessionSave();" />
      </td>
      <td style="font-weight:800;color:var(--text-muted);text-align:center;">\${r.idx}</td>
      <td>
        <div class="cell-stack">
          <textarea rows="1" class="cell-input cell-textarea" style="font-weight:700;min-height:30px;" placeholder="اسم المستلم..." oninput="autoSizeTa(this)" onchange="onOrderFieldEdit(\${r.idx}, 'name', this.value)">\${escCell(r.name)}</textarea>
          <input class="cell-input" value="\${escAttr(r.phone1)}" onchange="onOrderFieldEdit(\${r.idx}, 'phone1', this.value)" style="direction:ltr;text-align:right;font-family:monospace;" />
          \${phoneWarnHtml}
          <div class="phone-actions">
            <button type="button" class="icon-btn" onclick="copyText('\${r.phone1}', 'الرقم')">📋 الرقم</button>
            <button type="button" class="icon-btn" onclick="copyOrderDetails(\${r.idx})" title="نسخ ملخص الأوردر بالكامل">📄 تفاصيل</button>
            <button type="button" class="icon-btn" onclick="openCustomerHistoryModal('\${escAttr(r.phone1)}', '\${safeName}')" title="عرض طلبات وعربون هذا العميل السابقة في السجل الدائم">🔍 سجل</button>
            <button type="button" class="icon-btn wa" onclick="openWhatsApp('\${r.phone1}', '\${safeName}', \${r.idx})">💬 واتساب</button>
          </div>
        </div>
      </td>
      <td>
        <div class="cell-stack">
          <select class="cell-select" onchange="onGovChange(\${r.idx}, this.value)">\${govOpts}</select>
          <div style="font-size:0.7rem;color:var(--text-muted);word-break:break-word;">بالشيت: \${escCell(r.origGov || "-")}</div>
        </div>
      </td>
      <td>
        <div class="cell-stack">
          <div style="display:flex;gap:6px;align-items:center;">
            <input type="text" class="cell-input" placeholder="🔍 بحث بالمنطقة..." oninput="onCityFilterInput(\${r.idx}, this.value)" style="font-size:0.74rem;padding:5px 7px;" />
            <button type="button" title="تثبيت هذه المنطقة كقاعدة دائمة" onclick="pinRegionRule(\${r.idx})" class="icon-btn">📌</button>
          </div>
          <select id="citySel_\${r.idx}" class="cell-select" onchange="onCityChange(\${r.idx}, this.value)">\${cityOpts}</select>
          <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">
            \${covBadge}
            \${confBadge}
          </div>
        </div>
      </td>
      <td>
        <div class="cell-stack">
          <textarea rows="2" class="cell-input cell-textarea" placeholder="العنوان التفصيلي..." oninput="autoSizeTa(this)" onchange="onOrderFieldEdit(\${r.idx}, 'addr', this.value)">\${escCell(r.addr)}</textarea>
          <div style="font-size:0.7rem;color:var(--text-muted);word-break:break-word;line-height:1.35;">الأصلي: \${escCell(r.rawAddr)}</div>
        </div>
      </td>
      <td>
        <div class="cell-stack">
          <textarea rows="2" class="cell-input cell-textarea" title="\${escAttr(r.content)}" placeholder="تفاصيل الشحنة..." oninput="autoSizeTa(this)" onchange="onOrderFieldEdit(\${r.idx}, 'content', this.value)">\${escCell(r.content)}</textarea>
          \${modelTagHtml}
        </div>
      </td>
      <td>
        <input type="number" min="1" step="1" class="cell-input cell-qty" value="\${r.qty || 1}" onchange="onOrderFieldEdit(\${r.idx}, 'qty', Math.max(1, Number(this.value) || 1), true)" />
      </td>
      <td>
        <input type="number" class="cell-input" style="font-weight:800;color:var(--emerald);font-size:0.9rem;" value="\${r.cod}" onchange="onOrderFieldEdit(\${r.idx}, 'cod', Number(this.value) || 0, true)" />
        \${priceDiffHtml}
      </td>
      <td style="text-align:center;">
        \${renderDepositBadge(r)}
      </td>
      <td>
        <textarea rows="1" class="cell-input cell-textarea" style="min-height:30px;" title="\${escAttr(r.note)}" placeholder="ملاحظات..." oninput="autoSizeTa(this)" onchange="onOrderFieldEdit(\${r.idx}, 'note', this.value)">\${escCell(r.note)}</textarea>
      </td>
      <td style="text-align:center;">
        <div style="font-weight:800;margin-bottom:4px;">\${escCell(r.inv || "-")}</div>
        <input class="cell-input" list="salesRepDatalist" placeholder="سيلز..." value="\${escAttr(r.sales || '')}" onchange="onOrderFieldEdit(\${r.idx}, 'sales', this.value)" style="font-size:0.74rem;padding:4px 6px;text-align:center;font-weight:700;color:var(--sky);" title="اسم السيلز المسؤول عن الأوردر" />
      </td>
      <td id="apiCell_\${r.idx}" style="text-align:center;">\${apiBadge}</td>
    \`;
    tbody.appendChild(tr);
  }
  if (typeof autoGrowVisibleTextareas === 'function') autoGrowVisibleTextareas();
  scheduleSessionSave();
}

function handleManualCodEditAndLearn(row, prevCod, newCod) {
  const sig = extractProductSignature(row.content);
  const noteMod = extractNotePriceModifier(row.note, row.rawAddr);

  row.modelKey = sig.modelKey;
  row.modelFamily = sig.modelFamily;
  row.modelLabel = sig.modelLabel;
  row.bundleType = sig.bundleType;
  row.bundleLabel = sig.bundleLabel;
  row.modelTone = sig.badgeTone;
  row.cod = newCod;
  row.manualPriceLock = true;
  row.priceFixed = (newCod !== row.baseCost);
  delete row._undoLearnSnapshot;

  // Detect if user simply subtracted the customer's deposit on this single order (do NOT alter general model price)
  const orderDep = (row.depositStatus === 'verified' ? Number(row.depositAmount) : Number(row.paidVal)) || 0;
  if (!row.depositDeducted && orderDep > 0 && (Number(prevCod) - newCod) === orderDep) {
    row.depositDeducted = true;
    row.priceSource = 'manual_deposit';
    row.priceNote = 'خصم عربون (' + orderDep + ' ج) يدوياً';
    row.modelPriceWarning = detectModelPriceWarning(sig, newCod, row.baseCost, noteMod, row);
    syncOrderToLedger(row, true);
    updateStatsOnly();
    renderTable();
    showToast('💳 تم خصم العربون (' + orderDep + ' ج) لهذا العميل فقط دون تغيير سعر موديل ' + sig.modelLabel, '#059669');
    return;
  }

  const learnEnabled = (document.getElementById('smartLearnToggle')?.value !== 'off') && (APP_CONFIG.smartLearnPrices !== false);
  const depAddBack = (row.depositDeducted ? (Number(row.depositAmount) || 0) : 0)
    + ((!row.depositDeducted && document.getElementById('deductPaidToggle')?.value === 'on' && Number(row.paidVal) > 0) ? (Number(row.paidVal) || 0) : 0);
  const normalizedTarget = newCod + depAddBack - (noteMod.extraShip || 0);

  if (learnEnabled && normalizedTarget >= 500 && Number(row.baseCost) >= 500 && !noteMod.explicitCod && sig.modelKey && sig.modelKey !== 'unknown') {
    const learnRes = upsertLearnedPriceRule(sig, row.baseCost, normalizedTarget);
    row.priceSource = 'learned';
    row.priceNote = '🧠 تعلّم لـ ' + sig.modelLabel + ' • ' + sig.bundleLabel + (noteMod.extraShip ? (' + شحن ' + noteMod.extraShip + ' ج') : '');

    // Auto-apply learned price strictly to OTHER un-sent orders of the EXACT SAME modelKey + bundleType + deviceQty + baseCost
    const affectedIdxs = [];
    for (const other of convertedRows) {
      if (other.idx === row.idx) continue;
      if (other.apiStatus === 'sent') continue;
      if (other.manualPriceLock) continue;
      if (Number(other.baseCost) !== Number(row.baseCost)) continue;
      const oSig = extractProductSignature(other.content);
      if (oSig.modelKey !== sig.modelKey || oSig.bundleType !== sig.bundleType || oSig.deviceQty !== sig.deviceQty) continue;
      const oNoteMod = extractNotePriceModifier(other.note, other.rawAddr);
      if (oNoteMod.explicitCod > 0) continue;

      const p = calculateSmartPrice(other.baseCost, other.paidVal, 0, other.content, other.note, other.rawAddr);
      let nextOtherCod = p.finalCod;
      if (other.depositDeducted && document.getElementById('deductPaidToggle')?.value !== 'on') {
        nextOtherCod = Math.max(0, nextOtherCod - (Number(other.depositAmount) || 0));
      }
      if (other.cod !== nextOtherCod || other.priceSource !== p.priceSource) {
        affectedIdxs.push(other.idx);
      }
      other.cod = nextOtherCod;
      other.priceFixed = p.wasFixed || nextOtherCod !== other.baseCost;
      other.priceNote = p.priceNote;
      other.priceSource = p.priceSource;
      other.modelPriceWarning = detectModelPriceWarning(oSig, other.cod, other.baseCost, oNoteMod, other);
      syncOrderToLedger(other, true);
    }

    row._undoLearnSnapshot = {
      key: learnRes.key,
      prevRule: learnRes.prevSnapshot,
      affectedIdxs
    };
    row.modelPriceWarning = detectModelPriceWarning(sig, newCod, row.baseCost, noteMod, row);

    syncOrderToLedger(row, true);
    saveCurrentConfig();
    saveDatabaseToDisk(false);
    renderTable();

    if (affectedIdxs.length > 0) {
      showToast('🧠 تعلّم البرنامج سعر [' + sig.modelLabel + ' • ' + sig.bundleLabel + ']: ' + row.baseCost + ' ← ' + normalizedTarget + ' ج (وطُبّق على ' + affectedIdxs.length + ' أوردر لنفس الموديل فقط!)', '#6d28d9');
    } else {
      showToast('🧠 تعلّم البرنامج وحفظ للمستقبل: [' + sig.modelLabel + ' • ' + sig.bundleLabel + '] ' + row.baseCost + ' ← ' + normalizedTarget + ' ج', '#6d28d9');
    }
    return;
  }

  row.priceSource = 'manual';
  row.priceNote = 'تعديل يدوي (' + newCod + ' ج)';
  row.modelPriceWarning = detectModelPriceWarning(sig, newCod, row.baseCost, noteMod, row);
  syncOrderToLedger(row, true);
  updateStatsOnly();
  renderTable();
}

function makeEditSingleOrderOnly(idx) {
  const row = convertedRows[idx - 1];
  if (!row || !row._undoLearnSnapshot) return;
  const snap = row._undoLearnSnapshot;

  const curIdx = learnedPriceRules.findIndex(r => r.key === snap.key);
  if (curIdx >= 0) learnedPriceRules.splice(curIdx, 1);
  if (snap.prevRule) {
    learnedPriceRules.unshift(snap.prevRule);
  }
  SERVER_DB.learnedPriceRules = learnedPriceRules;
  APP_CONFIG.learnedPriceRules = learnedPriceRules;

  for (const oIdx of (snap.affectedIdxs || [])) {
    const other = convertedRows[oIdx - 1];
    if (!other || other.apiStatus === 'sent') continue;
    const p = calculateSmartPrice(other.baseCost, other.paidVal, 0, other.content, other.note, other.rawAddr);
    let nextOtherCod = p.finalCod;
    if (other.depositDeducted && document.getElementById('deductPaidToggle')?.value !== 'on') {
      nextOtherCod = Math.max(0, nextOtherCod - (Number(other.depositAmount) || 0));
    }
    other.cod = nextOtherCod;
    other.priceFixed = p.wasFixed || nextOtherCod !== other.baseCost;
    other.priceNote = p.priceNote;
    other.priceSource = p.priceSource;
    other.modelPriceWarning = detectModelPriceWarning(p.sig, other.cod, other.baseCost, p.noteMod, other);
    syncOrderToLedger(other, true);
  }

  delete row._undoLearnSnapshot;
  row.manualPriceLock = true;
  row.priceSource = 'custom_single';
  row.priceNote = '👤 سعر خاص لهذا العميل فقط';
  row.modelPriceWarning = null;
  syncOrderToLedger(row, true);
  saveCurrentConfig();
  saveDatabaseToDisk(false);
  renderTable();
  showToast('👤 تم قصر السعر (' + row.cod + ' ج) على هذا العميل فقط دون تغيير سعر الموديل لباقي الأوردرات', '#4f46e5');
}

function applyModelWarningFix(idx, targetCod) {
  const row = convertedRows[idx - 1];
  if (!row) return;
  const prev = row.cod;
  handleManualCodEditAndLearn(row, prev, Number(targetCod) || 0);
}

function onOrderFieldEdit(idx, field, val, refreshStats) {
  const row = convertedRows[idx - 1];
  if (!row) return;
  const prevVal = row[field];
  row[field] = val;

  if (field === 'sales') {
    const cleanSales = normalizeSalesName(val);
    row.sales = cleanSales;
    if (cleanSales) rememberSalesName(cleanSales, true);
    syncOrderToLedger(row, false);
    scheduleSessionSave();
    return;
  }

  if (field === 'phone1') {
    row.phone1 = formatPhone(val);
    analyzeSheetQuality();
    markRowsPreviouslySent();
    syncOrderToLedger(row, true);
    renderTable();
    scheduleSessionSave();
    return;
  }

  if (field === 'cod') {
    handleManualCodEditAndLearn(row, prevVal, Number(val) || 0);
    return;
  }

  if (field === 'content' || field === 'note') {
    const p = calculateSmartPrice(row.baseCost, row.paidVal, 0, row.content, row.note, row.rawAddr);
    row.modelKey = p.sig.modelKey;
    row.modelFamily = p.sig.modelFamily;
    row.modelLabel = p.sig.modelLabel;
    row.bundleType = p.sig.bundleType;
    row.bundleLabel = p.sig.bundleLabel;
    row.modelTone = p.sig.badgeTone;
    const offerInfo = detectOfferBundleInfo(row.content, row.note, p.sig);
    row.isOffer = offerInfo.isOffer;
    row.offerCount = offerInfo.offerCount;
    if (!row.manualPriceLock) {
      let nextCod = p.finalCod;
      if (row.depositDeducted && document.getElementById('deductPaidToggle')?.value !== 'on') {
        nextCod = Math.max(0, nextCod - (Number(row.depositAmount) || 0));
      }
      row.cod = nextCod;
      row.priceFixed = p.wasFixed || nextCod !== row.baseCost;
      row.priceNote = p.priceNote;
      row.priceSource = p.priceSource;
    }
    row.modelPriceWarning = detectModelPriceWarning(p.sig, row.cod, row.baseCost, p.noteMod, row);
    syncOrderToLedger(row, true);
    updateStatsOnly();
    renderTable();
    return;
  }

  if (field === 'addr' && row.regionNote !== 'تم التحديد يدوياً' && row.regionNote !== 'تم التعديل يدوياً') {
    row.rawAddr = val;
    const resolved = resolveGovAndCity(row.gov || row.origGov, val);
    const areaStatus = getAreaStatusLabel(resolved.gov, resolved.city);
    row.gov = resolved.gov;
    row.city = resolved.city;
    row.confidence = resolved.confidence;
    row.regionNote = resolved.note;
    row.areaStatusCode = areaStatus.code;
    row.areaStatusText = areaStatus.text;
    syncOrderToLedger(row, true);
    renderTable();
    return;
  }

  syncOrderToLedger(row, true);
  if (refreshStats) updateStatsOnly();
  scheduleSessionSave();
}

function updateStatsOnly() {
  const totalPieces = convertedRows.reduce((s, r) => s + (Number(r.qty) || 1), 0);
  const totalCod = convertedRows.reduce((s, r) => s + (Number(r.cod) || 0), 0);
  const totalOffers = convertedRows.reduce((s, r) => s + (r.isOffer ? (Number(r.offerCount) || 1) : 0), 0);
  const offerRows = convertedRows.filter(r => r.isOffer).length;
  const nonOffers = Math.max(0, convertedRows.length - offerRows);
  if (document.getElementById("stTotalPieces")) document.getElementById("stTotalPieces").textContent = \`إجمالي القطع: \${totalPieces}\`;
  document.getElementById("stCod").textContent = totalCod.toLocaleString() + " ج.م";
  if (document.getElementById("stOffers")) document.getElementById("stOffers").textContent = totalOffers;
  if (document.getElementById("stOffersSub")) {
    const pct = convertedRows.length ? Math.round((offerRows / convertedRows.length) * 100) : 0;
    document.getElementById("stOffersSub").textContent = \`بدون عرض: \${nonOffers} • نسبة العروض: \${pct}%\`;
  }
  if (document.getElementById("cOffers")) document.getElementById("cOffers").textContent = totalOffers;
  if (document.getElementById("cNoOffers")) document.getElementById("cNoOffers").textContent = nonOffers;
}

function revertRowPrice(idx) {
  const row = convertedRows[idx - 1];
  if (!row) return;
  delete row._undoLearnSnapshot;
  row.cod = row.baseCost;
  row.depositDeducted = false;
  row.manualPriceLock = true;
  row.priceFixed = false;
  row.priceSource = 'reverted';
  row.priceNote = "تم استرجاع السعر الأصلي يدوياً";
  const sig = extractProductSignature(row.content);
  row.modelPriceWarning = detectModelPriceWarning(sig, row.cod, row.baseCost, extractNotePriceModifier(row.note, row.rawAddr), row);
  syncOrderToLedger(row, true);
  renderTable();
}

function setRowPrice(idx, val, reason) {
  const row = convertedRows[idx - 1];
  if (!row) return;
  row.cod = val;
  row.manualPriceLock = true;
  row.priceFixed = (val !== row.baseCost);
  row.priceSource = 'manual';
  row.priceNote = reason;
  const sig = extractProductSignature(row.content);
  row.modelPriceWarning = detectModelPriceWarning(sig, row.cod, row.baseCost, extractNotePriceModifier(row.note, row.rawAddr), row);
  syncOrderToLedger(row, true);
  renderTable();
}

function toggleSelectAll(checked) {
  convertedRows.forEach(r => { r.selected = checked; });
  renderTable();
}

function onGovChange(idx, newGov) {
  const row = convertedRows[idx - 1];
  row.gov = newGov;
  const areas = TURBO_DB[newGov]?.areas || [];
  const reMatched = resolveGovAndCity(newGov, row.rawAddr || row.addr || "");
  if (reMatched && reMatched.gov === newGov && reMatched.confidence !== "low" && reMatched.city) {
    row.city = reMatched.city;
    row.confidence = "high";
    row.regionNote = reMatched.note || "تم التعديل يدوياً + مطابقة ذكية";
    learnPlaceFromRow(row, "manual", { propagateToSheet: true });
  } else {
    row.city = areas[0]?.[0] || "";
    row.confidence = "high";
    row.regionNote = "تم التعديل يدوياً";
  }
  const st = getAreaStatusLabel(row.gov, row.city);
  row.areaStatusCode = st.code;
  row.areaStatusText = st.text;
  row.addr = expandShortAddress(row.rawAddr, row.gov, row.city);
  syncOrderToLedger(row, true);
  renderTable();
}

function onCityFilterInput(idx, query) {
  const row = convertedRows[idx - 1];
  const sel = document.getElementById(\`citySel_\${idx}\`);
  if (!sel) return;
  const q = normNoAl(query);
  const areas = TURBO_DB[row.gov]?.areas || [];
  const filtered = q ? areas.filter(a => normNoAl(a[0]).includes(q)) : areas;
  const listToRender = filtered.length ? filtered : areas;
  sel.innerHTML = listToRender.map(a => {
    const tag = a[1] === 0 ? " (غير مغطاة)" : (a[1] === 2 ? " (نقطة تسليم)" : "");
    return \`<option value="\${a[0]}" \${a[0] === row.city ? "selected" : ""}>\${a[0]}\${tag}</option>\`;
  }).join("");
  if (filtered.length > 0 && !filtered.some(a => a[0] === row.city)) {
    onCityChange(idx, filtered[0][0], false);
  }
}

function onCityChange(idx, newCity, rerender = true) {
  const row = convertedRows[idx - 1];
  row.city = newCity;
  const st = getAreaStatusLabel(row.gov, row.city);
  row.areaStatusCode = st.code;
  row.areaStatusText = st.text;
  row.confidence = "high";
  row.regionNote = "تم التحديد يدوياً";
  row.addr = expandShortAddress(row.rawAddr, row.gov, row.city);
  syncOrderToLedger(row, true);
  if (rerender) {
    const learnRes = learnPlaceFromRow(row, "manual", { propagateToSheet: true });
    renderTable();
    if (learnRes.learned && learnRes.learned.length > 0) {
      showToast(\`🧠 تم تعلم وحفظ المكان "\${learnRes.learned[0]}" ← \${row.gov} - \${newCity}\` + (learnRes.propagated > 0 ? \` (+ تطبيق على \${learnRes.propagated} أوردر بالجدول)\` : ""), "#059669");
    }
  } else {
    scheduleSessionSave();
  }
}

function pinRegionRule(idx) {
  const row = convertedRows[idx - 1];
  const sigs = extractPlaceSignatures(row.rawAddr, row.addr, row.city, row.gov);
  const suggestedKw = (sigs[0] && sigs[0].phrase) || row.rawAddr.split(/[-–،,]/)[0].trim().slice(0, 28);
  const kw = prompt(\`اكتب الكلمة المفتاحية أو اسم الشارع لتثبيتها دائماً إلى (\${row.gov} - \${row.city}):\`, suggestedKw);
  if (!kw || !kw.trim()) return;
  if (!Array.isArray(APP_CONFIG.customRegionRules)) APP_CONFIG.customRegionRules = [];
  APP_CONFIG.customRegionRules.unshift({
    keyword: kw.trim(),
    gov: row.gov,
    area: row.city
  });
  mergeLearnedPlaceRuleIntoMemory({
    phrase: kw.trim(),
    gov: row.gov,
    area: row.city,
    kind: "manual",
    sampleAddr: row.rawAddr || row.addr || "",
    source: "manual"
  });
  rebuildLocationIndex(true);
  SERVER_DB.learnedPlaceRules = learnedPlaceRules;
  updatePlacesBadgeCount();
  saveCurrentConfig();
  saveDatabaseToDisk(true);
  showToast(\`📌 تم حفظ القاعدة وتعلمها: أي عنوان يحتوي على "\${kw.trim()}" سيذهب تلقائياً إلى (\${row.gov} - \${row.city})\`, "#059669");
}

// ================= SETTINGS MODAL =================
function openSettingsModal() {
  document.getElementById("cfgApiKey").value = APP_CONFIG.apiKey || "";
  document.getElementById("cfgClientCode").value = APP_CONFIG.mainClientCode || '';
  document.getElementById("cfgMinAddr").value = APP_CONFIG.minAddrLen || 15;
  if (document.getElementById("cfgTurboEmail")) document.getElementById("cfgTurboEmail").value = APP_CONFIG.turboEmail || "";
  const tpEl = document.getElementById("cfgTurboPassword");
  if (tpEl) {
    tpEl.value = "";
    tpEl.placeholder = APP_CONFIG.hasTurboPassword ? "•••••••• (محفوظ ومؤمّن — اتركه فارغاً للإبقاء)" : "أدخل كلمة مرور حساب تربو...";
  }
  renderLearnedPriceRulesInModal();
  renderPriceRulesInModal();
  renderCustomRegionRulesInModal();
  document.getElementById("settingsModal").classList.remove("hidden");
}

function closeSettingsModal() {
  document.getElementById("settingsModal").classList.add("hidden");
}

function renderLearnedPriceRulesInModal() {
  const container = document.getElementById("learnedPriceRulesContainer");
  const badge = document.getElementById("learnedRulesCountBadge");
  if (!container) return;
  container.innerHTML = "";
  if (badge) badge.textContent = learnedPriceRules.length + " قاعدة متعلمة";

  if (learnedPriceRules.length === 0) {
    container.innerHTML = \`<div style="font-size:0.8rem;color:var(--text-muted);padding:8px 4px;">لا توجد أسعار مضافة بالذاكرة بعد — بمجرد تعديلك لأي سعر (COD) داخل جدول الأوردرات، سيتعلمه البرنامج ويحفظه هنا تلقائياً لموديل الجهاز نفسه!</div>\`;
    return;
  }

  learnedPriceRules.forEach((lr, i) => {
    const div = document.createElement("div");
    div.className = "rule-item";
    div.style.gridTemplateColumns = "30px 185px 135px 100px 100px 1fr auto";
    const mOpts = [
      { v: lr.modelKey, t: lr.modelLabel || lr.modelKey },
      { v: "iphone_17_pro_max", t: "iPhone 17 Pro Max" },
      { v: "iphone_18_pro_max", t: "iPhone 18 Pro Max" },
      { v: "iphone_17", t: "iPhone 17 (كل الفئات)" },
      { v: "iphone_18", t: "iPhone 18 (كل الفئات)" },
      { v: "atfly_18_pro_max", t: "Atfly 18 Pro Max" },
      { v: "ccit_17_pro_max", t: "Ccit 17 Pro Max" }
    ];
    const seenM = new Set();
    const uniqueMOpts = mOpts.filter(o => { if (!o.v || seenM.has(o.v)) return false; seenM.add(o.v); return true; });
    const modelSelHtml = uniqueMOpts.map(o => \`<option value="\${o.v}" \${o.v === lr.modelKey ? "selected" : ""}>\${o.t}</option>\`).join("");

    div.innerHTML = \`
      <div style="padding-top:14px;text-align:center;">
        <input type="checkbox" title="تفعيل/تعطيل القاعدة المتعلمة" \${lr.enabled !== false ? "checked" : ""} onchange="learnedPriceRules[\${i}].enabled = this.checked" />
      </div>
      <div>
        <label style="font-size:0.7rem;color:var(--text-muted);">الموديل المتعلم</label>
        <select class="cell-select" onchange="onLearnedRuleModelChange(\${i}, this.value, this.options[this.selectedIndex].text)">\${modelSelHtml}</select>
      </div>
      <div>
        <label style="font-size:0.7rem;color:var(--text-muted);">نوع العرض</label>
        <select class="cell-select" onchange="onLearnedRuleBundleChange(\${i}, this.value, this.options[this.selectedIndex].text)">
          <option value="full_bundle" \${lr.bundleType === "full_bundle" ? "selected" : ""}>باكدج كامل</option>
          <option value="case_lens" \${lr.bundleType === "case_lens" ? "selected" : ""}>جراب وعدسة</option>
          <option value="device_only" \${lr.bundleType === "device_only" ? "selected" : ""}>جهاز فقط</option>
        </select>
      </div>
      <div>
        <label style="font-size:0.7rem;color:var(--text-muted);">بالسيستم (من)</label>
        <input type="number" class="cell-input" value="\${lr.fromPrice}" onchange="learnedPriceRules[\${i}].fromPrice = Number(this.value); syncLearnedRuleKey(\${i});" />
      </div>
      <div>
        <label style="font-size:0.7rem;color:var(--text-muted);">السعر المعتمد (إلى)</label>
        <input type="number" class="cell-input" style="font-weight:800;color:var(--emerald);" value="\${lr.toPrice}" onchange="learnedPriceRules[\${i}].toPrice = Number(this.value); learnedPriceRules[\${i}].updatedAt = new Date().toISOString();" />
      </div>
      <div style="font-size:0.73rem;color:var(--text-secondary);padding-top:12px;">
        🧠 تعلّمها <strong>\${lr.timesLearned || 1}</strong> مرة
      </div>
      <div style="padding-top:14px;">
        <button type="button" class="btn btn-outline" style="color:#dc2626;border-color:#fca5a5;padding:5px 10px;" onclick="learnedPriceRules.splice(\${i},1); renderLearnedPriceRulesInModal();">🗑</button>
      </div>
    \`;
    container.appendChild(div);
  });
}

function syncLearnedRuleKey(i) {
  const lr = learnedPriceRules[i];
  if (!lr) return;
  lr.key = lr.modelKey + '|' + lr.bundleType + '|q' + (lr.deviceQty || 1) + '|' + (Number(lr.fromPrice) || 0);
  lr.updatedAt = new Date().toISOString();
}

function onLearnedRuleModelChange(i, val, labelTxt) {
  const lr = learnedPriceRules[i];
  if (!lr) return;
  lr.modelKey = val;
  lr.modelFamily = val.startsWith('iphone_18') ? 'iphone_18' : (val.startsWith('iphone_17') ? 'iphone_17' : (val.startsWith('atfly_18') ? 'atfly_18' : (val.startsWith('ccit_17') ? 'ccit_17' : val)));
  lr.modelLabel = labelTxt;
  syncLearnedRuleKey(i);
}

function onLearnedRuleBundleChange(i, val, labelTxt) {
  const lr = learnedPriceRules[i];
  if (!lr) return;
  lr.bundleType = val;
  lr.bundleLabel = labelTxt;
  syncLearnedRuleKey(i);
}

function addManualLearnedRuleRow() {
  learnedPriceRules.unshift({
    id: 'lr_' + Date.now(),
    key: 'iphone_18_pro_max|full_bundle|q1|7600',
    modelKey: 'iphone_18_pro_max',
    modelFamily: 'iphone_18',
    modelLabel: 'iPhone 18 Pro Max',
    bundleType: 'full_bundle',
    bundleLabel: 'باكدج كامل',
    deviceQty: 1,
    fromPrice: 7600,
    toPrice: 7500,
    timesLearned: 1,
    enabled: true,
    updatedAt: new Date().toISOString()
  });
  renderLearnedPriceRulesInModal();
}

function clearAllLearnedRules() {
  if (!learnedPriceRules.length) return;
  if (!confirm('هل تريد مسح قواعد الأسعار المتعلمة تلقائياً؟ (ستبقى القواعد الأساسية لـ 17 و 18 كما هي)')) return;
  learnedPriceRules = [];
  SERVER_DB.learnedPriceRules = [];
  APP_CONFIG.learnedPriceRules = [];
  renderLearnedPriceRulesInModal();
}

function renderPriceRulesInModal() {
  const container = document.getElementById("priceRulesContainer");
  container.innerHTML = "";
  const rules = APP_CONFIG.priceRules || [];
  rules.forEach((r, i) => {
    const mf = r.modelFilter || "any";
    const bf = r.bundleFilter || "any";
    const div = document.createElement("div");
    div.className = "rule-item";
    div.innerHTML = \`
      <div>
        <label style="font-size:0.7rem;color:var(--text-muted);">الموديل</label>
        <select class="cell-select" onchange="APP_CONFIG.priceRules[\${i}].modelFilter = this.value">
          <option value="any" \${mf === "any" ? "selected" : ""}>كل الموديلات</option>
          <option value="iphone_17" \${mf === "iphone_17" ? "selected" : ""}>📱 iPhone 17 فقط</option>
          <option value="iphone_18" \${mf === "iphone_18" ? "selected" : ""}>📱 iPhone 18 فقط</option>
          <option value="iphone_16" \${mf === "iphone_16" ? "selected" : ""}>📱 iPhone 16 فقط</option>
          <option value="atfly_18" \${mf === "atfly_18" ? "selected" : ""}>📱 Atfly 18 فقط</option>
          <option value="ccit_17" \${mf === "ccit_17" ? "selected" : ""}>📱 Ccit 17 فقط</option>
        </select>
      </div>
      <div>
        <label style="font-size:0.7rem;color:var(--text-muted);">نوع العرض</label>
        <select class="cell-select" onchange="APP_CONFIG.priceRules[\${i}].bundleFilter = this.value">
          <option value="any" \${bf === "any" ? "selected" : ""}>أي محتوى</option>
          <option value="full_bundle" \${bf === "full_bundle" ? "selected" : ""}>باكدج كامل</option>
          <option value="case_lens" \${bf === "case_lens" ? "selected" : ""}>جراب / عدسة</option>
          <option value="device_only" \${bf === "device_only" ? "selected" : ""}>جهاز فقط</option>
        </select>
      </div>
      <div>
        <label style="font-size:0.7rem;color:var(--text-muted);">السعر بالسيستم</label>
        <input type="number" class="cell-input" value="\${r.fromPrice}" onchange="APP_CONFIG.priceRules[\${i}].fromPrice = Number(this.value)" />
      </div>
      <div>
        <label style="font-size:0.7rem;color:var(--text-muted);">السعر الصحيح</label>
        <input type="number" class="cell-input" value="\${r.toPrice}" onchange="APP_CONFIG.priceRules[\${i}].toPrice = Number(this.value)" />
      </div>
      <div>
        <label style="font-size:0.7rem;color:var(--text-muted);">الشرط</label>
        <select class="cell-select" onchange="APP_CONFIG.priceRules[\${i}].condition = this.value">
          <option value="any" \${r.condition === "any" ? "selected" : ""}>دائماً</option>
          <option value="note_150" \${r.condition === "note_150" ? "selected" : ""}>عند ذكر 150 بالملاحظة</option>
        </select>
      </div>
      <div>
        <label style="font-size:0.7rem;color:var(--text-muted);">وصف القاعدة</label>
        <input type="text" class="cell-input" value="\${r.description || ""}" onchange="APP_CONFIG.priceRules[\${i}].description = this.value" />
      </div>
      <div style="padding-top:14px;">
        <button class="btn btn-outline" style="color:#dc2626;border-color:#fca5a5;padding:5px 10px;" onclick="APP_CONFIG.priceRules.splice(\${i},1); renderPriceRulesInModal();">🗑</button>
      </div>
    \`;
    container.appendChild(div);
  });
}

function addPriceRuleRow() {
  if (!Array.isArray(APP_CONFIG.priceRules)) APP_CONFIG.priceRules = [];
  APP_CONFIG.priceRules.push({
    id: "r_" + Date.now(),
    modelFilter: "iphone_18",
    bundleFilter: "any",
    fromPrice: 0,
    toPrice: 0,
    condition: "any",
    description: "قاعدة تسعير مخصصة لموديل",
    enabled: true
  });
  renderPriceRulesInModal();
}

function renderCustomRegionRulesInModal() {
  const container = document.getElementById("customRegionRulesContainer");
  container.innerHTML = "";
  const rules = APP_CONFIG.customRegionRules || [];
  if (rules.length === 0) {
    container.innerHTML = \`<div style="font-size:0.8rem;color:var(--text-muted);padding:8px;">لا توجد قواعد مناطق مخصصة بعد. يمكنك الضغط على زر 📌 بجانب أي منطقة في الجدول لتثبيتها.</div>\`;
    return;
  }
  rules.forEach((r, i) => {
    const div = document.createElement("div");
    div.className = "rule-item";
    div.style.gridTemplateColumns = "1fr 180px 220px auto";
    div.innerHTML = \`
      <input type="text" class="cell-input" placeholder="الكلمة المفتاحية بالعنوان" value="\${r.keyword || ""}" onchange="APP_CONFIG.customRegionRules[\${i}].keyword = this.value" />
      <input type="text" class="cell-input" placeholder="المحافظة" value="\${r.gov || ""}" onchange="APP_CONFIG.customRegionRules[\${i}].gov = this.value" />
      <input type="text" class="cell-input" placeholder="المنطقة" value="\${r.area || ""}" onchange="APP_CONFIG.customRegionRules[\${i}].area = this.value" />
      <button class="btn btn-outline" style="color:#dc2626;border-color:#fca5a5;padding:5px 10px;" onclick="APP_CONFIG.customRegionRules.splice(\${i},1); renderCustomRegionRulesInModal();">🗑</button>
    \`;
    container.appendChild(div);
  });
}

function addCustomRegionRule() {
  if (!Array.isArray(APP_CONFIG.customRegionRules)) APP_CONFIG.customRegionRules = [];
  APP_CONFIG.customRegionRules.push({ keyword: "", gov: "القاهرة", area: "وسط البلد" });
  renderCustomRegionRulesInModal();
}

async function saveSettingsFromModal() {
  APP_CONFIG.apiKey = document.getElementById("cfgApiKey").value.trim();
  APP_CONFIG.mainClientCode = Number(document.getElementById("cfgClientCode").value) || 0;
  APP_CONFIG.minAddrLen = Number(document.getElementById("cfgMinAddr").value) || 15;
  if (document.getElementById("cfgTurboEmail")) {
    const em = document.getElementById("cfgTurboEmail").value.trim();
    if (em) APP_CONFIG.turboEmail = em;
  }
  if (document.getElementById("cfgTurboPassword")) {
    const newTp = document.getElementById("cfgTurboPassword").value;
    if (newTp) APP_CONFIG.turboPassword = newTp;
    else delete APP_CONFIG.turboPassword;
  }
  SERVER_DB.learnedPriceRules = learnedPriceRules;
  APP_CONFIG.learnedPriceRules = learnedPriceRules;
  await saveCurrentConfig();
  await saveDatabaseToDisk(true);
  closeSettingsModal();
  if (rawSourceRows.length > 0) {
    processOrders(rawSourceRows);
  } else if (convertedRows.length > 0) {
    reprocessPrices();
  }
  showToast("✅ تم حفظ الإعدادات وذاكرة الأسعار الذكية (17 ≠ 18) والمناطق!", "#059669");
}

// ================= TURBO API LIVE SYNC & DIRECT ORDER SUBMISSION =================
async function syncRegionsFromApi(silent = false) {
  const btn = document.getElementById("btnSyncRegions");
  if (!isOnlineNow) {
    if (!silent) showToast("🟠 أنت الآن في وضع أوفلاين — البرنامج يستخدم الـ 4,880 منطقة المحفوظة محلياً، وسيحدثها تلقائياً فور توفر الإنترنت", "#d97706");
    return;
  }
  if (btn) {
    btn.disabled = true;
    btn.textContent = "⏳ جاري المزامنة...";
  }
  try {
    const resp = await fetch(API_BASE + "/api/sync-regions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        authentication_key: APP_CONFIG.apiKey,
        private_key: APP_CONFIG.apiKey,
        main_client_code: Number(APP_CONFIG.mainClientCode) || 0,
        baseUrl: APP_CONFIG.baseUrl || "https://platform.turbo.info"
      })
    });
    if (resp.ok) {
      const data = await resp.json();
      if (data.success && data.regions) {
        const nextDb = {};
        for (const [g, info] of Object.entries(data.regions)) {
          nextDb[g] = {
            id: info.id,
            areas: (info.areas || []).filter(a => {
              const nm = String(a.name || '').trim();
              return nm && nm !== 'nan' && !/^\d+$/.test(nm);
            }).map(a => [
              String(a.name).trim(),
              a.status === 'مغطاة' ? 1 : (a.status === 'نقطة تسليم' ? 2 : 0),
              a.id
            ])
          };
        }
        TURBO_DB = nextDb;
        rebuildLocationIndex(false);
        localStorage.setItem('smart_shipping_last_sync_date', new Date().toISOString().slice(0, 10));
        updateNetStatusUI();
        if (rawSourceRows.length > 0) processOrders(rawSourceRows);
        if (!silent) showToast(\`✅ تم تحديث \${data.govCount} محافظة و \${data.areaCount} منطقة من الـ API وحفظها للعمل أوفلاين!\`, "#059669");
        return;
      }
    }
    if (!silent) showToast("ℹ️ قاعدة البيانات المحلية محدثة بالفعل (29 محافظة، 4,880 منطقة)", "#2563eb");
  } catch (err) {
    if (!silent) showToast("ℹ️ يتم استخدام قاعدة بيانات المناطق المحفوظة محلياً (4,880 منطقة)", "#2563eb");
  } finally {
    if (btn) {
      btn.disabled = false;
      btn.textContent = "🔄 تحديث المناطق";
    }
  }
}

// ================= SMART SENDING ENGINE (TURBO STREAM + RETRY + AUDIT + PROGRESS) =================
var sendAbortRequested = false;
var isBulkSending = false;
var activeBatchId = null;
var BULK_SEND_CONCURRENCY = 12;
var SENT_REGISTRY_KEY = 'smart_shipping_sent_registry_v1';
var SESSION_KEY = 'smart_shipping_session_v1';
var _sessionSaveTimer = null;
var _lastTurboWarmMs = 0;
var _preSendPendingRows = null;
var _preSendResolve = null;
var _preSendCheckedSentIdx = new Set();

function sleepMs(ms) { return new Promise(res => setTimeout(res, ms)); }

function normalizePhone10(p) {
  return String(p || '').replace(/\\D/g, '').slice(-10);
}

function analyzeSheetQuality() {
  const counts = {};
  for (const r of convertedRows) {
    const p10 = normalizePhone10(r.phone1);
    if (p10.length >= 9) counts[p10] = (counts[p10] || 0) + 1;
  }
  for (const r of convertedRows) {
    const p10 = normalizePhone10(r.phone1);
    r.dupPhoneCount = p10.length >= 9 ? (counts[p10] || 0) : 0;
    r.isDupPhone = r.dupPhoneCount > 1;
    const rawPhone = String(r.phone1 || '').replace(/\\s+/g, '');
    r.isBadPhone = !/^01[0125]\\d{8}$/.test(rawPhone);
  }
}

function warmTurboPool(force, count) {
  if (!isOnlineNow || !_authVault.unlocked) return;
  const now = Date.now();
  if (!force && (now - _lastTurboWarmMs < 45000)) return;
  _lastTurboWarmMs = now;
  const c = Math.max(4, Math.min(24, Number(count) || BULK_SEND_CONCURRENCY || 12));
  try {
    fetchWithTimeout(API_BASE + '/api/warm-turbo?count=' + c, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ count: c })
    }, 4500).catch(() => {});
  } catch (e) {}
}

// ---------- Duplicate-send guard (remembers every order sent successfully, across sessions) ----------
function orderFingerprint(r) {
  const p = normalizePhone10(r.phone1);
  const inv = String(r.inv || '').trim();
  return inv ? (p + '|inv:' + inv) : (p + '|c:' + normAr(r.content || '').slice(0, 40));
}
function loadSentRegistry() {
  if (SERVER_DB.sentRegistry && typeof SERVER_DB.sentRegistry === 'object') {
    return SERVER_DB.sentRegistry;
  }
  try { return JSON.parse(localStorage.getItem(SENT_REGISTRY_KEY) || '{}') || {}; } catch (e) { return {}; }
}
function saveSentRegistry(reg, deferDiskSave, deferLocalStorage) {
  const keys = Object.keys(reg);
  if (keys.length > 8000) {
    keys.sort((a, b) => String(reg[a].at || '').localeCompare(String(reg[b].at || '')));
    keys.slice(0, keys.length - 8000).forEach(k => delete reg[k]);
  }
  SERVER_DB.sentRegistry = reg;
  if (!deferLocalStorage) {
    try { localStorage.setItem(SENT_REGISTRY_KEY, JSON.stringify(reg)); } catch (e) {}
  }
  if (!deferDiskSave) scheduleDbSave();
}
function markRowsPreviouslySent() {
  const reg = loadSentRegistry();
  for (const r of convertedRows) {
    r.prevSent = (r.apiStatus !== 'sent' && reg[orderFingerprint(r)]) || null;
  }
}
function registerSentOrder(r, code, opts) {
  const reg = loadSentRegistry();
  reg[orderFingerprint(r)] = { code: code || '', at: new Date().toISOString(), name: r.name || '', sales: r.sales || '', inv: r.inv || '' };
  r.prevSent = null;
  if (r.sales) rememberSalesName(r.sales, true);
  if (r.confidence === 'high' && r.city && typeof learnPlaceFromRow === 'function') {
    learnPlaceFromRow(r, 'confirmed', { deferSave: !!(opts && opts.deferDiskSave) });
  }
  syncOrderToLedger(r, true);
  saveSentRegistry(reg, !!(opts && opts.deferDiskSave), !!(opts && opts.deferLocalStorage));
}

// ---------- Payload & error translation ----------
function buildTurboPayload(r) {
  return {
    authentication_key: APP_CONFIG.apiKey,
    main_client_code: Number(APP_CONFIG.mainClientCode) || 0,
    second_client: document.getElementById('subSender').value.trim() || APP_CONFIG.subSender || '',
    receiver: r.name,
    phone1: r.phone1,
    phone2: r.phone2 || null,
    api_followup_phone: document.getElementById('followPhone').value.trim(),
    government: r.gov,
    area: r.city,
    address: r.addr,
    order_summary: r.content || 'طرد',
    amount_to_be_collected: Number(r.cod) || 0,
    return_amount: 0,
    is_order: 0,
    return_summary: '',
    can_open: Number(document.getElementById('openPkg').value),
    weight: 1,
    delivery_type: 0,
    notes: r.note || '',
    invoice_number: r.inv ? String(r.inv) : '',
    number_of_items: Number(r.qty) || 1
  };
}

// transient  = safe to retry automatically (request surely did NOT create a shipment)
// ambiguous  = request may have reached Turbo (timeout) -> never auto-retry, ask the user first
function translateTurboError(msg, httpStatus, flags) {
  const m = String(msg || '').toLowerCase();
  flags = flags || {};
  if (flags.timeout || m.includes('timed out') || m.includes('timeout')) {
    return { text: 'انتهت مهلة الرد من شركة الشحن — قد يكون الأوردر وصل، راجع حسابك قبل إعادة الإرسال', transient: false, ambiguous: true };
  }
  if (httpStatus === 503 || m.includes('service unavailable') || m.includes('unavailable')) return { text: 'سيرفر شركة الشحن مشغول أو متوقف مؤقتاً (503)', transient: true };
  if (httpStatus === 502 || httpStatus === 504 || m.includes('bad gateway') || m.includes('gateway')) return { text: 'بوابة شركة الشحن لا تستجيب مؤقتاً', transient: true };
  if (httpStatus === 429 || m.includes('too many')) return { text: 'طلبات كثيرة على السيرفر — سيتم التهدئة وإعادة المحاولة', transient: true };
  if (flags.network || m.includes('failed to fetch') || m.includes('unable to connect') || m.includes('could not be resolved') || m.includes('network')) return { text: 'تعذر الاتصال بالإنترنت أو بسيرفر شركة الشحن', transient: true };
  if (httpStatus >= 500 || m.includes('internal server error')) return { text: 'خطأ داخلي في سيرفر شركة الشحن', transient: true };
  if (m.includes('authentication')) return { text: 'مفتاح الربط أو كود العميل غير صحيح — راجع الإعدادات', transient: false };
  if (m.includes('phone')) return { text: 'رقم الهاتف غير مقبول: ' + msg, transient: false };
  if (m.includes('area') || m.includes('government') || m.includes('المنطقة') || m.includes('المحافظة')) return { text: 'المحافظة/المنطقة غير مقبولة: ' + msg, transient: false };
  return { text: msg || 'فشل التحقق من البيانات', transient: false };
}

function extractTurboCode(resJson) {
  if (!resJson || typeof resJson !== 'object') return '';
  const d = (resJson.data && typeof resJson.data === 'object') ? resJson.data : {};
  const rs = (resJson.result && typeof resJson.result === 'object') ? resJson.result : {};
  const sh = (resJson.shipment && typeof resJson.shipment === 'object') ? resJson.shipment : {};
  return String(
    resJson.code || resJson.order_id || resJson.id ||
    resJson.tracking_number || resJson.tracking_code || resJson.barcode || resJson.shipment_code ||
    d.code || d.tracking_number || d.tracking_code || d.barcode || d.shipment_code || d.id || d.order_id ||
    rs.code || rs.tracking_number || rs.barcode ||
    sh.code || sh.tracking_number || ''
  ).trim();
}

function applyTurboOrderResponse(r, resJson, meta) {
  meta = meta || {};
  let httpStatus = Number(meta.httpStatus) || 0;
  if (resJson && resJson.upstream_status) httpStatus = Number(resJson.upstream_status) || httpStatus;
  if (meta.attempts) r.apiAttempts = (r.apiAttempts || 0) + Number(meta.attempts);

  const ok = resJson && (resJson.success === 1 || resJson.success === true || (resJson.status === 200 && !resJson.error_msg && !resJson.errors));
  if (ok) {
    const codeVal = extractTurboCode(resJson);
    r.apiStatus = 'sent';
    r.apiCode = codeVal;
    r.apiMessage = codeVal ? ('(#' + codeVal + ')') : '';
    r.apiTransient = false;
    r.apiAmbiguous = false;
    r.apiRawError = '';
    r.sentAt = new Date().toISOString();
    registerSentOrder(r, codeVal, { deferDiskSave: !!meta.bulk, deferLocalStorage: !!meta.bulk });
    updateRowSendStatusDOM(r, !!meta.deferUiCounters);
    return { status: 'ok', httpStatus, transient: false };
  }

  let errMsg = (resJson && (resJson.error_msg || resJson.message || resJson.error)) || '';
  if (!errMsg && resJson && resJson.errors) errMsg = Object.values(resJson.errors).flat().join(' - ');
  if (!errMsg && meta.rawText && !resJson) errMsg = String(meta.rawText).replace(/<[^>]+>/g, ' ').replace(/\\s+/g, ' ').trim().slice(0, 140);
  const tr = translateTurboError(errMsg, httpStatus, {
    network: (resJson && resJson.network) || (!meta.clientTimedOut && meta.rawText === 'failed to fetch'),
    timeout: !!meta.clientTimedOut || !!(resJson && resJson.timeout)
  });

  r.apiStatus = 'error';
  r.apiMessage = tr.text;
  r.apiRawError = errMsg;
  r.apiTransient = !!tr.transient;
  r.apiAmbiguous = !!tr.ambiguous;
  updateRowSendStatusDOM(r, !!meta.deferUiCounters);
  return { status: tr.transient ? 'transient' : 'fail', httpStatus, transient: !!tr.transient };
}

// ---------- Send one order with automatic retry & instant row-only DOM update ----------
async function sendOneOrder(r, maxAttempts, opts) {
  maxAttempts = maxAttempts || 3;
  opts = opts || {};
  const payload = buildTurboPayload(r);
  const origStatus = r.apiStatus === 'sent' ? 'sent' : 'ready';
  const origMsg = origStatus === 'sent' ? (r.apiMessage || '') : '';
  r.apiAttempts = r.apiAttempts || 0;
  r.apiAmbiguous = false;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    if (sendAbortRequested) {
      if (r.apiStatus === 'sending') {
        r.apiStatus = attempt === 1 ? origStatus : 'ready';
        r.apiMessage = attempt === 1 ? origMsg : '';
        updateRowSendStatusDOM(r);
      }
      return 'aborted';
    }
    r.apiStatus = 'sending';
    r.apiAttempts++;
    r.apiMessage = attempt > 1 ? ('(محاولة ' + attempt + ' من ' + maxAttempts + ')') : '';
    updateRowSendStatusDOM(r);

    let httpStatus = 0, resJson = null, rawText = '', clientTimedOut = false;
    try {
      const resp = await fetchWithTimeout(API_BASE + '/api/add-order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      }, 20000);
      httpStatus = resp.status;
      rawText = await resp.text();
      try { resJson = JSON.parse(rawText); } catch (e) { resJson = null; }
    } catch (err) {
      if (err && err.name === 'AbortError') {
        clientTimedOut = true;
        rawText = 'request timed out';
      } else {
        rawText = 'failed to fetch';
      }
    }

    const outcome = applyTurboOrderResponse(r, resJson, { httpStatus, rawText, clientTimedOut, bulk: !!opts.bulk });
    if (outcome.status === 'ok') return 'ok';
    if ((outcome.httpStatus === 429 || outcome.httpStatus === 503) && typeof opts.onRateLimit === 'function') {
      opts.onRateLimit();
    }
    if (!outcome.transient || attempt === maxAttempts) return outcome.transient ? 'transient' : 'fail';

    const wait = 900 * Math.pow(2, attempt - 1);
    r.apiStatus = 'sending';
    r.apiMessage = '— ' + r.apiMessage + ' • إعادة تلقائية خلال ' + (wait / 1000).toFixed(1) + ' ث';
    updateRowSendStatusDOM(r);
    await sleepMs(wait);
  }
  return 'fail';
}

// ---------- Progress panel ----------
function showSendProgress(done, total, ok, fail, title, startedAtMs) {
  const p = document.getElementById('sendProgressPanel');
  if (!p) return;
  p.classList.remove('hidden');
  document.getElementById('spDone').textContent = done;
  document.getElementById('spTotal').textContent = total;
  document.getElementById('spOk').textContent = ok;
  document.getElementById('spFail').textContent = fail;
  if (title) document.getElementById('spTitle').textContent = title;
  document.getElementById('spFill').style.width = (total ? Math.round((done / total) * 100) : 0) + '%';

  const spEl = document.getElementById('spSpeed');
  if (spEl) {
    if (startedAtMs && done >= 1) {
      const elapsedSec = Math.max(0.05, (Date.now() - startedAtMs) / 1000);
      if (done >= 2 || elapsedSec >= 0.5 || done === total) {
        const rate = done / elapsedSec;
        const rem = Math.max(0, total - done);
        const etaSec = rem > 0 ? Math.max(1, Math.round(rem / rate)) : 0;
        spEl.textContent = '⚡ ' + rate.toFixed(1) + ' أوردر/ث' + (etaSec > 0 ? (' • المتبقي ~' + etaSec + ' ث') : '');
        spEl.classList.remove('hidden');
      } else {
        spEl.classList.add('hidden');
      }
    } else {
      spEl.classList.add('hidden');
    }
  }
}
function finishSendProgress(title) {
  document.getElementById('spTitle').textContent = title;
  document.getElementById('spStopBtn').classList.add('hidden');
  document.getElementById('spCloseBtn').classList.remove('hidden');
  const sentTotal = convertedRows.filter(r => r.apiStatus === 'sent').length;
  const copyBtn = document.getElementById('spCopyReportBtn');
  if (copyBtn) copyBtn.classList.toggle('hidden', sentTotal === 0);
}
function hideSendProgress() {
  document.getElementById('sendProgressPanel')?.classList.add('hidden');
}
function requestStopSending() {
  sendAbortRequested = true;
  const titleEl = document.getElementById('spTitle');
  if (titleEl) titleEl.textContent = '⏹ جاري إيقاف الباقي بعد الأوردرات الجارية حالياً...';
  if (activeBatchId) {
    try {
      fetch(API_BASE + '/api/abort-batch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ batchId: activeBatchId })
      }).catch(() => {});
    } catch (e) {}
  }
}

// ---------- Pre-Send Audit & Confirmation Modal ----------
function computePreSendFilteredRows(rows) {
  const skipPrev = !!document.getElementById('psSkipPrev')?.checked;
  const skipAmb = !!document.getElementById('psSkipAmb')?.checked;
  const skipDup = !!document.getElementById('psSkipDup')?.checked;
  const skipUncov = !!document.getElementById('psSkipUncov')?.checked;
  const skipBadPhone = !!document.getElementById('psSkipBadPhone')?.checked;

  return rows.filter(r => {
    if (r.apiStatus === 'sent' && !_preSendCheckedSentIdx.has(r.idx)) return false;
    if (skipPrev && r.prevSent) return false;
    if (skipAmb && r.apiAmbiguous) return false;
    if (skipDup && r.isDupPhone) return false;
    if (skipUncov && r.areaStatusCode === 0) return false;
    if (skipBadPhone && r.isBadPhone) return false;
    return true;
  });
}

function togglePreSendSentItem(idx, checked) {
  if (checked) _preSendCheckedSentIdx.add(idx);
  else _preSendCheckedSentIdx.delete(idx);
  updatePreSendPreview();
}

function toggleAllPreSendSent(checked) {
  if (!_preSendPendingRows) return;
  const sentRows = _preSendPendingRows.filter(r => r.apiStatus === 'sent');
  for (const r of sentRows) {
    if (checked) _preSendCheckedSentIdx.add(r.idx);
    else _preSendCheckedSentIdx.delete(r.idx);
  }
  if (typeof document.querySelectorAll === 'function') {
    const cbs = document.querySelectorAll('#psSentList .ps-sent-item-cb');
    for (let i = 0; i < cbs.length; i++) cbs[i].checked = !!checked;
  }
  updatePreSendPreview();
}

function updatePreSendPreview() {
  if (!_preSendPendingRows) return;
  const filtered = computePreSendFilteredRows(_preSendPendingRows);
  const totalCod = filtered.reduce((s, r) => s + (Number(r.cod) || 0), 0);
  const sentTotal = _preSendPendingRows.filter(r => r.apiStatus === 'sent').length;
  const sentPicked = _preSendPendingRows.filter(r => r.apiStatus === 'sent' && _preSendCheckedSentIdx.has(r.idx)).length;
  const pickedEl = document.getElementById('psSentPickedCount');
  if (pickedEl) pickedEl.textContent = sentPicked;
  const allCb = document.getElementById('psIncludeSentAll');
  if (allCb) allCb.checked = (sentTotal > 0 && sentPicked === sentTotal);

  const finalEl = document.getElementById('psReadyFinalCount');
  const codEl = document.getElementById('psTotalCod');
  const btn = document.getElementById('psConfirmBtn');
  if (finalEl) finalEl.textContent = filtered.length;
  if (codEl) codEl.textContent = totalCod.toLocaleString() + ' ج.م';
  if (btn) {
    btn.disabled = filtered.length === 0;
    btn.textContent = filtered.length ? ('🚀 ابدأ إرسال ' + filtered.length + ' أوردر الآن (Enter)') : 'لا توجد أوردرات متبقية للإرسال';
  }
}

function closePreSendModal(confirmed) {
  const modal = document.getElementById('preSendModal');
  if (modal) modal.classList.add('hidden');
  const resolver = _preSendResolve;
  const pending = _preSendPendingRows;
  const result = (confirmed && pending) ? computePreSendFilteredRows(pending) : null;
  _preSendResolve = null;
  _preSendPendingRows = null;
  _preSendCheckedSentIdx.clear();
  const sentListEl = document.getElementById('psSentList');
  if (sentListEl) sentListEl.innerHTML = '';
  if (resolver) {
    resolver(result);
  }
}

function confirmPreSendWorkflow(rows, mode, chosenConc) {
  const sentRows = rows.filter(r => r.apiStatus === 'sent');
  const sentCount = sentRows.length;
  const prevCount = rows.filter(r => r.prevSent).length;
  const ambCount = rows.filter(r => r.apiAmbiguous).length;
  const dupCount = rows.filter(r => r.isDupPhone).length;
  const uncovCount = rows.filter(r => r.areaStatusCode === 0).length;
  const badPhoneCount = rows.filter(r => r.isBadPhone).length;
  const modelWarnCount = rows.filter(r => !!r.modelPriceWarning).length;

  const modalEl = document.getElementById('preSendModal');
  const confirmBtn = document.getElementById('psConfirmBtn');
  const useInteractiveModal = !!(modalEl && confirmBtn && (typeof window.HTMLElement !== 'undefined' || modalEl.__isTestModal));

  if (!useInteractiveModal || mode !== 'send') {
    let filtered = rows.slice();
    if (mode !== 'auto') {
      if (mode === 'send' && sentCount && confirm('✅ ' + sentCount + ' أوردر حالته "تم الإرسال" بالفعل.\\n\\nموافق = تخطيهم (إرسال الجديد فقط)\\nإلغاء = إعادة إرسالهم أيضاً')) {
        filtered = filtered.filter(r => r.apiStatus !== 'sent');
      }
      if (prevCount && confirm('🛡️ حماية من التكرار:\\n' + prevCount + ' أوردر من المحدد تم إرسالهم من قبل لشركة الشحن (نفس رقم الهاتف والفاتورة).\\n\\nموافق = تخطيهم (موصى به)\\nإلغاء = إرسالهم مرة أخرى')) {
        filtered = filtered.filter(r => !r.prevSent);
      }
      if (ambCount && !confirm('⚠️ ' + ambCount + ' أوردر انتهت مهلتهم سابقاً وقد يكونوا وصلوا لشركة الشحن بالفعل.\\nراجع حسابك على Turbo أولاً.\\n\\nموافق = إعادة إرسالهم أيضاً\\nإلغاء = تخطيهم الآن')) {
        filtered = filtered.filter(r => !r.apiAmbiguous);
      }
      if (!filtered.length) return Promise.resolve([]);
    }
    if (mode === 'send' && !confirm('هل تريد إرسال ' + filtered.length + ' أوردر مباشرة إلى حسابك في شركة الشحن (Turbo API)؟')) {
      return Promise.resolve(null);
    }
    return Promise.resolve(filtered);
  }

  _preSendPendingRows = rows.slice();
  _preSendCheckedSentIdx = new Set();
  const setTxt = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v; };
  const toggleRow = (wrapId, count, checkId, defaultChecked) => {
    const w = document.getElementById(wrapId);
    if (w) w.classList.toggle('hidden', count === 0);
    if (checkId) {
      const ck = document.getElementById(checkId);
      if (ck) ck.checked = !!defaultChecked;
    }
  };

  setTxt('psSelectedCount', rows.length);
  setTxt('psSpeedText', chosenConc + ' معاً ⚡');
  setTxt('psSentCount', sentCount);
  setTxt('psPrevCount', prevCount);
  setTxt('psAmbCount', ambCount);
  setTxt('psDupCount', dupCount);
  setTxt('psUncovCount', uncovCount);
  setTxt('psBadPhoneCount', badPhoneCount);
  setTxt('psModelWarnCount', modelWarnCount);

  toggleRow('psSentWrap', sentCount, 'psIncludeSentAll', false);
  const sentListEl = document.getElementById('psSentList');
  if (sentListEl) {
    sentListEl.innerHTML = sentRows.map(r =>
      '<label class="presend-sent-item">' +
        '<span style="display:flex;align-items:center;gap:8px;min-width:0;flex:1;">' +
          '<input type="checkbox" class="ps-sent-item-cb" data-idx="' + r.idx + '" onchange="togglePreSendSentItem(' + r.idx + ', this.checked)" />' +
          '<span class="presend-sent-meta">' +
            '<strong>#' + r.idx + '</strong>' +
            '<span>' + escHtmlSafe(r.name || 'بدون اسم') + '</span>' +
            (r.inv ? ('<span class="mini-badge badge-info" style="margin-top:0;">فاتورة ' + escHtmlSafe(r.inv) + '</span>') : '') +
            (r.apiCode ? ('<span dir="ltr" class="mini-badge badge-ok" style="margin-top:0;font-family:monospace;">#' + escHtmlSafe(r.apiCode) + '</span>') : '') +
          '</span>' +
        '</span>' +
        '<span class="presend-sent-cod">' + (Number(r.cod) || 0).toLocaleString() + ' ج</span>' +
      '</label>'
    ).join('');
  }

  toggleRow('psPrevWrap', prevCount, 'psSkipPrev', true);
  toggleRow('psAmbWrap', ambCount, 'psSkipAmb', true);
  toggleRow('psDupWrap', dupCount, 'psSkipDup', false);
  toggleRow('psUncovWrap', uncovCount, 'psSkipUncov', true);
  toggleRow('psBadPhoneWrap', badPhoneCount, 'psSkipBadPhone', false);
  toggleRow('psModelWarnWrap', modelWarnCount, null, false);

  const anyIssue = sentCount + prevCount + ambCount + dupCount + uncovCount + badPhoneCount + modelWarnCount;
  const cleanNote = document.getElementById('psCleanOkNote');
  if (cleanNote) cleanNote.classList.toggle('hidden', anyIssue > 0);

  updatePreSendPreview();
  modalEl.classList.remove('hidden');
  warmTurboPool(true, chosenConc);

  return new Promise(resolve => {
    _preSendResolve = resolve;
  });
}

// ---------- Fallback browser-side worker pool (only if backend lacks /api/add-orders-stream) ----------
async function runFallbackBulkPool(rows, concurrency, startedAtMs, onProgress) {
  const workerCount = Math.min(Math.min(concurrency, 6), rows.length);
  let nextIdx = 0, done = 0, ok = 0, fail = 0, consecutiveTransient = 0, stoppedByBreaker = false, rateLimitUntil = 0;
  const workers = Array.from({ length: workerCount }, async () => {
    while (!sendAbortRequested && !stoppedByBreaker && nextIdx < rows.length) {
      const curIdx = nextIdx++;
      if (curIdx >= rows.length) break;
      const waitCool = rateLimitUntil - Date.now();
      if (waitCool > 0) await sleepMs(waitCool);
      if (sendAbortRequested || stoppedByBreaker) break;

      const res = await sendOneOrder(rows[curIdx], 3, {
        bulk: true,
        onRateLimit: () => { rateLimitUntil = Math.max(rateLimitUntil, Date.now() + 2200); }
      });
      if (res === 'aborted') break;

      done++;
      if (res === 'ok') { ok++; consecutiveTransient = 0; }
      else {
        fail++;
        consecutiveTransient = (res === 'transient') ? (consecutiveTransient + 1) : 0;
      }
      onProgress(done, ok, fail);

      if (consecutiveTransient >= Math.max(3, workerCount) && nextIdx < rows.length) {
        stoppedByBreaker = true;
        break;
      }
    }
  });
  await Promise.all(workers);
  return { done, ok, fail, stoppedByBreaker };
}

// ---------- Fast Parallel Streaming Bulk Runner (C# Multi-Socket Engine up to 16x) ----------
async function runBulkSend(rows, mode, opts) {
  opts = opts || {};
  if (isBulkSending) { showToast('⏳ يوجد إرسال جارٍ بالفعل، انتظر حتى ينتهي', '#d97706'); return; }
  if (!rows.length) {
    if (mode !== 'auto') showToast(mode === 'retry' ? '✔ لا توجد أوردرات فاشلة لإعادة إرسالها' : '⚠️ اختر أوردرات للإرسال أولاً', '#d97706');
    return;
  }
  if (!APP_CONFIG.apiKey) {
    showToast('❌ الرجاء إدخال مفتاح الـ API في الإعدادات أولاً', '#dc2626');
    openSettingsModal();
    return;
  }

  const serverOk = await ensureDesktopBackendAlive();
  if (!serverOk) {
    updateNetStatusUI();
    try { saveSessionNow(false); } catch (e) {}
    if (mode !== 'auto') {
      showToast('⚠️ السيرفر المحلي للبرنامج كان متوقفاً — افتح Smart_Shipping_Desktop.exe ثم أعد الإرسال (كل تعديلاتك محفوظة!)', '#dc2626');
    }
    return;
  }

  const chosenConc = getConfiguredConcurrency();

  if (!opts.skipConfirm) {
    rows = await confirmPreSendWorkflow(rows, mode, chosenConc);
    if (rows === null) return;
    if (!rows.length) { renderTable(); showToast('ℹ️ تم استبعاد كل الأوردرات بناءً على اختيارات المراجعة', '#475569'); return; }
  }

  if (!isOnlineNow) {
    for (const r of rows) {
      offlineQueue.push(buildTurboPayload(r));
      r.apiStatus = 'queued';
      r.apiMessage = 'محفوظ في طابور الأوفلاين';
    }
    saveOfflineQueue();
    renderTable();
    showToast('⏳ لا يوجد إنترنت حالياً — تم حفظ ' + rows.length + ' أوردر في طابور المزامنة وسيتم إرسالها تلقائياً فور عودة الإنترنت', '#d97706');
    return;
  }

  isBulkSending = true;
  sendAbortRequested = false;
  const workerCount = Math.min(chosenConc, rows.length);
  const batchId = 'b_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7);
  activeBatchId = batchId;

  const btn = document.getElementById('btnSendAllApi');
  if (btn) btn.disabled = true;
  document.getElementById('spStopBtn').classList.remove('hidden');
  document.getElementById('spCloseBtn').classList.add('hidden');
  document.getElementById('spCopyReportBtn')?.classList.add('hidden');

  const parallelHint = workerCount > 1 ? (' ⚡ (' + workerCount + ' معاً)') : '';
  const titles = {
    send: '🚀 جاري الإرسال التيربو السريع لشركة الشحن...' + parallelHint,
    retry: '🔁 جاري إعادة إرسال الأوردرات الفاشلة...' + parallelHint,
    auto: '🌐 عاد الاتصال — إعادة إرسال الأوردرات المتعثرة تلقائياً...' + parallelHint
  };

  let done = 0, ok = 0, fail = 0, stoppedByBreaker = false;
  const startedAtMs = Date.now();
  showSendProgress(0, rows.length, 0, 0, titles[mode] || titles.send, startedAtMs);

  let usedStreaming = false;
  let streamFallbackNeeded = false;
  const processedKeys = new Set();
  const prevSnap = new Map();

  try {
    if (typeof rebuildWalletLookupIndexes === 'function') rebuildWalletLookupIndexes();
    warmTurboPool(false, workerCount);
    for (const r of rows) {
      prevSnap.set(r, { apiStatus: r.apiStatus, apiMessage: r.apiMessage });
      r.apiAmbiguous = false;
      r.apiStatus = 'sending';
      r.apiMessage = '⏳ جاري الإرسال...';
      updateRowSendStatusDOM(r, true);
    }

    const headerCtrl = new AbortController();
    const headerTimer = setTimeout(() => headerCtrl.abort(), 25000);
    let resp = null;
    try {
      resp = await fetch(API_BASE + '/api/add-orders-stream', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: headerCtrl.signal,
        body: JSON.stringify({
          batchId: batchId,
          concurrency: workerCount,
          maxAttempts: 3,
          orders: rows.map(r => ({
            rowKey: r.idx,
            payloadJson: JSON.stringify(buildTurboPayload(r))
          }))
        })
      });
    } finally {
      clearTimeout(headerTimer);
    }

    if (resp && resp.ok && resp.body && typeof resp.body.getReader === 'function') {
      usedStreaming = true;
      const rowByKey = new Map(rows.map(r => [String(r.idx), r]));
      const reader = resp.body.getReader();
      const decoder = new TextDecoder('utf-8');
      let buf = '';
      let progRaf = null;
      const scheduleProgressPaint = () => {
        if (progRaf !== null) return;
        const paint = () => {
          progRaf = null;
          showSendProgress(done, rows.length, ok, fail, null, startedAtMs);
        };
        if (typeof requestAnimationFrame === 'function') progRaf = requestAnimationFrame(paint);
        else progRaf = setTimeout(paint, 35);
      };

      const handleEventLine = (lineStr) => {
        if (!lineStr) return;
        let ev = null;
        try { ev = JSON.parse(lineStr); } catch (e) { return; }
        if (ev.type === 'item') {
          const k = String(ev.rowKey);
          processedKeys.add(k);
          const r = rowByKey.get(k);
          if (!r) return;
          const outcome = applyTurboOrderResponse(r, ev.res || {}, {
            httpStatus: ev.httpStatus,
            bulk: true,
            deferUiCounters: true,
            attempts: Number(ev.attempts) || 1
          });
          done++;
          if (outcome.status === 'ok') ok++; else fail++;
          scheduleProgressPaint();
        } else if (ev.type === 'summary') {
          if (ev.breakerTripped) stoppedByBreaker = true;
        }
      };

      while (true) {
        const chunk = await reader.read();
        if (chunk.done) break;
        buf += decoder.decode(chunk.value, { stream: true });
        let nlIdx;
        while ((nlIdx = buf.indexOf('\\n')) >= 0) {
          const line = buf.slice(0, nlIdx).trim();
          buf = buf.slice(nlIdx + 1);
          handleEventLine(line);
        }
      }
      if (buf.trim()) handleEventLine(buf.trim());
      showSendProgress(done, rows.length, ok, fail, null, startedAtMs);
    } else if (resp && (resp.status === 404 || resp.status === 405 || resp.status === 501 || !resp.body || typeof resp.body.getReader !== 'function')) {
      streamFallbackNeeded = true;
    } else {
      streamFallbackNeeded = true;
    }
  } catch (err) {
    if (!usedStreaming) {
      streamFallbackNeeded = true;
    }
  }

  if (usedStreaming) {
    // Reset any queued orders that never started (e.g., user pressed Stop mid-batch)
    for (const r of rows) {
      if (!processedKeys.has(String(r.idx)) && r.apiStatus === 'sending') {
        const snap = prevSnap.get(r);
        r.apiStatus = (snap && snap.apiStatus === 'sent') ? 'sent' : 'ready';
        r.apiMessage = (snap && snap.apiStatus === 'sent') ? (snap.apiMessage || '') : '';
        updateRowSendStatusDOM(r);
      }
    }
  }

  if (streamFallbackNeeded) {
    for (const r of rows) {
      if (r.apiStatus === 'sending') {
        const snap = prevSnap.get(r);
        r.apiStatus = (snap && snap.apiStatus === 'sent') ? 'sent' : 'ready';
        r.apiMessage = (snap && snap.apiStatus === 'sent') ? (snap.apiMessage || '') : '';
        updateRowSendStatusDOM(r);
      }
    }
    warmTurboPool(false);
    const fb = await runFallbackBulkPool(rows, chosenConc, startedAtMs, (d, o, f) => {
      done = d; ok = o; fail = f;
      showSendProgress(done, rows.length, ok, fail, null, startedAtMs);
    });
    done = fb.done; ok = fb.ok; fail = fb.fail; stoppedByBreaker = fb.stoppedByBreaker;
  }

  isBulkSending = false;
  activeBatchId = null;
  if (btn) btn.disabled = false;
  saveSentRegistry(loadSentRegistry(), true, false);
  await saveSessionNow(true);
  renderTable();

  const elapsedNum = Math.max(0.05, (Date.now() - startedAtMs) / 1000);
  const elapsedSec = elapsedNum.toFixed(1);
  const avgSpeed = done > 0 ? (' (' + (done / elapsedNum).toFixed(1) + ' أوردر/ث)') : '';
  if (stoppedByBreaker) {
    finishSendProgress('⏸ تم الإيقاف مؤقتاً: سيرفر شركة الشحن لا يستجيب حالياً');
    showToast('⏸ سيرفر شركة الشحن لا يستجيب — تم إيقاف الإرسال لحماية الأوردرات. اضغط "إعادة إرسال الفاشل" بعد قليل.', '#d97706');
  } else if (sendAbortRequested) {
    finishSendProgress('⏹ تم إيقاف الإرسال يدوياً — نجح ' + ok + ' / فشل ' + fail);
    showToast('⏹ تم إيقاف الإرسال. الأوردرات المتبقية لم تُرسل بعد.', '#475569');
  } else if (fail === 0) {
    finishSendProgress('🎉 تم إرسال ' + ok + ' أوردر بنجاح في ' + elapsedSec + ' ثانية' + avgSpeed + ' ⚡');
    showToast('🎉 تم إرسال ' + ok + ' أوردر بنجاح في ' + elapsedSec + ' ثانية!', '#059669');
    setTimeout(() => { if (!isBulkSending) hideSendProgress(); }, 6500);
  } else {
    finishSendProgress('انتهى الإرسال (' + elapsedSec + ' ث): ✅ ' + ok + ' نجح • ❌ ' + fail + ' فشل');
    showToast('⚠️ نجح ' + ok + ' وفشل ' + fail + ' — استخدم زر "🔁 إعادة المحاولة" بجوار كل أوردر أو "إعادة إرسال الفاشل"', '#d97706');
  }
}

async function sendAllToTurboApi() {
  if (_preSendResolve) return;
  const rows = convertedRows.filter(r => r.selected && r.apiStatus !== 'sending');
  return runBulkSend(rows, 'send');
}

async function retryAllFailed() {
  const rows = convertedRows.filter(r => r.apiStatus === 'error');
  return runBulkSend(rows, 'retry');
}

async function resendSentOrder(idx) {
  const r = convertedRows[idx - 1];
  if (!r) return;
  if (isBulkSending) { showToast('⏳ انتظر حتى ينتهي الإرسال الجماعي الحالي', '#d97706'); return; }
  const codeHint = r.apiCode ? (' (كود حالي: #' + r.apiCode + ')') : '';
  if (!confirm('🔁 هذا الأوردر تم إرساله من قبل لشركة الشحن' + codeHint + '.\\nهل تريد إرساله مرة أخرى الآن؟')) return;
  return retrySingleOrder(idx, { skipSentConfirm: true });
}

async function retrySingleOrder(idx, opts) {
  opts = opts || {};
  const r = convertedRows[idx - 1];
  if (!r) return;
  if (isBulkSending) { showToast('⏳ انتظر حتى ينتهي الإرسال الجماعي الحالي', '#d97706'); return; }
  const serverOk = await ensureDesktopBackendAlive();
  if (!serverOk) {
    updateNetStatusUI();
    showToast('⚠️ السيرفر المحلي للبرنامج متوقف — افتح Smart_Shipping_Desktop.exe ثم أعد المحاولة', '#dc2626');
    return;
  }
  if (!opts.skipSentConfirm && r.apiStatus === 'sent' && !confirm('🔁 هذا الأوردر حالته "تم الإرسال" بالفعل' + (r.apiCode ? (' (كود #' + r.apiCode + ')') : '') + '.\\nهل تريد إعادة إرساله مرة أخرى؟')) return;
  if (r.apiAmbiguous && !confirm('⚠️ هذا الأوردر انتهت مهلته سابقاً وقد يكون وصل لشركة الشحن بالفعل.\\nهل راجعت حسابك وتريد إعادة إرساله؟')) return;
  if (r.prevSent && !confirm('🛡️ هذا الأوردر تم إرساله من قبل (نفس الهاتف والفاتورة). هل تريد إرساله مرة أخرى؟')) return;
  if (!isOnlineNow) {
    offlineQueue.push(buildTurboPayload(r));
    r.apiStatus = 'queued';
    r.apiMessage = 'محفوظ في طابور الأوفلاين';
    saveOfflineQueue();
    renderTable();
    showToast('⏳ لا يوجد إنترنت — تم حفظ الأوردر في الطابور وسيُرسل تلقائياً', '#d97706');
    return;
  }
  isBulkSending = true;
  sendAbortRequested = false;
  const res = await sendOneOrder(r, 3);
  isBulkSending = false;
  await saveSessionNow(true);
  renderTable();
  if (res === 'ok') showToast('✅ تم إرسال أوردر #' + r.idx + ' بنجاح ' + (r.apiMessage || ''), '#059669');
  else showToast('❌ فشل إرسال أوردر #' + r.idx + ': ' + r.apiMessage, '#dc2626');
}

// When internet comes back, silently retry orders that failed for temporary reasons only
function autoRetryTransientFailures() {
  const rows = convertedRows.filter(r => r.apiStatus === 'error' && r.apiTransient && !r.apiAmbiguous);
  if (rows.length && !isBulkSending) runBulkSend(rows, 'auto');
}

// ---------- Counters / buttons ----------
function updateSendCounters() {
  const failed = convertedRows.filter(r => r.apiStatus === 'error').length;
  const sent = convertedRows.filter(r => r.apiStatus === 'sent').length;
  const ready = convertedRows.filter(r => r.apiStatus === 'ready').length;
  const prev = convertedRows.filter(r => r.prevSent && r.apiStatus !== 'sent').length;
  const set = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v; };
  set('stApiSent', sent); set('cFailed', failed); set('cSent', sent); set('cReady', ready); set('cPrev', prev);
  set('copySentCount', sent);
  const copySentBtn = document.getElementById('btnCopySentReport');
  if (copySentBtn) copySentBtn.classList.toggle('hidden', sent === 0);
  const prevPill = document.getElementById('fPrev');
  if (prevPill) prevPill.classList.toggle('hidden', prev === 0);
  const rb = document.getElementById('btnRetryFailed');
  if (rb) {
    rb.classList.toggle('hidden', failed === 0);
    rb.disabled = isBulkSending;
    rb.innerHTML = '🔁 إعادة إرسال الفاشل (' + failed + ')';
  }
}

// ---------- Session autosave / restore (never lose your work) ----------
function scheduleSessionSave() {
  if (convertedRows.length) document.getElementById('sessionRestoreBanner')?.classList.add('hidden');
  clearTimeout(_sessionSaveTimer);
  _sessionSaveTimer = setTimeout(() => saveSessionNow(false), 650);
}
function saveSessionNow(immediateDisk) {
  if (!convertedRows.length) return;
  const savedAt = new Date().toISOString();
  SERVER_DB.lastSession = { savedAt, rows: convertedRows };
  try {
    const slim = convertedRows.map(r => (r.depositReceiptImg && r.depositReceiptImg.startsWith('data:'))
      ? Object.assign({}, r, { depositReceiptImg: '' })
      : r
    );
    localStorage.setItem(SESSION_KEY, JSON.stringify({ savedAt, rows: slim }));
  } catch (e) {}
  saveDatabaseToDisk(!!immediateDisk);
}
function checkSavedSession() {
  try {
    let data = SERVER_DB.lastSession;
    if (!data || !Array.isArray(data.rows) || !data.rows.length) {
      data = JSON.parse(localStorage.getItem(SESSION_KEY) || 'null');
    }
    if (!data || !Array.isArray(data.rows) || !data.rows.length) return;
    const total = data.rows.length;
    const sent = data.rows.filter(r => r.apiStatus === 'sent').length;
    const failed = data.rows.filter(r => r.apiStatus === 'error' || r.apiStatus === 'sending').length;
    const when = data.savedAt ? new Date(data.savedAt).toLocaleString('ar-EG') : '';
    document.getElementById('sessionRestoreInfo').textContent = ' — ' + total + ' أوردر • ✅ ' + sent + ' مرسل • ❌ ' + failed + ' فاشل' + (when ? ' • آخر حفظ: ' + when : '');
    document.getElementById('sessionRestoreBanner').classList.remove('hidden');
  } catch (e) {}
}
function restoreSession() {
  try {
    let data = SERVER_DB.lastSession;
    if (!data || !Array.isArray(data.rows) || !data.rows.length) {
      data = JSON.parse(localStorage.getItem(SESSION_KEY) || 'null');
    }
    if (!data || !data.rows) return;
    convertedRows = data.rows.map(r => {
      if (r.apiStatus === 'sending') {
        r.apiStatus = 'error';
        r.apiMessage = 'انقطع الإرسال قبل اكتماله — راجع حسابك ثم أعد المحاولة';
        r.apiAmbiguous = true;
        r.apiTransient = false;
      }
      if (!r.orderKey) r.orderKey = buildOrderLedgerKey(r);
      const sig = extractProductSignature(r.content);
      const offerInfo = detectOfferBundleInfo(r.content, r.note, sig);
      r.modelKey = sig.modelKey;
      r.modelFamily = sig.modelFamily;
      r.modelLabel = sig.modelLabel;
      r.bundleType = sig.bundleType;
      r.bundleLabel = sig.bundleLabel;
      r.modelTone = sig.badgeTone;
      r.isOffer = offerInfo.isOffer;
      r.offerCount = offerInfo.offerCount;
      r.modelPriceWarning = detectModelPriceWarning(sig, r.cod, r.baseCost, extractNotePriceModifier(r.note, r.rawAddr), r);
      return r;
    });
    markRowsPreviouslySent();
    analyzeSheetQuality();
    warmTurboPool(false);
    document.getElementById('sessionRestoreBanner').classList.add('hidden');
    document.getElementById('uploadDropzone').classList.add('hidden');
    document.getElementById('statsGrid').classList.remove('hidden');
    document.getElementById('toolbarCard').classList.remove('hidden');
    document.getElementById('tableWrap').classList.remove('hidden');
    renderTable();
    showToast('↩️ تم استكمال آخر شيت (' + convertedRows.length + ' أوردر) بنجاح', '#4f46e5');
  } catch (e) {
    showToast('تعذر استرجاع الجلسة السابقة', '#dc2626');
  }
}
function dismissSessionBanner() {
  document.getElementById('sessionRestoreBanner')?.classList.add('hidden');
}

// ---------- Keyboard shortcuts ----------
window.addEventListener('keydown', function (e) {
  if ((typeof _authVault !== 'undefined' && !_authVault.unlocked) || (typeof document !== 'undefined' && document.body && document.body.classList.contains('auth-locked'))) {
    return;
  }
  const isVisible = id => { const el = document.getElementById(id); return el && !el.classList.contains('hidden'); };
  if (e.ctrlKey && (e.key === 'k' || e.key === 'K')) {
    e.preventDefault();
    if (isVisible('commandPaletteModal') && typeof closeCommandPalette === 'function') closeCommandPalette();
    else if (typeof openCommandPalette === 'function') openCommandPalette();
    return;
  }
  if (e.key === 'Escape') {
    if (isVisible('userProfileModal') && typeof closeUserProfileModal === 'function') return closeUserProfileModal();
    if (isVisible('commandPaletteModal') && typeof closeCommandPalette === 'function') return closeCommandPalette();
    if (isVisible('liquidGlassModal') && typeof closeLiquidGlassModal === 'function') return closeLiquidGlassModal();
    if (isVisible('addCourierRowModal') && typeof closeAddCourierRowModal === 'function') return closeAddCourierRowModal();
    if (isVisible('preSendModal') && typeof closePreSendModal === 'function') return closePreSendModal(false);
    if (isVisible('receiptLightboxModal') && typeof closeReceiptLightbox === 'function') return closeReceiptLightbox();
    if (isVisible('courierPasteModal') && typeof closeCourierPasteModal === 'function') return closeCourierPasteModal();
    if (isVisible('settlementPasteModal') && typeof closeSettlementPasteModal === 'function') return closeSettlementPasteModal();
    if (isVisible('depositModal') && typeof closeDepositModal === 'function') return closeDepositModal();
    if (isVisible('manualWalletModal') && typeof closeManualWalletModal === 'function') return closeManualWalletModal();
    if (isVisible('settingsModal') && typeof closeSettingsModal === 'function') return closeSettingsModal();
    if (isVisible('placesBrainModal') && typeof closePlacesBrainModal === 'function') return closePlacesBrainModal();
    if (isVisible('insightsModal') && typeof closeInsightsModal === 'function') return closeInsightsModal();
    if (isVisible('customerHistoryModal') && typeof closeCustomerHistoryModal === 'function') return closeCustomerHistoryModal();
    if (isVisible('turboMissionDetailModal') && typeof closeTurboMissionDetailModal === 'function') return closeTurboMissionDetailModal();
    return;
  }
  if (e.key === 'Enter' && !e.ctrlKey && !e.shiftKey && !e.altKey && isVisible('preSendModal')) {
    e.preventDefault();
    closePreSendModal(true);
    return;
  }
  const inWallet = isVisible('walletView');
  const inCouriers = isVisible('couriersView');
  const inSettlements = isVisible('settlementsView');
  const inTurboLive = isVisible('turboLiveView');
  const inTurboCompare = isVisible('turboCompareView');
  const inTurboReturns = isVisible('turboReturnsView');
  const inMainOrders = !inWallet && !inCouriers && !inSettlements && !inTurboLive && !inTurboCompare && !inTurboReturns;
  if (e.ctrlKey && (e.key === 'f' || e.key === 'F')) {
    const searchId = inWallet ? 'wSearchInput'
      : (inCouriers ? 'cSearchInput'
      : (inSettlements ? 'sSearchInput'
      : (inTurboLive ? 'tmSearchInput'
      : (inTurboCompare ? 'tcSearchInput'
      : (inTurboReturns ? 'trSearchInput' : 'globalSearchInput')))));
    const el = document.getElementById(searchId);
    if (el && el.offsetParent !== null) { e.preventDefault(); el.focus(); el.select(); }
  } else if (e.ctrlKey && e.key === 'Enter' && inMainOrders && convertedRows.length && !isVisible('preSendModal')) {
    e.preventDefault(); sendAllToTurboApi();
  } else if (e.ctrlKey && (e.key === 'e' || e.key === 'E')) {
    e.preventDefault();
    if (inWallet) exportWalletExcel();
    else if (inCouriers) exportCourierSheetExcel();
    else if (inSettlements) exportSettlementSheetExcel();
    else if (inTurboCompare) exportTurboCompareExcel();
    else if (inTurboReturns) exportTurboReturnsExcel();
    else if (convertedRows.length) exportSmartShippingExcel();
  } else if (e.key === 'F8' && inMainOrders) {
    e.preventDefault(); retryAllFailed();
  }
});

// ================= EXCEL (.XLSX) EXPORT =================
function exportSmartShippingExcel() {
  const rowsToExport = convertedRows.filter(r => r.selected);
  if (!rowsToExport.length) {
    showToast("⚠️ لا توجد أوردرات محددة للتصدير!", "#dc2626");
    return;
  }

  const subSender = document.getElementById("subSender").value.trim() || null;
  const followPhone = document.getElementById("followPhone").value.trim() || null;
  const shipType = Number(document.getElementById("shipmentType").value);
  const openPkg = Number(document.getElementById("openPkg").value);

  const headers = [
    'الراسل الفرعي', 'رقم الشخص المتابع', 'نوع الشحنة', 'اسم المستلم*', 'رقم المستلم*',
    'رقم آخر للمستلم', 'العنوان*', 'رقم المبنى', 'الشقة', 'الدور', 'علامة مميزة',
    'الموقع', 'محتويات الشحنة*', 'عدد محتويات الشحنة', 'الدولة*', 'المحافظة*',
    'المدينة*', 'المبلغ المطلوب تحصيله*', 'المبلغ المطلوب تحصيله في حالة الارتجاع*',
    'تسليم مكتب', 'مسموح فتح الشحنة', 'ملاحظات', 'رقم الفاتورة'
  ];

  const aoa = [headers];
  for (const r of rowsToExport) {
    aoa.push([
      subSender,
      followPhone,
      shipType,
      r.name,
      r.phone1,
      r.phone2 || null,
      r.addr,
      null, null, null, null, null,
      r.content,
      Number(r.qty) || 1,
      'مصر',
      r.gov,
      r.city,
      Number(r.cod) || 0,
      0,
      0,
      openPkg,
      r.note || null,
      r.inv ? (isNaN(Number(r.inv)) ? r.inv : Number(r.inv)) : null
    ]);
  }

  const wb = XLSX.utils.book_new();
  wb.Workbook = { Views: [{ RTL: true }] };

  const wsOrders = XLSX.utils.aoa_to_sheet(aoa);
  wsOrders['!views'] = [{ rightToLeft: true }];
  wsOrders['!cols'] = [
    {wch:16}, {wch:16}, {wch:12}, {wch:22}, {wch:16},
    {wch:15}, {wch:42}, {wch:10}, {wch:10}, {wch:10}, {wch:14},
    {wch:12}, {wch:34}, {wch:14}, {wch:10}, {wch:22},
    {wch:26}, {wch:18}, {wch:18}, {wch:12}, {wch:14}, {wch:32}, {wch:14}
  ];
  XLSX.utils.book_append_sheet(wb, wsOrders, 'إضافة شحنات');

  const guideAoa = [
    ['', '', '', ''],
    ['', 'البيان', '', 'التوضيح'],
    ['', 'اسم المستلم', '', 'اكتب الاسم الكامل للمستلم'],
    ['', 'رقم هاتف المستلم', '', 'يجب أن يبدأ رقم الهاتف بـ 0 لتسهيل التواصل عبر التطبيق'],
    ['', 'الدولة', '', 'اختر الدولة من القائمة (مصر مسجلة مسبقًا)'],
    ['', 'المحافظة', '', 'اختر المحافظة من القائمة'],
    ['', 'المنطقة', '', 'اختر المنطقة من القائمة وتأكد من تبعيتها للمحافظة من خلال شيت المناطق'],
    ['', 'العنوان', '', 'اكتب العنوان كاملًا'],
    ['', 'المبلغ المطلوب تحصيله عند التسليم', '', 'المبلغ المطلوب تحصيله من المستلم شامل الشحن']
  ];
  const wsGuide = XLSX.utils.aoa_to_sheet(guideAoa);
  wsGuide['!views'] = [{ rightToLeft: true }];
  XLSX.utils.book_append_sheet(wb, wsGuide, 'دليل المستخدم');

  const regAoa = [['State/Province*', 'City*']];
  Object.keys(TURBO_DB).forEach(g => {
    TURBO_DB[g].areas.forEach(a => regAoa.push([g, a[0]]));
  });
  const wsRegions = XLSX.utils.aoa_to_sheet(regAoa);
  XLSX.utils.book_append_sheet(wb, wsRegions, 'المناطق');

  const now = new Date();
  const stamp = \`\${now.getFullYear()}-\${String(now.getMonth()+1).padStart(2,'0')}-\${String(now.getDate()).padStart(2,'0')}_\${String(now.getHours()).padStart(2,'0')}-\${String(now.getMinutes()).padStart(2,'0')}\`;
  const fileName = \`Smart_Shipping_Ready_\${stamp}.xlsx\`;
  XLSX.writeFile(wb, fileName);
  showToast(\`📥 تم تصدير \${rowsToExport.length} أوردر في الملف: \${fileName}\`, '#059669');
}


// ================= VODAFONE CASH DEPOSIT & FAKE DETECTOR ENGINE =================
let activeDepositOrderIdx = null;
let currentDepositImageBase64 = "";
let currentDepositImageDimensions = { width: 0, height: 0 };
let currentOcrText = "";
let isOcrRunning = false;

function renderDepositBadge(r) {
  if (r.depositStatus === 'verified') {
    const thumb = r.depositReceiptImg ? \`<img src="\${r.depositReceiptImg}" class="receipt-thumb" />\` : '✔';
    return \`
      <button type="button" class="deposit-btn verified" title="تم تأكيد العربون (\${r.depositAmount} ج)" onclick="openDepositModal(\${r.idx})">
        \${thumb}
        <span>مدفوع \${r.depositAmount} ج</span>
      </button>
    \`;
  }
  if (r.depositStatus === 'suspect') {
    return \`
      <button type="button" class="deposit-btn suspect" title="إيصال مشبوه يحتاج مراجعة" onclick="openDepositModal(\${r.idx})">
        ⚠️ <span>مشبوه (\${r.depositAmount} ج)</span>
      </button>
    \`;
  }
  return \`
    <button type="button" class="deposit-btn" title="تسجيل إثبات تحويل فودافون كاش (اختياري)" onclick="openDepositModal(\${r.idx})">
      💳 <span>إثبات عربون</span>
    </button>
  \`;
}

function openDepositModal(idx) {
  activeDepositOrderIdx = idx;
  const r = convertedRows[idx - 1];
  if (!r) return;

  const setTxt = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v; };
  setTxt('depModalTitle', '💳 إثبات وتأكيد عربون فودافون كاش — أوردر #' + r.idx + ' (' + (r.name || 'بدون اسم') + ')');
  setTxt('depCustomerName', r.name || 'عميل');
  setTxt('depCustomerPhone', r.phone1 || '-');
  setTxt('depOrderCost', (Number(r.cod) || 0).toLocaleString());

  document.getElementById('depAmountInput').value = r.depositAmount || r.paidVal || 200;
  document.getElementById('depSenderPhoneInput').value = r.depositSenderPhone || '';
  document.getElementById('depTrxCodeInput').value = r.depositTrxId || '';
  document.getElementById('depTextInput').value = r.depositText || '';
  document.getElementById('depDeductCodCheck').checked = !!r.depositDeducted || (r.depositStatus !== 'verified' && !(Number(r.paidVal) > 0) && !!APP_CONFIG.deductPaid);

  currentDepositImageBase64 = r.depositReceiptImg || '';
  currentDepositImageDimensions = { width: 0, height: 0 };
  currentOcrText = '';

  if (currentDepositImageBase64) {
    const tempImg = new Image();
    tempImg.onload = () => {
      currentDepositImageDimensions = { width: tempImg.naturalWidth, height: tempImg.naturalHeight };
      updateDepositAnalysisLive();
    };
    tempImg.src = currentDepositImageBase64;
  }

  updateDepositImagePreview();
  updateDepositAnalysisLive();

  document.getElementById('depositModal').classList.remove('hidden');
}

function closeDepositModal() {
  document.getElementById('depositModal').classList.add('hidden');
  activeDepositOrderIdx = null;
  currentDepositImageBase64 = '';
  currentDepositImageDimensions = { width: 0, height: 0 };
  currentOcrText = '';
}

function setDepositImage(dataUrl) {
  currentDepositImageBase64 = dataUrl;
  currentOcrText = '';
  
  const img = new Image();
  img.onload = () => {
    currentDepositImageDimensions = { width: img.naturalWidth, height: img.naturalHeight };
    updateDepositImagePreview();
    updateDepositAnalysisLive();
    triggerReceiptOcr(dataUrl);
  };
  img.src = dataUrl;
}

function clearDepositImage() {
  currentDepositImageBase64 = '';
  currentDepositImageDimensions = { width: 0, height: 0 };
  currentOcrText = '';
  document.getElementById('depFileInput').value = '';
  updateDepositImagePreview();
  updateDepositAnalysisLive();
}

async function triggerReceiptOcr(dataUrl) {
  if (!dataUrl) return;
  isOcrRunning = true;
  updateDepositAnalysisLive();
  
  try {
    const resp = await fetch(API_BASE + '/api/ocr-receipt', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ imageBase64: dataUrl })
    });
    if (resp.ok) {
      const data = await resp.json();
      if (data && data.success && data.text) {
        currentOcrText = data.text;
        
        // Auto-extract amount if found
        const amtMatch = currentOcrText.match(/(\\d{2,5})\\s*(?:ج|جنيه|جم|EGP|LE)/i) || currentOcrText.match(/(?:مبلغ|قيمة|بمبلغ)\\s*[:：]?\\s*(\\d{2,5})/i);
        if (amtMatch) {
          const val = Number(amtMatch[1]);
          if (val > 0) {
            document.getElementById('depAmountInput').value = val;
          }
        }

        // Auto-extract phone
        const phoneMatch = currentOcrText.match(/(?:من|إلى|رقم)?\\s*(01[0125]\\d{8})/);
        if (phoneMatch && !document.getElementById('depSenderPhoneInput').value) {
          document.getElementById('depSenderPhoneInput').value = phoneMatch[1];
        }

        // Auto-extract transaction code
        const trxMatch = currentOcrText.match(/(?:عملية|عمليه|مرجعي|كود|trx|id|ref|معاملة)\\s*[:：#]?\\s*(\\d{6,16})/i) || currentOcrText.match(/\\b(\\d{8,14})\\b/);
        if (trxMatch && !document.getElementById('depTrxCodeInput').value) {
          document.getElementById('depTrxCodeInput').value = trxMatch[1];
        }
      }
    }
  } catch (e) {
    console.warn('OCR request error:', e);
  } finally {
    isOcrRunning = false;
    updateDepositAnalysisLive();
  }
}

function updateDepositImagePreview() {
  const prompt = document.getElementById('depDropPrompt');
  const wrap = document.getElementById('depImgPreviewWrap');
  const img = document.getElementById('depImgPreview');

  if (currentDepositImageBase64) {
    prompt.classList.add('hidden');
    wrap.classList.remove('hidden');
    img.src = currentDepositImageBase64;
  } else {
    prompt.classList.remove('hidden');
    wrap.classList.add('hidden');
    img.src = '';
  }
}

function handleDepositImageFile(e) {
  const file = e.target.files && e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = (evt) => {
    setDepositImage(evt.target.result);
  };
  reader.readAsDataURL(file);
}

function handleDepositImageDrop(e) {
  const file = e.dataTransfer.files && e.dataTransfer.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = (evt) => {
    setDepositImage(evt.target.result);
  };
  reader.readAsDataURL(file);
}

async function compressAndPersistReceipt(dataUrl, idHint) {
  if (!dataUrl) return '';
  if (!dataUrl.startsWith('data:')) return dataUrl;

  let compressed = dataUrl;
  try {
    compressed = await new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        const maxDim = 1200;
        let w = img.naturalWidth || img.width;
        let h = img.naturalHeight || img.height;
        if (w > maxDim || h > maxDim) {
          if (w > h) { h = Math.round((h * maxDim) / w); w = maxDim; }
          else { w = Math.round((w * maxDim) / h); h = maxDim; }
        }
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/jpeg', 0.85));
      };
      img.onerror = () => resolve(dataUrl);
      img.src = dataUrl;
    });
  } catch (e) {}

  try {
    const resp = await fetch(API_BASE + '/api/save-receipt', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: idHint || ('rcpt_' + Date.now()), imageBase64: compressed })
    });
    if (resp.ok) {
      const d = await resp.json();
      if (d && d.success && d.url) {
        return d.url;
      }
    }
  } catch (e) {}

  return compressed;
}

// Global Ctrl+V clipboard paste support for WhatsApp screenshots
window.addEventListener('paste', function(e) {
  const items = (e.clipboardData || e.originalEvent?.clipboardData)?.items;
  if (!items) return;
  for (const item of items) {
    if (item.type.indexOf('image') !== -1) {
      const file = item.getAsFile();
      const reader = new FileReader();
      reader.onload = function(evt) {
        const dataUrl = evt.target.result;
        const manModal = document.getElementById('manualWalletModal');
        if (manModal && !manModal.classList.contains('hidden')) {
          setManReceiptData(dataUrl);
          showToast('📋 تم لصق صورة الإيصال داخل نافذة السجل!', '#059669');
          return;
        }
        if (document.getElementById('depositModal').classList.contains('hidden')) {
          const targetIdx = convertedRows.findIndex(r => r.selected) + 1 || 1;
          if (convertedRows.length > 0) openDepositModal(targetIdx);
          else {
            openManualWalletModal();
            setManReceiptData(dataUrl);
            showToast('📋 تم لصق صورة الإيصال في السجل الدائم!', '#059669');
            return;
          }
        }
        setDepositImage(dataUrl);
        showToast('📋 تم لصق سكرين التحويل بنجاح!', '#059669');
      };
      reader.readAsDataURL(file);
      break;
    }
  }
});

function parsePastedDepositText(txt) {
  if (!txt) return;
  const n = normAr(txt);

  const amtMatch = n.match(/مبلغ\\s*([\\d,.]+)\\s*(ج|جنيه)?/) || n.match(/(\\d+)\\s*(ج|جنيه)/);
  if (amtMatch) {
    const val = parseFloat(amtMatch[1].replace(/,/g, ''));
    if (!isNaN(val) && val > 0) {
      document.getElementById('depAmountInput').value = val;
    }
  }

  const phoneMatch = n.match(/من\\s*(رقم)?\\s*(01\\d{9})/) || n.match(/(01\\d{9})/);
  if (phoneMatch) {
    document.getElementById('depSenderPhoneInput').value = phoneMatch[phoneMatch.length - 1];
  }

  const trxMatch = n.match(/(عمليه|عملية|المرجعي|مرجعي|كود|trx|id)\\s*[:：#]?\\s*(\\d{6,15})/i) || n.match(/\\b(\\d{8,14})\\b/);
  if (trxMatch) {
    document.getElementById('depTrxCodeInput').value = trxMatch[trxMatch.length - 1];
  }

  updateDepositAnalysisLive();
}

async function updateDepositAnalysisLive() {
  const card = document.getElementById('depAnalysisCard');
  if (!activeDepositOrderIdx) {
    card.classList.add('hidden');
    return;
  }

  const r = convertedRows[activeDepositOrderIdx - 1];
  const amt = Number(document.getElementById('depAmountInput').value) || 0;
  const phone = document.getElementById('depSenderPhoneInput').value.trim();
  const trx = document.getElementById('depTrxCodeInput').value.trim();
  const pastedText = document.getElementById('depTextInput').value.trim();

  if (!currentDepositImageBase64 && !trx && !phone && !pastedText) {
    card.classList.add('hidden');
    return;
  }

  card.classList.remove('hidden');

  let score = 0;
  let isSuspect = false;
  const reasons = [];

  const combinedText = ((currentOcrText || '') + ' ' + pastedText).toLowerCase();

  // 1. Non-receipt / ID card / Driver license detector
  const idKeywords = [
    'identification', 'license', 'driver', 'nebraska', 'dob', 'exp', 'sample', 'card', 'sex', 'eyes', 'hair',
    'بطاقة', 'الرقم القومي', 'جمهورية مصر', 'وزارة الداخلية', 'قطاع الأحوال', 'رخصة قيادة', 'رخصة تسيير', 'وحدة مرور', 'مرور'
  ];
  const foundIdTerms = idKeywords.filter(k => combinedText.includes(k));

  // 2. Mobile wallet signature keywords
  const vfTerms = ['فودافون كاش', 'فودافون', 'vodafone', 'vf-cash', 'كاش', 'cash'];
  const instapayTerms = ['انستاباي', 'انستا باي', 'instapay', 'ipn'];
  const otherWalletTerms = ['اورنج كاش', 'اتصالات كاش', 'وي باي', 'smart wallet', 'محفظة'];
  const transferSuccessTerms = ['تم تحويل', 'تحويل مبلغ', 'تم التحويل بنجاح', 'تمت العملية بنجاح', 'عملية ناجحة', 'تم بنجاح', 'transfer successful', 'successful', 'تم استلام', 'تم إرسال'];
  const currencyTerms = ['جنيه', 'ج.م', 'جم', 'egp', 'le'];
  const trxTerms = ['رقم العملية', 'كود العملية', 'الرقم المرجعي', 'مرجعي', 'transaction', 'trx', 'ref', 'رقم المعاملة'];

  const hasVf = vfTerms.some(k => combinedText.includes(k));
  const hasInstapay = instapayTerms.some(k => combinedText.includes(k));
  const hasOtherWallet = otherWalletTerms.some(k => combinedText.includes(k));
  const hasSuccess = transferSuccessTerms.some(k => combinedText.includes(k));
  const hasCurrency = currencyTerms.some(k => combinedText.includes(k));
  const hasTrxTerm = trxTerms.some(k => combinedText.includes(k));

  const hasWalletIdentity = hasVf || hasInstapay || hasOtherWallet;

  // 3. Aspect Ratio Check (Mobile screenshot vs Landscape document/ID)
  let isLandscape = false;
  let isPortrait = false;
  const w = currentDepositImageDimensions?.width || 0;
  const h = currentDepositImageDimensions?.height || 0;
  if (w > 0 && h > 0) {
    const ratio = h / w;
    if (ratio < 1.15) {
      isLandscape = true;
    } else if (ratio >= 1.35) {
      isPortrait = true;
    }
  }

  // --- EVALUATION ---
  if (foundIdTerms.length > 0 && !hasWalletIdentity) {
    // Definite Fake / ID / Driver License
    isSuspect = true;
    score = 5;
    reasons.push(\`🚨 تنبيه احتيال/خطأ: الصورة المرفقة تمثل مستند أو بطاقة هوية/رخصة قيادة (\${foundIdTerms.slice(0, 3).join(', ')}) وليست إيصال تحويل إلكتروني نهائياً!\`);
  } else if (isLandscape && !hasWalletIdentity) {
    isSuspect = true;
    score = 10;
    reasons.push('🚨 أبعاد الصورة أفقية (أبعاد بطاقة/مستند أو صورة كاميرا عادية) — سكرين شوت المحافظ تكون دائماً عمودية (Portrait) لشاشة الموبايل.');
    reasons.push('❌ لم يتم رصد أي كلمات أو بيانات تدل على عملية دفع بفودافون كاش أو إنستاباي.');
  } else {
    // Normal wallet evaluation
    if (isPortrait) {
      score += 15;
      reasons.push('✔ أبعاد الصورة رأسية مطابقة تماماً للقطات شاشة الهواتف المحمولة (Portrait).');
    } else if (isLandscape) {
      score -= 20;
      reasons.push('⚠️ أبعاد الصورة أفقية (ليست لقطة شاشة عمودية كاملة لموبايل).');
    }

    if (hasVf) {
      score += 35;
      reasons.push('✔ تم التعرف على هوية وبصمة محفظة فودافون كاش الرسمية.');
    } else if (hasInstapay) {
      score += 35;
      reasons.push('✔ تم التعرف على بصمة إيصال شبكة إنستاباي (InstaPay).');
    } else if (hasOtherWallet) {
      score += 30;
      reasons.push('✔ تم التعرف على إيصال محفظة إلكترونية معتمدة.');
    }

    if (hasSuccess) {
      score += 25;
      reasons.push('✔ تم رصد عبارات إتمام وتأكيد التحويل بنجاح.');
    }

    if (hasCurrency) {
      score += 10;
      reasons.push('✔ تم رصد العملة والمبلغ المالي بالجنيه المصري.');
    }

    if (hasTrxTerm || trx) {
      score += 15;
      reasons.push('✔ تم رصد وتسجيل كود العملية / الرقم المرجعي للتحويل.');
    }

    if (!hasWalletIdentity && !hasSuccess && currentDepositImageBase64) {
      score = Math.min(score, 20);
      isSuspect = true;
      reasons.push('⚠️ الصورة المرفقة لا تحتوي على مصطلحات الدفع المعتمدة (فودافون كاش / إنستاباي / تم التحويل).');
    }
  }

  // 4. Duplicate transaction check
  if (trx) {
    const dup = convertedRows.find(o => o.idx !== activeDepositOrderIdx && o.depositTrxId && o.depositTrxId === trx);
    if (dup) {
      isSuspect = true;
      score = Math.min(score, 15);
      reasons.unshift(\`🚨 احتيال محتمل مؤكد: كود العملية (\${trx}) مكرر ومستخدم بالفعل في أوردر #\${dup.idx} باسم (\${dup.name || 'عميل آخر'})!\`);
    } else {
      reasons.push(\`✔ كود العملية (\${trx}) فريد ولم يسبق استخدامه في أي أوردر سابق.\`);
    }
  }

  // 5. Sender phone match
  if (phone) {
    const cleanP = phone.replace(/\\D/g, '');
    const cleanCust = (r.phone1 || '').replace(/\\D/g, '');
    if (cleanP.length >= 10 && cleanCust.endsWith(cleanP.slice(-10))) {
      score += 10;
      reasons.push('✔ رقم المحفظة المحول منها مطابق تماماً لرقم هاتف المستلم بالأوردر.');
    } else if (cleanP.length >= 10) {
      reasons.push('ℹ️ رقم المحفظة مختلف عن رقم المستلم (مقبول — تحويل من سنترال أو شخص آخر).');
    }
  }

  // If OCR is still in progress, show badge info
  if (isOcrRunning) {
    reasons.push('⏳ جاري فحص ومطابقة نصوص الإيصال بدقة (OCR)...');
  }

  score = Math.max(5, Math.min(100, score));

  const titleEl = document.getElementById('depAnalysisTitle');
  const badgeEl = document.getElementById('depConfidenceBadge');
  const reasonsEl = document.getElementById('depAnalysisReasons');

  badgeEl.textContent = \`\${score}%\`;
  if (isSuspect || score < 50) {
    card.className = 'fake-check-card alert';
    titleEl.textContent = isSuspect ? '🚨 تنبيه: الصورة غير مطابقة أو كود مكرر!' : '🚨 نسبة مطابقة ضعيفة جداً!';
  } else if (score < 80) {
    card.className = 'fake-check-card warn';
    titleEl.textContent = '⚠️ يحتاج تدقيق بسيط قبل التأكيد';
  } else {
    card.className = 'fake-check-card pass';
    titleEl.textContent = '✔ إيصال مطابق وموثوق';
  }

  reasonsEl.innerHTML = reasons.map(rs => \`<div>\${rs}</div>\`).join('');
}

async function saveAndConfirmDeposit() {
  if (!activeDepositOrderIdx) return;
  const r = convertedRows[activeDepositOrderIdx - 1];
  if (!r) return;
  const amt = Number(document.getElementById('depAmountInput').value) || 200;
  const phone = document.getElementById('depSenderPhoneInput').value.trim();
  const trx = document.getElementById('depTrxCodeInput').value.trim();
  const txt = document.getElementById('depTextInput').value.trim();
  const deduct = document.getElementById('depDeductCodCheck').checked;

  let persistedReceipt = r.depositReceiptImg || '';
  if (currentDepositImageBase64) {
    persistedReceipt = await compressAndPersistReceipt(currentDepositImageBase64, 'ord_' + (r.inv || r.idx) + '_' + Date.now());
  }

  r.depositStatus = 'verified';
  r.depositAmount = amt;
  r.paidVal = amt;
  r.depositSenderPhone = phone;
  r.depositTrxId = trx;
  r.depositText = txt;
  r.depositReceiptImg = persistedReceipt;

  if (deduct && !r.depositDeducted) {
    r.cod = Math.max(0, (Number(r.cod) || Number(r.baseCost) || 0) - amt);
    r.depositDeducted = true;
    r.priceNote = (r.priceNote ? r.priceNote + ' + ' : '') + 'خصم عربون (' + amt + ' ج)';
  } else if (!deduct && r.depositDeducted) {
    r.cod = (Number(r.cod) || 0) + amt;
    r.depositDeducted = false;
  }

  syncOrderToLedger(r, true);
  closeDepositModal();
  renderTable();
  await saveSessionNow(true);
  showToast('✅ تم تأكيد وحفظ عربون (' + amt + ' ج) لأوردر #' + r.idx + ' في السجل الدائم!', '#059669');
}

async function bypassAndConfirmDeposit() {
  if (!activeDepositOrderIdx) return;
  const r = convertedRows[activeDepositOrderIdx - 1];
  if (!r) return;
  const amt = Number(document.getElementById('depAmountInput').value) || 200;
  const deduct = document.getElementById('depDeductCodCheck').checked;

  let persistedReceipt = r.depositReceiptImg || '';
  if (currentDepositImageBase64) {
    persistedReceipt = await compressAndPersistReceipt(currentDepositImageBase64, 'ord_' + (r.inv || r.idx) + '_' + Date.now());
  }

  r.depositStatus = 'verified';
  r.depositAmount = amt;
  r.paidVal = amt;
  r.depositSenderPhone = document.getElementById('depSenderPhoneInput').value.trim();
  r.depositTrxId = document.getElementById('depTrxCodeInput').value.trim();
  r.depositText = document.getElementById('depTextInput').value.trim() || 'تم الاعتماد اليدوي';
  r.depositReceiptImg = persistedReceipt;

  if (deduct && !r.depositDeducted) {
    r.cod = Math.max(0, (Number(r.cod) || Number(r.baseCost) || 0) - amt);
    r.depositDeducted = true;
  } else if (!deduct && r.depositDeducted) {
    r.cod = (Number(r.cod) || 0) + amt;
    r.depositDeducted = false;
  }

  syncOrderToLedger(r, true);
  closeDepositModal();
  renderTable();
  await saveSessionNow(true);
  showToast('✔ تم اعتماد وحفظ الأوردر #' + r.idx + ' في السجل الدائم بنجاح', '#4f46e5');
}

async function removeDepositProof() {
  if (!activeDepositOrderIdx) return;
  const r = convertedRows[activeDepositOrderIdx - 1];
  if (!r) return;

  if (r.depositDeducted) {
    r.cod = (Number(r.cod) || 0) + (Number(r.depositAmount) || 0);
    r.depositDeducted = false;
  }

  r.depositStatus = 'none';
  r.depositAmount = 0;
  r.paidVal = 0;
  r.depositSenderPhone = '';
  r.depositTrxId = '';
  r.depositText = '';
  r.depositReceiptImg = '';
  r.depositAnalysis = null;

  syncOrderToLedger(r, true);
  closeDepositModal();
  renderTable();
  await saveSessionNow(true);
  showToast('تم إلغاء إثبات العربون وتحديث السجل الدائم لأوردر #' + r.idx, '#475569');
}

window.addEventListener('DOMContentLoaded', initApp);

// ================= PERMANENT DISK WALLET & ORDERS LEDGER SYSTEM =================
let walletTransactions = [];
let activeWalletPreset = 'all';
let activeWalletTypeFilter = 'all';
let editingWalletId = null;
let currentManReceiptData = '';

function sortWalletTransactions() {
  walletTransactions.sort((a, b) => {
    const da = String(a.dateStr || '');
    const db = String(b.dateStr || '');
    if (da !== db) return db.localeCompare(da);
    const ia = Number(a.inv) || 0;
    const ib = Number(b.inv) || 0;
    if (ia !== ib) return ib - ia;
    return String(b.date || '').localeCompare(String(a.date || ''));
  });
}

function loadWalletData() {
  if (_dbLoaded && Array.isArray(SERVER_DB.walletTransactions)) {
    walletTransactions = SERVER_DB.walletTransactions;
  }
}

function saveWalletData(immediate) {
  SERVER_DB.walletTransactions = walletTransactions;
  updateWalletBadgeCount();
  saveDatabaseToDisk(immediate !== false);
}

function updateWalletBadgeCount() {
  const el = document.getElementById('walletTotalCountBadge');
  if (el) {
    el.textContent = walletTransactions.length;
  }
}

function switchMainView(view) {
  try { localStorage.setItem('smart_shipping_active_view', view); } catch (e) {}
  const ordersView = document.getElementById('ordersView');
  const walletView = document.getElementById('walletView');
  const couriersView = document.getElementById('couriersView');
  const settlementsView = document.getElementById('settlementsView');
  const turboLiveView = document.getElementById('turboLiveView');
  const turboCompareView = document.getElementById('turboCompareView');
  const turboReturnsView = document.getElementById('turboReturnsView');
  const btnOrders = document.getElementById('navBtnOrders');
  const btnWallet = document.getElementById('navBtnWallet');
  const btnCouriers = document.getElementById('navBtnCouriers');
  const btnSettlements = document.getElementById('navBtnSettlements');
  const btnTurboLive = document.getElementById('navBtnTurboLive');
  const btnTurboCompare = document.getElementById('navBtnTurboCompare');
  const btnTurboReturns = document.getElementById('navBtnTurboReturns');

  ordersView?.classList.toggle('hidden', view !== 'orders');
  walletView?.classList.toggle('hidden', view !== 'wallet');
  couriersView?.classList.toggle('hidden', view !== 'couriers');
  settlementsView?.classList.toggle('hidden', view !== 'settlements');
  turboLiveView?.classList.toggle('hidden', view !== 'turbo_live');
  turboCompareView?.classList.toggle('hidden', view !== 'turbo_compare');
  turboReturnsView?.classList.toggle('hidden', view !== 'turbo_returns');

  btnOrders?.classList.toggle('active', view === 'orders');
  btnWallet?.classList.toggle('active', view === 'wallet');
  btnCouriers?.classList.toggle('active', view === 'couriers');
  btnSettlements?.classList.toggle('active', view === 'settlements');
  btnTurboLive?.classList.toggle('active', view === 'turbo_live');
  btnTurboCompare?.classList.toggle('active', view === 'turbo_compare');
  btnTurboReturns?.classList.toggle('active', view === 'turbo_returns');

  if (view === 'wallet') {
    renderWalletTable();
  } else if (view === 'couriers') {
    renderCourierTable();
  } else if (view === 'settlements') {
    renderSettlementTable();
  } else if (view === 'turbo_live') {
    initTurboLiveViewOnOpen();
  } else if (view === 'turbo_compare') {
    if (typeof initTurboCompareViewOnOpen === 'function') initTurboCompareViewOnOpen();
  } else if (view === 'turbo_returns') {
    if (typeof initTurboReturnsViewOnOpen === 'function') initTurboReturnsViewOnOpen();
  }
}

let _walletByOrderKey = new Map();
let _walletByInvPhone = new Map();

function rebuildWalletLookupIndexes() {
  _walletByOrderKey = new Map();
  _walletByInvPhone = new Map();
  for (const t of (Array.isArray(walletTransactions) ? walletTransactions : [])) {
    if (!t) continue;
    if (t.orderKey && !_walletByOrderKey.has(t.orderKey)) _walletByOrderKey.set(t.orderKey, t);
    if (t.inv) {
      const k2 = String(t.inv) + '|' + formatPhone(t.customerPhone);
      if (!_walletByInvPhone.has(k2)) _walletByInvPhone.set(k2, t);
    }
  }
}

// Automatically syncs any order row (from Excel sheet, manual edit, deposit confirm, or API send) into the permanent ledger
function syncOrderToLedger(r, skipSave) {
  if (!r) return;
  if (!r.orderKey) r.orderKey = buildOrderLedgerKey(r);
  const key = r.orderKey;

  const isDepVerified = r.depositStatus === 'verified' || Number(r.paidVal) > 0;
  const depPaid = isDepVerified ? (Number(r.depositAmount) || Number(r.paidVal) || 0) : 0;
  const remCod = Number(r.cod) || 0;
  const ordTotal = remCod + depPaid;

  const now = new Date();
  const dateStr = r.orderDateStr || getLocalDateStr(now);
  const timeStr = r.orderTimeStr || now.toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' });
  const isoDate = r.orderDateIso || now.toISOString();

  if (_walletByOrderKey.size === 0 && walletTransactions.length > 0) {
    rebuildWalletLookupIndexes();
  }
  const invPhoneKey = r.inv ? (String(r.inv) + '|' + formatPhone(r.phone1)) : '';
  let existing = (key && _walletByOrderKey.get(key)) || (invPhoneKey && _walletByInvPhone.get(invPhoneKey)) || null;
  if (!existing && walletTransactions.length > 0 && key) {
    existing = walletTransactions.find(t => (key && t.orderKey === key) || (r.inv && String(t.inv || '') === String(r.inv) && formatPhone(t.customerPhone) === formatPhone(r.phone1))) || null;
  }

  if (existing) {
    existing.orderKey = key;
    existing.sheetOrderIdx = r.idx || existing.sheetOrderIdx;
    existing.customerName = r.name || existing.customerName;
    existing.customerPhone = r.phone1 || existing.customerPhone;
    existing.phone2 = r.phone2 || existing.phone2 || '';
    existing.gov = r.gov || existing.gov;
    existing.area = r.city || existing.area;
    existing.address = r.addr || existing.address;
    existing.rawAddr = r.rawAddr || existing.rawAddr || '';
    existing.content = r.content || existing.content;
    existing.qty = Number(r.qty) || existing.qty || 1;
    existing.inv = r.inv || existing.inv || '';
    existing.remainingCod = remCod;
    existing.depositPaid = depPaid;
    existing.orderTotal = ordTotal;
    if (r.depositSenderPhone !== undefined && r.depositSenderPhone !== '') existing.senderWalletPhone = r.depositSenderPhone;
    else if (!existing.senderWalletPhone && depPaid > 0) existing.senderWalletPhone = r.phone1 || '';
    if (r.depositTrxId !== undefined && r.depositTrxId !== '') existing.trxId = r.depositTrxId;
    if (r.depositReceiptImg !== undefined && r.depositReceiptImg !== '') existing.receiptImg = r.depositReceiptImg;
    if (r.depositText !== undefined && r.depositText !== '') existing.depositText = r.depositText;
    if (r.depositStatus === 'none') {
      existing.depositPaid = 0;
      existing.orderTotal = remCod;
      existing.trxId = '';
      existing.receiptImg = '';
      existing.depositText = '';
    }
    if (r.note) existing.notes = r.note;
    if (r.apiStatus === 'sent') {
      existing.sentStatus = 'sent';
      existing.apiCode = r.apiCode || existing.apiCode || '';
      existing.sentAt = r.sentAt || existing.sentAt || now.toISOString();
    }
    if (r.captainName) existing.captainName = r.captainName;
    if (r.captainPhone) existing.captainPhone = r.captainPhone;
    if (r.shipmentState) existing.shipmentState = r.shipmentState;
    if (r.sales) existing.sales = r.sales;
    if (r.orderDateStr) existing.dateStr = r.orderDateStr;
  } else {
    const newTx = {
      id: 'w_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7),
      orderKey: key,
      sheetOrderIdx: r.idx || null,
      inv: r.inv || '',
      date: isoDate,
      dateStr: dateStr,
      timeStr: timeStr,
      customerName: r.name || 'عميل',
      customerPhone: r.phone1 || '',
      phone2: r.phone2 || '',
      senderWalletPhone: r.depositSenderPhone || (depPaid > 0 ? (r.phone1 || '') : ''),
      gov: r.gov || '',
      area: r.city || '',
      address: r.addr || '',
      rawAddr: r.rawAddr || '',
      orderTotal: ordTotal,
      depositPaid: depPaid,
      remainingCod: remCod,
      trxId: r.depositTrxId || '',
      content: r.content || 'طرد',
      qty: Number(r.qty) || 1,
      receiptImg: r.depositReceiptImg || '',
      depositText: r.depositText || '',
      notes: r.note || '',
      sales: r.sales || '',
      sentStatus: r.apiStatus === 'sent' ? 'sent' : 'ready',
      apiCode: r.apiCode || '',
      sentAt: r.sentAt || '',
      captainName: r.captainName || '',
      captainPhone: r.captainPhone || '',
      shipmentState: r.shipmentState || ''
    };
    walletTransactions.unshift(newTx);
    if (key) _walletByOrderKey.set(key, newTx);
    if (invPhoneKey) _walletByInvPhone.set(invPhoneKey, newTx);
  }

  updateWalletBadgeCount();
  if (!skipSave) {
    saveWalletData(false);
  }
}

function syncAllCurrentOrdersToLedger() {
  for (const r of convertedRows) {
    syncOrderToLedger(r, true);
  }
  sortWalletTransactions();
  updateWalletBadgeCount();
}

function addOrUpdateWalletTransaction(r, amt, phone, trx, txt, receiptImg) {
  if (!r) return;
  r.depositStatus = Number(amt) > 0 ? 'verified' : 'none';
  r.depositAmount = Number(amt) || 0;
  r.depositSenderPhone = phone || '';
  r.depositTrxId = trx || '';
  r.depositText = txt || '';
  r.depositReceiptImg = receiptImg || '';
  syncOrderToLedger(r, false);
}

function deleteWalletTransaction(id) {
  if (!confirm('هل تريد حذف هذا الأوردر من السجل الدائم نهائياً؟')) return;
  walletTransactions = walletTransactions.filter(t => t.id !== id);
  SERVER_DB.walletTransactions = walletTransactions;
  saveWalletData(true);
  renderWalletTable();
  showToast('🗑 تم حذف السجل وحفظ التحديث على الجهاز', '#475569');
}

function setWalletTypeFilter(type) {
  activeWalletTypeFilter = type || 'all';
  const map = {
    all: 'wtAll',
    deposit: 'wtDeposit',
    no_deposit: 'wtNoDeposit',
    sent: 'wtSent',
    unsent: 'wtUnsent',
    offers: 'wtOffers'
  };
  Object.entries(map).forEach(([k, elId]) => {
    document.getElementById(elId)?.classList.toggle('active', k === activeWalletTypeFilter);
  });
  renderWalletTable();
}

function setWalletDatePreset(preset) {
  activeWalletPreset = preset;
  const fromEl = document.getElementById('wDateFrom');
  const toEl = document.getElementById('wDateTo');
  const today = getLocalDateStr(new Date());

  const btns = ['wpToday', 'wpYesterday', 'wpLast7', 'wpThisMonth', 'wpAll'];
  btns.forEach(b => document.getElementById(b)?.classList.remove('active'));

  if (preset === 'today') {
    fromEl.value = today;
    toEl.value = today;
    document.getElementById('wpToday')?.classList.add('active');
  } else if (preset === 'yesterday') {
    const d = new Date();
    d.setDate(d.getDate() - 1);
    const yStr = getLocalDateStr(d);
    fromEl.value = yStr;
    toEl.value = yStr;
    document.getElementById('wpYesterday')?.classList.add('active');
  } else if (preset === 'last7') {
    const d = new Date();
    d.setDate(d.getDate() - 7);
    fromEl.value = getLocalDateStr(d);
    toEl.value = today;
    document.getElementById('wpLast7')?.classList.add('active');
  } else if (preset === 'thisMonth') {
    const d = new Date();
    const firstDay = getLocalDateStr(new Date(d.getFullYear(), d.getMonth(), 1));
    fromEl.value = firstDay;
    toEl.value = today;
    document.getElementById('wpThisMonth')?.classList.add('active');
  } else {
    fromEl.value = '';
    toEl.value = '';
    document.getElementById('wpAll')?.classList.add('active');
  }

  renderWalletTable();
}

function onWalletFilterChange() {
  const btns = ['wpToday', 'wpYesterday', 'wpLast7', 'wpThisMonth', 'wpAll'];
  btns.forEach(b => document.getElementById(b)?.classList.remove('active'));
  renderWalletTable();
}

function getDateAndSearchFilteredWallet() {
  loadWalletData();
  const from = document.getElementById('wDateFrom')?.value || '';
  const to = document.getElementById('wDateTo')?.value || '';
  const salesFilter = document.getElementById('wSalesFilterSelect')?.value || '';
  const search = normAr(document.getElementById('wSearchInput')?.value || '');

  let base = [...walletTransactions];
  if (from) base = base.filter(t => String(t.dateStr || '').slice(0, 10) >= from);
  if (to) base = base.filter(t => String(t.dateStr || '').slice(0, 10) <= to);
  if (salesFilter === '__UNASSIGNED__') base = base.filter(t => !t.sales);
  else if (salesFilter) base = base.filter(t => normAr(t.sales || '') === normAr(salesFilter));
  if (search) {
    base = base.filter(t => {
      const hay = normAr(
        (t.customerName || '') + ' ' +
        (t.customerPhone || '') + ' ' +
        (t.senderWalletPhone || '') + ' ' +
        (t.inv || '') + ' ' +
        (t.apiCode || '') + ' ' +
        (t.trxId || '') + ' ' +
        (t.gov || '') + ' ' +
        (t.area || '') + ' ' +
        (t.address || '') + ' ' +
        (t.content || '') + ' ' +
        (t.captainName || '') + ' ' +
        (t.sales || '') + ' ' +
        (t.notes || '')
      );
      return hay.includes(search);
    });
  }
  return base;
}

function applyWalletTypeFilter(list) {
  if (activeWalletTypeFilter === 'deposit') return list.filter(t => (Number(t.depositPaid) || 0) > 0);
  if (activeWalletTypeFilter === 'no_deposit') return list.filter(t => (Number(t.depositPaid) || 0) <= 0);
  if (activeWalletTypeFilter === 'sent') return list.filter(t => t.sentStatus === 'sent' || !!t.apiCode);
  if (activeWalletTypeFilter === 'unsent') return list.filter(t => !(t.sentStatus === 'sent' || !!t.apiCode));
  if (activeWalletTypeFilter === 'offers') return list.filter(t => detectOfferBundleInfo(t.content, t.notes).isOffer);
  return list;
}

function renderWalletTable() {
  const baseList = getDateAndSearchFilteredWallet();

  // Update type pill counters for current date/search scope
  const setCnt = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v; };
  const depItems = baseList.filter(t => (Number(t.depositPaid) || 0) > 0);
  const noDepItems = baseList.filter(t => (Number(t.depositPaid) || 0) <= 0);
  const sentItems = baseList.filter(t => t.sentStatus === 'sent' || !!t.apiCode);
  const unsentItems = baseList.filter(t => !(t.sentStatus === 'sent' || !!t.apiCode));
  const offerItems = baseList.filter(t => detectOfferBundleInfo(t.content, t.notes).isOffer);

  setCnt('wcAll', baseList.length);
  setCnt('wcDeposit', depItems.length);
  setCnt('wcNoDeposit', noDepItems.length);
  setCnt('wcSent', sentItems.length);
  setCnt('wcUnsent', unsentItems.length);
  setCnt('wcOffers', offerItems.reduce((s, t) => s + detectOfferBundleInfo(t.content, t.notes).offerCount, 0));
  updateWalletBadgeCount();

  const filtered = applyWalletTypeFilter(baseList);

  // Calculate KPIs
  const totalDeposits = filtered.reduce((s, x) => s + (Number(x.depositPaid) || 0), 0);
  const totalOrders = filtered.reduce((s, x) => s + (Number(x.orderTotal) || 0), 0);
  const remainingCod = filtered.reduce((s, x) => s + (Number(x.remainingCod) || 0), 0);
  const count = filtered.length;
  const filteredDepCount = filtered.filter(x => (Number(x.depositPaid) || 0) > 0).length;
  const filteredOfferCount = filtered.reduce((s, x) => s + detectOfferBundleInfo(x.content, x.notes).offerCount, 0);
  const avg = filteredDepCount > 0 ? Math.round(totalDeposits / filteredDepCount) : 0;

  document.getElementById('wKpiDeposits').textContent = totalDeposits.toLocaleString() + ' ج.م';
  if (document.getElementById('wKpiDepCountSub')) {
    document.getElementById('wKpiDepCountSub').textContent = 'بعربون مؤكد: ' + filteredDepCount + ' أوردر • مشحون: ' + filtered.filter(x => x.sentStatus === 'sent' || !!x.apiCode).length;
  }
  document.getElementById('wKpiOrdersTotal').textContent = totalOrders.toLocaleString() + ' ج.م';
  document.getElementById('wKpiRemainingCod').textContent = remainingCod.toLocaleString() + ' ج.م';
  document.getElementById('wKpiCount').textContent = count;
  document.getElementById('wKpiAvgSub').textContent = '🎁 العروض: ' + filteredOfferCount + ' • متوسط العربون: ' + avg.toLocaleString() + ' ج';

  const tbody = document.getElementById('walletTableBody');
  tbody.innerHTML = '';

  if (filtered.length === 0) {
    tbody.innerHTML =
      '<tr>' +
        '<td colspan="13" style="text-align:center;padding:36px;color:var(--text-muted);font-weight:600;">' +
          '👛 لا توجد أوردرات أو عمليات مطابقة للفلتر المحدد.<br />' +
          '<span style="font-size:0.8rem;color:var(--text-secondary);margin-top:6px;display:inline-block;">' +
            'جميع الأوردرات التي ترفعها أو تؤكد عربونها تُحفظ هنا تلقائياً وبشكل دائم على الجهاز، أو اضغط "📂 استيراد شيت للسجل" أو "➕ تسجيل أوردر / إيداع يدوي".' +
          '</span>' +
        '</td>' +
      '</tr>';
    return;
  }

  filtered.forEach((t, i) => {
    const tr = document.createElement('tr');
    const esc = s => String(s || '').replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    const safeName = esc(t.customerName || 'عميل');
    const jsSafeName = String(t.customerName || 'عميل').replace(/\\\\/g, '').replace(/'/g, '').replace(/"/g, '');
    const dateFormatted = t.dateStr ? (t.dateStr + (t.timeStr ? ' ' + t.timeStr : '')) : '-';

    const isSent = t.sentStatus === 'sent' || !!t.apiCode;
    const shipBadge = isSent
      ? '<div class="mini-badge badge-ok" style="margin-top:4px;">✅ مشحون' + (t.apiCode ? ' #' + esc(t.apiCode) : '') + '</div>'
      : '<div class="mini-badge badge-warn" style="margin-top:4px;">⏳ لم يُرسل</div>';
    const captainHtml = t.captainName
      ? '<div style="font-size:0.7rem;color:var(--text-muted);margin-top:2px;" title="' + esc(t.captainPhone || '') + '">🚚 ' + esc(t.captainName) + '</div>'
      : '';

    const depVal = Number(t.depositPaid) || 0;
    const depHtml = depVal > 0
      ? '<span class="wallet-amount-badge">+' + depVal.toLocaleString() + ' ج</span>'
      : '<span class="mini-badge" style="background:var(--bg-subtle);color:var(--text-muted);border:1px solid var(--border-color);">بدون عربون</span>';

    const invAndTrxParts = [];
    if (t.inv) invAndTrxParts.push('<div style="font-weight:800;color:var(--primary);">فاتورة #' + esc(t.inv) + '</div>');
    if (t.sales) invAndTrxParts.push('<div class="sales-chip" style="margin-top:3px;">🧑‍💼 ' + esc(t.sales) + '</div>');
    if (t.trxId) invAndTrxParts.push('<div style="font-family:monospace;font-size:0.76rem;background:var(--bg-elevated);padding:2px 6px;border-radius:5px;border:1px solid var(--border-color);margin-top:2px;">' + esc(t.trxId) + '</div>');
    if (!invAndTrxParts.length) invAndTrxParts.push('<span style="color:var(--text-muted);">-</span>');

    const thumbHtml = t.receiptImg
      ? '<button type="button" class="wallet-thumb-btn" title="معاينة إيصال التحويل بحجم كامل" onclick="openReceiptLightbox(\\'' + t.id + '\\')">' +
          '<img src="' + esc(t.receiptImg) + '" alt="إيصال" />' +
        '</button>'
      : '<span style="color:var(--text-muted);font-size:0.74rem;">بدون إيصال</span>';

    tr.innerHTML =
      '<td style="text-align:center;font-weight:700;color:var(--text-muted);">' + (i + 1) + '</td>' +
      '<td style="font-size:0.77rem;font-weight:600;white-space:nowrap;">' +
        '<div style="direction:ltr;text-align:right;">' + esc(dateFormatted) + '</div>' +
        shipBadge +
        captainHtml +
      '</td>' +
      '<td style="font-weight:700;color:var(--text-main);">' + safeName + '</td>' +
      '<td>' +
        '<div style="font-weight:700;font-family:monospace;direction:ltr;text-align:right;">' + esc(t.customerPhone || '-') + '</div>' +
        (t.senderWalletPhone && t.senderWalletPhone !== t.customerPhone ? '<div style="font-size:0.72rem;color:var(--primary);margin-top:2px;">محفظة: ' + esc(t.senderWalletPhone) + '</div>' : '') +
      '</td>' +
      '<td>' +
        '<span style="font-weight:700;color:var(--text-main);">' + esc(t.gov || '-') + '</span>' +
        '<div style="font-size:0.75rem;color:var(--text-secondary);">' + esc(t.area || '-') + '</div>' +
      '</td>' +
      '<td style="font-size:0.78rem;color:var(--text-secondary);white-space:normal;word-break:break-word;line-height:1.4;" title="' + esc(t.address || '') + '">' +
        esc(t.address || '-') +
      '</td>' +
      '<td style="text-align:center;font-weight:700;">' + (Number(t.orderTotal) || 0).toLocaleString() + ' ج</td>' +
      '<td style="text-align:center;">' + depHtml + '</td>' +
      '<td style="text-align:center;font-weight:800;color:var(--amber);">' + (Number(t.remainingCod) || 0).toLocaleString() + ' ج</td>' +
      '<td style="text-align:center;font-size:0.8rem;">' + invAndTrxParts.join('') + '</td>' +
      '<td style="font-size:0.78rem;font-weight:600;white-space:normal;word-break:break-word;line-height:1.4;" title="' + esc((t.content || '') + (t.notes ? ' | ' + t.notes : '')) + '">' +
        '<div>' + esc(t.content || 'طرد') + '</div>' +
        (t.notes ? '<div style="font-size:0.71rem;color:var(--text-muted);margin-top:2px;">📝 ' + esc(t.notes) + '</div>' : '') +
      '</td>' +
      '<td style="text-align:center;">' + thumbHtml + '</td>' +
      '<td style="text-align:center;">' +
        '<div style="display:flex;gap:4px;justify-content:center;flex-wrap:wrap;">' +
          '<button type="button" class="icon-btn" title="تعديل بيانات الأوردر / العربون" onclick="openEditWalletModal(\\'' + t.id + '\\')">✏️</button>' +
          '<button type="button" class="icon-btn" title="فتح هذا الأوردر في شيت الأوردرات للإرسال أو المراجعة" onclick="loadSingleLedgerItemToSheet(\\'' + t.id + '\\')">↩️</button>' +
          (t.customerPhone ? '<button type="button" class="icon-btn wa" title="مراسلة العميل واتساب" onclick="openWhatsApp(\\'' + esc(t.customerPhone) + '\\', \\'' + jsSafeName + '\\')">💬</button>' : '') +
          '<button type="button" class="icon-btn" title="حذف من السجل" onclick="deleteWalletTransaction(\\'' + t.id + '\\')" style="color:var(--rose);">✕</button>' +
        '</div>' +
      '</td>';
    tbody.appendChild(tr);
  });
}

function openReceiptLightbox(trxId) {
  const item = walletTransactions.find(t => t.id === trxId);
  if (!item || !item.receiptImg) return;

  const modal = document.getElementById('receiptLightboxModal');
  const img = document.getElementById('receiptLightboxImg');
  const title = document.getElementById('receiptLightboxTitle');
  const info = document.getElementById('receiptLightboxInfo');

  img.src = item.receiptImg;
  title.textContent = '🖼️ إيصال تحويل: ' + (item.customerName || 'عميل') + ' (عربون: ' + (item.depositPaid || 0) + ' ج)';
  info.innerHTML =
    '<div>كود العملية: <strong>' + (item.trxId || 'غير مسجل') + '</strong> • المحفظة: <strong>' + (item.senderWalletPhone || item.customerPhone || '-') + '</strong></div>' +
    '<div style="margin-top:4px;color:var(--text-muted);font-size:0.78rem;">تاريخ التسجيل: ' + (item.dateStr || '') + ' ' + (item.timeStr || '') + '</div>';

  modal.classList.remove('hidden');
}

function closeReceiptLightbox() {
  document.getElementById('receiptLightboxModal')?.classList.add('hidden');
}

function setManReceiptData(dataUrl) {
  currentManReceiptData = dataUrl || '';
  const st = document.getElementById('manReceiptStatus');
  const clr = document.getElementById('manClearReceiptBtn');
  if (st) {
    st.textContent = currentManReceiptData ? '✔ تم إرفاق صورة الإيصال (ستُحفظ على القرص)' : 'لا يوجد إيصال مرفق';
    st.style.color = currentManReceiptData ? 'var(--emerald)' : 'var(--text-muted)';
  }
  if (clr) clr.classList.toggle('hidden', !currentManReceiptData);
}

function handleManReceiptFile(e) {
  const file = e.target.files && e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = evt => setManReceiptData(evt.target.result);
  reader.readAsDataURL(file);
}

function clearManReceipt() {
  setManReceiptData('');
  const inp = document.getElementById('manReceiptFileInput');
  if (inp) inp.value = '';
}

function onManAmountsInput() {
  const dep = Number(document.getElementById('manDepositAmount')?.value) || 0;
  const codVal = document.getElementById('manRemainingCod')?.value;
  if (codVal !== '' && codVal !== undefined) {
    document.getElementById('manOrderTotal').value = dep + (Number(codVal) || 0);
  }
}

function openManualWalletModal() {
  editingWalletId = null;
  document.getElementById('manModalTitle').textContent = '➕ تسجيل أوردر / إيداع يدوي في السجل الدائم';
  document.getElementById('manCustName').value = '';
  document.getElementById('manCustPhone').value = '';
  document.getElementById('manDepositAmount').value = 200;
  document.getElementById('manRemainingCod').value = '';
  document.getElementById('manOrderTotal').value = '';
  document.getElementById('manDateStr').value = getLocalDateStr(new Date());
  document.getElementById('manGov').value = '';
  document.getElementById('manCity').value = '';
  document.getElementById('manAddress').value = '';
  document.getElementById('manInv').value = '';
  document.getElementById('manSenderPhone').value = '';
  document.getElementById('manTrxId').value = '';
  document.getElementById('manApiCode').value = '';
  document.getElementById('manContent').value = '';
  document.getElementById('manNotes').value = '';
  clearManReceipt();

  document.getElementById('manualWalletModal').classList.remove('hidden');
}

function openEditWalletModal(id) {
  const item = walletTransactions.find(t => t.id === id);
  if (!item) return;
  editingWalletId = id;
  document.getElementById('manModalTitle').textContent = '✏️ تعديل بيانات الأوردر / العربون — ' + (item.customerName || '');
  document.getElementById('manCustName').value = item.customerName || '';
  document.getElementById('manCustPhone').value = item.customerPhone || '';
  document.getElementById('manDepositAmount').value = Number(item.depositPaid) || 0;
  document.getElementById('manRemainingCod').value = Number(item.remainingCod) || 0;
  document.getElementById('manOrderTotal').value = Number(item.orderTotal) || 0;
  document.getElementById('manDateStr').value = (item.dateStr || '').slice(0, 10) || getLocalDateStr(new Date());
  document.getElementById('manGov').value = item.gov || '';
  document.getElementById('manCity').value = item.area || '';
  document.getElementById('manAddress').value = item.address || '';
  document.getElementById('manInv').value = item.inv || '';
  document.getElementById('manSenderPhone').value = item.senderWalletPhone || '';
  document.getElementById('manTrxId').value = item.trxId || '';
  document.getElementById('manApiCode').value = item.apiCode || '';
  document.getElementById('manContent').value = item.content || '';
  document.getElementById('manNotes').value = item.notes || '';
  setManReceiptData(item.receiptImg || '');

  document.getElementById('manualWalletModal').classList.remove('hidden');
}

function closeManualWalletModal() {
  editingWalletId = null;
  document.getElementById('manualWalletModal')?.classList.add('hidden');
}

async function saveManualWalletEntry() {
  const name = document.getElementById('manCustName').value.trim();
  const phone = formatPhone(document.getElementById('manCustPhone').value.trim()) || document.getElementById('manCustPhone').value.trim();
  const amt = Math.max(0, Number(document.getElementById('manDepositAmount').value) || 0);
  const codRaw = document.getElementById('manRemainingCod').value;
  const totalRaw = document.getElementById('manOrderTotal').value;

  if (!name || !phone) {
    showToast('⚠️ يرجى إدخال اسم العميل ورقم الهاتف!', '#dc2626');
    return;
  }

  let remCod = codRaw !== '' ? (Number(codRaw) || 0) : 0;
  let orderTotal = totalRaw !== '' ? (Number(totalRaw) || 0) : (remCod + amt);
  if (codRaw === '' && totalRaw !== '') {
    remCod = Math.max(0, orderTotal - amt);
  } else {
    orderTotal = remCod + amt;
  }

  const now = new Date();
  const dateStr = document.getElementById('manDateStr').value || getLocalDateStr(now);
  const invVal = document.getElementById('manInv').value.trim();
  const apiCodeVal = document.getElementById('manApiCode').value.trim();
  const rawGov = document.getElementById('manGov').value.trim();
  const rawCity = document.getElementById('manCity').value.trim();
  const rawAddr = document.getElementById('manAddress').value.trim();
  const resolved = (rawGov || rawAddr) ? resolveGovAndCity(rawGov, rawAddr || rawCity) : { gov: rawGov, city: rawCity };
  const finalGov = rawGov && TURBO_DB[rawGov] ? rawGov : (resolved.gov || rawGov);
  const finalCity = rawCity || resolved.city || '';

  let savedReceipt = currentManReceiptData || '';
  if (savedReceipt && savedReceipt.startsWith('data:')) {
    savedReceipt = await compressAndPersistReceipt(savedReceipt, 'man_' + Date.now());
  }

  if (editingWalletId) {
    const item = walletTransactions.find(t => t.id === editingWalletId);
    if (item) {
      item.customerName = name;
      item.customerPhone = phone;
      item.senderWalletPhone = document.getElementById('manSenderPhone').value.trim() || (amt > 0 ? phone : '');
      item.gov = finalGov;
      item.area = finalCity;
      item.address = rawAddr;
      item.inv = invVal;
      item.depositPaid = amt;
      item.remainingCod = remCod;
      item.orderTotal = orderTotal;
      item.dateStr = dateStr;
      item.trxId = document.getElementById('manTrxId').value.trim();
      item.apiCode = apiCodeVal;
      if (apiCodeVal) item.sentStatus = 'sent';
      item.content = document.getElementById('manContent').value.trim() || 'طرد';
      item.notes = document.getElementById('manNotes').value.trim();
      item.receiptImg = savedReceipt;
      item.orderKey = buildOrderLedgerKey(item);

      // Also sync back if this order is currently open in the active sheet
      const sheetRow = convertedRows.find(r => r.orderKey === item.orderKey);
      if (sheetRow) {
        sheetRow.name = item.customerName;
        sheetRow.phone1 = item.customerPhone;
        sheetRow.gov = item.gov || sheetRow.gov;
        sheetRow.city = item.area || sheetRow.city;
        sheetRow.addr = item.address || sheetRow.addr;
        sheetRow.cod = item.remainingCod;
        sheetRow.depositStatus = amt > 0 ? 'verified' : 'none';
        sheetRow.depositAmount = amt;
        sheetRow.paidVal = amt;
        sheetRow.depositSenderPhone = item.senderWalletPhone;
        sheetRow.depositTrxId = item.trxId;
        sheetRow.depositReceiptImg = item.receiptImg;
        if (convertedRows.length) renderTable();
      }
    }
    sortWalletTransactions();
    await saveDatabaseToDisk(true);
    closeManualWalletModal();
    renderWalletTable();
    showToast('✅ تم حفظ التعديلات على الجهاز بنجاح!', '#059669');
    return;
  }

  const newEntry = {
    id: 'w_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7),
    sheetOrderIdx: null,
    inv: invVal,
    date: now.toISOString(),
    dateStr: dateStr,
    timeStr: now.toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' }),
    customerName: name,
    customerPhone: phone,
    senderWalletPhone: document.getElementById('manSenderPhone').value.trim() || (amt > 0 ? phone : ''),
    gov: finalGov,
    area: finalCity,
    address: rawAddr,
    orderTotal: orderTotal,
    depositPaid: amt,
    remainingCod: remCod,
    trxId: document.getElementById('manTrxId').value.trim(),
    content: document.getElementById('manContent').value.trim() || 'طرد',
    qty: 1,
    receiptImg: savedReceipt,
    notes: document.getElementById('manNotes').value.trim(),
    sentStatus: apiCodeVal ? 'sent' : 'ready',
    apiCode: apiCodeVal
  };
  newEntry.orderKey = buildOrderLedgerKey(newEntry);

  walletTransactions.unshift(newEntry);
  sortWalletTransactions();
  await saveDatabaseToDisk(true);
  closeManualWalletModal();
  renderWalletTable();
  showToast('✅ تم حفظ الأوردر للعميل (' + name + ') في السجل الدائم على الجهاز!', '#059669');
}

// Import one or multiple Excel sheets (POS orders, Smart_Shipping_Ready, Wallet_Ledger, or Shipments_Report) into permanent ledger
async function importSheetsToLedger(event) {
  const files = Array.from(event.target.files || []);
  if (!files.length) return;
  if (typeof XLSX === 'undefined') {
    showToast('❌ مكتبة قراءة الإكسيل غير محملة', '#dc2626');
    return;
  }

  let addedCount = 0;
  let updatedCount = 0;

  for (const file of files) {
    try {
      const buf = await file.arrayBuffer();
      const wb = XLSX.read(new Uint8Array(buf), { type: 'array' });
      const sheet = wb.Sheets[wb.SheetNames[0]];
      const rows = XLSX.utils.sheet_to_json(sheet, { defval: '' });

      for (const r of rows) {
        const rawName = String(r['العميل'] || r['اسم المستلم*'] || r['اسم المستلم'] || r['اسم العميل'] || '').trim();
        const rawPhone = r['التليفون'] || r['رقم المستلم*'] || r['رقم الهاتف'] || r['رقم هاتف المستلم'] || '';
        if (!rawName && !rawPhone) continue;

        const phone1 = formatPhone(rawPhone);
        const rawGov = String(r['المدينة'] || r['المحافظة'] || r['المحافظة*'] || '').trim();
        const rawExplicitArea = String(r['المدينة*'] || r['المنطقة / المدينة'] || r['المنطقة'] || '').trim();
        const rawAddr = String(r['العنوان'] || r['العنوان*'] || r['العنوان التفصيلي'] || '').trim();
        const rawContent = String(r['المحتوى'] || r['محتويات الشحنة*'] || r['محتوى الطلب'] || r['تفاصيل الشحنة / الجهاز'] || '').trim();
        const hasCodCol = (r['التكلفة'] !== undefined && r['التكلفة'] !== '') ||
                          (r['المبلغ المطلوب تحصيله*'] !== undefined && r['المبلغ المطلوب تحصيله*'] !== '') ||
                          (r['المبلغ المطلوب تحصيله'] !== undefined && r['المبلغ المطلوب تحصيله'] !== '') ||
                          (r['اجمالى المبلغ المطلوب تحصيله'] !== undefined && r['اجمالى المبلغ المطلوب تحصيله'] !== '') ||
                          (r['المتبقي للتحصيل (COD)'] !== undefined && r['المتبقي للتحصيل (COD)'] !== '');
        const rawCost = r['التكلفة'] !== undefined && r['التكلفة'] !== '' ? r['التكلفة']
          : (r['المبلغ المطلوب تحصيله*'] ?? r['المبلغ المطلوب تحصيله'] ?? r['اجمالى المبلغ المطلوب تحصيله'] ?? r['المتبقي للتحصيل (COD)'] ?? r['الاجمالي'] ?? r['الاجمالى'] ?? 0);
        const rawPaid = Number(r['المدفوع'] ?? r['العربون المدفوع (المحفظة)'] ?? 0) || 0;
        const rawTotal = Number(r['الاجمالي'] ?? r['الاجمالى'] ?? r['الإجمالي'] ?? r['إجمالي قيمة الأوردر'] ?? 0) || 0;
        const rawInv = (r['رقم الفاتورة'] !== undefined && r['رقم الفاتورة'] !== '' && r['رقم الفاتورة'] !== '-') ? String(r['رقم الفاتورة']).split('.')[0] : '';
        const rawTurboCode = (r['الكود'] !== undefined && r['الكود'] !== '' && r['الكود'] !== '-') ? String(r['الكود']).split('.')[0] : '';
        const rawDate = r['التاريخ'] || r['تاريخ الإرسال'] || r['تاريخ التحويل'] || r['تاريخ الإنشاء'] || '';
        const rawCaptain = String(r['الكابتن'] || '').trim();
        const rawCaptainPhone = String(r['رقم الكابتن'] || '').trim();
        const rawShipState = String(r['حالة الشحنة'] || '').trim();
        const rawNote = String(r['ملحوظة'] || r['ملاحظات'] || r['الملاحظات'] || '').trim();

        const dateInfo = parseOrderDateInfo(rawDate);
        const resolved = (rawGov || rawAddr || rawExplicitArea) ? resolveGovAndCity(rawGov, rawAddr || rawExplicitArea) : { gov: '', city: '' };
        if (rawExplicitArea && rawExplicitArea !== '-' && TURBO_DB[resolved.gov]?.areas?.some(a => a[0] === rawExplicitArea)) {
          resolved.city = rawExplicitArea;
        }
        const parsedContent = parseContentAndQty(rawContent);
        const priceInfo = calculateSmartPrice(rawCost, rawPaid, rawTotal, rawContent, rawNote, rawAddr);
        const isReportSent = !!(rawTurboCode || r['تاريخ الإرسال']);

        const candidateKey = buildOrderLedgerKey({
          phone1,
          inv: rawInv,
          apiCode: rawTurboCode,
          name: rawName,
          orderDateStr: dateInfo.dateStr,
          cod: priceInfo.finalCod
        });

        // Match by orderKey OR (for stripped Shipments_Report without invoice) by phone + customer name prefix
        let existing = walletTransactions.find(t =>
          (candidateKey && t.orderKey === candidateKey) ||
          (phone1 && formatPhone(t.customerPhone) === phone1 && isReportSent && !rawInv && (
            normAr(t.customerName) === normAr(rawName) ||
            (t.dateStr && Math.abs(new Date(dateInfo.dateStr) - new Date(t.dateStr)) <= 2 * 86400000)
          ))
        );

        if (existing) {
          if (rawTurboCode) existing.apiCode = rawTurboCode;
          if (isReportSent) existing.sentStatus = 'sent';
          if (rawCaptain && rawCaptain !== '-') existing.captainName = rawCaptain;
          if (rawCaptainPhone && rawCaptainPhone !== '-') existing.captainPhone = rawCaptainPhone;
          if (rawShipState && rawShipState !== '-') existing.shipmentState = rawShipState;
          if (rawPaid > 0 && !existing.depositPaid) {
            existing.depositPaid = rawPaid;
            existing.orderTotal = (Number(existing.remainingCod) || 0) + rawPaid;
          }
          if (hasCodCol && !existing.remainingCod && priceInfo.finalCod > 0) {
            existing.remainingCod = priceInfo.finalCod;
            existing.orderTotal = priceInfo.finalCod + (Number(existing.depositPaid) || 0);
          }
          if (rawAddr && (!existing.address || existing.address.length < rawAddr.length)) existing.address = rawAddr;
          if (parsedContent.content && (!existing.content || existing.content === 'طرد')) existing.content = parsedContent.content;
          if (resolved.gov && !existing.gov) existing.gov = resolved.gov;
          if (resolved.city && !existing.area) existing.area = resolved.city;
          if (rawInv && !existing.inv) existing.inv = rawInv;
          updatedCount++;
        } else {
          const entry = {
            id: 'w_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7),
            inv: rawInv,
            date: dateInfo.iso,
            dateStr: dateInfo.dateStr,
            timeStr: dateInfo.timeStr,
            customerName: rawName || 'عميل',
            customerPhone: phone1,
            senderWalletPhone: String(r['رقم المحفظة المحول منها'] || '').trim() || (rawPaid > 0 ? phone1 : ''),
            gov: resolved.gov || rawGov,
            area: resolved.city || (rawExplicitArea !== '-' ? rawExplicitArea : ''),
            address: rawAddr ? expandShortAddress(rawAddr, resolved.gov || rawGov, resolved.city || '') : '',
            rawAddr: rawAddr,
            orderTotal: priceInfo.finalCod + rawPaid,
            depositPaid: rawPaid,
            remainingCod: hasCodCol ? priceInfo.finalCod : 0,
            trxId: String(r['كود العملية / الرقم المرجعي'] || '').trim(),
            content: parsedContent.content || 'طرد',
            qty: parsedContent.qty || 1,
            receiptImg: '',
            notes: rawNote !== '-' ? rawNote : '',
            sentStatus: isReportSent ? 'sent' : 'ready',
            apiCode: rawTurboCode,
            sentAt: isReportSent ? dateInfo.iso : '',
            captainName: rawCaptain !== '-' ? rawCaptain : '',
            captainPhone: rawCaptainPhone !== '-' ? rawCaptainPhone : '',
            shipmentState: rawShipState !== '-' ? rawShipState : ''
          };
          entry.orderKey = buildOrderLedgerKey(entry);
          walletTransactions.push(entry);
          addedCount++;
        }
      }
    } catch (err) {
      showToast('❌ خطأ أثناء قراءة الملف ' + file.name + ': ' + err.message, '#dc2626');
    }
  }

  event.target.value = '';
  sortWalletTransactions();
  await saveDatabaseToDisk(true);
  renderWalletTable();
  showToast('✅ تم استيراد وحفظ ' + addedCount + ' أوردر جديد (وتحديث ' + updatedCount + ' أوردر) في السجل الدائم!', '#059669');
}

function ledgerItemToSheetRow(t, idx) {
  const resolved = resolveGovAndCity(t.gov || '', t.rawAddr || t.address || t.area || '');
  const gov = (t.gov && TURBO_DB[t.gov]) ? t.gov : resolved.gov;
  const city = (t.area && TURBO_DB[gov]?.areas?.some(a => a[0] === t.area)) ? t.area : resolved.city;
  const st = getAreaStatusLabel(gov, city);
  const dep = Number(t.depositPaid) || 0;
  return {
    idx: idx,
    orderKey: t.orderKey || buildOrderLedgerKey(t),
    selected: t.sentStatus !== 'sent',
    name: t.customerName || '',
    phone1: t.customerPhone || '',
    phone2: t.phone2 || '',
    origGov: t.gov || '',
    gov: gov,
    city: city,
    confidence: 'high',
    regionNote: '',
    areaStatusCode: st.code,
    areaStatusText: st.text,
    rawAddr: t.rawAddr || t.address || '',
    addr: t.address || expandShortAddress(t.rawAddr || '', gov, city),
    content: t.content || 'طرد',
    qty: Number(t.qty) || 1,
    baseCost: Number(t.remainingCod) || 0,
    paidVal: dep,
    cod: Number(t.remainingCod) || 0,
    priceFixed: false,
    priceNote: '',
    note: t.notes || '',
    inv: t.inv || '',
    orderDateIso: t.date || '',
    orderDateStr: t.dateStr || '',
    orderTimeStr: t.timeStr || '',
    captainName: t.captainName || '',
    captainPhone: t.captainPhone || '',
    shipmentState: t.shipmentState || '',
    apiStatus: (t.sentStatus === 'sent' || t.apiCode) ? 'sent' : 'ready',
    apiCode: t.apiCode || '',
    apiMessage: t.apiCode ? ('(#' + t.apiCode + ')') : '',
    sentAt: t.sentAt || '',
    depositStatus: dep > 0 ? 'verified' : 'none',
    depositAmount: dep > 0 ? dep : 200,
    depositSenderPhone: t.senderWalletPhone || '',
    depositTrxId: t.trxId || '',
    depositReceiptImg: t.receiptImg || '',
    depositText: t.depositText || '',
    depositDeducted: false,
    depositAnalysis: null
  };
}

function loadLedgerItemsToOrdersSheet() {
  const list = applyWalletTypeFilter(getDateAndSearchFilteredWallet());
  if (!list.length) {
    showToast('⚠️ لا توجد أوردرات معروضة حالياً لنقلها إلى شيت الأوردرات', '#d97706');
    return;
  }
  convertedRows = list.map((t, idx) => ledgerItemToSheetRow(t, idx + 1));
  markRowsPreviouslySent();
  document.getElementById('uploadDropzone')?.classList.add('hidden');
  document.getElementById('sessionRestoreBanner')?.classList.add('hidden');
  document.getElementById('statsGrid')?.classList.remove('hidden');
  document.getElementById('toolbarCard')?.classList.remove('hidden');
  document.getElementById('tableWrap')?.classList.remove('hidden');
  switchMainView('orders');
  renderTable();
  showToast('↩️ تم فتح ' + convertedRows.length + ' أوردر في شيت الأوردرات للمراجعة أو الإرسال!', '#4f46e5');
}

function loadSingleLedgerItemToSheet(id) {
  const item = walletTransactions.find(t => t.id === id);
  if (!item) return;
  const key = item.orderKey || buildOrderLedgerKey(item);
  const existingIdx = convertedRows.findIndex(r => r.orderKey === key);
  if (existingIdx === -1) {
    convertedRows.push(ledgerItemToSheetRow(item, convertedRows.length + 1));
  }
  markRowsPreviouslySent();
  document.getElementById('uploadDropzone')?.classList.add('hidden');
  document.getElementById('sessionRestoreBanner')?.classList.add('hidden');
  document.getElementById('statsGrid')?.classList.remove('hidden');
  document.getElementById('toolbarCard')?.classList.remove('hidden');
  document.getElementById('tableWrap')?.classList.remove('hidden');
  switchMainView('orders');
  renderTable();
  showToast('↩️ تم فتح أوردر (' + (item.customerName || 'العميل') + ') في شيت الأوردرات!', '#4f46e5');
}

function exportWalletExcel() {
  const filtered = applyWalletTypeFilter(getDateAndSearchFilteredWallet());

  if (!filtered.length) {
    showToast('⚠️ لا توجد سجلات في الفترة المحددة لتصديرها!', '#dc2626');
    return;
  }

  const headers = [
    'م', 'التاريخ', 'الوقت', 'رقم الفاتورة', 'حالة الشحن', 'كود الشحنة (Turbo)',
    'اسم العميل', 'رقم الهاتف', 'رقم المحفظة المحول منها',
    'المحافظة', 'المنطقة / المدينة', 'العنوان التفصيلي',
    'إجمالي قيمة الأوردر', 'العربون المدفوع (المحفظة)', 'المتبقي للتحصيل (COD)',
    'كود العملية / الرقم المرجعي', 'تفاصيل الشحنة / الجهاز', 'اسم الكابتن', 'رقم الكابتن', 'ملاحظات'
  ];

  const aoa = [headers];
  filtered.forEach((t, i) => {
    const isSent = t.sentStatus === 'sent' || !!t.apiCode;
    aoa.push([
      i + 1,
      t.dateStr || '-',
      t.timeStr || '-',
      t.inv || '',
      isSent ? (t.shipmentState || 'تم الإرسال للشحن') : 'قيد التجهيز',
      t.apiCode || '',
      t.customerName || 'عميل',
      t.customerPhone || '',
      t.senderWalletPhone || '',
      t.gov || '',
      t.area || '',
      t.address || '',
      Number(t.orderTotal) || 0,
      Number(t.depositPaid) || 0,
      Number(t.remainingCod) || 0,
      t.trxId || '',
      t.content || '',
      t.captainName || '',
      t.captainPhone || '',
      t.notes || ''
    ]);
  });

  const wb = XLSX.utils.book_new();
  wb.Workbook = { Views: [{ RTL: true }] };

  const ws = XLSX.utils.aoa_to_sheet(aoa);
  ws['!views'] = [{ rightToLeft: true }];
  ws['!cols'] = [
    { wch: 5 },  { wch: 13 }, { wch: 10 }, { wch: 12 }, { wch: 18 }, { wch: 16 },
    { wch: 22 }, { wch: 15 }, { wch: 16 },
    { wch: 15 }, { wch: 18 }, { wch: 32 },
    { wch: 16 }, { wch: 18 }, { wch: 16 },
    { wch: 18 }, { wch: 28 }, { wch: 22 }, { wch: 20 }, { wch: 24 }
  ];

  XLSX.utils.book_append_sheet(wb, ws, 'سجل المحفظة والأوردرات');

  const now = new Date();
  const timeStamp = getLocalDateStr(now) + '_' + now.toTimeString().slice(0, 8).replace(/:/g, '-');
  const filename = 'Smart_Shipping_Ledger_' + timeStamp + '.xlsx';

  XLSX.writeFile(wb, filename);
  showToast('📥 تم تصدير كشف السجل والمحفظة بنجاح (' + filtered.length + ' أوردر)!', '#059669');
}

// ================= COURIER DELIVERY SHEET ENGINE (شيت تسليم مناديب) =================
let courierRows = [];
let activeCourierFilter = 'all';

function updateCourierBadgeCount() {
  const el = document.getElementById('couriersTotalCountBadge');
  if (el) el.textContent = courierRows.length;
}

function formatCourierSentDateTime(val) {
  if (val === null || val === undefined || val === '') return '';
  if (typeof val === 'number' && val > 35000 && val < 70000) {
    const dt = new Date(Math.round((val - 25569) * 86400 * 1000));
    if (!isNaN(dt.getTime())) {
      const y = dt.getUTCFullYear();
      const m = String(dt.getUTCMonth() + 1).padStart(2, '0');
      const d = String(dt.getUTCDate()).padStart(2, '0');
      const hh = String(dt.getUTCHours()).padStart(2, '0');
      const mm = String(dt.getUTCMinutes()).padStart(2, '0');
      const ss = String(dt.getUTCSeconds()).padStart(2, '0');
      return y + '-' + m + '-' + d + ' ' + hh + ':' + mm + ':' + ss;
    }
  }
  const s = String(val).trim();
  if (!s || s === '-') return '';
  if (/^\\d{4}-\\d{2}-\\d{2}\\s+\\d{2}:\\d{2}(:\\d{2})?$/.test(s)) return s;
  const isoMatch = s.match(/^(\\d{4}-\\d{2}-\\d{2})T(\\d{2}:\\d{2}:\\d{2})/);
  if (isoMatch) return isoMatch[1] + ' ' + isoMatch[2];
  return s;
}

function parseRawCourierRow(rawRow) {
  const r = {};
  if (rawRow && typeof rawRow === 'object') {
    for (const k of Object.keys(rawRow)) {
      r[String(k).trim()] = rawRow[k];
    }
  }
  const sentDate = formatCourierSentDateTime(r['تاريخ الإرسال'] ?? r['تاريخ الإنشاء'] ?? r['التاريخ'] ?? '');
  const receiverName = String(r['اسم المستلم'] ?? r['اسم المستلم*'] ?? r['العميل'] ?? '').trim();
  const rawPhone = r['رقم الهاتف'] ?? r['رقم المستلم*'] ?? r['التليفون'] ?? r['رقم هاتف المستلم'] ?? '';
  const receiverPhone = formatPhone(rawPhone) || String(rawPhone || '').trim();
  if (!receiverName && !receiverPhone) return null;

  const rawCod = (r['المبلغ المطلوب'] !== undefined && r['المبلغ المطلوب'] !== '')
    ? r['المبلغ المطلوب']
    : ((r['المبلغ المطلوب تحصيله'] !== undefined && r['المبلغ المطلوب تحصيله'] !== '')
      ? r['المبلغ المطلوب تحصيله']
      : (r['المبلغ المطلوب تحصيله*'] ?? r['اجمالى المبلغ المطلوب تحصيله'] ?? r['التكلفة'] ?? 0));
  const codAmount = Number(String(rawCod).replace(/,/g, '')) || 0;

  const rawCap = String(r['الكابتن'] ?? '').trim();
  const captainName = rawCap === '-' ? '' : rawCap;
  const rawCapPhone = String(r['رقم الكابتن'] ?? '').trim();
  const captainPhone = rawCapPhone === '-' ? '' : rawCapPhone;

  const turboCode = (r['الكود'] !== undefined && r['الكود'] !== '' && r['الكود'] !== '-') ? String(r['الكود']).split('.')[0].trim() : '';
  const inv = (r['رقم الفاتورة'] !== undefined && r['رقم الفاتورة'] !== '' && r['رقم الفاتورة'] !== '-') ? String(r['رقم الفاتورة']).split('.')[0].trim() : '';
  const gov = String(r['المحافظة'] ?? '').trim();
  const branch = String(r['الفرع'] ?? '').trim();
  const shipmentState = String(r['حالة الشحنة'] ?? '').trim();
  const postponeReason = String(r['سبب التأجيل'] ?? '').trim();
  const address = String(r['العنوان'] ?? '').trim();
  const content = String(r['محتوى الطلب'] ?? '').trim();

  let sales = normalizeSalesName(r['sales'] ?? r['Sales'] ?? r['SALES'] ?? r['السيلز'] ?? r['سيلز'] ?? r['اسم السيلز'] ?? r['البائع'] ?? r['كود المستخدم'] ?? '');
  if (!sales) {
    sales = resolveOrderSalesName({
      turboCode,
      inv,
      receiverPhone,
      receiverName,
      notes: String(r['ملاحظات'] ?? r['ملحوظة'] ?? postponeReason ?? ''),
      sub_sender: String(r['الراسل الفرعي'] ?? r['الراسل الفرعى'] ?? ''),
      content
    });
  }
  if (sales) rememberSalesName(sales, true);

  return {
    id: 'c_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7),
    selected: true,
    sentDate: sentDate,
    receiverName: receiverName,
    receiverPhone: receiverPhone,
    codAmount: codAmount,
    captainName: captainName,
    captainPhone: captainPhone,
    sales: sales,
    turboCode: turboCode,
    inv: inv,
    gov: gov !== '-' ? gov : '',
    branch: branch !== '-' ? branch : '',
    shipmentState: shipmentState !== '-' ? shipmentState : '',
    postponeReason: postponeReason !== '-' ? postponeReason : '',
    address: address !== '-' ? address : '',
    content: content !== '-' ? content : ''
  };
}

// Syncs courier report metadata (Turbo code, captain name/phone, sent state, sales) into the permanent orders ledger too!
function enrichLedgerFromCourierRows(cRows) {
  let enriched = 0;
  const salesLookup = getSalesLookupIndexes();
  const wByInv = new Map();
  const wByCode = new Map();
  const wByPhName = new Map();
  for (let i = 0; i < walletTransactions.length; i++) {
    const t = walletTransactions[i];
    if (!t) continue;
    if (t.inv && !wByInv.has(t.inv)) wByInv.set(t.inv, t);
    if (t.apiCode && !wByCode.has(t.apiCode)) wByCode.set(t.apiCode, t);
    if (t.customerPhone) {
      const kpn = formatPhone(t.customerPhone) + '|' + normAr(t.customerName);
      if (!wByPhName.has(kpn)) wByPhName.set(kpn, t);
    }
  }
  for (const c of cRows) {
    if (!c.sales) {
      const resolved = resolveOrderSalesName(c, salesLookup);
      if (resolved) c.sales = resolved;
    }
    const match = (c.inv && wByInv.get(c.inv)) ||
      (c.turboCode && wByCode.get(c.turboCode)) ||
      (c.receiverPhone && wByPhName.get(c.receiverPhone + '|' + normAr(c.receiverName))) ||
      null;
    if (match) {
      match.sentStatus = 'sent';
      if (c.turboCode) match.apiCode = c.turboCode;
      if (c.captainName) match.captainName = c.captainName;
      if (c.captainPhone) match.captainPhone = c.captainPhone;
      if (c.shipmentState) match.shipmentState = c.shipmentState;
      if (c.sales && !match.sales) match.sales = c.sales;
      if (match.sales && !c.sales) c.sales = match.sales;
      if (c.address && !match.address) match.address = c.address;
      if (c.content && (!match.content || match.content === 'طرد')) match.content = c.content;
      enriched++;
    }
  }
  refreshSalesFilterSelects();
  return enriched;
}

function autoMatchCourierSalesRows() {
  let matched = 0;
  const salesLookup = getSalesLookupIndexes();
  for (const r of courierRows) {
    if (!r.sales) {
      const s = resolveOrderSalesName(r, salesLookup);
      if (s) {
        r.sales = s;
        matched++;
      }
    }
  }
  if (matched > 0) {
    SERVER_DB.courierRows = courierRows;
    enrichLedgerFromCourierRows(courierRows);
    saveDatabaseToDisk(true);
    renderCourierTable();
    showToast('⚡ تم مطابقة وملء عمود sales لـ ' + matched + ' شحنة بنجاح!', '#059669');
  } else {
    showToast('ℹ️ كل الشحنات المتاحة مطابقة بالفعل أو بدون سيلز مسجل في الأوردرات السابقة', '#0284c7');
  }
}

async function ingestCourierRawObjects(rawList, forceAppend) {
  const appendMode = forceAppend || !!document.getElementById('courierAppendModeCheck')?.checked;
  const parsed = rawList.map(parseRawCourierRow).filter(Boolean);
  if (!parsed.length) {
    showToast('⚠️ لم يتم العثور على صفوف شحنات صالحة في البيانات المرفوعة!', '#dc2626');
    return;
  }

  if (appendMode && courierRows.length > 0) {
    for (const item of parsed) {
      const dupIdx = courierRows.findIndex(x =>
        (item.turboCode && x.turboCode === item.turboCode) ||
        (x.receiverPhone === item.receiverPhone && x.sentDate === item.sentDate && x.receiverName === item.receiverName)
      );
      if (dupIdx !== -1) courierRows[dupIdx] = Object.assign({}, courierRows[dupIdx], item, { id: courierRows[dupIdx].id });
      else courierRows.push(item);
    }
  } else {
    courierRows = parsed;
  }

  SERVER_DB.courierRows = courierRows;
  enrichLedgerFromCourierRows(parsed);
  await saveDatabaseToDisk(true);
  renderCourierTable();
  showToast('✅ تم تجهيز شيت تسليم المناديب بنجاح (' + parsed.length + ' شحنة) — جاهز للتحميل!', '#059669');
}

async function handleCourierFileSelect(event) {
  const files = Array.from(event.target.files || []);
  if (!files.length) return;
  await readCourierFilesList(files);
  event.target.value = '';
}

async function handleCourierFileDrop(event) {
  const files = Array.from(event.dataTransfer?.files || []);
  if (!files.length) return;
  await readCourierFilesList(files);
}

async function readCourierFilesList(files) {
  if (typeof XLSX === 'undefined') {
    showToast('❌ مكتبة قراءة الإكسيل غير محملة', '#dc2626');
    return;
  }
  let allRaw = [];
  for (const file of files) {
    try {
      const buf = await file.arrayBuffer();
      let wb;
      if (file.name.toLowerCase().endsWith('.csv')) {
        const txt = new TextDecoder('utf-8').decode(new Uint8Array(buf));
        wb = XLSX.read(txt, { type: 'string', raw: true });
      } else {
        wb = XLSX.read(new Uint8Array(buf), { type: 'array', raw: false });
      }
      const ws = wb.Sheets[wb.SheetNames[0]];
      const rows = XLSX.utils.sheet_to_json(ws, { defval: '', raw: false });
      allRaw = allRaw.concat(rows);
    } catch (err) {
      showToast('❌ خطأ أثناء قراءة الملف ' + file.name + ': ' + err.message, '#dc2626');
    }
  }
  if (allRaw.length) {
    await ingestCourierRawObjects(allRaw, false);
  }
}

function openCourierPasteModal() {
  const ta = document.getElementById('courierPasteTextarea');
  if (ta) ta.value = '';
  document.getElementById('courierPasteModal')?.classList.remove('hidden');
  setTimeout(() => ta?.focus(), 60);
}

function closeCourierPasteModal() {
  document.getElementById('courierPasteModal')?.classList.add('hidden');
}

async function processPastedCourierText() {
  const txt = (document.getElementById('courierPasteTextarea')?.value || '').trim();
  if (!txt) {
    showToast('⚠️ يرجى لصق بيانات الشيت أولاً!', '#dc2626');
    return;
  }
  try {
    const wb = XLSX.read(txt, { type: 'string', raw: true });
    const ws = wb.Sheets[wb.SheetNames[0]];
    const rows = XLSX.utils.sheet_to_json(ws, { defval: '', raw: false });
    if (!rows.length) {
      showToast('⚠️ لم يتم التعرف على أعمدة الشيت — تأكد من لصق سطر العناوين الأول أيضاً!', '#dc2626');
      return;
    }
    closeCourierPasteModal();
    await ingestCourierRawObjects(rows, false);
  } catch (err) {
    showToast('❌ خطأ في قراءة النص الملصوق: ' + err.message, '#dc2626');
  }
}

function setCourierFilter(f) {
  activeCourierFilter = f || 'all';
  const map = {
    all: 'cfAll',
    with_captain: 'cfWithCap',
    handed: 'cfHanded',
    no_captain: 'cfNoCap',
    postponed: 'cfPostponed'
  };
  Object.entries(map).forEach(([k, id]) => document.getElementById(id)?.classList.toggle('active', k === activeCourierFilter));
  renderCourierTable();
}

function getFilteredCourierRows() {
  const q = normAr(document.getElementById('cSearchInput')?.value || '');
  const selectedCap = document.getElementById('cCaptainFilterSelect')?.value || '';
  const selectedSales = document.getElementById('cSalesFilterSelect')?.value || '';
  let base = [...courierRows];
  if (q) {
    base = base.filter(r => {
      const hay = normAr(
        (r.sentDate || '') + ' ' +
        (r.receiverName || '') + ' ' +
        (r.receiverPhone || '') + ' ' +
        (r.captainName || '') + ' ' +
        (r.captainPhone || '') + ' ' +
        (r.sales || '') + ' ' +
        (r.turboCode || '') + ' ' +
        (r.inv || '') + ' ' +
        (r.gov || '') + ' ' +
        (r.branch || '')
      );
      return hay.includes(q);
    });
  }
  const counts = {
    all: base.length,
    withCap: base.filter(r => !!r.captainName || !!r.captainPhone).length,
    handed: base.filter(r => normAr(r.shipmentState).includes('مندوب')).length,
    noCap: base.filter(r => !r.captainName && !r.captainPhone).length,
    postponed: base.filter(r => !!r.postponeReason).length
  };
  let filtered = base;
  if (activeCourierFilter === 'with_captain') filtered = base.filter(r => !!r.captainName || !!r.captainPhone);
  else if (activeCourierFilter === 'handed') filtered = base.filter(r => normAr(r.shipmentState).includes('مندوب'));
  else if (activeCourierFilter === 'no_captain') filtered = base.filter(r => !r.captainName && !r.captainPhone);
  else if (activeCourierFilter === 'postponed') filtered = base.filter(r => !!r.postponeReason);

  if (selectedCap) {
    filtered = filtered.filter(r => {
      const capKey = (r.captainName || extractFirstMobile(r.captainPhone) || r.captainPhone || '').trim();
      return capKey === selectedCap;
    });
  }
  if (selectedSales === '__UNASSIGNED__') {
    filtered = filtered.filter(r => !r.sales);
  } else if (selectedSales) {
    filtered = filtered.filter(r => normAr(r.sales || '') === normAr(selectedSales));
  }

  return { filtered, counts };
}

function onCourierFieldEdit(id, field, val) {
  const item = courierRows.find(r => r.id === id);
  if (!item) return;
  if (field === 'codAmount') {
    item.codAmount = Number(val) || 0;
  } else if (field === 'sales') {
    const cleanSales = normalizeSalesName(val);
    item.sales = cleanSales;
    if (cleanSales) rememberSalesName(cleanSales, true);
    enrichLedgerFromCourierRows([item]);
  } else {
    item[field] = val;
  }
  SERVER_DB.courierRows = courierRows;
  scheduleDbSave();
  if (field === 'codAmount' || field === 'selected') renderCourierTable();
}

function deleteCourierRow(id) {
  courierRows = courierRows.filter(r => r.id !== id);
  SERVER_DB.courierRows = courierRows;
  saveDatabaseToDisk(true);
  renderCourierTable();
}

function toggleSelectAllCourier(checked) {
  const { filtered } = getFilteredCourierRows();
  const ids = new Set(filtered.map(x => x.id));
  courierRows.forEach(r => { if (ids.has(r.id)) r.selected = checked; });
  renderCourierTable();
}

function clearCourierSheet() {
  if (!courierRows.length) return;
  if (!confirm('هل تريد تفريغ شيت تسليم المناديب الحالي بالكامل لرفع شيت جديد؟')) return;
  courierRows = [];
  SERVER_DB.courierRows = [];
  saveDatabaseToDisk(true);
  renderCourierTable();
  showToast('تم تفريغ شيت تسليم المناديب', '#475569');
}

function extractFirstMobile(rawPhoneStr) {
  if (!rawPhoneStr) return '';
  const m = String(rawPhoneStr).match(/(?:\\+?20|0)?(1[0125]\\d{8})/);
  return m ? ('0' + m[1]) : '';
}

function sendCaptainInfoToCustomerWa(id) {
  const r = courierRows.find(x => x.id === id);
  if (!r || !r.receiverPhone) {
    showToast('⚠️ لا يوجد رقم هاتف للمستلم', '#d97706');
    return;
  }
  const cleanCust = r.receiverPhone.replace(/\\D/g, '');
  const intl = cleanCust.startsWith('0') ? '2' + cleanCust : cleanCust;
  const capMobile = extractFirstMobile(r.captainPhone) || r.captainPhone || 'غير مسجل';
  const msg = 'أهلاً بحضرتك أ/ ' + (r.receiverName || 'العميل') +
    '، شحنتك خرجت للتسليم مع مندوب الشحن كابتن (' + (r.captainName || 'المندوب') + ')' +
    ' ورقم تليفون المندوب للتواصل: ' + capMobile +
    ' — المبلغ المطلوب عند الاستلام: ' + (Number(r.codAmount) || 0) + ' ج.م. شكراً لتعاملك معنا! 🚚✨';
  window.open('https://wa.me/' + intl + '?text=' + encodeURIComponent(msg), '_blank');
}

function openCaptainWhatsApp(id) {
  const r = courierRows.find(x => x.id === id);
  const capMobile = r ? extractFirstMobile(r.captainPhone) : '';
  if (!capMobile) {
    showToast('⚠️ لا يوجد رقم موبايل صالح للكابتن في هذه الشحنة', '#d97706');
    return;
  }
  const intl = '2' + capMobile;
  const msg = 'السلام عليكم يا كابتن ' + (r.captainName || '') +
    '، بخصوص شحنة العميل (' + (r.receiverName || '') + ' - ' + (r.receiverPhone || '') + ')' +
    (r.turboCode ? ' كود #' + r.turboCode : '') + '، نرجو المتابعة والتسليم اليوم وشكراً جزيلاً لحضرتك 🙏🚚';
  window.open('https://wa.me/' + intl + '?text=' + encodeURIComponent(msg), '_blank');
}

function renderCourierCaptainsSummary() {
  const capSelect = document.getElementById('cCaptainFilterSelect');
  const capBar = document.getElementById('courierCaptainsBar');
  const prevVal = capSelect ? capSelect.value : '';

  const capMap = new Map();
  for (const r of courierRows) {
    const capMobile = extractFirstMobile(r.captainPhone);
    const capKey = (r.captainName || capMobile || r.captainPhone || '').trim();
    if (!capKey) continue;
    if (!capMap.has(capKey)) {
      capMap.set(capKey, {
        key: capKey,
        label: r.captainName || capMobile || r.captainPhone,
        phone: capMobile || r.captainPhone || '',
        count: 0,
        totalCod: 0
      });
    }
    const entry = capMap.get(capKey);
    entry.count++;
    entry.totalCod += (Number(r.codAmount) || 0);
    if (!entry.phone && (capMobile || r.captainPhone)) entry.phone = capMobile || r.captainPhone;
  }

  const caps = Array.from(capMap.values()).sort((a, b) => b.count - a.count);

  if (capSelect) {
    let opts = '<option value="">🛵 كل المناديب (' + caps.length + ')</option>';
    for (const c of caps) {
      const sel = c.key === prevVal ? ' selected' : '';
      opts += '<option value="' + escHtmlSafe(c.key) + '"' + sel + '>' + escHtmlSafe(c.label) + ' (' + c.count + ' شحنة • ' + c.totalCod.toLocaleString() + ' ج)</option>';
    }
    capSelect.innerHTML = opts;
    if (prevVal && !capMap.has(prevVal)) capSelect.value = '';
  }

  if (capBar) {
    if (!caps.length) {
      capBar.classList.add('hidden');
      capBar.innerHTML = '';
      return;
    }
    capBar.classList.remove('hidden');
    let html = '<span style="font-size:0.78rem;font-weight:800;color:var(--text-secondary);display:inline-flex;align-items:center;">🛵 ملخص المناديب (' + caps.length + '):</span>';
    caps.slice(0, 14).forEach(c => {
      const isAct = capSelect && capSelect.value === c.key;
      const encKey = encodeURIComponent(c.key);
      html += '<div class="captain-chip" style="' + (isAct ? 'border-color:var(--primary);background:var(--primary-soft);' : '') + '">' +
        '<span style="cursor:pointer;" onclick="toggleCourierCaptainFilter(decodeURIComponent(\\'' + encKey + '\\'))" title="اضغط لفلترة شحنات الكابتن">' +
          '<strong>' + escHtmlSafe(c.label) + '</strong> • ' + c.count + ' شحنة • <span style="color:var(--emerald);">' + c.totalCod.toLocaleString() + ' ج</span>' +
        '</span>' +
        '<button type="button" class="icon-btn" style="padding:1px 5px;" title="نسخ كشف شحنات الكابتن" onclick="copyCaptainSummaryText(decodeURIComponent(\\'' + encKey + '\\'))">📋</button>' +
        (extractFirstMobile(c.phone) ? '<button type="button" class="icon-btn wa" style="padding:1px 5px;" title="إرسال كشف الشحنات للكابتن على واتساب" onclick="sendCaptainSummaryWhatsApp(decodeURIComponent(\\'' + encKey + '\\'))">💬</button>' : '') +
      '</div>';
    });
    capBar.innerHTML = html;
  }
}

function toggleCourierCaptainFilter(capKey) {
  const sel = document.getElementById('cCaptainFilterSelect');
  if (!sel) return;
  sel.value = sel.value === capKey ? '' : capKey;
  renderCourierTable();
}

function buildCaptainManifestMessage(capKey) {
  const rows = courierRows.filter(r => ((r.captainName || extractFirstMobile(r.captainPhone) || r.captainPhone || '').trim()) === capKey);
  if (!rows.length) return '';
  const total = rows.reduce((s, r) => s + (Number(r.codAmount) || 0), 0);
  const capLabel = rows[0].captainName || capKey;
  const lines = ['السلام عليكم يا كابتن ' + capLabel + ' 🙏🚚', 'دي قائمة الشحنات اللي مع حضرتك اليوم (' + rows.length + ' شحنة):', ''];
  rows.forEach((r, i) => {
    lines.push((i + 1) + ') ' + (r.receiverName || '-') + ' — ' + (r.receiverPhone || '-') + ' — المطلوب: ' + (Number(r.codAmount) || 0) + ' ج.م');
  });
  lines.push('');
  lines.push('💰 إجمالي التحصيل: ' + total.toLocaleString() + ' ج.م');
  return lines.join('\\n');
}

function copyCaptainSummaryText(capKey) {
  const txt = buildCaptainManifestMessage(capKey);
  if (!txt) return;
  navigator.clipboard.writeText(txt).then(() => {
    showToast('📋 تم نسخ كشف شحنات الكابتن للواتساب!', '#4f46e5');
  }).catch(() => {});
}

function sendCaptainSummaryWhatsApp(capKey) {
  const row = courierRows.find(r => ((r.captainName || extractFirstMobile(r.captainPhone) || r.captainPhone || '').trim()) === capKey);
  const capMob = row ? extractFirstMobile(row.captainPhone) : '';
  if (!capMob) {
    showToast('⚠️ لا يوجد رقم موبايل صالح لهذا الكابتن', '#d97706');
    return;
  }
  const msg = buildCaptainManifestMessage(capKey);
  window.open('https://wa.me/2' + capMob + '?text=' + encodeURIComponent(msg), '_blank');
}

function openAddCourierRowModal() {
  const now = new Date();
  const pad = n => String(n).padStart(2, '0');
  const stamp = now.getFullYear() + '-' + pad(now.getMonth() + 1) + '-' + pad(now.getDate()) + ' ' + pad(now.getHours()) + ':' + pad(now.getMinutes()) + ':' + pad(now.getSeconds());
  if (document.getElementById('addCourDate')) document.getElementById('addCourDate').value = stamp;
  ['addCourName', 'addCourPhone', 'addCourCod', 'addCourCapPhone', 'addCourCapName', 'addCourSales'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.value = '';
  });
  document.getElementById('addCourierRowModal')?.classList.remove('hidden');
  setTimeout(() => document.getElementById('addCourName')?.focus(), 60);
}

function closeAddCourierRowModal() {
  document.getElementById('addCourierRowModal')?.classList.add('hidden');
}

async function saveNewCourierRowFromModal() {
  const sentDate = (document.getElementById('addCourDate')?.value || '').trim();
  const receiverName = (document.getElementById('addCourName')?.value || '').trim();
  const rawPhone = (document.getElementById('addCourPhone')?.value || '').trim();
  const receiverPhone = formatPhone(rawPhone) || rawPhone;
  const codAmount = Number(document.getElementById('addCourCod')?.value || 0) || 0;
  const captainPhone = (document.getElementById('addCourCapPhone')?.value || '').trim();
  const captainName = (document.getElementById('addCourCapName')?.value || '').trim();
  const sales = normalizeSalesName(document.getElementById('addCourSales')?.value || '');
  if (sales) rememberSalesName(sales, true);

  if (!receiverName && !receiverPhone) {
    showToast('⚠️ أدخل اسم المستلم ورقم الهاتف', '#dc2626');
    return;
  }

  courierRows.unshift({
    id: 'c_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7),
    selected: true,
    sentDate,
    receiverName,
    receiverPhone,
    codAmount,
    captainName,
    captainPhone,
    sales,
    turboCode: '',
    inv: '',
    gov: '',
    branch: '',
    shipmentState: 'مسلمة للمندوب',
    postponeReason: '',
    address: '',
    content: ''
  });
  SERVER_DB.courierRows = courierRows;
  refreshSalesFilterSelects();
  await saveDatabaseToDisk(true);
  closeAddCourierRowModal();
  renderCourierTable();
  showToast('✅ تمت إضافة الشحنة لشيت المناديب!', '#059669');
}

async function deduplicateCourierRows() {
  if (!courierRows.length) return;
  const seen = new Set();
  const clean = [];
  let removed = 0;
  for (const r of courierRows) {
    const key = (r.turboCode ? 'code:' + r.turboCode : '') || ('ph:' + (r.receiverPhone || '') + '|nm:' + normAr(r.receiverName || '') + '|cod:' + (Number(r.codAmount) || 0));
    if (seen.has(key)) {
      removed++;
    } else {
      seen.add(key);
      clean.push(r);
    }
  }
  if (!removed) {
    showToast('✨ لا توجد صفوف مكررة في شيت المناديب', '#0284c7');
    return;
  }
  courierRows = clean;
  SERVER_DB.courierRows = courierRows;
  await saveDatabaseToDisk(true);
  renderCourierTable();
  showToast('👯 تم إزالة ' + removed + ' صف مكرر بنجاح!', '#059669');
}

function copyCourierPhonesList() {
  const list = getCourierRowsForExport();
  if (!list.length) {
    showToast('⚠️ لا توجد شحنات لنسخ أرقامها', '#d97706');
    return;
  }
  const phones = list.map(r => r.receiverPhone).filter(Boolean);
  navigator.clipboard.writeText(phones.join('\\n')).then(() => {
    showToast('📱 تم نسخ ' + phones.length + ' رقم هاتف!', '#4f46e5');
  }).catch(() => {});
}

function renderCourierTable() {
  updateCourierBadgeCount();
  const dz = document.getElementById('courierDropzone');
  if (dz) {
    dz.style.display = courierRows.length > 0 ? 'none' : '';
  }

  renderCourierCaptainsSummary();
  const { filtered, counts } = getFilteredCourierRows();
  const setCnt = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v; };
  setCnt('ccAll', counts.all);
  setCnt('ccWithCap', counts.withCap);
  setCnt('ccHanded', counts.handed);
  setCnt('ccNoCap', counts.noCap);
  setCnt('ccPostponed', counts.postponed);

  const selectedList = filtered.filter(r => r.selected !== false);
  const totalCod = filtered.reduce((s, r) => s + (Number(r.codAmount) || 0), 0);
  const uniqueCaptains = new Set(filtered.map(r => r.captainName).filter(Boolean)).size;

  setCnt('cKpiTotal', filtered.length);
  setCnt('cKpiSelectedSub', 'المحدد للتصدير: ' + selectedList.length + ' شحنة');
  setCnt('cKpiCod', totalCod.toLocaleString() + ' ج.م');
  setCnt('cKpiCaptains', uniqueCaptains);
  setCnt('cKpiWithCapSub', 'شحنات مربوطة بمندوب: ' + counts.withCap);
  setCnt('cKpiPostponed', counts.postponed);

  const tbody = document.getElementById('courierTableBody');
  if (!tbody) return;
  tbody.innerHTML = '';

  if (filtered.length === 0) {
    tbody.innerHTML =
      '<tr>' +
        '<td colspan="10" style="text-align:center;padding:34px;color:var(--text-muted);font-weight:600;">' +
          '🚚 لا توجد شحنات معروضة حالياً — ارفع شيت شركة الشحن بالأعلى أو اسحب من تربو مباشرة.' +
        '</td>' +
      '</tr>';
    return;
  }

  const esc = s => String(s || '').replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

  filtered.forEach((r, i) => {
    const tr = document.createElement('tr');
    if (r.postponeReason) tr.className = 'row-warn';
    const resolvedSales = r.sales || resolveOrderSalesName(r) || '';
    if (resolvedSales && !r.sales) r.sales = resolvedSales;

    const metaParts = [];
    if (r.captainName) metaParts.push('<span class="mini-badge" style="background:var(--sky-soft);color:var(--sky);">🛵 ' + esc(r.captainName) + '</span>');
    if (r.shipmentState) metaParts.push('<span class="mini-badge badge-ok">' + esc(r.shipmentState) + '</span>');
    if (r.gov || r.branch) metaParts.push('<span class="mini-badge badge-info">' + esc([r.gov, r.branch].filter(Boolean).join(' • ')) + '</span>');
    if (r.inv || r.turboCode) metaParts.push('<div style="font-size:0.71rem;color:var(--text-muted);margin-top:2px;">' + (r.inv ? 'فاتورة #' + esc(r.inv) + ' ' : '') + (r.turboCode ? '• كود ' + esc(r.turboCode) : '') + '</div>');
    if (r.postponeReason) metaParts.push('<div class="mini-badge badge-warn" style="margin-top:3px;" title="' + esc(r.postponeReason) + '">⚠️ مؤجل: ' + esc(r.postponeReason.slice(0, 28)) + '</div>');

    tr.innerHTML =
      '<td style="text-align:center;">' +
        '<input type="checkbox" ' + (r.selected !== false ? 'checked' : '') + ' onchange="onCourierFieldEdit(\\'' + r.id + '\\', \\'selected\\', this.checked)" />' +
      '</td>' +
      '<td style="text-align:center;font-weight:700;color:var(--text-muted);">' + (i + 1) + '</td>' +
      '<td>' +
        '<input class="cell-input" style="direction:ltr;text-align:center;font-family:monospace;font-size:0.79rem;font-weight:700;" value="' + esc(r.sentDate) + '" onchange="onCourierFieldEdit(\\'' + r.id + '\\', \\'sentDate\\', this.value)" />' +
      '</td>' +
      '<td>' +
        '<input class="cell-input" style="font-weight:700;text-align:center;" value="' + esc(r.receiverName) + '" onchange="onCourierFieldEdit(\\'' + r.id + '\\', \\'receiverName\\', this.value)" />' +
      '</td>' +
      '<td>' +
        '<input class="cell-input" style="direction:ltr;text-align:center;font-family:monospace;font-weight:700;" value="' + esc(r.receiverPhone) + '" onchange="onCourierFieldEdit(\\'' + r.id + '\\', \\'receiverPhone\\', this.value)" />' +
      '</td>' +
      '<td>' +
        '<input type="number" class="cell-input" style="text-align:center;font-weight:800;color:var(--emerald);" value="' + (Number(r.codAmount) || 0) + '" onchange="onCourierFieldEdit(\\'' + r.id + '\\', \\'codAmount\\', this.value)" />' +
      '</td>' +
      '<td>' +
        '<input class="cell-input" style="direction:ltr;text-align:center;font-family:monospace;font-size:0.79rem;font-weight:700;" value="' + esc(r.captainPhone) + '" placeholder="+2010..." onchange="onCourierFieldEdit(\\'' + r.id + '\\', \\'captainPhone\\', this.value)" />' +
      '</td>' +
      '<td>' +
        '<input class="cell-input" list="salesRepDatalist" style="text-align:center;font-weight:800;font-size:0.8rem;color:var(--sky);" value="' + esc(resolvedSales) + '" placeholder="اسم السيلز..." onchange="onCourierFieldEdit(\\'' + r.id + '\\', \\'sales\\', this.value)" />' +
      '</td>' +
      '<td>' + (metaParts.join(' ') || '<span style="color:var(--text-muted);font-size:0.75rem;">-</span>') + '</td>' +
      '<td style="text-align:center;">' +
        '<div style="display:flex;gap:4px;justify-content:center;flex-wrap:wrap;">' +
          '<button type="button" class="icon-btn wa" title="إرسال بيانات ورقم المندوب للعميل على واتساب" onclick="sendCaptainInfoToCustomerWa(\\'' + r.id + '\\')">💬 عميل</button>' +
          (extractFirstMobile(r.captainPhone) ? '<button type="button" class="icon-btn" title="مراسلة الكابتن على واتساب" onclick="openCaptainWhatsApp(\\'' + r.id + '\\')">🛵 كابتن</button>' : '') +
          '<button type="button" class="icon-btn" title="حذف الصف" style="color:var(--rose);" onclick="deleteCourierRow(\\'' + r.id + '\\')">✕</button>' +
        '</div>' +
      '</td>';
    tbody.appendChild(tr);
  });
}

function getCourierRowsForExport() {
  const { filtered } = getFilteredCourierRows();
  const sel = filtered.filter(r => r.selected !== false);
  return sel.length ? sel : filtered;
}

function copyCourierTableTsv() {
  const list = getCourierRowsForExport();
  if (!list.length) {
    showToast('⚠️ لا توجد شحنات لنسخها!', '#dc2626');
    return;
  }
  const lines = [
    ['تاريخ الإرسال', 'اسم المستلم', 'رقم الهاتف', 'المبلغ المطلوب ', 'رقم الكابتن', 'sales'].join('\\t')
  ];
  for (const r of list) {
    lines.push([
      r.sentDate || '',
      r.receiverName || '',
      r.receiverPhone || '',
      Number(r.codAmount) || 0,
      r.captainPhone || '',
      r.sales || resolveOrderSalesName(r) || ''
    ].join('\\t'));
  }
  navigator.clipboard.writeText(lines.join('\\n')).then(() => {
    showToast('📋 تم نسخ جدول تسليم المناديب (6 أعمدة + sales • ' + list.length + ' شحنة) — جاهز للصق في إكسيل!', '#4f46e5');
  }).catch(() => {});
}

function applyCourierExcelStyling(wb) {
  if (!XLSX || !XLSX.CFB) return null;
  const rawBuf = XLSX.write(wb, { type: 'array', bookType: 'xlsx' });
  const u8 = new Uint8Array(rawBuf);
  const pkg = XLSX.CFB.read(u8, { type: 'array' });
  const stylesEntry = XLSX.CFB.find(pkg, '/xl/styles.xml');
  const sheetEntry = XLSX.CFB.find(pkg, '/xl/worksheets/sheet1.xml');
  if (!stylesEntry || !sheetEntry) return null;

  const dec = new TextDecoder('utf-8');
  const enc = new TextEncoder();
  let stylesXml = dec.decode(new Uint8Array(stylesEntry.content));
  let sheetXml = dec.decode(new Uint8Array(sheetEntry.content));

  const fontsXml =
    '<fonts count="3">' +
      '<font><sz val="11"/><color rgb="FF0F172A"/><name val="Calibri"/><family val="2"/></font>' +
      '<font><b/><sz val="12"/><color rgb="FFFFFFFF"/><name val="Calibri"/><family val="2"/></font>' +
      '<font><b/><sz val="11"/><color rgb="FF065F46"/><name val="Calibri"/><family val="2"/></font>' +
    '</fonts>';

  const fillsXml =
    '<fills count="5">' +
      '<fill><patternFill patternType="none"/></fill>' +
      '<fill><patternFill patternType="gray125"/></fill>' +
      '<fill><patternFill patternType="solid"><fgColor rgb="FF1E3A5F"/><bgColor indexed="64"/></patternFill></fill>' +
      '<fill><patternFill patternType="solid"><fgColor rgb="FFF8FAFC"/><bgColor indexed="64"/></patternFill></fill>' +
      '<fill><patternFill patternType="solid"><fgColor rgb="FFFFFFFF"/><bgColor indexed="64"/></patternFill></fill>' +
    '</fills>';

  const bordersXml =
    '<borders count="2">' +
      '<border><left/><right/><top/><bottom/><diagonal/></border>' +
      '<border>' +
        '<left style="thin"><color rgb="FFCBD5E1"/></left>' +
        '<right style="thin"><color rgb="FFCBD5E1"/></right>' +
        '<top style="thin"><color rgb="FFCBD5E1"/></top>' +
        '<bottom style="thin"><color rgb="FFCBD5E1"/></bottom>' +
        '<diagonal/>' +
      '</border>' +
    '</borders>';

  const cellXfsXml =
    '<cellXfs count="6">' +
      '<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/>' +
      '<xf numFmtId="0" fontId="1" fillId="2" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center" wrapText="1"/></xf>' +
      '<xf numFmtId="0" fontId="0" fillId="4" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center" wrapText="1"/></xf>' +
      '<xf numFmtId="0" fontId="0" fillId="3" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center" wrapText="1"/></xf>' +
      '<xf numFmtId="0" fontId="2" fillId="4" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1" applyNumberFormat="1"><alignment horizontal="center" vertical="center"/></xf>' +
      '<xf numFmtId="0" fontId="2" fillId="3" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1" applyNumberFormat="1"><alignment horizontal="center" vertical="center"/></xf>' +
    '</cellXfs>';

  stylesXml = stylesXml
    .replace(/<fonts count="\\d+">[\\s\\S]*?<\\/fonts>/, fontsXml)
    .replace(/<fills count="\\d+">[\\s\\S]*?<\\/fills>/, fillsXml)
    .replace(/<borders count="\\d+">[\\s\\S]*?<\\/borders>/, bordersXml)
    .replace(/<cellXfs count="\\d+">[\\s\\S]*?<\\/cellXfs>/, cellXfsXml);

  // Freeze top header row while keeping RTL view
  sheetXml = sheetXml.replace(
    /<sheetView([^>]*?)\\/>/,
    '<sheetView$1><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView>'
  );

  // Apply crisp per-cell styles (header = 1, even data = 2/4, odd zebra = 3/5)
  sheetXml = sheetXml.replace(/<c r="([A-Z]+)(\\d+)"(?:\\s+s="\\d+")?/g, function (_m, col, rowStr) {
    const rowNum = Number(rowStr);
    if (rowNum === 1) return '<c r="' + col + rowStr + '" s="1"';
    const isOddZebra = (rowNum % 2) === 1;
    if (col === 'D') return '<c r="' + col + rowStr + '" s="' + (isOddZebra ? '5' : '4') + '"';
    return '<c r="' + col + rowStr + '" s="' + (isOddZebra ? '3' : '2') + '"';
  });

  const newStylesBytes = enc.encode(stylesXml);
  stylesEntry.content = newStylesBytes;
  stylesEntry.size = newStylesBytes.length;

  const newSheetBytes = enc.encode(sheetXml);
  sheetEntry.content = newSheetBytes;
  sheetEntry.size = newSheetBytes.length;

  return new Uint8Array(XLSX.CFB.write(pkg, { type: 'array', fileType: 'zip', compression: true }));
}

function buildCourierExportWorkbookData(list) {
  // Exact 6 columns matching user layout screenshot (RTL A -> F):
  // A: تاريخ الإرسال | B: اسم المستلم | C: رقم الهاتف | D: المبلغ المطلوب  | E: رقم الكابتن | F: sales
  const headers = ['تاريخ الإرسال', 'اسم المستلم', 'رقم الهاتف', 'المبلغ المطلوب ', 'رقم الكابتن', 'sales'];
  const aoa = [headers];

  list.forEach(r => {
    const resolvedSales = r.sales || resolveOrderSalesName(r) || '';
    aoa.push([
      String(r.sentDate || ''),
      String(r.receiverName || ''),
      String(r.receiverPhone || ''),
      Number(r.codAmount) || 0,
      String(r.captainPhone || ''),
      String(resolvedSales)
    ]);
  });

  const wb = XLSX.utils.book_new();
  wb.Workbook = { Views: [{ RTL: true }] };
  const ws = XLSX.utils.aoa_to_sheet(aoa);
  ws['!views'] = [{ rightToLeft: true }];

  // Enforce exact cell types: A,B,C,E,F as text ('s'), D (COD) as number ('n')
  const colMax = headers.map(h => h.length);
  for (let rowIdx = 1; rowIdx < aoa.length; rowIdx++) {
    const rNum = rowIdx + 1;
    const rowVals = aoa[rowIdx];
    for (let c = 0; c < 6; c++) {
      const len = String(rowVals[c] ?? '').length;
      if (len > colMax[c]) colMax[c] = len;
    }
    if (ws['A' + rNum]) ws['A' + rNum].t = 's';
    if (ws['B' + rNum]) ws['B' + rNum].t = 's';
    if (ws['C' + rNum]) {
      ws['C' + rNum].t = 's';
      ws['C' + rNum].v = String(rowVals[2] || '');
    }
    if (ws['D' + rNum]) {
      ws['D' + rNum].t = 'n';
      ws['D' + rNum].v = Number(rowVals[3]) || 0;
    }
    if (ws['E' + rNum]) {
      ws['E' + rNum].t = 's';
      ws['E' + rNum].v = String(rowVals[4] || '');
    }
    if (ws['F' + rNum]) {
      ws['F' + rNum].t = 's';
      ws['F' + rNum].v = String(rowVals[5] || '');
    }
  }

  // Generous Arabic-friendly column widths and vertical row spacing matching screenshot
  ws['!cols'] = [
    { wch: Math.max(25, Math.ceil(colMax[0] * 1.15) + 6) },
    { wch: Math.max(30, Math.ceil(colMax[1] * 1.30) + 8) },
    { wch: Math.max(18, colMax[2] + 6) },
    { wch: Math.max(20, Math.ceil(colMax[3] * 1.20) + 6) },
    { wch: Math.max(36, colMax[4] + 8) },
    { wch: Math.max(18, Math.ceil(colMax[5] * 1.25) + 6) }
  ];
  ws['!rows'] = [{ hpt: 32 }];
  for (let i = 0; i < list.length; i++) {
    ws['!rows'].push({ hpt: 25 });
  }
  if (list.length > 0) {
    ws['!autofilter'] = { ref: 'A1:F' + (list.length + 1) };
  }

  XLSX.utils.book_append_sheet(wb, ws, 'Worksheet');
  let bytes = null;
  try { bytes = applyCourierExcelStyling(wb); } catch (e) { bytes = null; }
  return { wb, bytes };
}

function triggerXlsxBytesDownload(bytes, filename) {
  const blob = new Blob([bytes], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => {
    try { document.body.removeChild(a); } catch (e) {}
    URL.revokeObjectURL(url);
  }, 1500);
}

function exportCourierSheetExcel() {
  const list = getCourierRowsForExport();
  if (!list.length) {
    showToast('⚠️ لا توجد شحنات لتصديرها! ارفع شيت شركة الشحن أولاً.', '#dc2626');
    return;
  }

  const { wb, bytes } = buildCourierExportWorkbookData(list);

  const now = new Date();
  const timeStamp = getLocalDateStr(now) + '_' + now.toTimeString().slice(0, 8).replace(/:/g, '-');
  const filename = 'شيت_تسليم_مناديب_' + timeStamp + '.xlsx';

  if (bytes) {
    triggerXlsxBytesDownload(bytes, filename);
  } else {
    XLSX.writeFile(wb, filename);
  }
  showToast('📥 تم تحميل (' + filename + ') بالـ 6 أعمدة شاملة عمود sales بتنسيق إكسيل احترافي!', '#059669');
}

function exportCourierSheetCsv() {
  const list = getCourierRowsForExport();
  if (!list.length) {
    showToast('⚠️ لا توجد شحنات لتصديرها!', '#dc2626');
    return;
  }
  const csvEsc = v => {
    const s = String(v ?? '');
    return /[",\\r\\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  };
  const lines = [
    ['تاريخ الإرسال', 'اسم المستلم', 'رقم الهاتف', 'المبلغ المطلوب ', 'رقم الكابتن', 'sales'].map(csvEsc).join(',')
  ];
  list.forEach(r => {
    lines.push([
      r.sentDate || '',
      r.receiverName || '',
      r.receiverPhone || '',
      Number(r.codAmount) || 0,
      r.captainPhone || '',
      r.sales || resolveOrderSalesName(r) || ''
    ].map(csvEsc).join(','));
  });
  const blob = new Blob(['\\uFEFF' + lines.join('\\r\\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const now = new Date();
  const timeStamp = getLocalDateStr(now) + '_' + now.toTimeString().slice(0, 8).replace(/:/g, '-');
  const filename = 'شيت_تسليم_مناديب_' + timeStamp + '.csv';
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => {
    try { document.body.removeChild(a); } catch (e) {}
    URL.revokeObjectURL(url);
  }, 1200);
  showToast('📄 تم تحميل ملف CSV (' + filename + ') بنجاح!', '#059669');
}

// ================= SETTLEMENT / REQUEST SHEET ENGINE (شيت التوريد والتسويات) =================
const DEFAULT_RETURNS_RAW_HEADERS = [
  'الكود', 'الراسل الفرعى', 'الفرع', 'الكابتن', 'اسم المستلم', 'رقم هاتف المستلم',
  'اسم الدولة', 'اسم المحافظة', 'اسم المدينة', 'اسم المنطقة', 'العنوان',
  'اجمالى المبلغ المطلوب تحصيله', 'تكلفة الشحن', 'المبلغ المطلوب توريده لك ',
  'نوع المرتجع', 'سبب المرتجع', 'ملاحظات حول التسليم', 'رقم الفاتورة', 'تاريخ الانشاء', 'المحتوي العائد'
];
const DEFAULT_TRX_RAW_HEADERS = [
  'الكود', 'النوع', 'السبب', 'القيمة', 'كود المختص به', 'الملاحظات', 'انشئ بواسطة', 'تاريخ الإنشاء'
];

let settlementState = {
  sourceFileName: '',
  deliveredRows: [],
  returnRows: [],
  trxRows: [],
  rawReturnsHeaders: null,
  rawReturnsAoa: null,
  rawTrxAoa: null
};
let activeSettlementTab = 'delivered';

function roundMoney2(val) {
  const n = Number(val);
  if (!isFinite(n)) return 0;
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

function parseSettleNum(val) {
  if (val === null || val === undefined || val === '' || val === '-') return 0;
  if (typeof val === 'number') return isFinite(val) ? val : 0;
  const cleaned = String(val).replace(/,/g, '').trim();
  const n = Number(cleaned);
  return isFinite(n) ? n : 0;
}

function normSettleHeader(k) {
  return String(k || '')
    .trim()
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/\\s+/g, ' ');
}

function getSettleField(rowObj, aliases) {
  if (!rowObj || typeof rowObj !== 'object') return undefined;
  for (const a of aliases) {
    if (rowObj[a] !== undefined && rowObj[a] !== '') return rowObj[a];
  }
  const normTargets = aliases.map(normSettleHeader);
  for (const key of Object.keys(rowObj)) {
    const nk = normSettleHeader(key);
    if (normTargets.includes(nk) && rowObj[key] !== undefined && rowObj[key] !== '') {
      return rowObj[key];
    }
  }
  return undefined;
}

function updateSettlementBadgeCount() {
  const el = document.getElementById('settlementsTotalCountBadge');
  if (!el) return;
  const delCount = Array.isArray(settlementState.deliveredRows) ? settlementState.deliveredRows.length : 0;
  const retCount = Array.isArray(settlementState.returnRows) ? settlementState.returnRows.length : 0;
  el.textContent = delCount || retCount || 0;
}

function parseRawSettlementDeliveredRow(r) {
  const rawCode = getSettleField(r, ['الكود', 'كود الشحنة', 'كود']);
  const rawName = getSettleField(r, ['اسم المستلم', 'اسم المستلم*', 'العميل', 'المستلم']);
  const rawPhone = getSettleField(r, ['رقم هاتف المستلم', 'رقم الهاتف', 'رقم المستلم*', 'التليفون']);

  const codeStr = (rawCode !== undefined && rawCode !== null && String(rawCode).trim() !== '' && String(rawCode).trim() !== '-')
    ? String(rawCode).trim().replace(/\\.0+$/, '')
    : '';
  const receiverName = String(rawName ?? '').trim();
  let receiverPhone = '';
  if (rawPhone !== undefined && rawPhone !== null && String(rawPhone).trim() !== '' && String(rawPhone).trim() !== '-') {
    receiverPhone = formatPhone(rawPhone) || String(rawPhone).trim();
  }

  // Skip empty rows or bottom SUM summary rows
  if (!codeStr && !receiverName && !receiverPhone) return null;

  const rawCod = getSettleField(r, ['اجمالى المبلغ المطلوب تحصيله', 'إجمالي المبلغ المطلوب تحصيله', 'المبلغ المطلوب تحصيله', 'المبلغ المطلوب تحصيله*']);
  const rawShip = getSettleField(r, ['تكلفة الشحن', 'اجمالي تكلفة الشحن', 'مصاريف الشحن']);
  const rawNet = getSettleField(r, ['المبلغ المطلوب توريده لك ', 'المبلغ المطلوب توريده لك', 'صافى المبلغ', 'صافي التوريد']);
  const rawInv = getSettleField(r, ['رقم الفاتورة', 'الفاتورة']);

  const codAmount = roundMoney2(parseSettleNum(rawCod));
  const shippingFee = roundMoney2(parseSettleNum(rawShip));
  const netPayout = rawNet !== undefined ? roundMoney2(parseSettleNum(rawNet)) : roundMoney2(codAmount - shippingFee);
  const inv = (rawInv !== undefined && rawInv !== null && String(rawInv).trim() !== '')
    ? String(rawInv).trim().replace(/\\.0+$/, '')
    : '-';

  const gov = String(getSettleField(r, ['اسم المحافظة', 'المحافظة']) ?? '').trim();
  const city = String(getSettleField(r, ['اسم المدينة', 'اسم المنطقة', 'المدينة']) ?? '').trim();
  const branch = String(getSettleField(r, ['الفرع']) ?? '').trim();
  const captain = String(getSettleField(r, ['الكابتن']) ?? '').trim();
  const content = String(getSettleField(r, ['محتوى الشحنة', 'محتوى الطلب', 'المحتوى']) ?? '').trim();
  const deliveryNote = String(getSettleField(r, ['ملاحظات حول التسليم', 'ملاحظات']) ?? '').trim();
  const createdAt = formatCourierSentDateTime(getSettleField(r, ['تاريخ الانشاء', 'تاريخ الإنشاء', 'التاريخ']) ?? '');

  return {
    id: 's_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7),
    selected: true,
    code: codeStr,
    receiverName: receiverName,
    receiverPhone: receiverPhone,
    codAmount: codAmount,
    shippingFee: shippingFee,
    netPayout: netPayout,
    inv: inv,
    gov: gov !== '-' ? gov : '',
    city: city !== '-' ? city : '',
    branch: branch !== '-' ? branch : '',
    captain: captain !== '-' ? captain : '',
    content: content !== '-' ? content : '',
    deliveryNote: deliveryNote !== '-' ? deliveryNote : '',
    createdAt: createdAt
  };
}

function parseRawSettlementReturnRow(r) {
  const rawCode = getSettleField(r, ['الكود', 'كود الشحنة']);
  const rawName = getSettleField(r, ['اسم المستلم', 'العميل']);
  const rawPhone = getSettleField(r, ['رقم هاتف المستلم', 'رقم الهاتف']);
  const codeStr = (rawCode !== undefined && rawCode !== null && String(rawCode).trim() !== '' && String(rawCode).trim() !== '-')
    ? String(rawCode).trim().replace(/\\.0+$/, '')
    : '';
  const receiverName = String(rawName ?? '').trim();
  const receiverPhone = (rawPhone !== undefined && rawPhone !== null && String(rawPhone).trim() !== '' && String(rawPhone).trim() !== '-')
    ? (formatPhone(rawPhone) || String(rawPhone).trim())
    : '';
  if (!codeStr && !receiverName && !receiverPhone) return null;

  const shippingFee = roundMoney2(parseSettleNum(getSettleField(r, ['تكلفة الشحن'])));
  const rawNet = getSettleField(r, ['المبلغ المطلوب توريده لك ', 'المبلغ المطلوب توريده لك']);
  const netPayout = rawNet !== undefined ? roundMoney2(parseSettleNum(rawNet)) : roundMoney2(-Math.abs(shippingFee));
  const rawInv = getSettleField(r, ['رقم الفاتورة', 'الفاتورة']);
  const inv = (rawInv !== undefined && rawInv !== null && String(rawInv).trim() !== '')
    ? String(rawInv).trim().replace(/\\.0+$/, '')
    : '-';
  const returnType = String(getSettleField(r, ['نوع المرتجع']) ?? '').trim();
  const returnReason = String(getSettleField(r, ['سبب المرتجع', 'سبب الإرجاع']) ?? '').trim();

  return {
    id: 'sr_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7),
    code: codeStr,
    receiverName: receiverName,
    receiverPhone: receiverPhone,
    shippingFee: shippingFee,
    netPayout: netPayout,
    inv: inv,
    returnType: returnType !== '-' ? returnType : '',
    returnReason: returnReason !== '-' ? returnReason : ''
  };
}

function parseRawSettlementTrxRow(r) {
  const rawCode = getSettleField(r, ['الكود']);
  const type = String(getSettleField(r, ['النوع']) ?? '').trim();
  const reason = String(getSettleField(r, ['السبب']) ?? '').trim();
  const amount = roundMoney2(parseSettleNum(getSettleField(r, ['القيمة'])));
  const rawRef = getSettleField(r, ['كود المختص به']);
  const notes = String(getSettleField(r, ['الملاحظات']) ?? '').trim();
  const createdBy = String(getSettleField(r, ['انشئ بواسطة', 'أنشئ بواسطة']) ?? '').trim();
  const createdAt = formatCourierSentDateTime(getSettleField(r, ['تاريخ الإنشاء', 'تاريخ الانشاء']) ?? '');
  if (!rawCode && !type && !reason && !amount) return null;
  return {
    code: rawCode !== undefined && rawCode !== '' ? String(rawCode).trim().replace(/\\.0+$/, '') : '',
    type: type,
    reason: reason,
    amount: amount,
    refCode: rawRef !== undefined && rawRef !== '' ? String(rawRef).trim().replace(/\\.0+$/, '') : '',
    notes: notes,
    createdBy: createdBy,
    createdAt: createdAt
  };
}

function enrichLedgerFromSettlementRows(dRows) {
  let enriched = 0;
  for (const s of dRows) {
    const match = walletTransactions.find(t =>
      (s.inv && s.inv !== '-' && String(t.inv || '') === String(s.inv)) ||
      (s.code && String(t.apiCode || '') === String(s.code)) ||
      (s.receiverPhone && formatPhone(t.customerPhone) === s.receiverPhone && normAr(t.customerName) === normAr(s.receiverName))
    );
    if (match) {
      match.sentStatus = 'sent';
      if (s.code) match.apiCode = s.code;
      if (s.captain && !match.captainName) match.captainName = s.captain;
      match.shipmentState = 'تم التسليم والتوريد';
      enriched++;
    }
  }
  return enriched;
}

async function ingestSettlementWorkbookObjects(payload, forceAppend) {
  const appendMode = forceAppend || !!document.getElementById('settlementAppendModeCheck')?.checked;
  const parsedDel = (payload.rawDelivered || []).map(parseRawSettlementDeliveredRow).filter(Boolean);
  const parsedRet = (payload.rawReturns || []).map(parseRawSettlementReturnRow).filter(Boolean);
  const parsedTrx = (payload.rawTrx || []).map(parseRawSettlementTrxRow).filter(Boolean);

  if (!parsedDel.length && !parsedRet.length && !parsedTrx.length) {
    showToast('⚠️ لم يتم العثور على شحنات أو معاملات صالحة في الملف المرفوع!', '#dc2626');
    return;
  }

  if (appendMode && (settlementState.deliveredRows.length > 0 || settlementState.returnRows.length > 0)) {
    for (const item of parsedDel) {
      const dupIdx = settlementState.deliveredRows.findIndex(x =>
        (item.code && x.code === item.code) ||
        (x.receiverPhone === item.receiverPhone && x.receiverName === item.receiverName && x.inv === item.inv)
      );
      if (dupIdx !== -1) settlementState.deliveredRows[dupIdx] = Object.assign({}, settlementState.deliveredRows[dupIdx], item, { id: settlementState.deliveredRows[dupIdx].id });
      else settlementState.deliveredRows.push(item);
    }
    for (const item of parsedRet) {
      const dupIdx = settlementState.returnRows.findIndex(x => item.code && x.code === item.code);
      if (dupIdx !== -1) settlementState.returnRows[dupIdx] = Object.assign({}, settlementState.returnRows[dupIdx], item, { id: settlementState.returnRows[dupIdx].id });
      else settlementState.returnRows.push(item);
    }
    for (const item of parsedTrx) {
      const dupIdx = settlementState.trxRows.findIndex(x => item.code && x.code === item.code);
      if (dupIdx === -1) settlementState.trxRows.push(item);
    }
  } else {
    settlementState = {
      sourceFileName: payload.fileName || '',
      deliveredRows: parsedDel,
      returnRows: parsedRet,
      trxRows: parsedTrx,
      rawReturnsHeaders: payload.rawReturnsHeaders || DEFAULT_RETURNS_RAW_HEADERS,
      rawReturnsAoa: payload.rawReturnsAoa || [DEFAULT_RETURNS_RAW_HEADERS],
      rawTrxAoa: payload.rawTrxAoa || [DEFAULT_TRX_RAW_HEADERS]
    };
  }

  if (!settlementState.deliveredRows.length && settlementState.returnRows.length) {
    activeSettlementTab = 'returns';
  } else {
    activeSettlementTab = 'delivered';
  }

  SERVER_DB.settlementState = settlementState;
  enrichLedgerFromSettlementRows(parsedDel);
  await saveDatabaseToDisk(true);
  setSettlementTab(activeSettlementTab);
  showToast('✅ تم تعديل وتجهيز شيت التوريد تلقائياً (' + parsedDel.length + ' شحنة مسلّمة' + (parsedRet.length ? ' • ' + parsedRet.length + ' مرتجع' : '') + ') — جاهز للتحميل!', '#059669');
}

async function handleSettlementFileSelect(event) {
  const files = Array.from(event.target.files || []);
  if (!files.length) return;
  await readSettlementFilesList(files);
  event.target.value = '';
}

async function handleSettlementFileDrop(event) {
  const files = Array.from(event.dataTransfer?.files || []);
  if (!files.length) return;
  await readSettlementFilesList(files);
}

async function readSettlementFilesList(files) {
  if (typeof XLSX === 'undefined') {
    showToast('❌ مكتبة قراءة الإكسيل غير محملة', '#dc2626');
    return;
  }
  for (let idx = 0; idx < files.length; idx++) {
    const file = files[idx];
    try {
      const buf = await file.arrayBuffer();
      let wb;
      if (file.name.toLowerCase().endsWith('.csv')) {
        const txt = new TextDecoder('utf-8').decode(new Uint8Array(buf));
        wb = XLSX.read(txt, { type: 'string', raw: true });
      } else {
        wb = XLSX.read(new Uint8Array(buf), { type: 'array' });
      }

      const sNames = wb.SheetNames || [];
      const shipSheetName = sNames.find(n => normSettleHeader(n) === normSettleHeader('الشحنات')) || sNames[0];
      const retSheetName = sNames.find(n => normSettleHeader(n).includes('مرتجع'));
      const trxSheetName = sNames.find(n => normSettleHeader(n).includes('معامل'));

      const wsShip = shipSheetName ? wb.Sheets[shipSheetName] : null;
      const wsRet = retSheetName ? wb.Sheets[retSheetName] : null;
      const wsTrx = trxSheetName ? wb.Sheets[trxSheetName] : null;

      const rawDelivered = wsShip ? XLSX.utils.sheet_to_json(wsShip, { defval: '', raw: true }) : [];
      const rawReturns = wsRet ? XLSX.utils.sheet_to_json(wsRet, { defval: '', raw: true }) : [];
      const rawReturnsAoa = wsRet ? XLSX.utils.sheet_to_json(wsRet, { header: 1, defval: '', raw: true }) : [DEFAULT_RETURNS_RAW_HEADERS];
      const rawTrx = wsTrx ? XLSX.utils.sheet_to_json(wsTrx, { defval: '', raw: true }) : [];
      const rawTrxAoa = wsTrx ? XLSX.utils.sheet_to_json(wsTrx, { header: 1, defval: '', raw: true }) : [DEFAULT_TRX_RAW_HEADERS];

      await ingestSettlementWorkbookObjects({
        fileName: file.name,
        rawDelivered: rawDelivered,
        rawReturns: rawReturns,
        rawReturnsHeaders: (rawReturnsAoa && rawReturnsAoa[0] && rawReturnsAoa[0].length) ? rawReturnsAoa[0] : DEFAULT_RETURNS_RAW_HEADERS,
        rawReturnsAoa: rawReturnsAoa,
        rawTrx: rawTrx,
        rawTrxAoa: rawTrxAoa
      }, idx > 0);
    } catch (err) {
      showToast('❌ خطأ أثناء قراءة الملف ' + file.name + ': ' + err.message, '#dc2626');
    }
  }
}

function openSettlementPasteModal() {
  const ta = document.getElementById('settlementPasteTextarea');
  if (ta) ta.value = '';
  document.getElementById('settlementPasteModal')?.classList.remove('hidden');
  setTimeout(() => ta?.focus(), 60);
}

function closeSettlementPasteModal() {
  document.getElementById('settlementPasteModal')?.classList.add('hidden');
}

async function processPastedSettlementText() {
  const txt = (document.getElementById('settlementPasteTextarea')?.value || '').trim();
  if (!txt) {
    showToast('⚠️ يرجى لصق بيانات الشيت أولاً!', '#dc2626');
    return;
  }
  try {
    const wb = XLSX.read(txt, { type: 'string', raw: true });
    const ws = wb.Sheets[wb.SheetNames[0]];
    const rows = XLSX.utils.sheet_to_json(ws, { defval: '', raw: true });
    if (!rows.length) {
      showToast('⚠️ لم يتم التعرف على أعمدة الشيت — تأكد من لصق سطر العناوين الأول أيضاً!', '#dc2626');
      return;
    }
    closeSettlementPasteModal();
    await ingestSettlementWorkbookObjects({
      fileName: '',
      rawDelivered: rows,
      rawReturns: [],
      rawReturnsHeaders: DEFAULT_RETURNS_RAW_HEADERS,
      rawReturnsAoa: [DEFAULT_RETURNS_RAW_HEADERS],
      rawTrx: [],
      rawTrxAoa: [DEFAULT_TRX_RAW_HEADERS]
    }, false);
  } catch (err) {
    showToast('❌ خطأ في قراءة النص الملصوق: ' + err.message, '#dc2626');
  }
}

function setSettlementTab(tab) {
  activeSettlementTab = tab || 'delivered';
  const map = {
    delivered: 'sfDelivered',
    returns: 'sfReturns',
    transactions: 'sfTransactions'
  };
  Object.entries(map).forEach(([k, id]) => document.getElementById(id)?.classList.toggle('active', k === activeSettlementTab));
  renderSettlementTable();
}

function getFilteredSettlementDeliveredRows() {
  const q = normAr(document.getElementById('sSearchInput')?.value || '');
  const base = Array.isArray(settlementState.deliveredRows) ? settlementState.deliveredRows : [];
  if (!q) return base;
  return base.filter(r => {
    const hay = normAr(
      (r.code || '') + ' ' +
      (r.receiverName || '') + ' ' +
      (r.receiverPhone || '') + ' ' +
      (r.inv || '') + ' ' +
      (r.gov || '') + ' ' +
      (r.city || '') + ' ' +
      (r.captain || '') + ' ' +
      (r.deliveryNote || '')
    );
    return hay.includes(q);
  });
}

function onSettlementFieldEdit(id, field, val) {
  const list = settlementState.deliveredRows || [];
  const item = list.find(r => r.id === id);
  if (!item) return;
  if (field === 'codAmount' || field === 'shippingFee' || field === 'netPayout') {
    item[field] = roundMoney2(parseSettleNum(val));
  } else if (field === 'selected') {
    item.selected = !!val;
  } else {
    item[field] = String(val ?? '').trim();
  }
  SERVER_DB.settlementState = settlementState;
  scheduleDbSave();
  renderSettlementTable();
}

function deleteSettlementRow(id) {
  settlementState.deliveredRows = (settlementState.deliveredRows || []).filter(r => r.id !== id);
  SERVER_DB.settlementState = settlementState;
  saveDatabaseToDisk(true);
  renderSettlementTable();
}

function toggleSelectAllSettlement(checked) {
  const filtered = getFilteredSettlementDeliveredRows();
  const ids = new Set(filtered.map(x => x.id));
  (settlementState.deliveredRows || []).forEach(r => { if (ids.has(r.id)) r.selected = checked; });
  renderSettlementTable();
}

function clearSettlementSheet() {
  const hasAny = (settlementState.deliveredRows && settlementState.deliveredRows.length) ||
                 (settlementState.returnRows && settlementState.returnRows.length) ||
                 (settlementState.trxRows && settlementState.trxRows.length);
  if (!hasAny) return;
  if (!confirm('هل تريد تفريغ شيت التوريد الحالي بالكامل لرفع شيت Request جديد؟')) return;
  settlementState = {
    sourceFileName: '',
    deliveredRows: [],
    returnRows: [],
    trxRows: [],
    rawReturnsHeaders: null,
    rawReturnsAoa: null,
    rawTrxAoa: null
  };
  SERVER_DB.settlementState = settlementState;
  saveDatabaseToDisk(true);
  renderSettlementTable();
  showToast('تم تفريغ شيت التوريد والتسويات', '#475569');
}

function fmtMoneyAr(n) {
  const v = roundMoney2(n);
  return v.toLocaleString('en-US', { minimumFractionDigits: Number.isInteger(v) ? 0 : 2, maximumFractionDigits: 2 });
}

function renderSettlementTable() {
  updateSettlementBadgeCount();
  const delAll = Array.isArray(settlementState.deliveredRows) ? settlementState.deliveredRows : [];
  const retAll = Array.isArray(settlementState.returnRows) ? settlementState.returnRows : [];
  const trxAll = Array.isArray(settlementState.trxRows) ? settlementState.trxRows : [];

  const dz = document.getElementById('settlementDropzone');
  if (dz) {
    dz.style.display = (delAll.length > 0 || retAll.length > 0 || trxAll.length > 0) ? 'none' : '';
  }

  const setCnt = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v; };
  setCnt('scDelivered', delAll.length);
  setCnt('scReturns', retAll.length);
  setCnt('scTransactions', trxAll.length);

  const filteredDel = getFilteredSettlementDeliveredRows();
  const activeDel = filteredDel.filter(r => r.selected !== false);
  const calcDel = activeDel.length ? activeDel : filteredDel;

  const sumCod = roundMoney2(calcDel.reduce((s, r) => s + (Number(r.codAmount) || 0), 0));
  const sumShip = roundMoney2(calcDel.reduce((s, r) => s + (Number(r.shippingFee) || 0), 0));
  const sumNet = roundMoney2(calcDel.reduce((s, r) => s + (Number(r.netPayout) || 0), 0));
  const sumDiff = roundMoney2(sumCod - sumNet);
  const sumExtraFee = roundMoney2(sumDiff - sumShip);

  const sumRetNet = roundMoney2(retAll.reduce((s, r) => s + (Number(r.netPayout) || 0), 0));
  const sumTrxSigned = roundMoney2(trxAll.reduce((s, t) => {
    const isWithdraw = normSettleHeader(t.type).includes('سحب') || normSettleHeader(t.type).includes('خصم');
    const amt = Math.abs(Number(t.amount) || 0);
    return s + (isWithdraw ? -amt : amt);
  }, 0));
  const totalAdjustments = roundMoney2(sumRetNet + sumTrxSigned);
  const netAfterAll = roundMoney2(sumNet + totalAdjustments);

  setCnt('sKpiNetPayout', fmtMoneyAr(sumNet) + ' ج.م');
  setCnt('sKpiDeliveredCountSub', 'إجمالي الشحنات المسلّمة: ' + calcDel.length + ' شحنة' + (settlementState.sourceFileName ? ' • جاهز للتحميل' : ''));
  setCnt('sKpiTotalCod', fmtMoneyAr(sumCod) + ' ج.م');
  setCnt('sKpiSourceFileSub', settlementState.sourceFileName ? ('الملف: ' + settlementState.sourceFileName.slice(0, 38)) : 'قبل خصم الشحن والعمولات');
  setCnt('sKpiTotalDeducted', fmtMoneyAr(sumDiff) + ' ج.م');
  setCnt('sKpiShippingBreakSub', 'تكلفة الشحن: ' + fmtMoneyAr(sumShip) + ' ج • فرق العمولة: ' + fmtMoneyAr(sumExtraFee) + ' ج');
  setCnt('sKpiAdjustments', fmtMoneyAr(totalAdjustments) + ' ج.م');
  setCnt('sKpiNetAfterAdjSub', 'مرتجعات: ' + retAll.length + ' • معاملات: ' + trxAll.length + ' • الصافي بعدهم: ' + fmtMoneyAr(netAfterAll) + ' ج');

  const thead = document.getElementById('settlementTableHead');
  const tbody = document.getElementById('settlementTableBody');
  const tfoot = document.getElementById('settlementTableFoot');
  if (!thead || !tbody || !tfoot) return;

  const esc = s => String(s || '').replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

  if (activeSettlementTab === 'returns') {
    thead.innerHTML =
      '<tr>' +
        '<th style="width:42px;text-align:center;">#</th>' +
        '<th style="width:130px;">الكود (A)</th>' +
        '<th style="width:200px;">اسم المستلم (B)</th>' +
        '<th style="width:145px;">رقم هاتف المستلم (C)</th>' +
        '<th style="width:130px;text-align:center;">تكلفة الشحن (D)</th>' +
        '<th style="width:170px;text-align:center;">المبلغ المطلوب توريده لك (E)</th>' +
        '<th style="width:110px;text-align:center;">رقم الفاتورة (F)</th>' +
        '<th>نوع / سبب المرتجع</th>' +
      '</tr>';
    tfoot.innerHTML = '';
    if (!retAll.length) {
      tbody.innerHTML = '<tr><td colspan="8" style="text-align:center;padding:32px;color:var(--text-muted);font-weight:600;">✅ لا توجد شحنات مرتجعة في هذا الشيت (شيت المرتجعات فارغ).</td></tr>';
      return;
    }
    tbody.innerHTML = retAll.map((r, i) =>
      '<tr>' +
        '<td style="text-align:center;font-weight:700;color:var(--text-muted);">' + (i + 1) + '</td>' +
        '<td style="font-family:monospace;font-weight:700;text-align:center;">' + esc(r.code) + '</td>' +
        '<td style="font-weight:700;">' + esc(r.receiverName) + '</td>' +
        '<td style="font-family:monospace;direction:ltr;text-align:center;font-weight:700;">' + esc(r.receiverPhone) + '</td>' +
        '<td style="text-align:center;font-weight:700;">' + fmtMoneyAr(r.shippingFee) + '</td>' +
        '<td style="text-align:center;font-weight:800;color:var(--rose);">' + fmtMoneyAr(r.netPayout) + '</td>' +
        '<td style="text-align:center;font-weight:700;">' + esc(r.inv) + '</td>' +
        '<td style="font-size:0.8rem;color:var(--text-secondary);">' + esc([r.returnType, r.returnReason].filter(Boolean).join(' — ') || '-') + '</td>' +
      '</tr>'
    ).join('');
    tfoot.innerHTML =
      '<tr class="settlement-total-row">' +
        '<td colspan="5" style="text-align:left;">إجمالي خصم الشحنات المرتجعة (SUM):</td>' +
        '<td style="text-align:center;color:var(--rose);">' + fmtMoneyAr(sumRetNet) + '</td>' +
        '<td colspan="2"></td>' +
      '</tr>';
    return;
  }

  if (activeSettlementTab === 'transactions') {
    thead.innerHTML =
      '<tr>' +
        '<th style="width:42px;text-align:center;">#</th>' +
        '<th style="width:130px;">الكود</th>' +
        '<th style="width:100px;text-align:center;">النوع</th>' +
        '<th style="width:140px;">السبب</th>' +
        '<th style="width:130px;text-align:center;">القيمة</th>' +
        '<th style="width:130px;text-align:center;">كود المختص به</th>' +
        '<th>الملاحظات</th>' +
        '<th style="width:150px;">أنشئ بواسطة</th>' +
        '<th style="width:165px;">تاريخ الإنشاء</th>' +
      '</tr>';
    tfoot.innerHTML = '';
    if (!trxAll.length) {
      tbody.innerHTML = '<tr><td colspan="9" style="text-align:center;padding:32px;color:var(--text-muted);font-weight:600;">ℹ️ لا توجد معاملات إضافية مسجلة في ورقة (المعاملات) بهذا الشيت.</td></tr>';
      return;
    }
    tbody.innerHTML = trxAll.map((t, i) =>
      '<tr>' +
        '<td style="text-align:center;font-weight:700;color:var(--text-muted);">' + (i + 1) + '</td>' +
        '<td style="font-family:monospace;font-weight:700;text-align:center;">' + esc(t.code) + '</td>' +
        '<td style="text-align:center;"><span class="mini-badge badge-warn">' + esc(t.type) + '</span></td>' +
        '<td style="font-weight:700;">' + esc(t.reason) + '</td>' +
        '<td style="text-align:center;font-weight:800;color:var(--amber);">' + fmtMoneyAr(t.amount) + '</td>' +
        '<td style="font-family:monospace;text-align:center;">' + esc(t.refCode) + '</td>' +
        '<td style="font-size:0.82rem;">' + esc(t.notes) + '</td>' +
        '<td style="font-size:0.8rem;color:var(--text-secondary);">' + esc(t.createdBy) + '</td>' +
        '<td style="font-family:monospace;direction:ltr;text-align:center;font-size:0.79rem;">' + esc(t.createdAt) + '</td>' +
      '</tr>'
    ).join('');
    return;
  }

  // Default Tab: DELIVERED SHIPMENTS (Exact 8 Output Columns A..H)
  thead.innerHTML =
    '<tr>' +
      '<th style="width:2.5%;text-align:center;">' +
        '<input type="checkbox" id="settlementSelectAllCheck" checked onchange="toggleSelectAllSettlement(this.checked)" />' +
      '</th>' +
      '<th style="width:2.5%;text-align:center;">#</th>' +
      '<th style="width:8.5%;text-align:center;">الكود (A)</th>' +
      '<th style="width:13.0%;">اسم المستلم (B)</th>' +
      '<th style="width:10.0%;text-align:center;">رقم هاتف المستلم (C)</th>' +
      '<th style="width:10.0%;text-align:center;">اجمالى المبلغ المطلوب تحصيله (D)</th>' +
      '<th style="width:7.5%;text-align:center;">تكلفة الشحن (E)</th>' +
      '<th style="width:10.5%;text-align:center;background:var(--emerald-soft);">المبلغ المطلوب توريده لك (F)</th>' +
      '<th style="width:8.5%;text-align:center;" title="عمود G بدون عنوان في الإكسيل = D - F">=D-F فرق الشحن (G)</th>' +
      '<th style="width:7.0%;text-align:center;">رقم الفاتورة (H)</th>' +
      '<th style="width:15.5%;">تفاصيل وملاحظات</th>' +
      '<th style="width:4.5%;text-align:center;">حذف</th>' +
    '</tr>';

  if (!filteredDel.length) {
    tbody.innerHTML =
      '<tr>' +
        '<td colspan="12" style="text-align:center;padding:36px;color:var(--text-muted);font-weight:600;">' +
          '💰 لا توجد شحنات معروضة حالياً — ارفع شيت <strong>Request_*.xlsx</strong> من الأعلى لتحويله فوراً لنفس تنسيق الشيت المعدّل.' +
        '</td>' +
      '</tr>';
    tfoot.innerHTML = '';
    return;
  }

  tbody.innerHTML = '';
  filteredDel.forEach((r, i) => {
    const tr = document.createElement('tr');
    const rowDiff = roundMoney2((Number(r.codAmount) || 0) - (Number(r.netPayout) || 0));
    const metaBadges = [];
    if (r.gov || r.city) metaBadges.push('<span class="mini-badge badge-info">' + esc([r.gov, r.city].filter(Boolean).join(' • ')) + '</span>');
    if (r.deliveryNote) metaBadges.push('<div class="mini-badge badge-warn" style="margin-top:3px;" title="' + esc(r.deliveryNote) + '">📝 ' + esc(r.deliveryNote.slice(0, 30)) + '</div>');

    tr.innerHTML =
      '<td style="text-align:center;">' +
        '<input type="checkbox" ' + (r.selected !== false ? 'checked' : '') + ' onchange="onSettlementFieldEdit(\\'' + r.id + '\\', \\'selected\\', this.checked)" />' +
      '</td>' +
      '<td style="text-align:center;font-weight:700;color:var(--text-muted);">' + (i + 1) + '</td>' +
      '<td>' +
        '<input class="cell-input" style="direction:ltr;text-align:center;font-family:monospace;font-weight:700;" value="' + esc(r.code) + '" onchange="onSettlementFieldEdit(\\'' + r.id + '\\', \\'code\\', this.value)" />' +
      '</td>' +
      '<td>' +
        '<input class="cell-input" style="font-weight:700;" value="' + esc(r.receiverName) + '" onchange="onSettlementFieldEdit(\\'' + r.id + '\\', \\'receiverName\\', this.value)" />' +
      '</td>' +
      '<td>' +
        '<input class="cell-input" style="direction:ltr;text-align:center;font-family:monospace;font-weight:700;" value="' + esc(r.receiverPhone) + '" onchange="onSettlementFieldEdit(\\'' + r.id + '\\', \\'receiverPhone\\', this.value)" />' +
      '</td>' +
      '<td>' +
        '<input type="number" step="0.01" class="cell-input" style="text-align:center;font-weight:700;" value="' + roundMoney2(r.codAmount) + '" onchange="onSettlementFieldEdit(\\'' + r.id + '\\', \\'codAmount\\', this.value)" />' +
      '</td>' +
      '<td>' +
        '<input type="number" step="0.01" class="cell-input" style="text-align:center;font-weight:700;color:var(--text-secondary);" value="' + roundMoney2(r.shippingFee) + '" onchange="onSettlementFieldEdit(\\'' + r.id + '\\', \\'shippingFee\\', this.value)" />' +
      '</td>' +
      '<td style="background:rgba(16,185,129,0.06);">' +
        '<input type="number" step="0.01" class="cell-input" style="text-align:center;font-weight:800;color:var(--emerald);" value="' + roundMoney2(r.netPayout) + '" onchange="onSettlementFieldEdit(\\'' + r.id + '\\', \\'netPayout\\', this.value)" />' +
      '</td>' +
      '<td style="text-align:center;font-family:monospace;font-weight:800;color:var(--amber);" title="معادلة تلقائية: =D' + (i + 2) + '-F' + (i + 2) + '">' +
        fmtMoneyAr(rowDiff) +
      '</td>' +
      '<td>' +
        '<input class="cell-input" style="text-align:center;font-weight:700;" value="' + esc(r.inv) + '" onchange="onSettlementFieldEdit(\\'' + r.id + '\\', \\'inv\\', this.value)" />' +
      '</td>' +
      '<td>' + (metaBadges.join(' ') || '<span style="color:var(--text-muted);font-size:0.74rem;">-</span>') + '</td>' +
      '<td style="text-align:center;">' +
        '<button type="button" class="icon-btn" title="حذف الصف" style="color:var(--rose);" onclick="deleteSettlementRow(\\'' + r.id + '\\')">✕</button>' +
      '</td>';
    tbody.appendChild(tr);
  });

  const lastRowExcel = calcDel.length + 1;
  tfoot.innerHTML =
    '<tr class="settlement-total-row">' +
      '<td colspan="5" style="text-align:left;">الإجمالي (صف المعادلة بالأسفل مثل الشيت المعدّل):</td>' +
      '<td style="text-align:center;color:var(--sky);">' + fmtMoneyAr(sumCod) + '</td>' +
      '<td style="text-align:center;color:var(--text-secondary);">' + fmtMoneyAr(sumShip) + '</td>' +
      '<td style="text-align:center;color:var(--emerald);font-size:1rem;" title="=SUM(F2:F' + lastRowExcel + ')">' + fmtMoneyAr(sumNet) + '</td>' +
      '<td style="text-align:center;color:var(--amber);">' + fmtMoneyAr(sumDiff) + '</td>' +
      '<td colspan="3" style="font-size:0.76rem;color:var(--text-secondary);">معادلة الخلية F' + (lastRowExcel + 1) + ': <code>=SUM(F2:F' + lastRowExcel + ')</code></td>' +
    '</tr>';
}

function getSettlementDeliveredForExport() {
  const filtered = getFilteredSettlementDeliveredRows();
  const sel = filtered.filter(r => r.selected !== false);
  return sel.length ? sel : filtered;
}

function copySettlementTableTsv() {
  const list = getSettlementDeliveredForExport();
  if (!list.length) {
    showToast('⚠️ لا توجد شحنات لنسخها!', '#dc2626');
    return;
  }
  const lines = [
    ['الكود', 'اسم المستلم', 'رقم هاتف المستلم', 'اجمالى المبلغ المطلوب تحصيله', 'تكلفة الشحن', 'المبلغ المطلوب توريده لك ', '', 'رقم الفاتورة'].join('\\t')
  ];
  let sumNet = 0;
  list.forEach((r, idx) => {
    const rNum = idx + 2;
    const net = roundMoney2(r.netPayout);
    sumNet += net;
    lines.push([
      r.code || '',
      r.receiverName || '',
      r.receiverPhone || '',
      roundMoney2(r.codAmount),
      roundMoney2(r.shippingFee),
      net,
      '=D' + rNum + '-F' + rNum,
      r.inv || '-'
    ].join('\\t'));
  });
  lines.push(['', '', '', '', '', '=SUM(F2:F' + (list.length + 1) + ')', '', ''].join('\\t'));
  navigator.clipboard.writeText(lines.join('\\n')).then(() => {
    showToast('📋 تم نسخ الشيت المعدّل بالمعادلات (' + list.length + ' شحنة) — جاهز للصق في إكسيل!', '#4f46e5');
  }).catch(() => {});
}

function exportSettlementSheetExcel() {
  const list = getSettlementDeliveredForExport();
  const retList = Array.isArray(settlementState.returnRows) ? settlementState.returnRows : [];
  if (!list.length && !retList.length) {
    showToast('⚠️ لا توجد بيانات لتصديرها! ارفع شيت التوريد (Request) أولاً.', '#dc2626');
    return;
  }

  const wb = XLSX.utils.book_new();

  // ---------------- SHEET 1: الشحنات (Exact 8-Column Target Layout A..H) ----------------
  // Row 1: A1=الكود | B1=اسم المستلم | C1=رقم هاتف المستلم | D1=اجمالى المبلغ المطلوب تحصيله | E1=تكلفة الشحن | F1=المبلغ المطلوب توريده لك  | G1=(empty) | H1=رقم الفاتورة
  // Rows 2..N+1: G{r} has formula D{r}-F{r}; Row N+2: F{N+2} has formula SUM(F2:F{N+1})
  const wsShip = {};
  wsShip['A1'] = { t: 's', v: 'الكود' };
  wsShip['B1'] = { t: 's', v: 'اسم المستلم' };
  wsShip['C1'] = { t: 's', v: 'رقم هاتف المستلم' };
  wsShip['D1'] = { t: 's', v: 'اجمالى المبلغ المطلوب تحصيله' };
  wsShip['E1'] = { t: 's', v: 'تكلفة الشحن' };
  wsShip['F1'] = { t: 's', v: 'المبلغ المطلوب توريده لك ' };
  // G1 intentionally left empty to match target workbook 100%
  wsShip['H1'] = { t: 's', v: 'رقم الفاتورة' };

  let sumNet = 0;
  list.forEach((r, idx) => {
    const rNum = idx + 2;
    const codeStr = String(r.code ?? '').trim();
    const cod = roundMoney2(r.codAmount);
    const ship = roundMoney2(r.shippingFee);
    const net = roundMoney2(r.netPayout);
    const diff = roundMoney2(cod - net);
    sumNet = roundMoney2(sumNet + net);
    const invStr = String(r.inv ?? '-').trim();

    wsShip['A' + rNum] = /^\\d+$/.test(codeStr)
      ? { t: 'n', v: Number(codeStr) }
      : { t: 's', v: codeStr };
    wsShip['B' + rNum] = { t: 's', v: String(r.receiverName || '') };
    wsShip['C' + rNum] = { t: 's', v: String(r.receiverPhone || '') };
    wsShip['D' + rNum] = { t: 'n', v: cod };
    wsShip['E' + rNum] = { t: 'n', v: ship };
    wsShip['F' + rNum] = { t: 'n', v: net };
    wsShip['G' + rNum] = { t: 'n', f: 'D' + rNum + '-F' + rNum, v: diff };
    wsShip['H' + rNum] = (invStr !== '' && invStr !== '-' && /^-?\\d+(\\.\\d+)?$/.test(invStr))
      ? { t: 'n', v: Number(invStr) }
      : { t: 's', v: invStr || '-' };
  });

  if (list.length > 0) {
    const lastDataRow = list.length + 1;
    const totalRow = list.length + 2;
    wsShip['F' + totalRow] = {
      t: 'n',
      f: 'SUM(F2:F' + lastDataRow + ')',
      v: roundMoney2(sumNet)
    };
    wsShip['!ref'] = 'A1:H' + totalRow;
  } else {
    wsShip['!ref'] = 'A1:H1';
  }

  // Wide column widths so numbers/dates/codes NEVER display as ##### or XXXX in Excel
  wsShip['!cols'] = [
    { wch: 14 }, // A: الكود
    { wch: 24 }, // B: اسم المستلم
    { wch: 16 }, // C: رقم هاتف المستلم
    { wch: 26 }, // D: اجمالى المبلغ المطلوب تحصيله
    { wch: 14 }, // E: تكلفة الشحن
    { wch: 23 }, // F: المبلغ المطلوب توريده لك
    { wch: 14 }, // G: =D-F
    { wch: 14 }  // H: رقم الفاتورة
  ];
  XLSX.utils.book_append_sheet(wb, wsShip, 'الشحنات');

  // ---------------- SHEET 2: الشحنات المرتجعة ----------------
  const formatReturns = !!document.getElementById('settlementFormatReturnsCheck')?.checked;
  let wsRet;
  if (retList.length > 0 && formatReturns) {
    wsRet = {};
    wsRet['A1'] = { t: 's', v: 'الكود' };
    wsRet['B1'] = { t: 's', v: 'اسم المستلم' };
    wsRet['C1'] = { t: 's', v: 'رقم هاتف المستلم' };
    wsRet['D1'] = { t: 's', v: 'تكلفة الشحن' };
    wsRet['E1'] = { t: 's', v: 'المبلغ المطلوب توريده لك ' };
    wsRet['F1'] = { t: 's', v: 'رقم الفاتورة' };
    let sumRet = 0;
    retList.forEach((r, idx) => {
      const rNum = idx + 2;
      const codeStr = String(r.code ?? '').trim();
      const ship = roundMoney2(r.shippingFee);
      const net = roundMoney2(r.netPayout);
      sumRet = roundMoney2(sumRet + net);
      const invStr = String(r.inv ?? '-').trim();
      wsRet['A' + rNum] = /^\\d+$/.test(codeStr) ? { t: 'n', v: Number(codeStr) } : { t: 's', v: codeStr };
      wsRet['B' + rNum] = { t: 's', v: String(r.receiverName || '') };
      wsRet['C' + rNum] = { t: 's', v: String(r.receiverPhone || '') };
      wsRet['D' + rNum] = { t: 'n', v: ship };
      wsRet['E' + rNum] = { t: 'n', v: net };
      wsRet['F' + rNum] = (invStr !== '' && invStr !== '-' && /^-?\\d+(\\.\\d+)?$/.test(invStr))
        ? { t: 'n', v: Number(invStr) }
        : { t: 's', v: invStr || '-' };
    });
    const lastRetRow = retList.length + 1;
    const totalRetRow = retList.length + 2;
    wsRet['E' + totalRetRow] = { t: 'n', f: 'SUM(E2:E' + lastRetRow + ')', v: roundMoney2(sumRet) };
    wsRet['!ref'] = 'A1:F' + totalRetRow;
    wsRet['!cols'] = [{ wch: 14 }, { wch: 24 }, { wch: 16 }, { wch: 14 }, { wch: 23 }, { wch: 14 }];
  } else {
    const retAoa = (Array.isArray(settlementState.rawReturnsAoa) && settlementState.rawReturnsAoa.length)
      ? settlementState.rawReturnsAoa
      : [settlementState.rawReturnsHeaders || DEFAULT_RETURNS_RAW_HEADERS];
    wsRet = XLSX.utils.aoa_to_sheet(retAoa);
  }
  XLSX.utils.book_append_sheet(wb, wsRet, 'الشحنات المرتجعة');

  // ---------------- SHEET 3: المعاملات ----------------
  const trxAoa = (Array.isArray(settlementState.rawTrxAoa) && settlementState.rawTrxAoa.length)
    ? settlementState.rawTrxAoa
    : [DEFAULT_TRX_RAW_HEADERS];
  const wsTrx = XLSX.utils.aoa_to_sheet(trxAoa);
  wsTrx['!cols'] = [
    { wch: 14 }, { wch: 10 }, { wch: 16 }, { wch: 14 },
    { wch: 14 }, { wch: 38 }, { wch: 18 }, { wch: 22 }
  ];
  XLSX.utils.book_append_sheet(wb, wsTrx, 'المعاملات');

  let baseName = String(settlementState.sourceFileName || '').replace(/\\.(xlsx|xls|csv)$/i, '').trim();
  const now = new Date();
  const stamp = getLocalDateStr(now) + '_' + now.toTimeString().slice(0, 8).replace(/:/g, '-');
  const outName = baseName ? (baseName + '_معدل.xlsx') : ('شيت_توريد_معدل_' + stamp + '.xlsx');

  XLSX.writeFile(wb, outName);
  showToast('📥 تم تحميل (' + outName + ') بنفس التنسيق والمعادلات المطلوبة بالضبط!', '#059669');
}

// ================= TURBO LIVE PORTAL ENGINE (سحب المهمات وشيتات المناديب مباشر من تربو) =================
let turboPortalToken = '';
let turboLiveMissions = [];
let turboMissionDetailsMap = {};
let turboLiveCouriers = [];
let activeTurboLiveSubTab = 'missions';
let activeTurboMissionFilter = 'collection';
let _turboLiveAutoSyncedOnce = false;
let _currentDetailModalMissionId = null;

const TURBO_MISSION_SHIPMENT_KEEP_KEYS = [
  'id', 'code', 'receiver_name', 'receiver', 'receiver_phone', 'phone1',
  'amount_to_collect', 'amount_to_be_collected', 'shipping_cost', 'supplied_amount',
  'invoice_number', 'state_id', 'state_name', 'ai_state', 'city_id', 'city_name',
  'ai_city', 'area_name', 'address', 'landmark', 'branch_name', 'captain_name',
  'captain_notes', 'notes', 'accepted_date', 'created_at', 'status_id',
  'status_slug', 'status_name', 'return_reason_note', 'sub_sender'
];
const TURBO_MISSION_TRX_KEEP_KEYS = [
  'id', 'code', 'type', 'type_value', 'reason', 'amount', 'for_id',
  'notes', 'first_name', 'last_name', 'created_at'
];

function slimTurboMissionDetail(det) {
  if (!det || typeof det !== 'object') return det;
  const slimShipments = (Array.isArray(det.shipments) ? det.shipments : []).map(s => {
    if (!s || typeof s !== 'object') return s;
    const o = {};
    for (let i = 0; i < TURBO_MISSION_SHIPMENT_KEEP_KEYS.length; i++) {
      const k = TURBO_MISSION_SHIPMENT_KEEP_KEYS[i];
      if (s[k] !== undefined && s[k] !== null && s[k] !== '') o[k] = s[k];
    }
    return o;
  });
  const slimTrx = (Array.isArray(det.transactions) ? det.transactions : []).map(t => {
    if (!t || typeof t !== 'object') return t;
    const o = {};
    for (let i = 0; i < TURBO_MISSION_TRX_KEEP_KEYS.length; i++) {
      const k = TURBO_MISSION_TRX_KEEP_KEYS[i];
      if (t[k] !== undefined && t[k] !== null && t[k] !== '') o[k] = t[k];
    }
    return o;
  });
  const reqSlim = det.request ? {
    id: det.request.id,
    amount: det.request.amount
  } : null;
  return {
    id: String(det.id || (reqSlim && reqSlim.id) || ''),
    request: reqSlim,
    request_status_name: det.request_status_name || '',
    shipments: slimShipments,
    transactions: slimTrx,
    summary: det.summary || null,
    cachedAt: det.cachedAt || ''
  };
}

function getTurboPortalCreds() {
  const emailEl = document.getElementById('tlEmailInput');
  const passEl = document.getElementById('tlPasswordInput');
  const email = (emailEl && emailEl.value.trim()) || APP_CONFIG.turboEmail || '';
  const password = (passEl && passEl.value) ? passEl.value : (APP_CONFIG.turboPassword || '');
  return { email, password };
}

function restoreTurboLiveCacheFromDb() {
  let migrated = false;
  if (SERVER_DB.turboLiveCache && typeof SERVER_DB.turboLiveCache === 'object') {
    const c = SERVER_DB.turboLiveCache;
    if (Array.isArray(c.missions) && c.missions.length) turboLiveMissions = c.missions;
    if (c.missionDetailsMap && typeof c.missionDetailsMap === 'object') {
      const nextMap = {};
      for (const [k, d] of Object.entries(c.missionDetailsMap)) {
        if (!d) continue;
        const firstShKeys = (Array.isArray(d.shipments) && d.shipments[0]) ? Object.keys(d.shipments[0]).length : 0;
        const reqKeys = d.request ? Object.keys(d.request).length : 0;
        if (firstShKeys > 36 || reqKeys > 4) {
          nextMap[k] = slimTurboMissionDetail(d);
          migrated = true;
        } else {
          nextMap[k] = d;
        }
      }
      turboMissionDetailsMap = nextMap;
      if (migrated) SERVER_DB.turboLiveCache.missionDetailsMap = nextMap;
    }
    if (Array.isArray(c.couriers) && c.couriers.length) turboLiveCouriers = c.couriers;
    if (c.token) turboPortalToken = c.token;
  }
  return migrated;
}

function saveTurboLiveCacheToDb() {
  SERVER_DB.turboLiveCache = {
    updatedAt: new Date().toISOString(),
    token: turboPortalToken,
    missions: turboLiveMissions,
    missionDetailsMap: turboMissionDetailsMap,
    couriers: turboLiveCouriers
  };
  updateTurboLiveBadgeCount();
  scheduleDbSave();
}

function updateTurboLiveBadgeCount() {
  const colMissions = turboLiveMissions.filter(m => isCollectionMission(m));
  const badge = document.getElementById('turboLiveTotalCountBadge');
  if (badge) {
    badge.textContent = colMissions.length || turboLiveMissions.length || 0;
  }
  const subM = document.getElementById('tlSubBadgeMissions');
  if (subM) subM.textContent = turboLiveMissions.length;
  const subC = document.getElementById('tlSubBadgeCouriers');
  if (subC) subC.textContent = turboLiveCouriers.length;
}

function isCollectionMission(m) {
  if (!m) return false;
  const t = String(m.type || '');
  return t.includes('تحصيل') || Number(m.amount) > 0;
}

function toggleTurboCredsBar() {
  const bar = document.getElementById('tlCredsBar');
  if (!bar) return;
  const emailEl = document.getElementById('tlEmailInput');
  const passEl = document.getElementById('tlPasswordInput');
  if (emailEl && !emailEl.value) emailEl.value = APP_CONFIG.turboEmail || '';
  if (passEl) {
    passEl.placeholder = APP_CONFIG.hasTurboPassword ? '•••••••• (محفوظ على السيرفر — اتركه فارغاً)' : '••••••••';
  }
  bar.classList.toggle('hidden');
}

async function saveAndLoginTurboPortal() {
  const { email, password } = getTurboPortalCreds();
  if (email) APP_CONFIG.turboEmail = email;
  if (password) APP_CONFIG.turboPassword = password;
  else delete APP_CONFIG.turboPassword;
  await saveCurrentConfig();
  document.getElementById('tlCredsBar')?.classList.add('hidden');
  await syncAllFromTurboPortal(false);
}

function setTurboLiveSubTab(sub) {
  activeTurboLiveSubTab = sub === 'couriers' ? 'couriers' : 'missions';
  const isM = activeTurboLiveSubTab === 'missions';
  document.getElementById('tlSubBtnMissions')?.classList.toggle('active', isM);
  document.getElementById('tlSubBtnCouriers')?.classList.toggle('active', !isM);
  document.getElementById('tlMissionsBulkActions')?.classList.toggle('hidden', !isM);
  document.getElementById('tlCouriersBulkActions')?.classList.toggle('hidden', isM);
  document.getElementById('tlMissionsFilterRow')?.classList.toggle('hidden', !isM);
  document.getElementById('tlCouriersFilterRow')?.classList.toggle('hidden', isM);
  document.getElementById('tlMissionsTableCard')?.classList.toggle('hidden', !isM);
  document.getElementById('tlCouriersTableCard')?.classList.toggle('hidden', isM);
  if (isM) renderTurboMissionsTable();
  else renderTurboLiveCouriersTable();
}

function setTurboMissionFilter(f) {
  activeTurboMissionFilter = f || 'collection';
  const map = {
    collection: 'tmfCollection',
    all: 'tmfAll',
    returns: 'tmfReturns',
    delivered: 'tmfDelivered',
    pending: 'tmfPending'
  };
  Object.entries(map).forEach(([k, id]) => document.getElementById(id)?.classList.toggle('active', k === activeTurboMissionFilter));
  renderTurboMissionsTable();
}

async function initTurboLiveViewOnOpen() {
  const emailEl = document.getElementById('tlEmailInput');
  const passEl = document.getElementById('tlPasswordInput');
  if (emailEl && !emailEl.value) emailEl.value = APP_CONFIG.turboEmail || '';
  if (passEl && APP_CONFIG.hasTurboPassword) {
    passEl.placeholder = '•••••••• (محفوظ على السيرفر)';
  }

  renderTurboLiveKpis();
  renderTurboMissionsTable();
  renderTurboLiveCouriersTable();

  if (!_turboLiveAutoSyncedOnce) {
    _turboLiveAutoSyncedOnce = true;
    const cachedAtMs = Date.parse(SERVER_DB.turboLiveCache?.updatedAt || '') || 0;
    const cacheFresh = turboLiveMissions.length > 0 && cachedAtMs > 0 && (Date.now() - cachedAtMs) < 120000;
    if (cacheFresh) {
      const badge = document.getElementById('tlAuthBadge');
      if (badge) {
        badge.className = 'mini-badge badge-ok';
        badge.textContent = '⚡ بيانات محفوظة حديثة (' + turboLiveMissions.length + ' مهمة • ' + turboLiveCouriers.length + ' شحنة مناديب)';
      }
      return;
    }
    await sleepMs(20);
    await syncAllFromTurboPortal(true);
  }
}

async function ensureDirectTurboToken(email, password, forceRefresh) {
  if (!forceRefresh && turboPortalToken) return turboPortalToken;
  if (!email || !password) throw new Error('يرجى إدخال بيانات دخول حساب تربو أو تشغيل السيرفر المحلي');
  const r = await fetch('https://platform.turbo.info/api/client/login2', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Accept': 'application/json', 'lang': 'ar' },
    body: JSON.stringify({ email, password, acceptTerms: true })
  });
  const j = await r.json();
  const tok = j?.data?.access_token || '';
  if (!tok) throw new Error(j?.message || 'تعذر تسجيل الدخول في تربو');
  turboPortalToken = tok;
  return tok;
}

let _deferredMiningTimer = null;
function scheduleDeferredTurboMining() {
  clearTimeout(_deferredMiningTimer);
  _deferredMiningTimer = setTimeout(async () => {
    try {
      if (typeof minePlacesFromTurboLiveAsync === 'function') {
        const turboLearned = await minePlacesFromTurboLiveAsync();
        if (turboLearned > 0) scheduleDbSave();
      } else if (typeof minePlacesFromTurboLive === 'function') {
        const turboLearned = minePlacesFromTurboLive(true);
        if (turboLearned > 0) scheduleDbSave();
      }
    } catch (e) {}
  }, 60);
}

async function fetchTurboPortalMissions(silent) {
  const { email, password } = getTurboPortalCreds();
  let missions = null;

  try {
    const resp = await fetchWithTimeout(API_BASE + '/api/turbo-portal/missions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password, token: turboPortalToken, page: 1, perPage: 100 })
    }, 25000);
    if (resp.ok) {
      const data = await resp.json();
      if (data && data.success && Array.isArray(data.missions)) {
        if (data.token) turboPortalToken = data.token;
        missions = data.missions;
      } else if (data && data.error) {
        throw new Error(data.error);
      }
    }
  } catch (e) {
    // Fallback to direct browser fetch if local C# route is not reachable
  }

  if (!missions) {
    const tok = await ensureDirectTurboToken(email, password, false);
    const directRes = await fetch('https://platform.turbo.info/api/client/mission/all?page=1&per_page=100&sort_by=code&sort_order=desc', {
      method: 'POST',
      headers: { 'Authorization': 'Bearer ' + tok, 'Content-Type': 'application/json', 'Accept': 'application/json', 'lang': 'ar' },
      body: JSON.stringify({})
    });
    const directJson = await directRes.json();
    missions = Array.isArray(directJson.feed) ? directJson.feed : [];
  }

  // Preserve selection state
  const prevSel = new Set(turboLiveMissions.filter(x => x.selected).map(x => String(x.id)));
  turboLiveMissions = missions.map(m => Object.assign({}, m, {
    selected: prevSel.has(String(m.id))
  }));

  saveTurboLiveCacheToDb();
  renderTurboLiveKpis();
  renderTurboMissionsTable();
  scheduleDeferredTurboMining();

  // Fast Smart Prefetch: non-blocking pull for uncached/stale collection/delivered missions
  const uncachedColIds = turboLiveMissions
    .filter(m => (isCollectionMission(m) || Number(m.status) === 5) && isMissionDetailStale(m, turboMissionDetailsMap[String(m.id)]))
    .slice(0, 16)
    .map(m => String(m.id));
  if (uncachedColIds.length > 0) {
    fetchTurboMissionDetailsByIds(uncachedColIds, true, { deferSave: false, skipMining: true }).catch(() => {});
  }

  return turboLiveMissions;
}

let _lastTurboDetailErrors = {};

function isMissionDetailStale(mission, det) {
  if (!det || !Array.isArray(det.shipments)) return true;
  if (mission) {
    const mId = String(mission.id || '');
    const detId = String(det.id || '');
    const reqId = det.request && det.request.id != null ? String(det.request.id) : '';
    if (mId && detId && mId !== detId) return true;
    if (mId && reqId && mId !== reqId) return true;

    const mAmt = Number(mission.amount) || 0;
    const dAmt = det.request && det.request.amount != null ? (Number(det.request.amount) || 0) : null;
    if (dAmt !== null && Math.abs(mAmt - dAmt) > 0.5) return true;

    const mSt = normAr(String(mission.status_label || ''));
    const dSt = normAr(String(det.request_status_name || ''));
    if (mSt && dSt && mSt !== dSt) return true;

    if (det.shipments.length === 0 && (Math.abs(mAmt) > 50 || Number(mission.status) === 5)) {
      return true;
    }
  }
  return false;
}

function buildMissionDetailCellHtml(m, det) {
  const esc = s => String(s || '').replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const idStr = String(m.id);
  const stale = det && isMissionDetailStale(m, det);
  const sum = (det && !stale) ? det.summary : null;
  if (sum) {
    const parts = [];
    if (sum.deliveredCount > 0) {
      parts.push('<span class="mini-badge badge-ok">📦 ' + sum.deliveredCount + ' شحنة مسلّمة</span>');
      parts.push('<span class="mini-badge badge-info">إجمالي COD: ' + fmtMoneyAr(sum.sumCod) + ' ج</span>');
      parts.push('<span class="mini-badge badge-warn" title="=D-F فرق الشحن والعمولة">شحن وعمولة: ' + fmtMoneyAr(sum.sumDiff) + ' ج</span>');
    }
    if (sum.returnedCount > 0) {
      parts.push('<span class="mini-badge badge-err">↩️ ' + sum.returnedCount + ' شحنة مرتجعة (' + fmtMoneyAr(sum.sumRetNet) + ' ج)</span>');
    }
    if (sum.trxCount > 0) {
      parts.push('<span class="mini-badge" style="background:var(--primary-soft);color:var(--primary);">💳 ' + sum.trxCount + ' معاملة</span>');
    }
    return '<div style="display:flex;gap:4px;flex-wrap:wrap;align-items:center;">' + (parts.join(' ') || '<span style="color:var(--text-muted);font-size:0.76rem;">لا توجد شحنات</span>') + '</div>';
  }
  return (
    '<button type="button" class="btn btn-glass" style="padding:4px 10px;font-size:0.75rem;" onclick="event.stopPropagation(); fetchTurboMissionDetailsByIds([\\'' + esc(idStr) + '\\'], false)">' +
      (stale ? '🔄 تحديث تفاصيل المهمة' : '🔍 كشف عدد الشحنات والتفاصيل') +
    '</button>'
  );
}

function updateMissionDetailCellsDOM(ids) {
  for (const idStr of ids) {
    const cell = document.getElementById('tmDetailsCell_' + idStr);
    if (!cell) continue;
    const m = turboLiveMissions.find(x => String(x.id) === String(idStr));
    if (m) cell.innerHTML = buildMissionDetailCellHtml(m, turboMissionDetailsMap[String(idStr)]);
  }
}

function commitSingleTurboMissionDetail(rawDet, pendingDomIds, updatedIds) {
  if (!rawDet || !rawDet.id) return false;
  const det = slimTurboMissionDetail(rawDet);
  const detId = String(det.id);
  const reqId = det.request && det.request.id != null ? String(det.request.id) : detId;
  if (detId !== reqId) return false;
  const summary = summarizeTurboMissionDetail(det);
  turboMissionDetailsMap[detId] = Object.assign({}, det, { summary, cachedAt: new Date().toISOString() });
  delete _lastTurboDetailErrors[detId];
  updatedIds.push(detId);
  if (pendingDomIds) pendingDomIds.push(detId);
  return true;
}

async function fetchTurboMissionDetailsByIds(ids, silent, opts) {
  opts = opts || {};
  const cleanIds = (Array.isArray(ids) ? ids : [ids]).map(x => String(x || '').trim()).filter(Boolean);
  if (!cleanIds.length) return [];

  const { email, password } = getTurboPortalCreds();
  let streamOk = false;
  let detailsList = null;
  const updatedIds = [];
  const pendingDomIds = [];
  let rafScheduled = false;
  let doneCount = 0;
  _lastTurboDetailErrors = {};

  const flushDomQueue = () => {
    rafScheduled = false;
    if (!pendingDomIds.length) return;
    const batch = pendingDomIds.splice(0, pendingDomIds.length);
    if (opts.rowOnlyDomUpdate) updateMissionDetailCellsDOM(batch);
  };
  const scheduleDomFlush = () => {
    if (!opts.rowOnlyDomUpdate || rafScheduled) return;
    rafScheduled = true;
    requestAnimationFrame(flushDomQueue);
  };

  try {
    const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const to = ctrl ? setTimeout(() => ctrl.abort(), 120000) : null;
    const resp = await fetch(API_BASE + '/api/turbo-portal/mission-details-stream', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ids: cleanIds, email, password, token: turboPortalToken }),
      signal: ctrl ? ctrl.signal : undefined
    });
    if (to) clearTimeout(to);

    if (resp.ok && resp.body && typeof resp.body.getReader === 'function') {
      streamOk = true;
      detailsList = [];
      const reader = resp.body.getReader();
      const decoder = new TextDecoder('utf-8');
      let buf = '';
      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buf += decoder.decode(value, { stream: true });
        let nlIdx;
        while ((nlIdx = buf.indexOf('\\n')) !== -1) {
          const line = buf.slice(0, nlIdx).trim();
          buf = buf.slice(nlIdx + 1);
          if (!line) continue;
          try {
            const msg = JSON.parse(line);
            if (msg.token) turboPortalToken = msg.token;
            if (msg.type === 'item' && msg.det) {
              if (commitSingleTurboMissionDetail(msg.det, pendingDomIds, updatedIds)) {
                detailsList.push(msg.det);
                doneCount++;
                scheduleDomFlush();
                if (typeof opts.onProgress === 'function') opts.onProgress(doneCount, cleanIds.length, updatedIds.length);
              }
            } else if (msg.type === 'error' && msg.id) {
              _lastTurboDetailErrors[msg.id] = msg.error || 'خطأ في السحب';
              doneCount++;
              if (typeof opts.onProgress === 'function') opts.onProgress(doneCount, cleanIds.length, updatedIds.length);
            }
          } catch (parseErr) {}
        }
      }
      buf += decoder.decode();
      if (buf.trim()) {
        try {
          const msg = JSON.parse(buf.trim());
          if (msg.token) turboPortalToken = msg.token;
          if (msg.type === 'item' && msg.det && commitSingleTurboMissionDetail(msg.det, pendingDomIds, updatedIds)) {
            detailsList.push(msg.det);
            doneCount++;
          } else if (msg.type === 'error' && msg.id) {
            _lastTurboDetailErrors[msg.id] = msg.error || 'خطأ في السحب';
            doneCount++;
          }
        } catch (parseErr) {}
      }
      flushDomQueue();
    } else if (resp.status === 404) {
      const resp2 = await fetchWithTimeout(API_BASE + '/api/turbo-portal/mission-details', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ids: cleanIds, email, password, token: turboPortalToken })
      }, 45000);
      if (resp2.ok) {
        const data = await resp2.json();
        if (data && data.success && Array.isArray(data.details)) {
          if (data.token) turboPortalToken = data.token;
          detailsList = data.details;
          if (data.errors && typeof data.errors === 'object') _lastTurboDetailErrors = data.errors;
        }
      }
    } else if (!resp.ok) {
      const errData = await resp.json().catch(() => ({}));
      cleanIds.forEach(id => { _lastTurboDetailErrors[id] = (errData && errData.error) || ('HTTP ' + resp.status); });
    }
  } catch (e) {
    cleanIds.forEach(id => { _lastTurboDetailErrors[id] = e.message || 'تعذر الاتصال بالسيرفر المحلي'; });
  }

  if (!detailsList) {
    try {
      const tok = await ensureDirectTurboToken(email, password, false);
      detailsList = [];
      const chunkSize = 12;
      for (let i = 0; i < cleanIds.length; i += chunkSize) {
        const chunk = cleanIds.slice(i, i + chunkSize);
        await Promise.all(chunk.map(async id => {
          try {
            const r = await fetch('https://platform.turbo.info/api/client/mission/show?id=' + encodeURIComponent(id), {
              headers: { 'Authorization': 'Bearer ' + tok, 'Accept': 'application/json', 'lang': 'ar' }
            });
            const j = await r.json();
            const p = j.data || j.feed || j;
            if (p && (p.request || p.shipments || p.transactions)) {
              const reqId = p.request && p.request.id != null ? String(p.request.id) : String(id);
              if (reqId === String(id)) {
                detailsList.push({
                  id: String(id),
                  request: p.request || null,
                  request_status_name: p.request_status_name || '',
                  shipments: p.shipments || [],
                  transactions: p.transactions || []
                });
              } else {
                _lastTurboDetailErrors[id] = 'عدم تطابق رقم المهمة المسترجع (' + reqId + ')';
              }
            } else {
              _lastTurboDetailErrors[id] = j?.message || 'استجابة فارغة من سيرفر تربو';
            }
          } catch (err) {
            _lastTurboDetailErrors[id] = err.message || 'خطأ شبكة';
          }
        }));
      }
    } catch (authErr) {
      cleanIds.forEach(id => { _lastTurboDetailErrors[id] = authErr.message || 'فشل المصادقة مع تربو'; });
      detailsList = [];
    }
  }

  if (!streamOk) {
    for (const rawDet of detailsList) {
      commitSingleTurboMissionDetail(rawDet, null, updatedIds);
    }
  }

  if (!opts.deferSave) saveTurboLiveCacheToDb();
  if (!opts.skipMining) scheduleDeferredTurboMining();

  if (opts.rowOnlyDomUpdate && !streamOk) {
    updateMissionDetailCellsDOM(updatedIds);
  } else if (!opts.skipRender && !opts.rowOnlyDomUpdate) {
    renderTurboLiveKpis();
    renderTurboMissionsTable();
  }
  return detailsList;
}

function summarizeTurboMissionDetail(det) {
  const shipments = Array.isArray(det?.shipments) ? det.shipments : [];
  const trx = Array.isArray(det?.transactions) ? det.transactions : [];
  let deliveredCount = 0;
  let returnedCount = 0;
  let sumCod = 0;
  let sumShip = 0;
  let sumNet = 0;
  let sumRetNet = 0;

  for (const s of shipments) {
    const isRet = Number(s.status_id) === 21 ||
      String(s.status_slug || '').includes('return') ||
      String(s.status_name || '').includes('مرتجع');
    if (isRet) {
      returnedCount++;
      sumRetNet = roundMoney2(sumRetNet + (Number(s.supplied_amount) || -(Number(s.shipping_cost) || 0)));
    } else {
      deliveredCount++;
      sumCod = roundMoney2(sumCod + (Number(s.amount_to_collect) || 0));
      sumShip = roundMoney2(sumShip + (Number(s.shipping_cost) || 0));
      sumNet = roundMoney2(sumNet + (Number(s.supplied_amount) || 0));
    }
  }

  return {
    totalShipments: shipments.length,
    deliveredCount,
    returnedCount,
    trxCount: trx.length,
    sumCod,
    sumShip,
    sumNet,
    sumDiff: roundMoney2(sumCod - sumNet),
    sumRetNet
  };
}

async function fetchAllVisibleMissionDetails() {
  const btn = document.getElementById('btnFetchAllMissionCounts');
  const { filtered } = getFilteredTurboMissions();
  if (!filtered.length) {
    showToast('⚠️ لا توجد مهمات معروضة حالياً', '#d97706');
    return;
  }
  const needFetchIds = filtered
    .filter(m => isMissionDetailStale(m, turboMissionDetailsMap[String(m.id)]))
    .map(m => String(m.id));

  if (!needFetchIds.length) {
    renderTurboMissionsTable();
    showToast('⚡ جميع المهمات المعروضة (' + filtered.length + ' مهمة) محملة ومحدثة بالفعل!', '#059669');
    return;
  }

  if (btn) {
    btn.disabled = true;
    btn.textContent = '⏳ السحب الفوري المتدفق (0 / ' + needFetchIds.length + ')...';
  }
  try {
    const res = await fetchTurboMissionDetailsByIds(needFetchIds, true, {
      deferSave: true,
      skipMining: true,
      rowOnlyDomUpdate: true,
      onProgress: (done, total) => {
        if (btn) {
          btn.textContent = '⏳ جاري الكشف الفوري (' + Math.min(total, done) + ' / ' + total + ')...';
        }
      }
    });
    const pulledCount = Array.isArray(res) ? res.length : 0;
    showToast('✅ تم كشف تفاصيل ' + pulledCount + ' مهمة بدون تهنيج (مع تخطي ' + (filtered.length - needFetchIds.length) + ' محفوظة)!', '#059669');
  } catch (e) {
    showToast('❌ تعذر جلب التفاصيل: ' + e.message, '#dc2626');
  } finally {
    renderTurboLiveKpis();
    renderTurboMissionsTable();
    saveTurboLiveCacheToDb();
    scheduleDeferredTurboMining();
    if (btn) {
      btn.disabled = false;
      btn.textContent = '⚡ كشف أعداد وتفاصيل شحنات المهمات';
    }
  }
}

async function fetchTurboLiveCourierShipments(silent, opts) {
  opts = opts || {};
  const btn = document.getElementById('btnRefreshLiveCouriers');
  const statuses = [];
  if (document.getElementById('tlChkOutForDelivery')?.checked !== false) statuses.push('out-for-delivery');
  if (document.getElementById('tlChkDelayedCaptain')?.checked !== false) statuses.push('delayed-with-captain');
  if (document.getElementById('tlChkInProgress')?.checked) statuses.push('kyd-altnfyth');
  if (!statuses.length) statuses.push('out-for-delivery');

  if (btn) {
    btn.disabled = true;
    btn.textContent = '⏳ جاري سحب الشحنات وأرقام الكباتن...';
  }

  const cachedCaptains = {};
  if (!opts.forceFull) {
    for (const c of (Array.isArray(turboLiveCouriers) ? turboLiveCouriers : [])) {
      const cid = String(c?.rawId || '').trim();
      const ph = String(c?.captainPhone || '').trim();
      if (!cid || !c.captainName || !ph || ph === '- -') continue;
      const parts = ph.split(' - ');
      const p1 = (parts[0] && parts[0].trim() !== '-') ? parts[0].trim() : '';
      const p2 = (parts[1] && parts[1].trim() !== '-') ? parts[1].trim() : '';
      if (!p1) continue;
      cachedCaptains[cid] = {
        captain_name: c.captainName || '',
        captain_phone_number_1: p1,
        captain_phone_number_2: p2,
        state_name: c.gov || '',
        branch_name: c.branch || '',
        invoice_number: c.inv || '',
        order_summary: c.content || '',
        sales: c.sales || '',
        delay_reason: c.postponeReason || ''
      };
    }
  }

  const { email, password } = getTurboPortalCreds();
  let rawShipments = null;

  try {
    const resp = await fetchWithTimeout(API_BASE + '/api/turbo-portal/courier-shipments', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        statuses,
        enrichDetails: true,
        maxPages: opts.forceFull ? 5 : (silent ? 1 : 2),
        cachedCaptains,
        email,
        password,
        token: turboPortalToken
      })
    }, 75000);
    if (resp.ok) {
      const data = await resp.json();
      if (data && data.success && Array.isArray(data.shipments)) {
        if (data.token) turboPortalToken = data.token;
        rawShipments = data.shipments;
      }
    }
  } catch (e) {}

  try {
    if (!rawShipments) {
      const tok = await ensureDirectTurboToken(email, password, false);
      const authHeaders = { 'Authorization': 'Bearer ' + tok, 'Content-Type': 'application/json', 'Accept': 'application/json', 'lang': 'ar' };
      rawShipments = [];
      const seen = new Set();
      for (const st of statuses) {
        const r = await fetch('https://platform.turbo.info/api/client/shipments/status/' + encodeURIComponent(st) + '?page=1&per_page=100', {
          method: 'POST',
          headers: authHeaders,
          body: JSON.stringify({})
        });
        const j = await r.json();
        for (const item of (j?.response?.feed || [])) {
          if (item && item.id && !seen.has(String(item.id))) {
            seen.add(String(item.id));
            rawShipments.push(item);
          }
        }
      }
      await Promise.all(rawShipments.map(async item => {
        try {
          const dr = await fetch('https://platform.turbo.info/api/client/order/' + encodeURIComponent(item.id), { headers: authHeaders });
          const dj = await dr.json();
          const sh = dj?.data?.shipment || {};
          if (sh.captain_phone_number_1) item.captain_phone_number_1 = sh.captain_phone_number_1;
          if (sh.captain_phone_number_2) item.captain_phone_number_2 = sh.captain_phone_number_2;
          if (sh.captain_name) item.captain_name = sh.captain_name;
          if (sh.state_name) item.state_name = sh.state_name;
          if (sh.branch_name) item.branch_name = sh.branch_name;
          if (sh.accepted_date) item.accepted_date = sh.accepted_date;
          if (sh.invoice_number) item.invoice_number = sh.invoice_number;
          if (sh.notes) item.notes = sh.notes;
          if (sh.sub_sender) item.sub_sender = sh.sub_sender;
          if (sh.second_client) item.second_client = sh.second_client;
          if (sh.order_summary) item.order_summary = sh.order_summary;
          if (sh.sales) item.sales = sh.sales;
          if (dj?.data?.last_delay) {
            item.delay_reason = dj.data.last_delay.reason || dj.data.last_delay.note || '';
          }
        } catch (err) {}
      }));
    }

    turboLiveCouriers = convertTurboLiveCourierItemsToRows(rawShipments || []);
    refreshSalesFilterSelects();
    saveTurboLiveCacheToDb();
    renderTurboLiveKpis();
    renderTurboLiveCouriersTable();
    if (!silent) {
      showToast('✅ تم سحب ' + turboLiveCouriers.length + ' شحنة جارية مع المناديب بأرقام تليفونات الكباتن من تربو!', '#059669');
    }
  } catch (e) {
    if (!silent) showToast('❌ تعذر سحب شحنات المناديب من تربو: ' + e.message, '#dc2626');
  } finally {
    if (btn) {
      btn.disabled = false;
      btn.textContent = '🔄 سحب شحنات المناديب بأرقام الكباتن الآن';
    }
  }
  return turboLiveCouriers;
}

function formatTurboCaptainPhonePair(p1, p2) {
  const c1 = String(p1 || '').trim();
  const c2 = String(p2 || '').trim();
  if (c1 && c2) return c1 + ' - ' + c2;
  if (c1) return c1 + ' - -';
  if (c2) return c2 + ' - -';
  return '';
}

function convertTurboLiveCourierItemsToRows(rawItems) {
  const salesLookup = getSalesLookupIndexes();
  return (rawItems || []).map((item, idx) => {
    const sentDate = formatCourierSentDateTime(item.accepted_date || item.given_to_captain_date || item.created_at || '');
    const receiverName = String(item.receiver || item.receiver_name || '').replace(/^:+/, '').trim();
    const rawPhone = item.phone1 || item.receiver_phone || item.phone2 || '';
    const receiverPhone = formatPhone(rawPhone) || String(rawPhone || '').trim();
    const codAmount = Number(String(item.amount_to_be_collected ?? item.amount_to_collect ?? 0).replace(/,/g, '')) || 0;
    const captainName = String(item.captain_name || '').trim();
    const captainPhone = formatTurboCaptainPhonePair(
      item.captain_phone_number_1 || item.captain_phone1,
      item.captain_phone_number_2 || item.captain_phone2
    );
    const locParts = String(item.location || '').split('-').map(s => s.trim()).filter(Boolean);
    const gov = String(item.state_name || item.ai_state || locParts[1] || '').trim();
    const branch = String(item.branch_name || item.current_branch_name || '').trim();
    const shipmentState = String(item.status_text || item.client_status_text || 'مسلمة للمندوب').trim();
    const postponeReason = String(item.delay_reason || item.captain_notes || '').trim();
    const turboCode = String(item.code || item.id || '').trim();
    const inv = String(item.invoice_number || '').trim();
    const content = String(item.order_summary || '').trim();
    const sales = resolveOrderSalesName({
      sales: item.sales || '',
      turboCode,
      inv,
      receiverPhone,
      receiverName,
      notes: [item.notes, item.captain_notes, postponeReason].filter(Boolean).join(' '),
      sub_sender: item.sub_sender || item.second_client || '',
      content
    }, salesLookup);
    if (sales) rememberSalesName(sales, true);

    return {
      id: 'tc_' + (item.id || idx) + '_' + Date.now(),
      rawId: String(item.id || ''),
      selected: true,
      sentDate,
      receiverName,
      receiverPhone,
      codAmount,
      captainName,
      captainPhone,
      sales,
      turboCode,
      inv,
      gov,
      branch,
      shipmentState,
      postponeReason,
      address: String(item.address || '').trim(),
      content
    };
  }).filter(r => r.receiverName || r.receiverPhone);
}

async function syncAllFromTurboPortal(silent) {
  const btn = document.getElementById('btnPullAllTurboNow');
  const badge = document.getElementById('tlAuthBadge');
  if (btn) {
    btn.disabled = true;
    btn.textContent = '⏳ جاري السحب المباشر من تربو...';
  }
  if (badge) {
    badge.className = 'mini-badge badge-info';
    badge.textContent = '⏳ جاري الاتصال بحساب تربو...';
  }
  try {
    await Promise.all([
      fetchTurboPortalMissions(true),
      fetchTurboLiveCourierShipments(true)
    ]);
    if (badge) {
      badge.className = 'mini-badge badge-ok';
      badge.textContent = '🟢 متصل ومحدث من تربو (' + turboLiveMissions.length + ' مهمة • ' + turboLiveCouriers.length + ' شحنة مناديب)';
    }
    if (!silent) {
      showToast('☁️ تم سحب ' + turboLiveMissions.length + ' مهمة و ' + turboLiveCouriers.length + ' شحنة مناديب بأرقام الكباتن من تربو بنجاح!', '#059669');
    }
  } catch (e) {
    if (badge) {
      badge.className = 'mini-badge badge-warn';
      badge.textContent = '⚠️ تعذر الاتصال المباشر: ' + (e.message || 'تأكد من الإنترنت');
    }
    if (!silent) {
      showToast('❌ خطأ أثناء السحب من تربو: ' + e.message, '#dc2626');
    }
  } finally {
    if (btn) {
      btn.disabled = false;
      btn.textContent = '🔄 سحب وتحديث المهمات والمناديب من تربو الآن';
    }
  }
}

async function pullTurboCouriersDirectToSheet() {
  showToast('⏳ جاري سحب شحنات المناديب وأرقام الكباتن من تربو مباشرة...', '#0284c7');
  const rows = await fetchTurboLiveCourierShipments(true);
  if (!rows || !rows.length) {
    showToast('⚠️ لم يتم العثور على شحنات مسلمة للمندوب حالياً في حساب تربو', '#d97706');
    return;
  }
  const appendMode = !!document.getElementById('courierAppendModeCheck')?.checked;
  if (appendMode && courierRows.length > 0) {
    for (const item of rows) {
      const dupIdx = courierRows.findIndex(x =>
        (item.turboCode && x.turboCode === item.turboCode) ||
        (x.receiverPhone === item.receiverPhone && x.receiverName === item.receiverName)
      );
      if (dupIdx !== -1) courierRows[dupIdx] = Object.assign({}, courierRows[dupIdx], item, { id: courierRows[dupIdx].id });
      else courierRows.push(Object.assign({}, item));
    }
  } else {
    courierRows = rows.map(r => Object.assign({}, r));
  }
  SERVER_DB.courierRows = courierRows;
  enrichLedgerFromCourierRows(courierRows);
  await saveDatabaseToDisk(true);
  switchMainView('couriers');
  renderCourierTable();
  showToast('✅ تم سحب وتجهيز شيت تسليم المناديب من تربو (' + rows.length + ' شحنة بأرقام الكباتن) — جاهز للتحميل!', '#059669');
}

function sendLiveCouriersToCourierTab(autoDownload) {
  if (!turboLiveCouriers.length) {
    showToast('⚠️ اضغط على سحب شحنات المناديب أولاً', '#d97706');
    return;
  }
  courierRows = turboLiveCouriers.map(r => Object.assign({}, r));
  SERVER_DB.courierRows = courierRows;
  enrichLedgerFromCourierRows(courierRows);
  saveDatabaseToDisk(true);
  if (autoDownload) {
    exportCourierSheetExcel();
  } else {
    switchMainView('couriers');
    renderCourierTable();
    showToast('✅ تم نقل ' + courierRows.length + ' شحنة إلى تابة شيت تسليم مناديب!', '#059669');
  }
}

async function downloadLiveCouriersReadyExcel() {
  if (!turboLiveCouriers.length) {
    await fetchTurboLiveCourierShipments(true);
  }
  if (!turboLiveCouriers.length) {
    showToast('⚠️ لا توجد شحنات مناديب لتحميلها حالياً', '#dc2626');
    return;
  }
  sendLiveCouriersToCourierTab(true);
}

function renderTurboLiveKpis() {
  updateTurboLiveBadgeCount();
  const setCnt = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v; };

  const colMissions = turboLiveMissions.filter(m => isCollectionMission(m));
  const deliveredColMissions = colMissions.filter(m => Number(m.status) !== 6);
  const totalColNet = roundMoney2(deliveredColMissions.reduce((s, m) => s + (Number(m.amount) || 0), 0));
  const latestCol = colMissions[0];

  setCnt('tlKpiCollectionCount', colMissions.length);
  setCnt('tlKpiTotalMissionsSub', 'إجمالي كل المهمات في تربو: ' + turboLiveMissions.length + ' مهمة');
  setCnt('tlKpiCollectionAmount', fmtMoneyAr(totalColNet) + ' ج.م');
  setCnt('tlKpiLatestMissionSub', latestCol
    ? ('آخر مهمة تحصيل: #' + (latestCol.code || latestCol.id) + ' (' + fmtMoneyAr(latestCol.amount) + ' ج)')
    : 'اضغط تحديث لسحب المهمات');

  const totalCourierCod = roundMoney2(turboLiveCouriers.reduce((s, r) => s + (Number(r.codAmount) || 0), 0));
  const outCount = turboLiveCouriers.filter(r => !r.postponeReason && !String(r.shipmentState).includes('مؤجل')).length;
  const delCount = turboLiveCouriers.length - outCount;

  setCnt('tlKpiCourierCount', turboLiveCouriers.length);
  setCnt('tlKpiCourierSub', 'مسلمة للمندوب: ' + outCount + ' • مؤجلة مع المندوب: ' + delCount);
  setCnt('tlKpiCourierCod', fmtMoneyAr(totalCourierCod) + ' ج.م');
}

function getFilteredTurboMissions() {
  const q = normAr(document.getElementById('tmSearchInput')?.value || '');
  let base = [...turboLiveMissions];
  if (q) {
    base = base.filter(m => {
      const hay = normAr(
        String(m.code || m.id || '') + ' ' +
        String(m.key || '') + ' ' +
        String(m.type || '') + ' ' +
        String(m.status_label || '') + ' ' +
        String(m.branch_name || '') + ' ' +
        String(m.amount || '') + ' ' +
        String(m.due_date || '') + ' ' +
        String(m.execution_date || '')
      );
      return hay.includes(q);
    });
  }

  const counts = {
    all: base.length,
    collection: base.filter(m => isCollectionMission(m)).length,
    returns: base.filter(m => !isCollectionMission(m)).length,
    delivered: base.filter(m => Number(m.status) === 5 || String(m.status_label || '').includes('تسليم')).length,
    pending: base.filter(m => Number(m.status) !== 5 && Number(m.status) !== 6).length
  };

  let filtered = base;
  if (activeTurboMissionFilter === 'collection') filtered = base.filter(m => isCollectionMission(m));
  else if (activeTurboMissionFilter === 'returns') filtered = base.filter(m => !isCollectionMission(m));
  else if (activeTurboMissionFilter === 'delivered') filtered = base.filter(m => Number(m.status) === 5 || String(m.status_label || '').includes('تسليم'));
  else if (activeTurboMissionFilter === 'pending') filtered = base.filter(m => Number(m.status) !== 5 && Number(m.status) !== 6);

  return { filtered, counts };
}

function updateTurboMissionSelectionUI() {
  const { filtered } = getFilteredTurboMissions();
  const visibleSelectedCount = filtered.filter(m => m.selected).length;
  const totalSelectedCount = turboLiveMissions.filter(m => m.selected).length;
  const clearBtn = document.getElementById('btnClearMissionSelection');
  const badge = document.getElementById('tmSelectedCountBadge');
  const openBtn = document.getElementById('btnOpenSelectedMissions');
  const dlBtn = document.getElementById('btnDownloadSelectedMissions');
  if (badge) badge.textContent = totalSelectedCount;
  if (clearBtn) clearBtn.classList.toggle('hidden', totalSelectedCount === 0);
  if (openBtn) openBtn.textContent = visibleSelectedCount > 0 ? ('📂 فتح المحدد (' + visibleSelectedCount + ') بالتوريد') : '📂 فتح المحدد بالتوريد';
  if (dlBtn) dlBtn.textContent = visibleSelectedCount > 0 ? ('📥 تحميل المحدد (' + visibleSelectedCount + ') (.xlsx)') : '📥 تحميل المحدد (.xlsx)';
  const selAllEl = document.getElementById('tmSelectAllCheck');
  if (selAllEl) selAllEl.checked = filtered.length > 0 && visibleSelectedCount === filtered.length;
}

function toggleTurboMissionSelect(id, checked) {
  const m = turboLiveMissions.find(x => String(x.id) === String(id));
  if (m) m.selected = !!checked;
  updateTurboMissionSelectionUI();
}

function toggleSelectAllTurboMissions(checked) {
  const { filtered } = getFilteredTurboMissions();
  const ids = new Set(filtered.map(x => String(x.id)));
  turboLiveMissions.forEach(m => { if (ids.has(String(m.id))) m.selected = !!checked; });
  renderTurboMissionsTable();
}

function clearAllTurboMissionSelections() {
  turboLiveMissions.forEach(m => { m.selected = false; });
  renderTurboMissionsTable();
  showToast('⬜ تم مسح تحديد كل المهمات', '#64748b');
}

function onTurboMissionRowClick(event, missionId) {
  if (event && event.target && typeof event.target.closest === 'function') {
    if (event.target.closest('input, button, a, label, select, textarea')) return;
  }
  openTurboMissionDetailModal(missionId);
}

function renderTurboMissionsTable() {
  const tbody = document.getElementById('turboMissionsTableBody');
  if (!tbody) return;

  const { filtered, counts } = getFilteredTurboMissions();
  const setCnt = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v; };
  setCnt('tmcAll', counts.all);
  setCnt('tmcCollection', counts.collection);
  setCnt('tmcReturns', counts.returns);
  setCnt('tmcDelivered', counts.delivered);
  setCnt('tmcPending', counts.pending);
  updateTurboMissionSelectionUI();

  if (!filtered.length) {
    tbody.innerHTML =
      '<tr>' +
        '<td colspan="8" style="text-align:center;padding:38px;color:var(--text-muted);font-weight:700;">' +
          '☁️ لا توجد مهمات معروضة في هذا الفلتر — اضغط على <strong>🔄 سحب وتحديث المهمات والمناديب من تربو الآن</strong> بالأعلى.' +
        '</td>' +
      '</tr>';
    return;
  }

  const esc = s => String(s || '').replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

  tbody.innerHTML = filtered.map((m, i) => {
    const idStr = String(m.id);
    const codeStr = String(m.code || m.id);
    const isCol = isCollectionMission(m);
    const amt = roundMoney2(Number(m.amount) || 0);
    const pickupFee = roundMoney2(Number(m.pickup_cost) || 0);
    const det = turboMissionDetailsMap[idStr];
    const stale = det && isMissionDetailStale(m, det);
    const sum = (det && !stale) ? det.summary : null;

    const typeBadge = isCol
      ? '<span class="mini-badge badge-ok" style="font-size:0.77rem;">💰 ' + esc(m.type || 'تحصيل مبالغ الطرود') + '</span>'
      : '<span class="mini-badge badge-info" style="font-size:0.75rem;">↩️ ' + esc(m.type || 'استلام مرتجعات') + '</span>';

    const stLabel = String(m.status_label || (Number(m.status) === 5 ? 'تم التسليم' : (Number(m.status) === 6 ? 'ملغاة' : 'قيد التنفيذ')));
    const stBadge = Number(m.status) === 5
      ? '<span class="mini-badge badge-ok">✓ ' + esc(stLabel) + '</span>'
      : (Number(m.status) === 6
        ? '<span class="mini-badge badge-err">✕ ' + esc(stLabel) + '</span>'
        : '<span class="mini-badge badge-warn">⏳ ' + esc(stLabel) + '</span>');

    const createdStr = formatCourierSentDateTime(m.created_at || '').slice(0, 16);
    const execStr = formatCourierSentDateTime(m.execution_date || m.due_date || '').slice(0, 16);

    const detailsHtml = buildMissionDetailCellHtml(m, det);

    const rowCls = [
      Number(m.status) === 6 ? 'row-warn' : '',
      'clickable-mission-row',
      _currentDetailModalMissionId === idStr ? 'is-active-mission' : ''
    ].filter(Boolean).join(' ');

    return (
      '<tr class="' + rowCls + '" data-mission-id="' + esc(idStr) + '" onclick="onTurboMissionRowClick(event, \\'' + esc(idStr) + '\\')">' +
        '<td style="text-align:center;">' +
          '<input type="checkbox" ' + (m.selected ? 'checked' : '') + ' onchange="toggleTurboMissionSelect(\\'' + esc(idStr) + '\\', this.checked)" />' +
        '</td>' +
        '<td style="text-align:center;font-weight:700;color:var(--text-muted);">' + (i + 1) + '</td>' +
        '<td style="text-align:center;">' +
          '<div style="font-family:monospace;font-weight:900;font-size:0.95rem;color:var(--primary);cursor:pointer;text-decoration:underline;" onclick="event.stopPropagation(); openTurboMissionDetailModal(\\'' + esc(idStr) + '\\')" title="اضغط لعرض كل الشحنات والتفاصيل داخل المهمة">#' + esc(codeStr) + '</div>' +
          (m.key ? '<div style="font-size:0.71rem;color:var(--text-muted);">كود استلام: ' + esc(m.key) + '</div>' : '') +
        '</td>' +
        '<td>' +
          '<div style="display:flex;flex-direction:column;gap:4px;align-items:flex-start;">' +
            typeBadge +
            stBadge +
          '</div>' +
        '</td>' +
        '<td style="font-size:0.78rem;">' +
          (execStr ? '<div><strong>التنفيذ:</strong> <span style="font-family:monospace;" dir="ltr">' + esc(execStr) + '</span></div>' : '') +
          (createdStr ? '<div style="color:var(--text-muted);">الإنشاء: <span style="font-family:monospace;" dir="ltr">' + esc(createdStr) + '</span></div>' : '') +
          (m.branch_name ? '<div style="color:var(--sky);font-weight:700;margin-top:2px;">🏢 فرع: ' + esc(m.branch_name) + '</div>' : '') +
        '</td>' +
        '<td style="text-align:center;background:rgba(16,185,129,0.05);">' +
          '<div style="font-weight:900;font-size:1rem;color:' + (amt >= 0 ? 'var(--emerald)' : 'var(--rose)') + ';direction:ltr;">' +
            fmtMoneyAr(amt) + ' ج.م' +
          '</div>' +
          (pickupFee > 0 ? '<div style="font-size:0.72rem;color:var(--text-muted);">مصاريف استلام: ' + fmtMoneyAr(pickupFee) + ' ج</div>' : '') +
        '</td>' +
        '<td id="tmDetailsCell_' + esc(idStr) + '">' + detailsHtml + '</td>' +
        '<td style="text-align:center;">' +
          '<div style="display:flex;gap:5px;justify-content:center;flex-wrap:wrap;">' +
            '<button type="button" class="btn btn-emerald" style="padding:5px 10px;font-size:0.76rem;" onclick="event.stopPropagation(); downloadSingleMissionReadyExcel(\\'' + esc(idStr) + '\\')" title="سحب المهمة من تربو وتحميلها فوراً كملف إكسيل متنسق بالـ 8 أعمدة ومعادلة =D2-F2 و =SUM(F)">' +
              '📥 تحميل شيت جاهز (.xlsx)' +
            '</button>' +
            '<button type="button" class="btn btn-primary" style="padding:5px 10px;font-size:0.76rem;" onclick="event.stopPropagation(); openSingleMissionInSettlementTab(\\'' + esc(idStr) + '\\')" title="سحب المهمة وفتحها جاهزة بالتظبيط والمعادلة في تابة شيت التوريد والتسويات">' +
              '⚡ سحب وفتح بالمعادلة' +
            '</button>' +
            '<button type="button" class="btn btn-glass" style="padding:5px 9px;font-size:0.75rem;" onclick="event.stopPropagation(); openTurboMissionDetailModal(\\'' + esc(idStr) + '\\')" title="عرض تفاصيل الشحنات والحركات داخل المهمة">' +
              '👁️ التفاصيل' +
            '</button>' +
          '</div>' +
        '</td>' +
      '</tr>'
    );
  }).join('');
}

function onTurboLiveCourierSalesEdit(origIdx, val) {
  const row = turboLiveCouriers[origIdx];
  if (!row) return;
  const clean = normalizeSalesName(val);
  row.sales = clean;
  if (clean) rememberSalesName(clean, true);
  saveTurboLiveCacheToDb();
}

function renderTurboLiveCouriersTable() {
  const tbody = document.getElementById('turboLiveCouriersTableBody');
  if (!tbody) return;
  const q = normAr(document.getElementById('tlCourierSearchInput')?.value || '');
  const salesFilter = document.getElementById('tlCourierSalesFilter')?.value || '';
  let list = turboLiveCouriers.map((r, origIdx) => {
    if (!r.sales) {
      const resolved = resolveOrderSalesName(r);
      if (resolved) r.sales = resolved;
    }
    return { r, origIdx };
  });
  if (salesFilter === '__UNASSIGNED__') {
    list = list.filter(({ r }) => !r.sales);
  } else if (salesFilter) {
    list = list.filter(({ r }) => normAr(r.sales || '') === normAr(salesFilter));
  }
  if (q) {
    list = list.filter(({ r }) => normAr(
      (r.receiverName || '') + ' ' +
      (r.receiverPhone || '') + ' ' +
      (r.captainName || '') + ' ' +
      (r.captainPhone || '') + ' ' +
      (r.sales || '') + ' ' +
      (r.turboCode || '') + ' ' +
      (r.gov || '') + ' ' +
      (r.branch || '')
    ).includes(q));
  }

  if (!list.length) {
    tbody.innerHTML =
      '<tr>' +
        '<td colspan="10" style="text-align:center;padding:34px;color:var(--text-muted);font-weight:700;">' +
          '🚚 لا توجد شحنات مناديب معروضة — اضغط على <strong>🔄 سحب شحنات المناديب بأرقام الكباتن الآن</strong>.' +
        '</td>' +
      '</tr>';
    return;
  }

  const esc = s => String(s || '').replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

  tbody.innerHTML = list.map(({ r, origIdx }, i) =>
    '<tr class="' + (r.postponeReason ? 'row-warn' : '') + '">' +
      '<td style="text-align:center;font-weight:700;color:var(--text-muted);">' + (i + 1) + '</td>' +
      '<td style="font-family:monospace;direction:ltr;text-align:center;font-size:0.79rem;font-weight:700;">' + esc(r.sentDate) + '</td>' +
      '<td style="font-weight:800;text-align:center;">' + esc(r.receiverName) + '</td>' +
      '<td style="font-family:monospace;direction:ltr;text-align:center;font-weight:700;">' + esc(r.receiverPhone) + '</td>' +
      '<td style="text-align:center;font-weight:900;color:var(--emerald);">' + fmtMoneyAr(r.codAmount) + ' ج</td>' +
      '<td style="font-family:monospace;direction:ltr;text-align:center;font-weight:800;color:var(--primary);">' + esc(r.captainPhone || 'غير مسجل') + '</td>' +
      '<td>' +
        '<input class="cell-input" list="salesRepDatalist" style="text-align:center;font-weight:800;font-size:0.79rem;color:var(--sky);" value="' + esc(r.sales || '') + '" placeholder="سيلز..." onchange="onTurboLiveCourierSalesEdit(' + origIdx + ', this.value)" />' +
      '</td>' +
      '<td>' +
        '<div style="font-weight:700;">🛵 ' + esc(r.captainName || '-') + '</div>' +
        '<div style="font-size:0.73rem;color:var(--text-muted);">' + esc([r.gov, r.branch].filter(Boolean).join(' • ')) + (r.turboCode ? ' • #' + esc(r.turboCode) : '') + '</div>' +
      '</td>' +
      '<td>' +
        '<span class="mini-badge ' + (r.postponeReason ? 'badge-warn' : 'badge-ok') + '">' + esc(r.shipmentState || 'مسلمة للمندوب') + '</span>' +
        (r.postponeReason ? '<div style="font-size:0.73rem;color:var(--amber);font-weight:700;margin-top:3px;">⚠️ ' + esc(r.postponeReason) + '</div>' : '') +
      '</td>' +
      '<td style="text-align:center;">' +
        '<div style="display:flex;gap:4px;justify-content:center;">' +
          '<button type="button" class="icon-btn wa" title="إرسال رقم الكابتن للعميل واتساب" onclick="sendLiveCourierWaToCustomer(' + origIdx + ')">💬</button>' +
        '</div>' +
      '</td>' +
    '</tr>'
  ).join('');
}

function sendLiveCourierWaToCustomer(idx) {
  const r = turboLiveCouriers[idx];
  if (!r || !r.receiverPhone) return;
  const cleanCust = r.receiverPhone.replace(/\\D/g, '');
  const intl = cleanCust.startsWith('0') ? '2' + cleanCust : cleanCust;
  const capMobile = extractFirstMobile(r.captainPhone) || r.captainPhone || 'غير مسجل';
  const msg = 'أهلاً بحضرتك أ/ ' + (r.receiverName || 'العميل') +
    '، شحنتك خرجت للتسليم مع مندوب الشحن كابتن (' + (r.captainName || 'المندوب') + ')' +
    ' ورقم تليفون المندوب للتواصل: ' + capMobile +
    ' — المبلغ المطلوب عند الاستلام: ' + (Number(r.codAmount) || 0) + ' ج.م. شكراً لتعاملك معنا! 🚚✨';
  window.open('https://wa.me/' + intl + '?text=' + encodeURIComponent(msg), '_blank');
}

function convertTurboMissionDetailsToSettlementPayload(detailsArray, fileLabel) {
  const rawDelivered = [];
  const rawReturns = [];
  const rawReturnsAoa = [DEFAULT_RETURNS_RAW_HEADERS];
  const rawTrx = [];
  const rawTrxAoa = [DEFAULT_TRX_RAW_HEADERS];

  for (const det of (detailsArray || [])) {
    const shipments = Array.isArray(det?.shipments) ? det.shipments : [];
    const transactions = Array.isArray(det?.transactions) ? det.transactions : [];

    for (const s of shipments) {
      const cleanName = String(s.receiver_name || s.receiver || '').replace(/^:+/, '').trim();
      const phoneStr = String(s.receiver_phone || s.phone1 || '').trim();
      const codeStr = String(s.code || s.id || '').trim();
      const cod = roundMoney2(Number(s.amount_to_collect ?? s.amount_to_be_collected) || 0);
      const shipFee = roundMoney2(Number(s.shipping_cost) || 0);
      const net = roundMoney2(Number(s.supplied_amount ?? (cod - shipFee)) || 0);
      const inv = (s.invoice_number !== null && s.invoice_number !== undefined && String(s.invoice_number).trim() !== '')
        ? String(s.invoice_number).trim()
        : '-';
      const gov = String(s.state_name || s.ai_state || '').trim();
      const city = String(s.city_name || s.ai_city || '').trim();
      const branch = String(s.branch_name || '').trim();
      const captain = String(s.captain_name || '').trim();
      const note = String(s.captain_notes || s.notes || '').trim();
      const created = String(s.accepted_date || s.created_at || '').trim();

      const isRet = Number(s.status_id) === 21 ||
        String(s.status_slug || '').includes('return') ||
        String(s.status_name || '').includes('مرتجع');

      if (isRet) {
        const retNet = net !== 0 ? net : roundMoney2(-Math.abs(shipFee));
        rawReturns.push({
          'الكود': codeStr,
          'اسم المستلم': cleanName,
          'رقم هاتف المستلم': phoneStr,
          'تكلفة الشحن': shipFee,
          'المبلغ المطلوب توريده لك ': retNet,
          'رقم الفاتورة': inv,
          'نوع المرتجع': String(s.status_name || 'مرتجع'),
          'سبب المرتجع': String(s.return_reason_note || note || '-')
        });
        rawReturnsAoa.push([
          codeStr, s.sub_sender || APP_CONFIG.subSender || '', branch, captain, cleanName, phoneStr,
          'مصر', gov, city, s.area_name || '', s.address || '',
          cod, shipFee, retNet,
          s.status_name || 'مرتجع', s.return_reason_note || '', note, inv, created, ''
        ]);
      } else {
        rawDelivered.push({
          'الكود': codeStr,
          'اسم المستلم': cleanName,
          'رقم هاتف المستلم': phoneStr,
          'اجمالى المبلغ المطلوب تحصيله': cod,
          'تكلفة الشحن': shipFee,
          'المبلغ المطلوب توريده لك ': net,
          'رقم الفاتورة': inv,
          'اسم المحافظة': gov,
          'اسم المدينة': city,
          'الفرع': branch,
          'الكابتن': captain,
          'ملاحظات حول التسليم': note,
          'تاريخ الانشاء': created
        });
      }
    }

    for (const t of transactions) {
      const tCode = String(t.id || t.code || '').trim();
      const tType = String(t.type_value || (String(t.type) === '2' ? 'سحب' : 'إيداع')).trim();
      const tReason = t.reason === 2 ? 'قيمة الطلبات' : String(t.reason || 'معاملة');
      const tAmt = roundMoney2(Number(t.amount) || 0);
      const tRef = String(t.for_id || '').trim();
      const tNotes = String(t.notes || '').trim();
      const tBy = [t.first_name, t.last_name].filter(Boolean).join(' - ');
      const tDate = formatCourierSentDateTime(t.created_at || '');
      rawTrx.push({
        'الكود': tCode,
        'النوع': tType,
        'السبب': tReason,
        'القيمة': tAmt,
        'كود المختص به': tRef,
        'الملاحظات': tNotes,
        'انشئ بواسطة': tBy,
        'تاريخ الإنشاء': tDate
      });
      rawTrxAoa.push([tCode, tType, tReason, tAmt, tRef, tNotes, tBy, tDate]);
    }
  }

  return {
    fileName: fileLabel || 'جرجس_صبري_Request_Turbo',
    rawDelivered,
    rawReturns,
    rawReturnsHeaders: DEFAULT_RETURNS_RAW_HEADERS,
    rawReturnsAoa,
    rawTrx,
    rawTrxAoa
  };
}

async function ensureMissionDetailsLoaded(ids, forceRefresh) {
  const cleanIds = (Array.isArray(ids) ? ids : [ids]).map(x => String(x || '').trim()).filter(Boolean);
  const toFetch = cleanIds.filter(id => {
    if (forceRefresh) return true;
    const m = turboLiveMissions.find(x => String(x.id) === id);
    return isMissionDetailStale(m, turboMissionDetailsMap[id]);
  });
  if (toFetch.length > 0) {
    await fetchTurboMissionDetailsByIds(toFetch, !forceRefresh);
  }
  return cleanIds.map(id => turboMissionDetailsMap[id]).filter(d => d && String(d.id) === String(d.request?.id || d.id));
}

async function openSingleMissionInSettlementTab(missionId) {
  showToast('⏳ جاري سحب تفاصيل المهمة #' + missionId + ' وتجهيز الشيت بالمعادلات...', '#0284c7');
  const detList = await ensureMissionDetailsLoaded([missionId]);
  if (!detList.length) {
    showToast('❌ تعذر جلب بيانات المهمة #' + missionId + ' من تربو', '#dc2626');
    return;
  }
  const m = turboLiveMissions.find(x => String(x.id) === String(missionId));
  const codeStr = m?.code || missionId;
  const payload = convertTurboMissionDetailsToSettlementPayload(detList, 'جرجس_صبري_Request_' + codeStr);
  await ingestSettlementWorkbookObjects(payload, false);
  switchMainView('settlements');
}

async function downloadSingleMissionReadyExcel(missionId) {
  showToast('⏳ جاري سحب المهمة #' + missionId + ' وتجهيز شيت الإكسيل بالمعادلات...', '#0284c7');
  const detList = await ensureMissionDetailsLoaded([missionId]);
  if (!detList.length) {
    showToast('❌ تعذر سحب شحنات المهمة #' + missionId + ' من تربو', '#dc2626');
    return;
  }
  const m = turboLiveMissions.find(x => String(x.id) === String(missionId));
  const codeStr = m?.code || missionId;
  const payload = convertTurboMissionDetailsToSettlementPayload(detList, 'جرجس_صبري_Request_' + codeStr);
  await ingestSettlementWorkbookObjects(payload, false);
  exportSettlementSheetExcel();
}

function getSelectedOrVisibleMissionIds() {
  const { filtered } = getFilteredTurboMissions();
  const visibleSelected = filtered.filter(m => m.selected).map(m => String(m.id));
  if (visibleSelected.length > 0) return visibleSelected;
  const anySelected = turboLiveMissions.filter(m => m.selected).map(m => String(m.id));
  if (anySelected.length > 0) return anySelected;
  return filtered.slice(0, 1).map(m => String(m.id));
}

async function openSelectedMissionsInSettlementTab() {
  const ids = getSelectedOrVisibleMissionIds();
  if (!ids.length) {
    showToast('⚠️ اختر مهمة واحدة أو أكثر أولاً', '#d97706');
    return;
  }
  showToast('⏳ جاري سحب ' + ids.length + ' مهمة من تربو وتجهيزها بالمعادلات...', '#0284c7');
  const detList = await ensureMissionDetailsLoaded(ids);
  if (!detList.length) {
    showToast('❌ تعذر سحب تفاصيل المهمات المحددة', '#dc2626');
    return;
  }
  const label = ids.length === 1 ? ('جرجس_صبري_Request_' + ids[0]) : ('جرجس_صبري_Requests_مدمج_' + ids.length + '_مهمات');
  const payload = convertTurboMissionDetailsToSettlementPayload(detList, label);
  await ingestSettlementWorkbookObjects(payload, false);
  switchMainView('settlements');
}

async function downloadSelectedMissionsReadyExcel() {
  const ids = getSelectedOrVisibleMissionIds();
  if (!ids.length) {
    showToast('⚠️ اختر مهمة واحدة أو أكثر لتحميلها', '#d97706');
    return;
  }
  showToast('⏳ جاري سحب وتحميل شيت المهمات المحددة (' + ids.length + ') بالمعادلة...', '#0284c7');
  const detList = await ensureMissionDetailsLoaded(ids);
  if (!detList.length) {
    showToast('❌ تعذر سحب تفاصيل المهمات المحددة', '#dc2626');
    return;
  }
  const label = ids.length === 1 ? ('جرجس_صبري_Request_' + ids[0]) : ('جرجس_صبري_Requests_مدمج_' + ids.length + '_مهمات');
  const payload = convertTurboMissionDetailsToSettlementPayload(detList, label);
  await ingestSettlementWorkbookObjects(payload, false);
  exportSettlementSheetExcel();
}

let _detailModalReqSeq = 0;
let _currentDetailModalData = null;
let _tmdModalFilter = 'all';

function setTmdModalFilter(f) {
  _tmdModalFilter = f || 'all';
  const map = { all: 'tmdTabAll', delivered: 'tmdTabDelivered', returned: 'tmdTabReturned', trx: 'tmdTabTrx' };
  Object.entries(map).forEach(([k, id]) => document.getElementById(id)?.classList.toggle('active', k === _tmdModalFilter));
  renderTurboMissionDetailBody();
}

async function refreshCurrentModalMission() {
  if (!_currentDetailModalMissionId) return;
  await openTurboMissionDetailModal(_currentDetailModalMissionId, true);
}

async function openTurboMissionDetailModal(missionId, forceRefresh) {
  const targetId = String(missionId || '').trim();
  if (!targetId) return;
  const reqSeq = ++_detailModalReqSeq;
  _currentDetailModalMissionId = targetId;
  _currentDetailModalData = null;
  _tmdModalFilter = 'all';

  const modal = document.getElementById('turboMissionDetailModal');
  const container = document.getElementById('tmdTableContainer');
  const titleEl = document.getElementById('tmdModalTitle');
  const reconEl = document.getElementById('tmdReconBanner');
  const searchEl = document.getElementById('tmdSearchInput');
  const refreshBtn = document.getElementById('tmdForceRefreshBtn');
  if (!modal || !container) return;

  if (searchEl) searchEl.value = '';
  if (reconEl) reconEl.classList.add('hidden');
  ['tmdTabAll', 'tmdTabDelivered', 'tmdTabReturned', 'tmdTabTrx'].forEach((id, idx) => {
    document.getElementById(id)?.classList.toggle('active', idx === 0);
  });

  const m = turboLiveMissions.find(x => String(x.id) === targetId);
  if (titleEl) {
    titleEl.innerHTML = '💰 تفاصيل المهمة رقم <span class="pro-badge">#' + escHtmlSafe(m?.code || targetId) + '</span> ' +
      '<span style="font-size:0.84rem;color:var(--text-secondary);">(' + escHtmlSafe(m?.type || '') + (m?.branch_name ? ' • فرع ' + escHtmlSafe(m.branch_name) : '') + (m?.status_label ? ' • ' + escHtmlSafe(m.status_label) : '') + ')</span>';
  }
  const setCnt = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v; };
  setCnt('tmdStatCount', '...');
  setCnt('tmdStatCod', '...');
  setCnt('tmdStatDiff', '...');
  setCnt('tmdStatNet', '...');

  container.innerHTML = '<div style="padding:38px;text-align:center;font-weight:700;color:var(--text-secondary);">⏳ جاري سحب تفاصيل وشحنات المهمة #' + escHtmlSafe(m?.code || targetId) + ' من تربو...</div>';
  modal.classList.remove('hidden');
  if (refreshBtn) { refreshBtn.disabled = true; refreshBtn.textContent = '⏳ جاري التحديث...'; }

  // Highlight active row without re-fetching
  document.querySelectorAll('#turboMissionsTableBody tr.clickable-mission-row').forEach(tr => {
    tr.classList.toggle('is-active-mission', tr.getAttribute('data-mission-id') === targetId);
  });

  const detList = await ensureMissionDetailsLoaded([targetId], !!forceRefresh);
  if (reqSeq !== _detailModalReqSeq || _currentDetailModalMissionId !== targetId) return;
  if (refreshBtn) { refreshBtn.disabled = false; refreshBtn.textContent = '🔄 تحديث من تربو'; }

  const det = detList.find(d => String(d.id) === targetId);
  if (!det) {
    const errDetail = _lastTurboDetailErrors[targetId] || 'تعذر جلب تفاصيل المهمة من سيرفر تربو.';
    container.innerHTML =
      '<div style="padding:32px;text-align:center;color:var(--rose);font-weight:700;display:flex;flex-direction:column;align-items:center;gap:12px;">' +
        '<div>❌ ' + escHtmlSafe(errDetail) + '</div>' +
        '<button type="button" class="btn btn-primary" onclick="refreshCurrentModalMission()">🔄 إعادة المحاولة الآن</button>' +
      '</div>';
    return;
  }

  _currentDetailModalData = { mission: m, det };
  const sum = det.summary || summarizeTurboMissionDetail(det);
  setCnt('tmdStatCount', sum.totalShipments + (sum.deliveredCount ? ' (' + sum.deliveredCount + ' مسلّمة)' : ''));
  setCnt('tmdStatCod', fmtMoneyAr(sum.sumCod) + ' ج.م');
  setCnt('tmdStatDiff', fmtMoneyAr(sum.sumDiff) + ' ج.م');
  const computedNet = sum.deliveredCount ? sum.sumNet : sum.sumRetNet;
  setCnt('tmdStatNet', fmtMoneyAr(computedNet) + ' ج.م');
  setCnt('tmdCntAll', sum.totalShipments);
  setCnt('tmdCntDelivered', sum.deliveredCount);
  setCnt('tmdCntReturned', sum.returnedCount);
  setCnt('tmdCntTrx', sum.trxCount);

  if (reconEl && m) {
    const mAmt = roundMoney2(Number(m.amount) || 0);
    const diffAmt = roundMoney2(mAmt - computedNet);
    if (Math.abs(diffAmt) <= 0.5) {
      reconEl.className = 'recon-banner ok';
      reconEl.innerHTML = '<span>✅ مطابقة مالية 100%: صافي المهمة في تربو (<strong>' + fmtMoneyAr(mAmt) + ' ج.م</strong>) يطابق مجموع الشحنات بالكامل.</span><span style="font-size:0.74rem;">آخر تحديث: ' + escHtmlSafe(formatCourierSentDateTime(det.cachedAt || new Date().toISOString())) + '</span>';
    } else {
      reconEl.className = 'recon-banner warn';
      reconEl.innerHTML = '<span>⚠️ تنبيه فرق مطابقة: صافي المهمة في تربو <strong>' + fmtMoneyAr(mAmt) + ' ج.م</strong> مقابل مجموع الشحنات <strong>' + fmtMoneyAr(computedNet) + ' ج.م</strong> (فرق: <strong>' + fmtMoneyAr(diffAmt) + ' ج.م</strong>).</span><button type="button" class="btn btn-glass" style="padding:4px 10px;font-size:0.74rem;" onclick="refreshCurrentModalMission()">🔄 إعادة سحب</button>';
    }
  }

  renderTurboMissionDetailBody();
}

function renderTurboMissionDetailBody() {
  const container = document.getElementById('tmdTableContainer');
  if (!container || !_currentDetailModalData) return;
  const { det } = _currentDetailModalData;
  const q = normAr(document.getElementById('tmdSearchInput')?.value || '');
  const allShipments = Array.isArray(det.shipments) ? det.shipments : [];
  const trx = Array.isArray(det.transactions) ? det.transactions : [];

  const isShipReturned = (s) => Number(s.status_id) === 21 ||
    String(s.status_slug || '').includes('return') ||
    String(s.status_name || '').includes('مرتجع');

  if (_tmdModalFilter === 'trx') {
    if (!trx.length) {
      container.innerHTML = '<div style="padding:28px;text-align:center;color:var(--text-muted);font-weight:700;">لا توجد معاملات مالية مرتبطة بهذه المهمة.</div>';
      return;
    }
    const filteredTrx = q ? trx.filter(t => normAr([t.id, t.type_value, t.amount, t.for_id, t.notes].join(' ')).includes(q)) : trx;
    container.innerHTML = '<table class="settlement-table" style="margin:0;"><thead><tr><th>الكود</th><th>النوع</th><th>القيمة</th><th>كود المختص به</th><th>الملاحظات</th><th>التاريخ</th></tr></thead><tbody>' +
      (filteredTrx.length ? filteredTrx.map(t =>
        '<tr>' +
          '<td style="font-family:monospace;text-align:center;">' + escHtmlSafe(t.id) + '</td>' +
          '<td style="text-align:center;">' + escHtmlSafe(t.type_value || 'سحب') + '</td>' +
          '<td style="text-align:center;font-weight:800;color:var(--amber);">' + fmtMoneyAr(t.amount) + ' ج</td>' +
          '<td style="font-family:monospace;text-align:center;">' + escHtmlSafe(t.for_id || '') + '</td>' +
          '<td>' + escHtmlSafe(t.notes || '') + '</td>' +
          '<td style="font-family:monospace;direction:ltr;text-align:center;">' + escHtmlSafe(formatCourierSentDateTime(t.created_at || '')) + '</td>' +
        '</tr>'
      ).join('') : '<tr><td colspan="6" style="text-align:center;padding:24px;color:var(--text-muted);">لا توجد معاملات مطابقة للبحث.</td></tr>') +
      '</tbody></table>';
    return;
  }

  let shipments = allShipments;
  if (_tmdModalFilter === 'delivered') shipments = shipments.filter(s => !isShipReturned(s));
  else if (_tmdModalFilter === 'returned') shipments = shipments.filter(s => isShipReturned(s));

  if (q) {
    shipments = shipments.filter(s => normAr([
      s.code, s.id, s.receiver_name, s.receiver_phone, s.state_name, s.city_name, s.branch_name, s.invoice_number, s.captain_name
    ].join(' ')).includes(q));
  }

  let htmlOut = '<table class="settlement-table" style="margin:0;"><thead><tr>' +
    '<th style="width:40px;text-align:center;">#</th>' +
    '<th>الكود (A)</th>' +
    '<th>اسم المستلم (B)</th>' +
    '<th>رقم الهاتف (C)</th>' +
    '<th>المحافظة والفرع</th>' +
    '<th style="text-align:center;">المطلوب تحصيله (D)</th>' +
    '<th style="text-align:center;">تكلفة الشحن (E)</th>' +
    '<th style="text-align:center;background:var(--emerald-soft);">المطلوب توريده لك (F)</th>' +
    '<th style="text-align:center;">=D-F فرق الشحن (G)</th>' +
    '<th style="text-align:center;">الفاتورة (H)</th>' +
    '<th style="text-align:center;">إجراءات</th>' +
  '</tr></thead><tbody>';

  if (!shipments.length) {
    htmlOut += '<tr><td colspan="11" style="text-align:center;padding:28px;color:var(--text-muted);font-weight:700;">لا توجد شحنات مطابقة في هذه المهمة.</td></tr>';
  } else {
    shipments.forEach((s, idx) => {
      const cod = roundMoney2(Number(s.amount_to_collect) || 0);
      const ship = roundMoney2(Number(s.shipping_cost) || 0);
      const net = roundMoney2(Number(s.supplied_amount) || 0);
      const diff = roundMoney2(cod - net);
      const cleanName = String(s.receiver_name || '').replace(/^:+/, '').trim();
      const phone = String(s.receiver_phone || '').trim();
      const code = String(s.code || s.id || '').trim();
      const isRet = isShipReturned(s);
      htmlOut +=
        '<tr class="' + (isRet ? 'row-warn' : '') + '">' +
          '<td style="text-align:center;font-weight:700;color:var(--text-muted);">' + (idx + 1) + '</td>' +
          '<td style="font-family:monospace;font-weight:800;text-align:center;">' + escHtmlSafe(code) + (isRet ? '<div class="mini-badge badge-err" style="font-size:0.65rem;">مرتجع</div>' : '') + '</td>' +
          '<td style="font-weight:700;">' + escHtmlSafe(cleanName) + '</td>' +
          '<td style="font-family:monospace;direction:ltr;text-align:center;font-weight:700;">' + escHtmlSafe(phone) + '</td>' +
          '<td style="font-size:0.78rem;">' + escHtmlSafe([s.state_name || s.ai_state, s.city_name || s.ai_city, s.branch_name].filter(Boolean).join(' • ')) + '</td>' +
          '<td style="text-align:center;font-weight:700;">' + fmtMoneyAr(cod) + '</td>' +
          '<td style="text-align:center;color:var(--text-secondary);">' + fmtMoneyAr(ship) + '</td>' +
          '<td style="text-align:center;font-weight:900;color:' + (net >= 0 ? 'var(--emerald)' : 'var(--rose)') + ';background:rgba(16,185,129,0.05);">' + fmtMoneyAr(net) + '</td>' +
          '<td style="text-align:center;font-family:monospace;font-weight:800;color:var(--amber);">' + fmtMoneyAr(diff) + '</td>' +
          '<td style="text-align:center;font-weight:700;">' + escHtmlSafe(s.invoice_number || '-') + '</td>' +
          '<td style="text-align:center;">' +
            '<div style="display:flex;gap:4px;justify-content:center;">' +
              (phone ? '<button type="button" class="icon-btn" title="نسخ الهاتف" onclick="copyText(\\'' + escHtmlSafe(phone).replace(/\'/g, '') + '\\', \\'رقم الهاتف\\')">📋</button>' : '') +
              (phone ? '<button type="button" class="icon-btn wa" title="مراسلة واتساب" onclick="openWhatsApp(\\'' + escHtmlSafe(phone).replace(/\'/g, '') + '\\', \\'' + escHtmlSafe(cleanName).replace(/\'/g, '') + '\\')">💬</button>' : '') +
            '</div>' +
          '</td>' +
        '</tr>';
    });
  }
  htmlOut += '</tbody></table>';

  if (trx.length > 0 && _tmdModalFilter === 'all' && !q) {
    htmlOut += '<div style="padding:10px 14px;font-weight:800;font-size:0.84rem;background:var(--bg-subtle);border-top:1px solid var(--border-color);">💳 المعاملات المالية المرتبطة بالمهمة (' + trx.length + ')</div>' +
      '<table class="settlement-table" style="margin:0;"><thead><tr><th>الكود</th><th>النوع</th><th>القيمة</th><th>كود المختص به</th><th>الملاحظات</th><th>التاريخ</th></tr></thead><tbody>' +
      trx.map(t =>
        '<tr>' +
          '<td style="font-family:monospace;text-align:center;">' + escHtmlSafe(t.id) + '</td>' +
          '<td style="text-align:center;">' + escHtmlSafe(t.type_value || 'سحب') + '</td>' +
          '<td style="text-align:center;font-weight:800;color:var(--amber);">' + fmtMoneyAr(t.amount) + ' ج</td>' +
          '<td style="font-family:monospace;text-align:center;">' + escHtmlSafe(t.for_id || '') + '</td>' +
          '<td>' + escHtmlSafe(t.notes || '') + '</td>' +
          '<td style="font-family:monospace;direction:ltr;text-align:center;">' + escHtmlSafe(formatCourierSentDateTime(t.created_at || '')) + '</td>' +
        '</tr>'
      ).join('') +
      '</tbody></table>';
  }

  container.innerHTML = htmlOut;
}

function closeTurboMissionDetailModal() {
  _detailModalReqSeq++;
  _currentDetailModalMissionId = null;
  document.getElementById('turboMissionDetailModal')?.classList.add('hidden');
  document.querySelectorAll('#turboMissionsTableBody tr.is-active-mission').forEach(tr => tr.classList.remove('is-active-mission'));
}

async function openCurrentModalMissionInSettlementTab() {
  if (!_currentDetailModalMissionId) return;
  closeTurboMissionDetailModal();
  await openSingleMissionInSettlementTab(_currentDetailModalMissionId);
}

async function downloadCurrentModalMissionExcel() {
  if (!_currentDetailModalMissionId) return;
  await downloadSingleMissionReadyExcel(_currentDetailModalMissionId);
}

function autoSizeTa(el) {
  if (!el || !el.style) return;
  el.style.height = 'auto';
  const minH = el.getAttribute('rows') === '1' ? 30 : 40;
  const nextH = Math.max(minH, el.scrollHeight || minH);
  el.style.height = Math.min(220, nextH) + 'px';
}

function autoGrowVisibleTextareas() {
  if (typeof document === 'undefined' || typeof document.querySelectorAll !== 'function') return;
  const list = document.querySelectorAll('textarea.cell-textarea');
  for (let i = 0; i < list.length; i++) {
    autoSizeTa(list[i]);
  }
}

// ================= TURBO SHEET COMPARISON & CURRENT RETURNS ENGINE =================
const TURBO_OFFICIAL_TAB_LABELS = {
  'incompleted': 'غير مكتملة',
  'pending': 'قيد الإنتظار',
  'kyd-altnfyth': 'قيد التنفيذ',
  'out-for-delivery': 'مسلمة للمندوب',
  'delayed-with-captain': 'مؤجلة مع المندوب',
  'delivered': 'تم التسليم',
  'returned-to-receiver-with-captain': 'مرتجعات فى الشركة',
  'returned-warehouse': 'مخزن مرتجعات',
  'destroyed-returns': 'مرتجعات معدومة',
  'missing-returns': 'مرتجعات مفقودة',
  're-shipped-return': 'معاد إرسالها',
  'supplied': 'تم التوريد',
  'delivered-returns': 'مرتجعات وصلتني'
};

let turboCompareState = {
  fileName: '',
  rawRows: [],
  parsedSheetRows: [],
  turboShipments: [],
  extraShipments: [],
  tabCounts: {},
  comparisonRows: [],
  filter: 'diffs',
  lastSyncedAt: ''
};

let turboReturnsList = [];
let turboReturnsTabCounts = {};
let activeTurboReturnsFilter = 'in_company';
let _turboReturnsAutoSyncedOnce = false;
let _turboCompareCountsPreloaded = false;

function resetTurboCompareAndReturnsOnLock() {
  turboCompareState = {
    fileName: '',
    rawRows: [],
    parsedSheetRows: [],
    turboShipments: [],
    extraShipments: [],
    tabCounts: {},
    comparisonRows: [],
    filter: 'diffs',
    lastSyncedAt: ''
  };
  turboReturnsList = [];
  turboReturnsTabCounts = {};
  _turboReturnsAutoSyncedOnce = false;
  _turboCompareCountsPreloaded = false;
}

function restoreTurboReturnsCacheFromDb() {
  if (SERVER_DB.turboReturnsCache && typeof SERVER_DB.turboReturnsCache === 'object') {
    const c = SERVER_DB.turboReturnsCache;
    if (Array.isArray(c.items)) turboReturnsList = c.items;
    if (c.tabCounts && typeof c.tabCounts === 'object') turboReturnsTabCounts = c.tabCounts;
  }
}

function saveTurboReturnsCacheToDb() {
  SERVER_DB.turboReturnsCache = {
    updatedAt: new Date().toISOString(),
    tabCounts: turboReturnsTabCounts,
    items: turboReturnsList
  };
  updateTurboReturnsBadgeCount();
  scheduleDbSave();
}

function updateTurboReturnsBadgeCount() {
  const activeCount = turboReturnsList.filter(r =>
    r.category === 'in_company' || r.category === 'alerts'
  ).length;
  const el = document.getElementById('turboReturnsCountBadge');
  if (el) el.textContent = activeCount;
}

function updateTurboCompareDiffBadge(diffCount) {
  const el = document.getElementById('turboCompareDiffBadge');
  if (el) el.textContent = Number(diffCount) || 0;
}

async function callTurboStatusShipmentsApi(statuses, extraLookupStatuses, opts) {
  opts = opts || {};
  const { email, password } = getTurboPortalCreds();
  const cachedCaptains = {};
  for (const c of (Array.isArray(turboLiveCouriers) ? turboLiveCouriers : [])) {
    const cid = String(c && c.rawId ? c.rawId : '').trim();
    const ph = String(c && c.captainPhone ? c.captainPhone : '').trim();
    if (!cid || !c.captainName || !ph || ph === '- -') continue;
    const parts = ph.split(' - ');
    const p1 = (parts[0] && parts[0].trim() !== '-') ? parts[0].trim() : '';
    const p2 = (parts[1] && parts[1].trim() !== '-') ? parts[1].trim() : '';
    if (!p1) continue;
    cachedCaptains[cid] = {
      captain_name: c.captainName || '',
      captain_phone_number_1: p1,
      captain_phone_number_2: p2,
      state_name: c.gov || '',
      branch_name: c.branch || '',
      invoice_number: c.inv || '',
      order_summary: c.content || '',
      sales: c.sales || '',
      delay_reason: c.postponeReason || ''
    };
  }

  try {
    const resp = await fetchWithTimeout(API_BASE + '/api/turbo-portal/status-shipments', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        statuses: statuses || [],
        extraLookupStatuses: extraLookupStatuses || [],
        maxPages: opts.maxPages || 5,
        extraMaxPages: opts.extraMaxPages || 2,
        enrichDetails: opts.enrichDetails !== false,
        cachedCaptains,
        email,
        password,
        token: turboPortalToken
      })
    }, 85000);
    if (resp.ok) {
      const data = await resp.json();
      if (data && data.success) {
        if (data.token) turboPortalToken = data.token;
        return {
          shipments: Array.isArray(data.shipments) ? data.shipments : [],
          extraShipments: Array.isArray(data.extraShipments) ? data.extraShipments : [],
          tabCounts: (data.tabCounts && typeof data.tabCounts === 'object') ? data.tabCounts : {}
        };
      } else if (data && data.error) {
        throw new Error(data.error);
      }
    }
  } catch (e) {
    if (e && e.message && !e.message.includes('Failed to fetch') && !e.message.includes('NetworkError')) {
      throw e;
    }
  }

  // Fallback direct browser fetch if needed
  const tok = await ensureDirectTurboToken(email, password, false);
  const authHeaders = { 'Authorization': 'Bearer ' + tok, 'Content-Type': 'application/json', 'Accept': 'application/json', 'lang': 'ar' };
  const shipments = [];
  const extraShipments = [];
  const tabCounts = {};
  const seen = new Set();

  for (const st of (statuses || [])) {
    const r = await fetch('https://platform.turbo.info/api/client/shipments/status/' + encodeURIComponent(st) + '?page=1&per_page=100', {
      method: 'POST', headers: authHeaders, body: '{}'
    });
    const j = await r.json();
    const rn = (j && j.response) ? j.response : j;
    tabCounts[st] = Number(rn && rn.feed_count) || 0;
    for (const item of ((rn && rn.feed) || [])) {
      if (item && item.id && !seen.has(String(item.id))) {
        seen.add(String(item.id));
        delete item.barcode;
        item._tab_slug = st;
        if (item.returned_warehouse_status && item.returned_warehouse_status.name) {
          item.returned_warehouse_name = item.returned_warehouse_status.name;
        }
        shipments.push(item);
      }
    }
  }
  for (const st of (extraLookupStatuses || [])) {
    if ((statuses || []).includes(st)) continue;
    try {
      const r = await fetch('https://platform.turbo.info/api/client/shipments/status/' + encodeURIComponent(st) + '?page=1&per_page=100', {
        method: 'POST', headers: authHeaders, body: '{}'
      });
      const j = await r.json();
      const rn = (j && j.response) ? j.response : j;
      tabCounts[st] = Number(rn && rn.feed_count) || 0;
      for (const item of ((rn && rn.feed) || [])) {
        if (item && item.id && !seen.has(String(item.id))) {
          seen.add(String(item.id));
          delete item.barcode;
          item._tab_slug = st;
          if (item.returned_warehouse_status && item.returned_warehouse_status.name) {
            item.returned_warehouse_name = item.returned_warehouse_status.name;
          }
          extraShipments.push(item);
        }
      }
    } catch (err) {}
  }
  return { shipments, extraShipments, tabCounts };
}

function getSelectedCompareTurboSlugs() {
  const slugs = [];
  if (document.getElementById('tcChkInProgress')?.checked) slugs.push('kyd-altnfyth');
  if (document.getElementById('tcChkOutForDelivery')?.checked) slugs.push('out-for-delivery');
  if (document.getElementById('tcChkDelayed')?.checked) slugs.push('delayed-with-captain');
  if (document.getElementById('tcChkPending')?.checked) slugs.push('pending');
  if (document.getElementById('tcChkDelivered')?.checked) slugs.push('delivered');
  if (!slugs.length) {
    slugs.push('kyd-altnfyth', 'out-for-delivery', 'delayed-with-captain');
  }
  return slugs;
}

function parseCompareSheetRawRows(rawRows) {
  const onlyTurbo = !!document.getElementById('tcChkOnlyTurboCourier')?.checked;
  const pickVal = (obj, keys) => {
    for (let i = 0; i < keys.length; i++) {
      const k = keys[i];
      if (obj[k] !== undefined && obj[k] !== null && String(obj[k]).trim() !== '') return obj[k];
    }
    const objKeys = Object.keys(obj);
    for (let i = 0; i < keys.length; i++) {
      const nk = normAr(keys[i]);
      const found = objKeys.find(ok => normAr(ok) === nk);
      if (found && obj[found] !== undefined && obj[found] !== null && String(obj[found]).trim() !== '') return obj[found];
    }
    return '';
  };

  const out = [];
  (rawRows || []).forEach((r, idx) => {
    if (!r || typeof r !== 'object') return;
    const rawName = String(pickVal(r, ['العميل', 'اسم المستلم*', 'اسم المستلم', 'الاسم', 'المستلم'])).trim();
    const rawPhone1 = String(pickVal(r, ['التليفون', 'رقم المستلم*', 'رقم الهاتف', 'رقم هاتف المستلم', 'موبايل', 'الهاتف'])).trim();
    const rawPhone2 = String(pickVal(r, ['تليفون آخر', 'تليفون اخر', 'تليفون 2', 'رقم آخر للمستلم', 'هاتف 2'])).trim();
    let rawInv = String(pickVal(r, ['رقم الفاتورة', 'الفاتورة', 'فاتورة', 'رقم الطلب', 'Reference'])).trim();
    if (rawInv.endsWith('.0')) rawInv = rawInv.slice(0, -2);
    if (rawInv === '-') rawInv = '';

    if (!rawName && !rawPhone1 && !rawInv) return;

    const courierCol = String(pickVal(r, ['المندوب', 'شركة الشحن', 'الشركة'])).trim();
    if (onlyTurbo && courierCol && courierCol !== '-') {
      const nc = normAr(courierCol);
      if (!nc.includes('تربو') && !nc.toLowerCase().includes('turbo')) {
        return;
      }
    }

    const rawRem = pickVal(r, ['المتبقى', 'المتبقي', 'المبلغ المطلوب تحصيله*', 'المبلغ المطلوب تحصيله', 'اجمالى المبلغ المطلوب تحصيله', 'التكلفة', 'الاجمالى', 'الاجمالي', 'الإجمالي']);
    const cod = Number(String(rawRem || 0).replace(/,/g, '').trim()) || 0;
    const gov = String(pickVal(r, ['المحافظة', 'المدينة', 'المحافظة*'])).trim();
    const city = String(pickVal(r, ['المنطقة', 'المدينة*'])).trim();
    const addr = String(pickVal(r, ['العنوان', 'العنوان*', 'العنوان بالتفصيل'])).trim();
    const date = String(pickVal(r, ['التاريخ', 'تاريخ التسليم', 'تاريخ الإرسال', 'تاريخ الإنشاء'])).trim();
    const note = String(pickVal(r, ['ملحوظة', 'ملاحظات', 'الملاحظات', 'المحتوى', 'محتويات الشحنة*'])).trim();
    const codeHint = String(pickVal(r, ['الكود', 'كود تربو', 'بوليصة'])).replace(/\\.0$/, '').trim();

    out.push({
      rowIndex: idx + 1,
      inv: rawInv,
      codeHint: codeHint !== '-' ? codeHint : '',
      date,
      name: rawName,
      phone1: formatPhone(rawPhone1) || rawPhone1,
      phone10: normalizePhone10(rawPhone1),
      phone2: formatPhone(rawPhone2) || rawPhone2,
      phone2_10: normalizePhone10(rawPhone2),
      gov,
      city,
      addr,
      cod,
      courier: courierCol,
      note
    });
  });
  return out;
}

function handleTurboCompareDrop(e) {
  e.preventDefault();
  const z = document.getElementById('tcUploadZone');
  if (z) {
    z.style.borderColor = 'var(--border-strong)';
    z.style.background = 'var(--surface-soft)';
  }
  const f = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
  if (f) loadTurboCompareExcelFile(f);
}

function handleTurboCompareFile(e) {
  const f = e.target && e.target.files && e.target.files[0];
  if (e.target) e.target.value = '';
  if (f) loadTurboCompareExcelFile(f);
}

function loadTurboCompareExcelFile(file) {
  const reader = new FileReader();
  reader.onload = async function (evt) {
    try {
      const data = new Uint8Array(evt.target.result);
      const wb = XLSX.read(data, { type: 'array', raw: false });
      const firstSheet = wb.Sheets[wb.SheetNames[0]];
      const rows = XLSX.utils.sheet_to_json(firstSheet, { defval: '' });
      if (!rows.length) {
        showToast('⚠️ الشيت المرفوع فارغ ولا يحتوي على أوردرات', '#d97706');
        return;
      }
      turboCompareState.fileName = file.name;
      turboCompareState.rawRows = rows;
      turboCompareState.parsedSheetRows = parseCompareSheetRawRows(rows);
      updateTurboCompareSheetHeaderUI();
      await runTurboSheetComparison(false);
    } catch (err) {
      showToast('❌ تعذر قراءة ملف الإكسل: ' + err.message, '#dc2626');
    }
  };
  reader.readAsArrayBuffer(file);
}

async function useActiveOrdersSheetForCompare() {
  if (!Array.isArray(convertedRows) || !convertedRows.length) {
    showToast('⚠️ لا يوجد شيت مفتوح حالياً في تابة شيت الأوردرات — ارفع ملف الإكسل مباشرة هنا', '#d97706');
    return;
  }
  turboCompareState.fileName = 'الشيت المفتوح حالياً (' + convertedRows.length + ' أوردر)';
  turboCompareState.rawRows = convertedRows.map(r => ({
    'رقم الفاتورة': r.inv || '',
    'الكود': r.apiCode || '',
    'التاريخ': r.orderDateStr || '',
    'العميل': r.name || '',
    'التليفون': r.phone1 || '',
    'تليفون آخر': r.phone2 || '',
    'المحافظة': r.origGov || r.gov || '',
    'المنطقة': r.city || '',
    'العنوان': r.rawAddr || r.addr || '',
    'المتبقى': Number(r.cod) || 0,
    'المندوب': 'شركه تربو',
    'ملحوظة': r.note || r.content || ''
  }));
  turboCompareState.parsedSheetRows = parseCompareSheetRawRows(turboCompareState.rawRows);
  updateTurboCompareSheetHeaderUI();
  await runTurboSheetComparison(false);
}

function updateTurboCompareSheetHeaderUI() {
  const badge = document.getElementById('tcLoadedSheetBadge');
  const title = document.getElementById('tcDropzoneTitle');
  const cnt = turboCompareState.parsedSheetRows.length;
  const rawCnt = turboCompareState.rawRows.length;
  if (turboCompareState.fileName) {
    if (badge) {
      badge.className = 'mini-badge badge-ok';
      badge.textContent = '📄 ' + turboCompareState.fileName + ' (' + cnt + (rawCnt !== cnt ? ' من ' + rawCnt : '') + ' أوردر)';
    }
    if (title) {
      title.textContent = '✅ الملف المرفوع: ' + turboCompareState.fileName + ' — اضغط هنا إذا أردت رفع شيت آخر';
    }
  }
}

function onTurboCompareOptionChanged() {
  if (!turboCompareState.rawRows.length) return;
  turboCompareState.parsedSheetRows = parseCompareSheetRawRows(turboCompareState.rawRows);
  updateTurboCompareSheetHeaderUI();
  recomputeTurboComparisonMatrix();
  renderTurboCompareKpisAndCounts();
  renderTurboCompareTable();
}

async function onTurboCompareTabsChanged() {
  if (turboCompareState.rawRows.length) {
    await runTurboSheetComparison(false);
  } else {
    await preloadTurboCompareTabCounts();
  }
}

function normalizeTurboCompareItem(it) {
  const locParts = String(it.location || '').split('-').map(s => s.trim()).filter(Boolean);
  const gov = String(it.state_name || it.ai_state || locParts[1] || '').trim();
  const city = String(it.city_name || it.ai_city || locParts[2] || '').trim();
  const p1Raw = it.phone1 || it.receiver_phone || '';
  const p2Raw = it.phone2 || '';
  const tabSlug = String(it._tab_slug || it.status_slug || '').trim();
  const tabLabel = TURBO_OFFICIAL_TAB_LABELS[tabSlug] || String(it.status_text || it.client_status_text || tabSlug);
  const amtRaw = it.amount_to_be_collected ?? it.amount_to_collect ?? 0;
  const oldAmtRaw = it.old_amount_to_collect ?? amtRaw ?? 0;
  const capPh = formatTurboCaptainPhonePair(
    it.captain_phone_number_1 || it.captain_phone1,
    it.captain_phone_number_2 || it.captain_phone2
  );
  return {
    id: String(it.id || ''),
    code: String(it.code || it.id || '').trim(),
    inv: String(it.invoice_number ?? '').replace(/\\.0$/, '').trim(),
    receiver: String(it.receiver || it.receiver_name || '').replace(/^:+/, '').trim(),
    phone1: formatPhone(p1Raw) || String(p1Raw || '').trim(),
    phone10: normalizePhone10(p1Raw),
    phone2: formatPhone(p2Raw) || String(p2Raw || '').trim(),
    phone2_10: normalizePhone10(p2Raw),
    cod: Number(String(amtRaw).replace(/,/g, '')) || 0,
    oldCod: Number(String(oldAmtRaw).replace(/,/g, '')) || 0,
    gov,
    city,
    branch: String(it.branch_name || it.current_branch_name || '').trim(),
    address: String(it.address || '').trim(),
    tabSlug,
    tabLabel,
    statusText: String(it.status_text || it.client_status_text || tabLabel).trim(),
    returnedWarehouseName: String(it.returned_warehouse_name || '').trim(),
    returnedReason: String(it.returned_reason || it.return_reason_note || '').trim(),
    delayReason: String(it.delay_reason || it.captain_notes || '').trim(),
    captainName: String(it.captain_name || '').trim(),
    captainPhone: capPh === '- -' ? '' : capPh.replace(/\\s*-\\s*-$/, ''),
    notes: String(it.notes || '').trim(),
    createdAt: String(it.created_at || ''),
    updatedAt: String(it.updated_at || it.accepted_date || '')
  };
}

function areGovsEquivalentForCompare(gSheet, gTurbo) {
  const a = normNoAl(GOV_MAP[gSheet] || GOV_MAP[normAr(gSheet)] || gSheet);
  const b = normNoAl(GOV_MAP[gTurbo] || GOV_MAP[normAr(gTurbo)] || gTurbo);
  if (!a || !b || a === b) return true;
  const metro = new Set(['قاهره', 'جيزه', 'قليوبيه', 'اطراف القاهره والجيزه']);
  if (metro.has(a) && metro.has(b)) return true;
  return false;
}

function recomputeTurboComparisonMatrix() {
  const sheetRows = turboCompareState.parsedSheetRows || [];
  const turboPool = (turboCompareState.turboShipments || []).map(t => Object.assign({}, t, { _matched: false }));
  const extraPool = turboCompareState.extraShipments || [];

  const matchedPairs = new Map();

  // Pass 1: Strict 1-to-1 match by invoice_number (or Turbo codeHint)
  for (let i = 0; i < sheetRows.length; i++) {
    const s = sheetRows[i];
    if (s.codeHint) {
      const byCode = turboPool.find(t => !t._matched && (t.code === s.codeHint || t.id === s.codeHint));
      if (byCode) {
        byCode._matched = true;
        matchedPairs.set(i, { turbo: byCode, via: 'كود تربو' });
        continue;
      }
    }
    if (s.inv) {
      const byInv = turboPool.find(t => !t._matched && t.inv && t.inv === s.inv);
      if (byInv) {
        byInv._matched = true;
        matchedPairs.set(i, { turbo: byInv, via: 'رقم الفاتورة' });
      }
    }
  }

  // Pass 2: 1-to-1 match by phone number (prefer closest COD & matching name)
  for (let i = 0; i < sheetRows.length; i++) {
    if (matchedPairs.has(i)) continue;
    const s = sheetRows[i];
    const sPhones = [s.phone10, s.phone2_10].filter(Boolean);
    if (!sPhones.length) continue;

    const candidates = turboPool.filter(t => {
      if (t._matched) return false;
      // Do not steal a Turbo item that has a distinct non-empty invoice matching another unmatched sheet row
      if (t.inv && s.inv && t.inv !== s.inv) {
        const otherHasInv = sheetRows.some((os, oi) => !matchedPairs.has(oi) && os.inv === t.inv);
        if (otherHasInv) return false;
      }
      const tPhones = [t.phone10, t.phone2_10].filter(Boolean);
      return sPhones.some(sp => tPhones.includes(sp));
    });

    if (candidates.length) {
      const sName = normAr(s.name);
      candidates.sort((a, b) => {
        const diffA = Math.abs((a.cod || 0) - (s.cod || 0));
        const diffB = Math.abs((b.cod || 0) - (s.cod || 0));
        if (diffA !== diffB) return diffA - diffB;
        const nmA = normAr(a.receiver) === sName ? 0 : 1;
        const nmB = normAr(b.receiver) === sName ? 0 : 1;
        return nmA - nmB;
      });
      const chosen = candidates[0];
      chosen._matched = true;
      matchedPairs.set(i, { turbo: chosen, via: 'رقم الهاتف' });
    }
  }

  const results = [];

  for (let i = 0; i < sheetRows.length; i++) {
    const s = sheetRows[i];
    const hit = matchedPairs.get(i);
    if (hit) {
      const t = hit.turbo;
      const warnings = [];
      const codDiff = roundMoney2((Number(s.cod) || 0) - (Number(t.cod) || 0));
      if (Math.abs(codDiff) > 1) {
        warnings.push('فرق تحصيل: بالشيت ' + fmtMoneyAr(s.cod) + ' ج وفي تربو ' + fmtMoneyAr(t.cod) + ' ج');
      }
      if (s.gov && t.gov && !areGovsEquivalentForCompare(s.gov, t.gov)) {
        // Ignore Ismailia / Sharqia border case for El Salheya only if city matches, otherwise warn
        if (!(normNoAl(s.addr).includes('صالحيه') && normNoAl(t.city).includes('صالحيه'))) {
          warnings.push('المحافظة بالشيت (' + s.gov + ') بينما في تربو (' + t.gov + (t.city ? ' - ' + t.city : '') + ')');
        }
      }
      if (t.delayReason && (t.delayReason.includes('تم التسليم') || t.delayReason.includes('تعديل المبلغ'))) {
        warnings.push('تنبيه المندوب: ' + t.delayReason);
      }
      results.push({
        kind: 'matched',
        hasWarning: warnings.length > 0,
        warnings,
        matchVia: hit.via,
        inv: s.inv || t.inv || '-',
        code: t.code,
        name: s.name || t.receiver,
        turboName: t.receiver,
        phone: s.phone1 || t.phone1,
        govSheet: s.gov,
        addrSheet: s.addr,
        govTurbo: t.gov + (t.city ? ' - ' + t.city : ''),
        branch: t.branch,
        sheetCod: s.cod,
        turboCod: t.cod,
        tabSlug: t.tabSlug,
        tabLabel: t.tabLabel,
        statusText: t.statusText,
        captainName: t.captainName,
        captainPhone: t.captainPhone,
        detailNote: warnings.length ? warnings.join(' • ') : (t.delayReason || s.note || '')
      });
    } else {
      // Missing from selected tabs! Locate where it actually is in extraShipments or local ledger
      const sPhones = [s.phone10, s.phone2_10].filter(Boolean);
      let foundExtra = null;
      if (s.inv) {
        foundExtra = extraPool.find(e => e.inv && e.inv === s.inv);
      }
      if (!foundExtra && sPhones.length) {
        foundExtra = extraPool.find(e => {
          const ep = [e.phone10, e.phone2_10].filter(Boolean);
          return sPhones.some(sp => ep.includes(sp));
        });
      }

      let whereLabel = '❌ غير موجود في تربو';
      let whereExplain = 'لم يتم العثور على هذا الأوردر في حساب تربو (لم يُرسل بعد أو محذوف)';
      let foundCode = s.codeHint || '-';
      let foundCap = '';

      if (foundExtra) {
        foundCode = foundExtra.code || foundCode;
        whereLabel = '📌 موجود في تابة: ' + foundExtra.tabLabel;
        const reasonBits = [];
        if (foundExtra.returnedWarehouseName) reasonBits.push(foundExtra.returnedWarehouseName);
        if (foundExtra.returnedReason) reasonBits.push('السبب: ' + foundExtra.returnedReason);
        if (foundExtra.delayReason) reasonBits.push(foundExtra.delayReason);
        if (foundExtra.tabSlug === 'pending') reasonBits.push('مرفوع على تربو ولم يُستلم بعد ليدخل قيد التنفيذ');
        if (foundExtra.tabSlug === 'delivered' || foundExtra.tabSlug === 'supplied') reasonBits.push('تم تسليم الأوردر للعميل بالفعل');
        whereExplain = reasonBits.join(' • ') || ('الحالة الحالية في تربو: ' + foundExtra.statusText);
        foundCap = foundExtra.captainName || '';
      } else {
        const localHit = (walletTransactions || []).find(w =>
          (s.inv && String(w.inv || '') === s.inv) ||
          (s.phone10 && normalizePhone10(w.customerPhone || '') === s.phone10)
        );
        if (localHit && localHit.apiCode) {
          foundCode = String(localHit.apiCode);
          whereLabel = '🔎 مرسل سابقاً (#' + foundCode + ')';
          whereExplain = 'خارج التابات المحددة حالياً' + (localHit.shipmentState ? ' — آخر حالة محفوظة: ' + localHit.shipmentState : ' (غالباً تم التوريد أو مرتجع قديم)');
        }
      }

      results.push({
        kind: 'missing_turbo',
        hasWarning: true,
        warnings: [whereExplain],
        matchVia: '',
        inv: s.inv || '-',
        code: foundCode,
        name: s.name,
        turboName: foundExtra ? foundExtra.receiver : '',
        phone: s.phone1,
        govSheet: s.gov,
        addrSheet: s.addr,
        govTurbo: foundExtra ? (foundExtra.gov + (foundExtra.city ? ' - ' + foundExtra.city : '')) : '-',
        branch: foundExtra ? foundExtra.branch : '',
        sheetCod: s.cod,
        turboCod: foundExtra ? (foundExtra.cod || foundExtra.oldCod) : null,
        tabSlug: foundExtra ? foundExtra.tabSlug : 'none',
        tabLabel: whereLabel,
        statusText: foundExtra ? foundExtra.statusText : 'غير موجود بالتابات',
        captainName: foundCap,
        captainPhone: '',
        detailNote: whereExplain
      });
    }
  }

  // Unmatched Turbo shipments (Active in Turbo's selected tabs, NOT in uploaded sheet)
  for (const t of turboPool) {
    if (t._matched) continue;
    results.push({
      kind: 'extra_turbo',
      hasWarning: true,
      warnings: ['موجود في تربو بتابة (' + t.tabLabel + ') وغير مدرج في الشيت المرفوع'],
      matchVia: '',
      inv: t.inv || '-',
      code: t.code,
      name: t.receiver,
      turboName: t.receiver,
      phone: t.phone1,
      govSheet: '-',
      addrSheet: t.address,
      govTurbo: t.gov + (t.city ? ' - ' + t.city : ''),
      branch: t.branch,
      sheetCod: null,
      turboCod: t.cod,
      tabSlug: t.tabSlug,
      tabLabel: t.tabLabel,
      statusText: t.statusText,
      captainName: t.captainName,
      captainPhone: t.captainPhone,
      detailNote: (t.delayReason ? 'سبب التأجيل: ' + t.delayReason : '') + (t.notes ? (t.delayReason ? ' • ' : '') + t.notes : '')
    });
  }

  // Sort: missing_turbo first, then extra_turbo, then warnings, then matched
  const rankKind = r => r.kind === 'missing_turbo' ? 1 : (r.kind === 'extra_turbo' ? 2 : (r.hasWarning ? 3 : 4));
  results.sort((a, b) => rankKind(a) - rankKind(b));
  turboCompareState.comparisonRows = results;
}

async function preloadTurboCompareTabCounts() {
  if (_turboCompareCountsPreloaded) return;
  _turboCompareCountsPreloaded = true;
  try {
    const res = await callTurboStatusShipmentsApi(
      ['kyd-altnfyth', 'out-for-delivery', 'delayed-with-captain'],
      ['pending', 'delivered', 'returned-to-receiver-with-captain'],
      { maxPages: 1, extraMaxPages: 1, enrichDetails: false }
    );
    turboCompareState.tabCounts = Object.assign({}, turboCompareState.tabCounts, res.tabCounts || {});
    renderTurboCompareTabCountPills();
  } catch (e) {}
}

function renderTurboCompareTabCountPills() {
  const tc = turboCompareState.tabCounts || {};
  const slugs = ['kyd-altnfyth', 'out-for-delivery', 'delayed-with-captain', 'pending', 'delivered'];
  for (const sl of slugs) {
    const el = document.getElementById('tcCnt_' + sl);
    if (el && tc[sl] !== undefined) el.textContent = tc[sl];
  }
}

async function initTurboCompareViewOnOpen() {
  renderTurboCompareTabCountPills();
  renderTurboCompareKpisAndCounts();
  if (!Object.keys(turboCompareState.tabCounts || {}).length) {
    preloadTurboCompareTabCounts();
  }
}

async function runTurboSheetComparison(silent) {
  const btn = document.getElementById('btnRunTurboCompareNow');
  const syncBadge = document.getElementById('tcLiveSyncBadge');
  const selectedSlugs = getSelectedCompareTurboSlugs();
  const extraLookup = [
    'pending', 'incompleted', 'kyd-altnfyth', 'out-for-delivery', 'delayed-with-captain',
    'delivered', 'returned-to-receiver-with-captain', 'destroyed-returns',
    'missing-returns', 're-shipped-return', 'delivered-returns', 'supplied'
  ].filter(s => !selectedSlugs.includes(s));

  if (btn) {
    btn.disabled = true;
    btn.textContent = '⏳ جاري سحب تابات تربو والمقارنة...';
  }
  if (syncBadge) {
    syncBadge.className = 'mini-badge badge-info';
    syncBadge.textContent = '⏳ جاري فحص التابات الحية في تربو...';
  }

  try {
    const data = await callTurboStatusShipmentsApi(selectedSlugs, extraLookup, {
      maxPages: 5,
      extraMaxPages: 2,
      enrichDetails: true
    });
    turboCompareState.tabCounts = data.tabCounts || {};
    turboCompareState.turboShipments = (data.shipments || []).map(normalizeTurboCompareItem);
    turboCompareState.extraShipments = (data.extraShipments || []).map(normalizeTurboCompareItem);
    turboCompareState.lastSyncedAt = new Date().toISOString();
    _turboCompareCountsPreloaded = true;

    renderTurboCompareTabCountPills();
    recomputeTurboComparisonMatrix();

    // Auto-select smart filter: if there are diffs, show diffs; else if warnings, show warnings; else all
    const rows = turboCompareState.comparisonRows;
    const diffCnt = rows.filter(r => r.kind === 'missing_turbo' || r.kind === 'extra_turbo').length;
    if (!turboCompareState.parsedSheetRows.length) {
      turboCompareState.filter = 'all';
    } else if (diffCnt > 0) {
      turboCompareState.filter = 'diffs';
    } else {
      turboCompareState.filter = 'all';
    }
    syncTurboCompareFilterButtonsUI();
    renderTurboCompareKpisAndCounts();
    renderTurboCompareTable();

    if (syncBadge) {
      const tm = new Date().toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' });
      syncBadge.className = 'mini-badge badge-ok';
      syncBadge.textContent = '🟢 تم السحب من تربو (' + turboCompareState.turboShipments.length + ' شحنة بالتابات • ' + tm + ')';
    }
    if (!silent) {
      if (turboCompareState.parsedSheetRows.length) {
        showToast('✅ تمت المقارنة مع تربو: ' + diffCnt + ' فروقات تم كشفها من إجمالي ' + turboCompareState.parsedSheetRows.length + ' أوردر بالشيت!', diffCnt > 0 ? '#d97706' : '#059669');
      } else {
        showToast('☁️ تم سحب ' + turboCompareState.turboShipments.length + ' شحنة من تابات تربو المحددة — ارفع الشيت للمقارنة', '#059669');
      }
    }
  } catch (e) {
    if (syncBadge) {
      syncBadge.className = 'mini-badge badge-warn';
      syncBadge.textContent = '⚠️ تعذر السحب: ' + (e.message || 'تحقق من الاتصال');
    }
    if (!silent) showToast('❌ تعذر مقارنة الشيت مع تربو: ' + e.message, '#dc2626');
  } finally {
    if (btn) {
      btn.disabled = false;
      btn.textContent = '🔄 سحب ومقارنة مع تربو الآن';
    }
  }
}

function setTurboCompareFilter(f) {
  turboCompareState.filter = f || 'all';
  syncTurboCompareFilterButtonsUI();
  renderTurboCompareTable();
}

function syncTurboCompareFilterButtonsUI() {
  const map = {
    diffs: 'tcfDiffs',
    missing_turbo: 'tcfMissingTurbo',
    extra_turbo: 'tcfExtraTurbo',
    warnings: 'tcfWarnings',
    matched: 'tcfMatched',
    all: 'tcfAll'
  };
  Object.entries(map).forEach(([k, id]) => {
    document.getElementById(id)?.classList.toggle('active', turboCompareState.filter === k);
  });
}

function renderTurboCompareKpisAndCounts() {
  const rows = turboCompareState.comparisonRows || [];
  const missingCnt = rows.filter(r => r.kind === 'missing_turbo').length;
  const extraCnt = rows.filter(r => r.kind === 'extra_turbo').length;
  const matchedCnt = rows.filter(r => r.kind === 'matched').length;
  const warnCnt = rows.filter(r => r.kind === 'matched' && r.hasWarning).length;
  const diffCnt = missingCnt + extraCnt;

  const setTxt = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v; };
  setTxt('tcKpiSheetTotal', turboCompareState.parsedSheetRows.length);
  setTxt('tcKpiSheetSub', turboCompareState.fileName ? turboCompareState.fileName : 'ارفع شيت إكسل لبدء المقارنة');
  setTxt('tcKpiTurboTotal', turboCompareState.turboShipments.length);

  const tc = turboCompareState.tabCounts || {};
  setTxt('tcKpiTurboSub',
    'تنفيذ: ' + (tc['kyd-altnfyth'] ?? 0) +
    ' • مندوب: ' + (tc['out-for-delivery'] ?? 0) +
    ' • مؤجل: ' + (tc['delayed-with-captain'] ?? 0)
  );
  setTxt('tcKpiMissingInTurbo', missingCnt);
  setTxt('tcKpiExtraInTurbo', extraCnt);
  setTxt('tcKpiMatched', matchedCnt);
  setTxt('tcKpiWarningsSub', 'تنبيهات فرق مبلغ/محافظة: ' + warnCnt);

  setTxt('tcfCntDiffs', diffCnt);
  setTxt('tcfCntMissing', missingCnt);
  setTxt('tcfCntExtra', extraCnt);
  setTxt('tcfCntWarn', warnCnt);
  setTxt('tcfCntMatched', matchedCnt);
  setTxt('tcfCntAll', rows.length);

  updateTurboCompareDiffBadge(diffCnt);
}

function getFilteredTurboCompareRows() {
  const f = turboCompareState.filter || 'all';
  const q = normAr(document.getElementById('tcSearchInput')?.value || '');
  return (turboCompareState.comparisonRows || []).filter(r => {
    if (f === 'diffs' && r.kind !== 'missing_turbo' && r.kind !== 'extra_turbo') return false;
    if (f === 'missing_turbo' && r.kind !== 'missing_turbo') return false;
    if (f === 'extra_turbo' && r.kind !== 'extra_turbo') return false;
    if (f === 'warnings' && !(r.kind === 'matched' && r.hasWarning)) return false;
    if (f === 'matched' && r.kind !== 'matched') return false;
    if (q) {
      const hay = normAr([r.inv, r.code, r.name, r.turboName, r.phone, r.govSheet, r.govTurbo, r.addrSheet, r.tabLabel, r.captainName, r.detailNote].join(' '));
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}

function renderTurboCompareTable() {
  const tbody = document.getElementById('turboCompareTableBody');
  if (!tbody) return;
  if (!turboCompareState.comparisonRows.length) {
    tbody.innerHTML = '<tr><td colspan="10" style="text-align:center;padding:38px 16px;color:var(--text-muted);font-weight:700;">📂 ارفع شيت الأوردرات من الأعلى (أو اضغط "استخدام الشيت المفتوح") ليتم سحب أوردرات تربو الحية وإظهار المقارنة والفروقات فوراً.</td></tr>';
    return;
  }

  const list = getFilteredTurboCompareRows();
  if (!list.length) {
    tbody.innerHTML = '<tr><td colspan="10" style="text-align:center;padding:32px 16px;color:var(--emerald);font-weight:800;">🎉 لا توجد صفوف في هذا الفلتر (لا توجد فروقات مطابقة للبحث الحالي)!</td></tr>';
    return;
  }

  tbody.innerHTML = list.map((r, idx) => {
    let badgeHtml = '';
    let rowBg = '';
    if (r.kind === 'missing_turbo') {
      badgeHtml = '<span class="mini-badge badge-err" style="margin:0;">🔴 بالشيت وغير موجود بالتابات</span>';
      rowBg = 'background:rgba(244,63,94,0.06);';
    } else if (r.kind === 'extra_turbo') {
      badgeHtml = '<span class="mini-badge badge-warn" style="margin:0;">🟠 بتربو وغير موجود بالشيت</span>';
      rowBg = 'background:rgba(245,158,11,0.07);';
    } else if (r.hasWarning) {
      badgeHtml = '<span class="mini-badge badge-warn" style="margin:0;">⚠️ متطابق مع تنبيه</span>';
      rowBg = 'background:rgba(245,158,11,0.04);';
    } else {
      badgeHtml = '<span class="mini-badge badge-ok" style="margin:0;">✅ متطابق (' + escHtmlSafe(r.matchVia) + ')</span>';
    }

    const tabBadgeCls = r.tabSlug === 'out-for-delivery' ? 'badge-ok'
      : (r.tabSlug === 'delayed-with-captain' ? 'badge-warn'
      : (r.tabSlug === 'kyd-altnfyth' ? 'badge-info' : 'badge-err'));

    const capInfo = r.captainName
      ? ('<div style="font-weight:800;font-size:0.78rem;">🧑‍✈️ ' + escHtmlSafe(r.captainName) + (r.captainPhone ? ' <span style="direction:ltr;font-family:monospace;">(' + escHtmlSafe(r.captainPhone) + ')</span>' : '') + '</div>')
      : '';

    return '<tr style="' + rowBg + '">' +
      '<td style="text-align:center;font-weight:800;">' + (idx + 1) + '</td>' +
      '<td>' + badgeHtml + '</td>' +
      '<td style="text-align:center;font-weight:800;font-family:monospace;">' + escHtmlSafe(r.inv) + '</td>' +
      '<td style="text-align:center;font-family:monospace;font-weight:700;color:var(--primary);">' + escHtmlSafe(r.code || '-') + '</td>' +
      '<td>' +
        '<div style="font-weight:800;">' + escHtmlSafe(r.name || '-') + '</div>' +
        '<div style="font-family:monospace;font-size:0.76rem;color:var(--text-secondary);direction:ltr;text-align:right;">' + escHtmlSafe(r.phone || '-') + '</div>' +
      '</td>' +
      '<td>' +
        '<div style="font-weight:700;font-size:0.78rem;">' + escHtmlSafe(r.govSheet !== '-' ? r.govSheet : r.govTurbo) + '</div>' +
        '<div style="font-size:0.73rem;color:var(--text-muted);max-width:210px;white-space:normal;">' + escHtmlSafe(r.addrSheet || r.govTurbo || '') + '</div>' +
      '</td>' +
      '<td style="text-align:center;font-weight:800;">' + (r.sheetCod !== null ? (fmtMoneyAr(r.sheetCod) + ' ج') : '-') + '</td>' +
      '<td style="text-align:center;font-weight:800;color:var(--sky);">' + (r.turboCod !== null ? (fmtMoneyAr(r.turboCod) + ' ج') : '-') + '</td>' +
      '<td><span class="mini-badge ' + tabBadgeCls + '" style="margin:0;white-space:normal;">' + escHtmlSafe(r.tabLabel) + '</span>' +
        (r.statusText && r.statusText !== r.tabLabel ? '<div style="font-size:0.71rem;color:var(--text-muted);margin-top:2px;">' + escHtmlSafe(r.statusText) + '</div>' : '') +
      '</td>' +
      '<td style="white-space:normal;font-size:0.76rem;">' +
        capInfo +
        '<div style="color:' + (r.hasWarning ? 'var(--rose-text)' : 'var(--text-secondary)') + ';font-weight:' + (r.hasWarning ? '700' : '500') + ';">' + escHtmlSafe(r.detailNote || '-') + '</div>' +
      '</td>' +
    '</tr>';
  }).join('');
}

function exportTurboCompareExcel() {
  const rows = turboCompareState.comparisonRows || [];
  if (!rows.length) {
    showToast('⚠️ قم برفع شيت وتشغيل المقارنة مع تربو أولاً', '#d97706');
    return;
  }
  const wb = XLSX.utils.book_new();
  wb.Workbook = { Views: [{ RTL: true }] };

  const buildSheet = (arr, sheetName) => {
    const data = arr.length ? arr : [{ 'ملاحظة': 'لا توجد بيانات في هذا القسم' }];
    const ws = XLSX.utils.json_to_sheet(data);
    ws['!cols'] = Object.keys(data[0]).map(k => ({ wch: Math.min(48, Math.max(14, k.length + 10)) }));
    ws['!views'] = [{ rightToLeft: true }];
    XLSX.utils.book_append_sheet(wb, ws, sheetName);
  };

  const diffRows = rows.filter(r => r.kind === 'missing_turbo' || r.kind === 'extra_turbo' || r.hasWarning).map(r => ({
    'نوع الفرق': r.kind === 'missing_turbo' ? 'في الشيت وغير موجود بالتابات المحددة' : (r.kind === 'extra_turbo' ? 'في تربو وغير موجود بالشيت' : 'متطابق مع تنبيه'),
    'رقم الفاتورة': r.inv,
    'كود تربو': r.code,
    'العميل': r.name,
    'التليفون': r.phone,
    'المحافظة بالشيت': r.govSheet,
    'المحافظة بتربو': r.govTurbo,
    'مبلغ الشيت': r.sheetCod ?? '-',
    'مبلغ تربو': r.turboCod ?? '-',
    'مكانه الفعلي / التابة في تربو': r.tabLabel,
    'المندوب': r.captainName || '-',
    'رقم المندوب': r.captainPhone || '-',
    'التوضيح والسبب': r.detailNote || ''
  }));

  const allRowsFormatted = rows.map(r => ({
    'نتيجة المقارنة': r.kind === 'missing_turbo' ? '❌ بالشيت وغير موجود بالتابات' : (r.kind === 'extra_turbo' ? '🟠 بتربو وغير موجود بالشيت' : (r.hasWarning ? '⚠️ متطابق مع تنبيه' : '✅ متطابق')),
    'رقم الفاتورة': r.inv,
    'كود تربو': r.code,
    'العميل': r.name,
    'التليفون': r.phone,
    'المحافظة بالشيت': r.govSheet,
    'العنوان': r.addrSheet,
    'المحافظة بتربو': r.govTurbo,
    'مبلغ الشيت': r.sheetCod ?? '-',
    'مبلغ تربو': r.turboCod ?? '-',
    'التابة في تربو': r.tabLabel,
    'الحالة التفصيلية': r.statusText,
    'المندوب': r.captainName || '-',
    'رقم المندوب': r.captainPhone || '-',
    'الملاحظات / السبب': r.detailNote || ''
  }));

  buildSheet(diffRows, 'ملخص الفروقات');
  buildSheet(allRowsFormatted, 'المقارنة الكاملة');

  const stamp = getLocalDateStr(new Date());
  const outName = 'مقارنة_شيت_الاوردرات_مع_تربو_' + stamp + '.xlsx';
  XLSX.writeFile(wb, outName);
  showToast('📥 تم تحميل (' + outName + ') بنجاح!', '#059669');
}

// ----------------- CURRENT RETURNS TAB ENGINE (المرتجعات الحالية في تربو) -----------------
function mapRawReturnItemToRow(it) {
  const norm = normalizeTurboCompareItem(it);
  const salesLookup = getSalesLookupIndexes();
  const sales = resolveOrderSalesName({
    sales: it.sales || '',
    turboCode: norm.code,
    inv: norm.inv,
    receiverPhone: norm.phone1,
    receiverName: norm.receiver,
    notes: [norm.notes, norm.returnedReason, norm.delayReason].filter(Boolean).join(' '),
    sub_sender: it.sub_sender || it.second_client || '',
    content: it.order_summary || ''
  }, salesLookup);

  let category = 'in_company';
  if (norm.tabSlug === 'destroyed-returns' || norm.tabSlug === 'missing-returns') {
    category = 'alerts';
  } else if (norm.tabSlug === 're-shipped-return') {
    category = 'reshipped';
  } else if (norm.tabSlug === 'delivered-returns') {
    category = 'delivered_returns';
  }

  const refDateMs = Date.parse(norm.updatedAt || norm.createdAt || '') || 0;
  const ageDays = refDateMs > 0 ? Math.max(0, Math.floor((Date.now() - refDateMs) / 86400000)) : 0;

  return {
    id: norm.id,
    code: norm.code,
    inv: norm.inv || '-',
    receiver: norm.receiver,
    phone1: norm.phone1,
    gov: norm.gov || '-',
    city: norm.city || '',
    branch: norm.branch || '-',
    address: norm.address || '',
    orderValue: norm.oldCod || norm.cod || 0,
    sales: sales || '',
    captainName: norm.captainName || '',
    captainPhone: norm.captainPhone || '',
    tabSlug: norm.tabSlug,
    tabLabel: norm.tabLabel,
    warehouseStatus: norm.returnedWarehouseName || norm.statusText || norm.tabLabel,
    returnReason: norm.returnedReason || norm.delayReason || norm.notes || 'بدون سبب مسجل',
    delayReason: norm.delayReason || '',
    content: String(it.order_summary || '').trim(),
    createdAt: formatCourierSentDateTime(norm.createdAt),
    updatedAt: formatCourierSentDateTime(norm.updatedAt || norm.createdAt),
    ageDays,
    category
  };
}

async function initTurboReturnsViewOnOpen() {
  populateTurboReturnsGovSelect();
  renderTurboReturnsKpisAndCounts();
  renderTurboReturnsTable();

  if (!_turboReturnsAutoSyncedOnce) {
    _turboReturnsAutoSyncedOnce = true;
    const cachedAtMs = Date.parse(SERVER_DB.turboReturnsCache?.updatedAt || '') || 0;
    if (turboReturnsList.length > 0 && cachedAtMs > 0 && (Date.now() - cachedAtMs) < 90000) {
      const badge = document.getElementById('trLiveSyncBadge');
      if (badge) {
        badge.className = 'mini-badge badge-ok';
        badge.textContent = '⚡ مرتجعات محدثة (' + turboReturnsList.filter(x => x.category === 'in_company').length + ' مرتجع حالي بالشركة)';
      }
      return;
    }
    await sleepMs(20);
    await fetchTurboCurrentReturns(true);
  }
}

async function fetchTurboCurrentReturns(silent) {
  const btn = document.getElementById('btnPullTurboReturnsNow');
  const badge = document.getElementById('trLiveSyncBadge');
  if (btn) {
    btn.disabled = true;
    btn.textContent = '⏳ جاري سحب المرتجعات الحالية من تربو...';
  }
  if (badge) {
    badge.className = 'mini-badge badge-info';
    badge.textContent = '⏳ جاري الاتصال بتربو لجلب المرتجعات...';
  }

  try {
    const activeSlugs = [
      'returned-to-receiver-with-captain',
      'destroyed-returns',
      'missing-returns',
      're-shipped-return'
    ];
    const data = await callTurboStatusShipmentsApi(activeSlugs, [], {
      maxPages: 4,
      enrichDetails: true
    });

    const preservedDelivered = turboReturnsList.filter(x => x.category === 'delivered_returns');
    const freshRows = (data.shipments || []).map(mapRawReturnItemToRow);
    turboReturnsList = freshRows.concat(preservedDelivered);
    turboReturnsTabCounts = Object.assign({}, turboReturnsTabCounts, data.tabCounts || {});

    populateTurboReturnsGovSelect();
    saveTurboReturnsCacheToDb();
    renderTurboReturnsKpisAndCounts();
    renderTurboReturnsTable();

    const inComp = freshRows.filter(x => x.category === 'in_company').length;
    if (badge) {
      const tm = new Date().toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' });
      badge.className = 'mini-badge badge-ok';
      badge.textContent = '🟢 محدث من تربو (' + inComp + ' مرتجع حالي بالشركة • ' + tm + ')';
    }
    if (!silent) {
      showToast('✅ تم سحب المرتجعات الحالية من تربو (' + inComp + ' مرتجع في الشركة حالياً)!', '#059669');
    }
  } catch (e) {
    if (badge) {
      badge.className = 'mini-badge badge-warn';
      badge.textContent = '⚠️ تعذر سحب المرتجعات: ' + (e.message || 'تأكد من الإنترنت');
    }
    if (!silent) showToast('❌ تعذر جلب المرتجعات من تربو: ' + e.message, '#dc2626');
  } finally {
    if (btn) {
      btn.disabled = false;
      btn.textContent = '🔄 سحب وتحديث المرتجعات الحالية من تربو';
    }
  }
}

async function fetchTurboDeliveredReturnsArchive() {
  const btn = document.getElementById('btnLoadDeliveredReturns');
  if (btn) {
    btn.disabled = true;
    btn.textContent = '⏳ جاري جلب مرتجعات وصلتني...';
  }
  try {
    const data = await callTurboStatusShipmentsApi(['delivered-returns'], [], {
      maxPages: 2,
      enrichDetails: false
    });
    const archiveRows = (data.shipments || []).map(mapRawReturnItemToRow);
    const nonDelivered = turboReturnsList.filter(x => x.category !== 'delivered_returns');
    turboReturnsList = nonDelivered.concat(archiveRows);
    turboReturnsTabCounts = Object.assign({}, turboReturnsTabCounts, data.tabCounts || {});
    populateTurboReturnsGovSelect();
    saveTurboReturnsCacheToDb();
    setTurboReturnsFilter('delivered_returns');
    renderTurboReturnsKpisAndCounts();
    showToast('📦 تم جلب ' + archiveRows.length + ' مرتجع مستلم (وصلتني) من تربو!', '#059669');
  } catch (e) {
    showToast('❌ تعذر جلب أرشيف المرتجعات المستلمة: ' + e.message, '#dc2626');
  } finally {
    if (btn) {
      btn.disabled = false;
      btn.textContent = '📦 جلب مرتجعات وصلتني';
    }
  }
}

function populateTurboReturnsGovSelect() {
  const sel = document.getElementById('trGovFilterSelect');
  if (!sel) return;
  const prev = sel.value || '';
  const govs = Array.from(new Set(turboReturnsList.map(r => r.gov).filter(g => g && g !== '-'))).sort();
  sel.innerHTML = '<option value="">كل المحافظات (' + govs.length + ')</option>' +
    govs.map(g => '<option value="' + escHtmlSafe(g) + '"' + (g === prev ? ' selected' : '') + '>' + escHtmlSafe(g) + '</option>').join('');
}

function setTurboReturnsFilter(f) {
  activeTurboReturnsFilter = f || 'in_company';
  const map = {
    in_company: 'trfActive',
    alerts: 'trfAlert',
    reshipped: 'trfReshipped',
    delivered_returns: 'trfDeliveredReturns',
    all: 'trfAll'
  };
  Object.entries(map).forEach(([k, id]) => {
    document.getElementById(id)?.classList.toggle('active', activeTurboReturnsFilter === k);
  });
  renderTurboReturnsTable();
}

function renderTurboReturnsKpisAndCounts() {
  const inComp = turboReturnsList.filter(r => r.category === 'in_company');
  const alerts = turboReturnsList.filter(r => r.category === 'alerts');
  const reship = turboReturnsList.filter(r => r.category === 'reshipped');
  const deliv = turboReturnsList.filter(r => r.category === 'delivered_returns');

  const totalVal = inComp.reduce((acc, r) => acc + (Number(r.orderValue) || 0), 0);
  const oldestDays = inComp.reduce((mx, r) => Math.max(mx, r.ageDays || 0), 0);

  const setTxt = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v; };
  setTxt('trKpiInCompanyCount', inComp.length);
  setTxt('trKpiInCompanySub', oldestDays > 0 ? ('أقدم تحديث منذ ' + oldestDays + ' يوم') : 'في مخازن وفروع تربو حالياً');
  setTxt('trKpiTotalValue', fmtMoneyAr(totalVal) + ' ج');
  setTxt('trKpiAlertCount', alerts.length);
  setTxt('trKpiReshippedCount', turboReturnsTabCounts['re-shipped-return'] ?? reship.length);

  setTxt('trfCntActive', inComp.length);
  setTxt('trfCntAlert', alerts.length);
  setTxt('trfCntReshipped', reship.length);
  setTxt('trfCntDelivered', deliv.length || (turboReturnsTabCounts['delivered-returns'] ?? 0));
  setTxt('trfCntAll', turboReturnsList.length);

  updateTurboReturnsBadgeCount();
}

function getFilteredTurboReturnsRows() {
  const f = activeTurboReturnsFilter || 'in_company';
  const govF = document.getElementById('trGovFilterSelect')?.value || '';
  const q = normAr(document.getElementById('trSearchInput')?.value || '');
  return turboReturnsList.filter(r => {
    if (f !== 'all' && r.category !== f) return false;
    if (govF && r.gov !== govF) return false;
    if (q) {
      const hay = normAr([r.code, r.inv, r.receiver, r.phone1, r.gov, r.city, r.branch, r.sales, r.captainName, r.warehouseStatus, r.returnReason, r.content].join(' '));
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}

function renderTurboReturnsTable() {
  const tbody = document.getElementById('turboReturnsTableBody');
  if (!tbody) return;

  if (activeTurboReturnsFilter === 'delivered_returns' && !turboReturnsList.some(x => x.category === 'delivered_returns')) {
    tbody.innerHTML = '<tr><td colspan="10" style="text-align:center;padding:34px 16px;color:var(--text-muted);font-weight:700;">📦 اضغط على زر <strong>"جلب مرتجعات وصلتني"</strong> بالأعلى لتحميل أرشيف المرتجعات المستلمة.</td></tr>';
    return;
  }

  const list = getFilteredTurboReturnsRows();
  if (!list.length) {
    tbody.innerHTML = '<tr><td colspan="10" style="text-align:center;padding:34px 16px;color:var(--text-muted);font-weight:700;">لا توجد مرتجعات مطابقة للفلتر الحالي.</td></tr>';
    return;
  }

  tbody.innerHTML = list.map((r, idx) => {
    const waPhone = normalizePhone10(r.phone1);
    const waHref = waPhone ? ('https://wa.me/20' + waPhone + '?text=' + encodeURIComponent('أهلاً بحضرتك أ/ ' + r.receiver + '، بخصوص أوردر حضرتك رقم ' + (r.inv !== '-' ? r.inv : r.code) + ' مع شركة الشحن...')) : '';
    const statusCls = r.category === 'alerts' ? 'badge-err' : (r.category === 'reshipped' ? 'badge-info' : (r.category === 'delivered_returns' ? 'badge-ok' : 'badge-warn'));
    const ageBadge = r.ageDays >= 3
      ? '<span class="mini-badge badge-err" style="margin:2px 0 0 0;font-size:0.68rem;">⏰ منذ ' + r.ageDays + ' يوم</span>'
      : (r.ageDays > 0 ? '<span class="mini-badge badge-info" style="margin:2px 0 0 0;font-size:0.68rem;">منذ ' + r.ageDays + ' يوم</span>' : '');

    return '<tr>' +
      '<td style="text-align:center;font-weight:800;">' + (idx + 1) + '</td>' +
      '<td style="text-align:center;">' +
        '<div style="font-family:monospace;font-weight:800;color:var(--primary);">' + escHtmlSafe(r.code) + '</div>' +
        '<div style="font-size:0.73rem;color:var(--text-muted);">فاتورة: <strong>' + escHtmlSafe(r.inv) + '</strong></div>' +
      '</td>' +
      '<td style="font-size:0.74rem;">' +
        '<div style="direction:ltr;text-align:right;font-family:monospace;">' + escHtmlSafe(r.updatedAt || r.createdAt) + '</div>' +
        ageBadge +
      '</td>' +
      '<td>' +
        '<div style="font-weight:800;">' + escHtmlSafe(r.receiver || '-') + '</div>' +
        '<div style="font-family:monospace;font-size:0.76rem;color:var(--text-secondary);direction:ltr;text-align:right;">' + escHtmlSafe(r.phone1 || '-') + '</div>' +
      '</td>' +
      '<td>' +
        '<div style="font-weight:700;font-size:0.78rem;">' + escHtmlSafe(r.gov + (r.city ? ' - ' + r.city : '')) + '</div>' +
        '<div style="font-size:0.72rem;color:var(--text-muted);">فرع: ' + escHtmlSafe(r.branch) + '</div>' +
      '</td>' +
      '<td style="text-align:center;font-weight:800;color:var(--amber);">' + (r.orderValue ? (fmtMoneyAr(r.orderValue) + ' ج') : '-') + '</td>' +
      '<td style="text-align:center;">' + (r.sales ? '<span class="sales-chip">' + escHtmlSafe(r.sales) + '</span>' : '<span style="color:var(--text-muted);font-size:0.74rem;">-</span>') + '</td>' +
      '<td style="font-size:0.75rem;">' +
        (r.captainName ? '<div style="font-weight:700;">' + escHtmlSafe(r.captainName) + '</div>' : '<span style="color:var(--text-muted);">-</span>') +
        (r.captainPhone ? '<div style="font-family:monospace;direction:ltr;text-align:right;font-size:0.72rem;color:var(--text-secondary);">' + escHtmlSafe(r.captainPhone) + '</div>' : '') +
      '</td>' +
      '<td style="white-space:normal;">' +
        '<span class="mini-badge ' + statusCls + '" style="margin:0 0 3px 0;">' + escHtmlSafe(r.warehouseStatus) + '</span>' +
        '<div style="font-size:0.75rem;color:var(--rose-text);font-weight:700;">' + escHtmlSafe(r.returnReason) + '</div>' +
      '</td>' +
      '<td style="text-align:center;">' +
        (waHref ? '<a href="' + waHref + '" target="_blank" rel="noopener" class="btn btn-emerald" style="padding:4px 9px;font-size:0.74rem;text-decoration:none;">💬 واتس</a>' : '-') +
      '</td>' +
    '</tr>';
  }).join('');
}

function exportTurboReturnsExcel() {
  const list = getFilteredTurboReturnsRows();
  if (!list.length) {
    showToast('⚠️ لا توجد مرتجعات معروضة حالياً لتصديرها', '#d97706');
    return;
  }
  const rows = list.map((r, i) => ({
    'م': i + 1,
    'كود تربو': r.code,
    'رقم الفاتورة': r.inv,
    'تاريخ التحديث': r.updatedAt || r.createdAt,
    'منذ (أيام)': r.ageDays,
    'اسم العميل': r.receiver,
    'رقم الهاتف': r.phone1,
    'المحافظة': r.gov,
    'المنطقة': r.city,
    'فرع تربو': r.branch,
    'قيمة الأوردر الأصلية': r.orderValue,
    'sales': r.sales,
    'اسم المندوب': r.captainName,
    'تليفون المندوب': r.captainPhone,
    'التصنيف في تربو': r.tabLabel,
    'حالة المرتجع': r.warehouseStatus,
    'سبب الارتجاع': r.returnReason,
    'المحتوى': r.content
  }));

  const wb = XLSX.utils.book_new();
  wb.Workbook = { Views: [{ RTL: true }] };
  const ws = XLSX.utils.json_to_sheet(rows);
  ws['!cols'] = Object.keys(rows[0]).map(k => ({ wch: Math.min(44, Math.max(13, k.length + 8)) }));
  ws['!views'] = [{ rightToLeft: true }];
  XLSX.utils.book_append_sheet(wb, ws, 'المرتجعات الحالية');

  const stamp = getLocalDateStr(new Date());
  const outName = 'شيت_المرتجعات_الحالية_تربو_' + stamp + '.xlsx';
  XLSX.writeFile(wb, outName);
  showToast('📥 تم تحميل (' + outName + ') بعدد ' + rows.length + ' مرتجع!', '#059669');
}

// ================= UNIFIED 4-LIBRARY LIQUID GLASS ENGINE =================
// Integrates:
// 1. moekoelueker/open-glass-ui (CSS-first material tiers, lightAngle, adaptive frost/refraction)
// 2. rdev/liquid-glass-react (multi-mode SVG displacement: shader/standard/polar/prominent + dispersion)
// 3. shayann07/liquidglass (<liquid-glass> web component, Schlick Fresnel rim, superellipse bevel, spring touch)
// 4. iyinchao/liquid-glass-studio (1D height profiles, Snell refraction, directional glare, WebGL2 preview)
const LG_STORAGE_KEY = 'smart_shipping_liquid_glass_v5';
const DEFAULT_LG_CFG = {
  preset: 'ios26',
  material: 'regular',
  mode: 'shader',
  profile: 'squircle',
  wallpaper: 'oceanic',
  compactTables: false,
  ior: 1.50,
  thickness: 22,
  displacementScale: 36,
  blurAmount: 0.45,
  saturation: 165,
  aberrationIntensity: 2,
  fresnelIntensity: 0.65,
  glareAngle: 320,
  glareIntensity: 0.24,
  elasticity: 0.15,
  cornerRadius: 24,
  useShaderLens: true,
  overLight: false
};
const LG_PRESETS = {
  ios26: {
    preset: 'ios26', material: 'regular', mode: 'shader', profile: 'squircle',
    ior: 1.50, thickness: 22, displacementScale: 52, blurAmount: 0.45, saturation: 165,
    aberrationIntensity: 2, fresnelIntensity: 0.70, glareAngle: 320, glareIntensity: 0.28,
    elasticity: 0.15, cornerRadius: 24, useShaderLens: true, overLight: false
  },
  clear: {
    preset: 'clear', material: 'clear', mode: 'shader', profile: 'squircle',
    ior: 1.50, thickness: 18, displacementScale: 62, blurAmount: 0.18, saturation: 185,
    aberrationIntensity: 2.5, fresnelIntensity: 0.85, glareAngle: 335, glareIntensity: 0.36,
    elasticity: 0.20, cornerRadius: 26, useShaderLens: true, overLight: false
  },
  regular: {
    preset: 'regular', material: 'regular', mode: 'standard', profile: 'circle',
    ior: 1.46, thickness: 20, displacementScale: 44, blurAmount: 0.44, saturation: 160,
    aberrationIntensity: 1.5, fresnelIntensity: 0.60, glareAngle: 315, glareIntensity: 0.24,
    elasticity: 0.12, cornerRadius: 22, useShaderLens: true, overLight: false
  },
  frosted: {
    preset: 'frosted', material: 'frosted', mode: 'polar', profile: 'concave',
    ior: 1.40, thickness: 26, displacementScale: 30, blurAmount: 0.72, saturation: 145,
    aberrationIntensity: 1.0, fresnelIntensity: 0.48, glareAngle: 300, glareIntensity: 0.18,
    elasticity: 0.08, cornerRadius: 20, useShaderLens: true, overLight: true
  },
  prism: {
    preset: 'prism', material: 'clear', mode: 'prominent', profile: 'lip',
    ior: 1.72, thickness: 30, displacementScale: 86, blurAmount: 0.32, saturation: 210,
    aberrationIntensity: 6.5, fresnelIntensity: 1.10, glareAngle: 40, glareIntensity: 0.48,
    elasticity: 0.25, cornerRadius: 28, useShaderLens: true, overLight: false
  },
  obsidian: {
    preset: 'obsidian', material: 'regular', mode: 'shader', profile: 'squircle',
    ior: 1.56, thickness: 24, displacementScale: 58, blurAmount: 0.52, saturation: 190,
    aberrationIntensity: 3.0, fresnelIntensity: 0.95, glareAngle: 295, glareIntensity: 0.38,
    elasticity: 0.15, cornerRadius: 24, useShaderLens: true, overLight: false
  }
};
let lgConfig = Object.assign({}, DEFAULT_LG_CFG);
const _lgMapCache = {};

if (typeof window !== 'undefined' && typeof window.customElements !== 'undefined' && !window.customElements.get('liquid-glass')) {
  class LiquidGlassElement extends HTMLElement {
    connectedCallback() {
      if (!this.getAttribute('material')) this.setAttribute('material', lgConfig.material || 'regular');
      if (!this.getAttribute('engine')) this.setAttribute('engine', 'html');
    }
  }
  try { window.customElements.define('liquid-glass', LiquidGlassElement); } catch (e) {}
}

function lgSmoothStep(a, b, t) {
  const x = Math.max(0, Math.min(1, (t - a) / (b - a)));
  return x * x * (3 - 2 * x);
}

function lgRoundedRectSDF(x, y, width, height, radius) {
  const qx = Math.abs(x) - width + radius;
  const qy = Math.abs(y) - height + radius;
  return Math.min(Math.max(qx, qy), 0) + Math.sqrt(Math.max(qx, 0) ** 2 + Math.max(qy, 0) ** 2) - radius;
}

// 1D height profile h(x) from iyinchao/liquid-glass-studio (x in [0, 1], 0=outer edge, 1=flat center)
function lgProfileHeight(x, profile) {
  const t = Math.max(0, Math.min(1, x));
  if (profile === 'circle') {
    return Math.sqrt(Math.max(0, 1 - Math.pow(1 - t, 2)));
  }
  if (profile === 'concave') {
    return 1 - Math.sqrt(Math.max(0, 1 - t * t));
  }
  if (profile === 'lip') {
    const convex = Math.pow(Math.max(0, 1 - Math.pow(1 - t, 4)), 0.25);
    const dip = 0.22 * Math.exp(-Math.pow((t - 0.58) / 0.22, 2));
    return Math.max(0, convex - dip);
  }
  // Default: convex squircle h(x) = (1 - (1 - x)^4)^(1/4)
  return Math.pow(Math.max(0, 1 - Math.pow(1 - t, 4)), 0.25);
}

// Analytical/finite-difference slope + Snell's law displacement
function lgSnellDisplacement(distNorm, profile, ior) {
  if (distNorm >= 1) return 0;
  const eps = 0.004;
  const h1 = lgProfileHeight(Math.max(0, distNorm - eps), profile);
  const h2 = lgProfileHeight(Math.min(1, distNorm + eps), profile);
  const slope = (h2 - h1) / (2 * eps);
  const eta = 1 / Math.max(1.05, Number(ior) || 1.5);
  const cosTheta = 1 / Math.sqrt(1 + slope * slope);
  const sinTheta2 = Math.max(0, 1 - cosTheta * cosTheta);
  const sinPhi2 = eta * eta * sinTheta2;
  if (sinPhi2 >= 0.99) return slope * 0.55;
  const refractedTilt = Math.sqrt(sinPhi2) / Math.sqrt(1 - sinPhi2);
  return (slope >= 0 ? 1 : -1) * Math.min(1.6, refractedTilt);
}

function generateLiquidGlassSdfMap(w, h) {
  const mode = lgConfig.mode || 'shader';
  const profile = lgConfig.profile || 'squircle';
  const ior = Number(lgConfig.ior) || 1.5;
  const thickness = Number(lgConfig.thickness) || 22;
  const radius = Number(lgConfig.cornerRadius) || 24;
  const cacheKey = w + 'x' + h + '|' + mode + '|' + profile + '|' + ior.toFixed(2) + '|' + thickness + '|' + radius;
  if (_lgMapCache[cacheKey]) return _lgMapCache[cacheKey];

  try {
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) return '';

    const halfW = 0.5;
    const halfH = 0.5;
    const radNorm = Math.max(0.05, Math.min(0.45, (radius / Math.min(w, h)) * 0.9));
    const bezelNorm = Math.max(0.06, Math.min(0.44, thickness / 82));

    let maxScale = 0;
    const raw = [];
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const ix = x / w - 0.5;
        const iy = y / h - 0.5;
        const sdf = lgRoundedRectSDF(ix, iy, halfW - 0.01, halfH - 0.01, radNorm);
        let dx = 0;
        let dy = 0;
        let edgeMask = 0;

        if (sdf <= 0) {
          const depth = Math.min(1, -sdf / bezelNorm);
          // Outward SDF gradient direction
          const step = 0.003;
          const gx = lgRoundedRectSDF(ix + step, iy, halfW - 0.01, halfH - 0.01, radNorm) - sdf;
          const gy = lgRoundedRectSDF(ix, iy + step, halfW - 0.01, halfH - 0.01, radNorm) - sdf;
          const glen = Math.sqrt(gx * gx + gy * gy) || 1;
          const nx = gx / glen;
          const ny = gy / glen;

          if (mode === 'polar') {
            const rDist = Math.sqrt(ix * ix + iy * iy) || 0.0001;
            const ring = lgSmoothStep(1, 0, depth);
            const swirl = Math.sin(depth * Math.PI) * 0.65;
            dx = ((ix / rDist) * ring - (iy / rDist) * swirl * ring) * thickness * 0.55;
            dy = ((iy / rDist) * ring + (ix / rDist) * swirl * ring) * thickness * 0.55;
            edgeMask = ring;
          } else if (mode === 'prominent') {
            const dual = Math.sin(Math.min(1, depth * 1.15) * Math.PI);
            const outer = lgSmoothStep(1, 0, depth);
            const mag = (outer * 1.15 + dual * 0.45) * (thickness * 0.58) * (ior / 1.45);
            dx = nx * mag;
            dy = ny * mag;
            edgeMask = Math.min(1, outer * 0.95 + dual * 0.35);
          } else if (mode === 'standard') {
            const smooth = lgSmoothStep(1, 0, depth);
            const mag = smooth * thickness * 0.42;
            dx = nx * mag;
            dy = ny * mag;
            edgeMask = smooth * 0.85;
          } else {
            // 'shader': exact 1D height profile + Snell refraction
            const snell = lgSnellDisplacement(depth, profile, ior);
            const mag = snell * thickness * 0.48;
            dx = nx * mag;
            dy = ny * mag;
            edgeMask = depth < 1 ? Math.pow(1 - depth, 0.72) : 0;
          }
        }
        maxScale = Math.max(maxScale, Math.abs(dx), Math.abs(dy));
        raw.push(dx, dy, edgeMask);
      }
    }
    maxScale = Math.max(maxScale, 1);

    const imgData = ctx.createImageData(w, h);
    const data = imgData.data;
    let idx = 0;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const dx = raw[idx++];
        const dy = raw[idx++];
        const mask = raw[idx++];
        const edgeFade = Math.min(1, Math.min(x, y, w - x - 1, h - y - 1) / 2);
        const r = (dx * edgeFade) / maxScale + 0.5;
        const g = (dy * edgeFade) / maxScale + 0.5;
        const b = Math.max(0, Math.min(1, mask * edgeFade));
        const p = (y * w + x) * 4;
        data[p] = Math.max(0, Math.min(255, Math.round(r * 255)));
        data[p + 1] = Math.max(0, Math.min(255, Math.round(g * 255)));
        data[p + 2] = Math.max(0, Math.min(255, Math.round(b * 255)));
        data[p + 3] = 255;
      }
    }
    ctx.putImageData(imgData, 0, 0);
    const dataUrl = canvas.toDataURL();
    _lgMapCache[cacheKey] = dataUrl;
    return dataUrl;
  } catch (e) {
    return '';
  }
}

function loadLiquidGlassConfig() {
  try {
    const raw = localStorage.getItem(LG_STORAGE_KEY);
    if (raw) lgConfig = Object.assign({}, DEFAULT_LG_CFG, JSON.parse(raw));
  } catch (e) {}
  applyLiquidGlassConfig();
}

function applyLiquidGlassConfig(opts) {
  if (typeof document === 'undefined') return;
  const forceRun = !!(opts && opts.force);
  const root = document.documentElement;
  const matFrostAdj = lgConfig.material === 'clear' ? 0.55 : (lgConfig.material === 'frosted' ? 1.32 : 1);
  const blurPx = (((lgConfig.overLight ? 10 : 4) + Number(lgConfig.blurAmount || 0) * 30) * matFrostAdj).toFixed(1) + 'px';
  const ior = Number(lgConfig.ior) || 1.5;
  const r0 = Math.pow((ior - 1) / (ior + 1), 2);
  const fresnelEff = Math.min(1.5, Number(lgConfig.fresnelIntensity ?? 0.65) * (0.65 + r0 * 4.5));

  root.style.setProperty('--lg-blur', blurPx);
  root.style.setProperty('--lg-sat', Math.round(Number(lgConfig.saturation) || 165) + '%');
  root.style.setProperty('--lg-radius', Math.round(Number(lgConfig.cornerRadius) || 24) + 'px');
  root.style.setProperty('--lg-ior', ior.toFixed(2));
  root.style.setProperty('--lg-thickness', String(Math.round(Number(lgConfig.thickness) || 22)));
  root.style.setProperty('--lg-fresnel', fresnelEff.toFixed(2));
  root.style.setProperty('--lg-glare-angle', Math.round(Number(lgConfig.glareAngle) ?? 320) + 'deg');
  root.style.setProperty('--ogui-light-angle', Math.round(Number(lgConfig.glareAngle) ?? 320) + 'deg');
  root.style.setProperty('--lg-glare-opacity', Number(lgConfig.glareIntensity ?? 0.28).toFixed(2));
  root.style.setProperty('--ogui-glass-refraction', ior.toFixed(2));

  if (document.body) {
    document.body.classList.toggle('lg-no-lens', !lgConfig.useShaderLens);
    document.body.classList.toggle('lg-overlight', !!lgConfig.overLight);
    document.body.classList.toggle('lg-compact', !!lgConfig.compactTables);
    document.body.setAttribute('data-glass-material', lgConfig.material || 'regular');
    document.body.setAttribute('data-lg-wallpaper', lgConfig.wallpaper || 'oceanic');
    const macroGlass = document.querySelectorAll('.app-navbar, .control-panel, .wallet-filter-bar, .kpi-card');
    for (let i = 0; i < macroGlass.length; i++) {
      macroGlass[i].setAttribute('data-glass-material', lgConfig.material || 'regular');
    }
  }

  if (document.body && document.body.classList.contains('auth-locked') && !forceRun) {
    return;
  }

  const dispImg = document.getElementById('lgDisplacementImage');
  if (dispImg) {
    const url = generateLiquidGlassSdfMap(240, 84);
    if (url && dispImg.getAttribute('href') !== url) {
      dispImg.setAttribute('href', url);
    }
  }

  const dScaleRaw = lgConfig.overLight ? Number(lgConfig.displacementScale) * 0.55 : Number(lgConfig.displacementScale);
  const dScale = Math.min(34, dScaleRaw * 0.55);
  const aberr = Number(lgConfig.aberrationIntensity) || 0;

  const dispR = document.getElementById('lgDispR');
  const dispG = document.getElementById('lgDispG');
  const dispB = document.getElementById('lgDispB');
  const edgeFn = document.getElementById('lgEdgeFuncA');
  const blurNode = document.getElementById('lgAberrationBlur');

  if (dispR) dispR.setAttribute('scale', (dScale * (1 + aberr * 0.045)).toFixed(1));
  if (dispG) dispG.setAttribute('scale', dScale.toFixed(1));
  if (dispB) dispB.setAttribute('scale', (dScale * Math.max(0.25, 1 - aberr * 0.065)).toFixed(1));
  if (edgeFn) edgeFn.setAttribute('tableValues', '0 ' + (0.18 + aberr * 0.04).toFixed(3) + ' 0.72 1');
  if (blurNode) blurNode.setAttribute('stdDeviation', String(Math.max(0.08, 0.42 - aberr * 0.04)));
}

function syncLiquidGlassSlidersUI() {
  const setVal = (id, v) => { const el = document.getElementById(id); if (el) el.value = v; };
  const setTxt = (id, t) => { const el = document.getElementById(id); if (el) el.textContent = t; };
  setVal('lgSelMaterial', lgConfig.material || 'regular');
  setVal('lgSelMode', lgConfig.mode || 'shader');
  setVal('lgSelProfile', lgConfig.profile || 'squircle');
  setVal('lgSelWallpaper', lgConfig.wallpaper || 'oceanic');
  const chkCompact = document.getElementById('lgChkCompactTables');
  if (chkCompact) chkCompact.checked = !!lgConfig.compactTables;
  setTxt('lgValWallpaper', lgConfig.wallpaper || 'oceanic');
  setVal('lgRngIor', lgConfig.ior ?? 1.50);
  setVal('lgRngThick', lgConfig.thickness ?? 22);
  setVal('lgRngDisp', lgConfig.displacementScale);
  setVal('lgRngBlur', lgConfig.blurAmount);
  setVal('lgRngSat', lgConfig.saturation);
  setVal('lgRngAberr', lgConfig.aberrationIntensity);
  setVal('lgRngFresnel', lgConfig.fresnelIntensity ?? 0.65);
  setVal('lgRngGlareAngle', lgConfig.glareAngle ?? 320);
  setVal('lgRngGlareInt', lgConfig.glareIntensity ?? 0.28);
  setVal('lgRngElast', lgConfig.elasticity);
  setVal('lgRngRadius', lgConfig.cornerRadius);
  const chkShader = document.getElementById('lgChkShaderLens');
  if (chkShader) chkShader.checked = !!lgConfig.useShaderLens;
  const chkLight = document.getElementById('lgChkOverLight');
  if (chkLight) chkLight.checked = !!lgConfig.overLight;

  setTxt('lgValMaterial', lgConfig.material || 'regular');
  setTxt('lgValMode', lgConfig.mode || 'shader');
  setTxt('lgValProfile', lgConfig.profile || 'squircle');
  setTxt('lgValIor', Number(lgConfig.ior ?? 1.5).toFixed(2));
  setTxt('lgValThick', String(lgConfig.thickness ?? 22));
  setTxt('lgValDisp', String(lgConfig.displacementScale));
  setTxt('lgValBlur', Number(lgConfig.blurAmount).toFixed(2));
  setTxt('lgValSat', lgConfig.saturation + '%');
  setTxt('lgValAberr', String(lgConfig.aberrationIntensity));
  setTxt('lgValFresnel', Number(lgConfig.fresnelIntensity ?? 0.65).toFixed(2));
  setTxt('lgValGlareAngle', Math.round(lgConfig.glareAngle ?? 320) + '°');
  setTxt('lgValGlareInt', Number(lgConfig.glareIntensity ?? 0.28).toFixed(2));
  setTxt('lgValElast', Number(lgConfig.elasticity).toFixed(2));
  setTxt('lgValRadius', lgConfig.cornerRadius + 'px');

  const chips = document.querySelectorAll('#lgPresetBar .lg-preset-chip');
  for (let i = 0; i < chips.length; i++) {
    chips[i].classList.toggle('active', chips[i].getAttribute('data-lg-preset') === lgConfig.preset);
  }
}

let _lgPreviewRafId = 0;
function stopLgWebglPreview() {
  if (_lgPreviewRafId) {
    cancelAnimationFrame(_lgPreviewRafId);
    _lgPreviewRafId = 0;
  }
}

function startLgWebglPreview() {
  stopLgWebglPreview();
  const canvas = document.getElementById('lgWebglCanvas');
  const stage = document.getElementById('lgPreviewStage');
  if (!canvas || !stage) return;

  const rect = stage.getBoundingClientRect();
  const w = Math.max(320, Math.round(rect.width || 720));
  const h = Math.max(150, Math.round(rect.height || 165));
  canvas.width = w;
  canvas.height = h;

  const gl = canvas.getContext('webgl2', { alpha: false, antialias: true }) || canvas.getContext('webgl', { alpha: false, antialias: true });
  if (!gl) {
    const ctx2d = canvas.getContext('2d');
    if (!ctx2d) return;
    let t0 = performance.now();
    const draw2d = (now) => {
      const modal = document.getElementById('liquidGlassModal');
      if (!modal || modal.classList.contains('hidden')) { _lgPreviewRafId = 0; return; }
      const t = (now - t0) * 0.001;
      ctx2d.clearRect(0, 0, w, h);
      const grad = ctx2d.createLinearGradient(0, 0, w, h);
      grad.addColorStop(0, '#091536');
      grad.addColorStop(0.5, '#132452');
      grad.addColorStop(1, '#08203c');
      ctx2d.fillStyle = grad;
      ctx2d.fillRect(0, 0, w, h);
      const orbs = [
        [w * (0.25 + 0.12 * Math.sin(t * 0.9)), h * 0.35, 95, 'rgba(0,132,255,0.60)'],
        [w * (0.72 + 0.11 * Math.cos(t * 0.7)), h * 0.62, 105, 'rgba(16,185,129,0.52)'],
        [w * (0.50 + 0.14 * Math.sin(t * 1.1)), h * 0.28, 85, 'rgba(56,189,248,0.52)']
      ];
      for (let i = 0; i < orbs.length; i++) {
        const [ox, oy, orad, col] = orbs[i];
        const rg = ctx2d.createRadialGradient(ox, oy, 4, ox, oy, orad);
        rg.addColorStop(0, col);
        rg.addColorStop(1, 'transparent');
        ctx2d.fillStyle = rg;
        ctx2d.beginPath();
        ctx2d.arc(ox, oy, orad, 0, Math.PI * 2);
        ctx2d.fill();
      }
      _lgPreviewRafId = requestAnimationFrame(draw2d);
    };
    _lgPreviewRafId = requestAnimationFrame(draw2d);
    return;
  }

  const vsSrc = 'attribute vec2 a_pos; varying vec2 v_uv; void main(){ v_uv = a_pos * 0.5 + 0.5; gl_Position = vec4(a_pos, 0.0, 1.0); }';
  const fsSrc =
    'precision highp float;' +
    'varying vec2 v_uv;' +
    'uniform float u_time;' +
    'uniform vec2 u_res;' +
    'uniform float u_ior;' +
    'uniform float u_aberr;' +
    'uniform float u_fresnel;' +
    'uniform float u_glareAngle;' +
    'uniform float u_glareInt;' +
    'vec3 sceneColor(vec2 uv){' +
      'vec2 p1 = vec2(0.24 + 0.12 * sin(u_time * 0.7), 0.38 + 0.14 * cos(u_time * 0.5));' +
      'vec2 p2 = vec2(0.75 + 0.10 * cos(u_time * 0.6), 0.60 + 0.15 * sin(u_time * 0.8));' +
      'vec2 p3 = vec2(0.50 + 0.15 * sin(u_time * 0.9), 0.25 + 0.12 * sin(u_time * 0.4));' +
      'float d1 = exp(-dot(uv - p1, uv - p1) * 10.0);' +
      'float d2 = exp(-dot(uv - p2, uv - p2) * 9.0);' +
      'float d3 = exp(-dot(uv - p3, uv - p3) * 11.0);' +
      'vec3 bg = mix(vec3(0.04, 0.08, 0.20), vec3(0.08, 0.16, 0.36), uv.x * 0.6 + uv.y * 0.4);' +
      'bg += d1 * vec3(0.0, 0.52, 1.0) * 0.85;' +
      'bg += d2 * vec3(0.06, 0.78, 0.52) * 0.78;' +
      'bg += d3 * vec3(0.18, 0.72, 0.92) * 0.72;' +
      'float grid = smoothstep(0.95, 0.98, sin(uv.x * 46.0) * sin(uv.y * 16.0));' +
      'bg += grid * 0.08;' +
      'return bg;' +
    '}' +
    'void main(){' +
      'vec2 uv = v_uv;' +
      'vec2 aspect = vec2(u_res.x / max(1.0, u_res.y), 1.0);' +
      'vec2 c = (uv - 0.5) * aspect;' +
      'vec2 q = abs(c) - vec2(aspect.x * 0.42, 0.36) + 0.12;' +
      'float sdf = min(max(q.x, q.y), 0.0) + length(max(q, 0.0)) - 0.12;' +
      'vec3 col = sceneColor(uv);' +
      'if (sdf < 0.0) {' +
        'float depth = clamp(-sdf / 0.18, 0.0, 1.0);' +
        'float h = pow(max(0.0, 1.0 - pow(1.0 - depth, 4.0)), 0.25);' +
        'vec2 nrm = normalize(c + vec2(0.0001));' +
        'float bend = (1.0 - depth) * (u_ior - 1.0) * 0.055;' +
        'float disp = u_aberr * 0.0022 * (1.0 - depth);' +
        'float rC = sceneColor(uv - nrm * (bend + disp)).r;' +
        'float gC = sceneColor(uv - nrm * bend).g;' +
        'float bC = sceneColor(uv - nrm * (bend - disp)).b;' +
        'vec3 refr = vec3(rC, gC, bC);' +
        'float r0 = pow((u_ior - 1.0) / (u_ior + 1.0), 2.0);' +
        'float fres = r0 + (1.0 - r0) * pow(1.0 - h, 4.0);' +
        'vec2 lDir = vec2(cos(u_glareAngle), sin(u_glareAngle));' +
        'float glare = pow(max(0.0, dot(nrm, lDir)), 3.0) * (1.0 - depth * 0.7) * u_glareInt;' +
        'col = mix(col, refr + vec3(fres * u_fresnel * 0.55 + glare), 0.92);' +
      '}' +
      'gl_FragColor = vec4(col, 1.0);' +
    '}';

  const compile = (type, src) => {
    const sh = gl.createShader(type);
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) return null;
    return sh;
  };
  const vs = compile(gl.VERTEX_SHADER, vsSrc);
  const fs = compile(gl.FRAGMENT_SHADER, fsSrc);
  if (!vs || !fs) return;
  const prog = gl.createProgram();
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
  gl.useProgram(prog);

  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, 'a_pos');
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

  const uTime = gl.getUniformLocation(prog, 'u_time');
  const uRes = gl.getUniformLocation(prog, 'u_res');
  const uIor = gl.getUniformLocation(prog, 'u_ior');
  const uAberr = gl.getUniformLocation(prog, 'u_aberr');
  const uFresnel = gl.getUniformLocation(prog, 'u_fresnel');
  const uGlareAngle = gl.getUniformLocation(prog, 'u_glareAngle');
  const uGlareInt = gl.getUniformLocation(prog, 'u_glareInt');

  const t0 = performance.now();
  const renderGl = (now) => {
    const modal = document.getElementById('liquidGlassModal');
    if (!modal || modal.classList.contains('hidden')) { _lgPreviewRafId = 0; return; }
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform1f(uTime, (now - t0) * 0.001);
    gl.uniform2f(uRes, canvas.width, canvas.height);
    gl.uniform1f(uIor, Number(lgConfig.ior) || 1.5);
    gl.uniform1f(uAberr, Number(lgConfig.aberrationIntensity) || 2);
    gl.uniform1f(uFresnel, Number(lgConfig.fresnelIntensity ?? 0.65));
    gl.uniform1f(uGlareAngle, ((Number(lgConfig.glareAngle ?? 320)) * Math.PI) / 180);
    gl.uniform1f(uGlareInt, Number(lgConfig.glareIntensity ?? 0.28));
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    _lgPreviewRafId = requestAnimationFrame(renderGl);
  };
  _lgPreviewRafId = requestAnimationFrame(renderGl);
}

function openLiquidGlassModal() {
  syncLiquidGlassSlidersUI();
  document.getElementById('liquidGlassModal')?.classList.remove('hidden');
  setTimeout(startLgWebglPreview, 30);
}

function closeLiquidGlassModal() {
  stopLgWebglPreview();
  document.getElementById('liquidGlassModal')?.classList.add('hidden');
}

function applyLiquidGlassPreset(name) {
  const p = LG_PRESETS[name];
  if (!p) return;
  lgConfig = Object.assign({}, DEFAULT_LG_CFG, p);
  syncLiquidGlassSlidersUI();
  applyLiquidGlassConfig();
  try { localStorage.setItem(LG_STORAGE_KEY, JSON.stringify(lgConfig)); } catch (e) {}
  showToast('✨ تم تطبيق قالب Liquid Glass: ' + name, '#0284c7');
}

function onLiquidGlassSliderInput() {
  lgConfig.preset = 'custom';
  lgConfig.material = document.getElementById('lgSelMaterial')?.value || 'regular';
  lgConfig.mode = document.getElementById('lgSelMode')?.value || 'shader';
  lgConfig.profile = document.getElementById('lgSelProfile')?.value || 'squircle';
  lgConfig.wallpaper = document.getElementById('lgSelWallpaper')?.value || 'oceanic';
  lgConfig.compactTables = !!document.getElementById('lgChkCompactTables')?.checked;
  lgConfig.ior = Number(document.getElementById('lgRngIor')?.value ?? 1.50);
  lgConfig.thickness = Number(document.getElementById('lgRngThick')?.value ?? 22);
  lgConfig.displacementScale = Number(document.getElementById('lgRngDisp')?.value ?? 52);
  lgConfig.blurAmount = Number(document.getElementById('lgRngBlur')?.value ?? 0.45);
  lgConfig.saturation = Number(document.getElementById('lgRngSat')?.value ?? 165);
  lgConfig.aberrationIntensity = Number(document.getElementById('lgRngAberr')?.value ?? 2);
  lgConfig.fresnelIntensity = Number(document.getElementById('lgRngFresnel')?.value ?? 0.65);
  lgConfig.glareAngle = Number(document.getElementById('lgRngGlareAngle')?.value ?? 320);
  lgConfig.glareIntensity = Number(document.getElementById('lgRngGlareInt')?.value ?? 0.28);
  lgConfig.elasticity = Number(document.getElementById('lgRngElast')?.value ?? 0.15);
  lgConfig.cornerRadius = Number(document.getElementById('lgRngRadius')?.value ?? 24);
  lgConfig.useShaderLens = !!document.getElementById('lgChkShaderLens')?.checked;
  lgConfig.overLight = !!document.getElementById('lgChkOverLight')?.checked;

  syncLiquidGlassSlidersUI();
  applyLiquidGlassConfig();
  try { localStorage.setItem(LG_STORAGE_KEY, JSON.stringify(lgConfig)); } catch (e) {}
}

function resetLiquidGlassSettings() {
  lgConfig = Object.assign({}, DEFAULT_LG_CFG);
  syncLiquidGlassSlidersUI();
  applyLiquidGlassConfig();
  try { localStorage.setItem(LG_STORAGE_KEY, JSON.stringify(lgConfig)); } catch (e) {}
  showToast('✨ تم استعادة إعدادات Liquid Glass الافتراضية', '#0284c7');
}

// ================= APP-WIDE UX HELPERS (Quick Select, Command Palette, Backup) =================
function selectOnlyReadyRows() {
  if (!convertedRows.length) return;
  let count = 0;
  convertedRows.forEach(r => {
    const ok = r.apiStatus !== 'sent' && r.areaStatusCode !== 0 && !r.isBadPhone && !r.prevSent;
    r.selected = ok;
    if (ok) count++;
  });
  renderTable();
  showToast('✅ تم تحديد ' + count + ' أوردر جاهز للشحن فقط!', '#059669');
}

function deselectAllRows() {
  if (!convertedRows.length) return;
  convertedRows.forEach(r => { r.selected = false; });
  renderTable();
  showToast('⬜ تم إلغاء تحديد كل الأوردرات', '#64748b');
}

function openCommandPalette() {
  const modal = document.getElementById('commandPaletteModal');
  const inp = document.getElementById('cmdPaletteInput');
  if (!modal || !inp) return;
  inp.value = '';
  modal.classList.remove('hidden');
  renderCommandPaletteResults();
  setTimeout(() => inp.focus(), 40);
}

function closeCommandPalette() {
  document.getElementById('commandPaletteModal')?.classList.add('hidden');
}

function runCmdAction(fn) {
  closeCommandPalette();
  try { fn(); } catch (e) {}
}

function renderCommandPaletteResults() {
  const box = document.getElementById('cmdPaletteResults');
  const qRaw = (document.getElementById('cmdPaletteInput')?.value || '').trim();
  const q = normAr(qRaw);
  if (!box) return;

  const actions = [
    { icon: '📦', title: 'الانتقال إلى شيت الأوردرات', sub: 'مراجعة وإرسال الأوردرات', act: () => switchMainView('orders') },
    { icon: '☁️', title: 'السحب المباشر من حساب تربو (Turbo Portal)', sub: 'مهمات التحصيل وشيتات المناديب لايف', act: () => switchMainView('turbo_live') },
    { icon: '🔍', title: 'مقارنة شيت أوردرات مع تابات تربو الحية', sub: 'قيد التنفيذ ومسلمة للمندوب ومؤجلة مع المندوب', act: () => switchMainView('turbo_compare') },
    { icon: '↩️', title: 'المرتجعات الحالية في شركة تربو', sub: 'مرتجعات الشركة وأسباب الإلغاء والمعدومة', act: () => switchMainView('turbo_returns') },
    { icon: '🚚', title: 'الانتقال إلى شيت تسليم مناديب', sub: 'استخراج وتصدير الـ 6 أعمدة شاملة sales', act: () => switchMainView('couriers') },
    { icon: '📥', title: 'تحميل شيت تسليم مناديب (.xlsx) فوراً', sub: 'تصدير بمسافات وتنسيق احترافي', act: () => { switchMainView('couriers'); exportCourierSheetExcel(); } },
    { icon: '🧑‍💼', title: 'تعيين السيلز (sales) للأوردرات المحددة', sub: 'إضافة اسم السيلز دفعة واحدة', act: () => promptBulkAssignSales() },
    { icon: '💰', title: 'الانتقال إلى شيت التوريد والتسويات', sub: 'تنسيق شيت Request بالمعادلات', act: () => switchMainView('settlements') },
    { icon: '👛', title: 'الانتقال إلى سجل المحفظة والأوردرات الدائم', sub: 'كشف الحساب والعربون', act: () => switchMainView('wallet') },
    { icon: '👤', title: 'الملف الشخصي وإدارة كلمة المرور الموحدة', sub: 'بيانات الحساب وقفل الجلسة وصلاحية الأدمن', act: () => openUserProfileModal() },
    { icon: '📊', title: 'ملخص الأداء المالي واليومي (التقارير)', sub: 'إحصائيات المحفظة ومهمات تربو والمناديب', act: () => openInsightsModal() },
    { icon: '✨', title: 'فتح استوديو تخصيص Liquid Glass', sub: 'تعديل الانكسار والانحراف اللوني والخلفية', act: () => openLiquidGlassModal() },
    { icon: '⚙️', title: 'فتح الإعدادات وقواعد الأسعار', sub: 'مفاتيح الربط والنسخ الاحتياطي', act: () => openSettingsModal() },
    { icon: '🌙', title: 'تبديل الوضع الليلي / النهاري', sub: 'Light / Dark Liquid Glass', act: () => toggleTheme() },
    { icon: '💾', title: 'تحميل نسخة احتياطية كاملة (.json)', sub: 'حفظ السجل والذاكرة والإعدادات', act: () => downloadFullBackupJson() }
  ];

  const matchedActions = actions.filter(a => !q || normAr(a.title + ' ' + a.sub).includes(q));
  let html = '';

  if (matchedActions.length) {
    html += '<div style="font-size:0.74rem;font-weight:800;color:var(--text-muted);padding:2px 4px;">⚡ أوامر وانتقال سريع</div>';
    matchedActions.slice(0, 7).forEach((a, idx) => {
      window['_cmdAct_' + idx] = a.act;
      html += '<div class="cmd-palette-item" onclick="runCmdAction(window._cmdAct_' + idx + ')">' +
        '<div><strong>' + a.icon + ' ' + escHtmlSafe(a.title) + '</strong><div style="font-size:0.73rem;color:var(--text-muted);">' + escHtmlSafe(a.sub) + '</div></div>' +
        '<span class="mini-badge badge-info">تنفيذ ↵</span>' +
      '</div>';
    });
  }

  if (q && convertedRows.length) {
    const orderMatches = convertedRows.filter(r => normAr((r.name || '') + ' ' + (r.phone1 || '') + ' ' + (r.inv || '') + ' ' + (r.city || '')).includes(q)).slice(0, 6);
    if (orderMatches.length) {
      html += '<div style="font-size:0.74rem;font-weight:800;color:var(--text-muted);padding:6px 4px 2px;">📦 نتائج في شيت الأوردرات (' + orderMatches.length + ')</div>';
      orderMatches.forEach(r => {
        html += '<div class="cmd-palette-item" onclick="closeCommandPalette(); switchMainView(\\'orders\\'); document.getElementById(\\'globalSearchInput\\').value=\\'' + escHtmlSafe(r.phone1 || r.name).replace(/\'/g, '') + '\\'; renderTable();">' +
          '<div><strong>' + escHtmlSafe(r.name) + '</strong> <span style="font-family:monospace;color:var(--primary);">' + escHtmlSafe(r.phone1) + '</span><div style="font-size:0.73rem;color:var(--text-muted);">' + escHtmlSafe(r.gov + ' - ' + r.city) + (r.inv ? ' • فاتورة #' + escHtmlSafe(r.inv) : '') + '</div></div>' +
          '<span class="mini-badge badge-ok">' + (Number(r.cod) || 0).toLocaleString() + ' ج</span>' +
        '</div>';
      });
    }
  }

  if (q && Array.isArray(walletTransactions) && walletTransactions.length) {
    const wMatches = walletTransactions.filter(t => normAr((t.customerName || '') + ' ' + (t.customerPhone || '') + ' ' + (t.inv || '') + ' ' + (t.apiCode || '')).includes(q)).slice(0, 6);
    if (wMatches.length) {
      html += '<div style="font-size:0.74rem;font-weight:800;color:var(--text-muted);padding:6px 4px 2px;">👛 نتائج في السجل الدائم والمحفظة (' + wMatches.length + ')</div>';
      wMatches.forEach(t => {
        html += '<div class="cmd-palette-item" onclick="closeCommandPalette(); switchMainView(\\'wallet\\'); document.getElementById(\\'wSearchInput\\').value=\\'' + escHtmlSafe(t.customerPhone || t.customerName).replace(/\'/g, '') + '\\'; renderWalletTable();">' +
          '<div><strong>' + escHtmlSafe(t.customerName) + '</strong> <span style="font-family:monospace;color:var(--primary);">' + escHtmlSafe(t.customerPhone) + '</span><div style="font-size:0.73rem;color:var(--text-muted);">' + escHtmlSafe(t.dateStr || '') + (t.inv ? ' • فاتورة #' + escHtmlSafe(t.inv) : '') + '</div></div>' +
          '<span class="mini-badge badge-info">' + (Number(t.remainingCod) || 0).toLocaleString() + ' ج</span>' +
        '</div>';
      });
    }
  }

  if (!html) {
    html = '<div style="text-align:center;padding:24px;color:var(--text-muted);font-weight:700;">لا توجد نتائج مطابقة للبحث</div>';
  }
  box.innerHTML = html;
}

function downloadFullBackupJson() {
  try {
    const payload = {
      exportedAt: new Date().toISOString(),
      version: '5.0',
      config: APP_CONFIG,
      liquidGlass: lgConfig,
      learnedPriceRules,
      learnedPlaceRules,
      walletTransactions,
      courierRows
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'Smart_Shipping_Backup_' + getLocalDateStr(new Date()) + '.json';
    document.body.appendChild(a);
    a.click();
    setTimeout(() => {
      try { document.body.removeChild(a); } catch (e) {}
      URL.revokeObjectURL(url);
    }, 1200);
    showToast('💾 تم تحميل النسخة الاحتياطية الكاملة بنجاح!', '#059669');
  } catch (e) {
    showToast('❌ خطأ أثناء إنشاء النسخة الاحتياطية: ' + e.message, '#dc2626');
  }
}

async function restoreFullBackupJson(event) {
  const file = event.target?.files?.[0];
  event.target.value = '';
  if (!file) return;
  try {
    const txt = await file.text();
    const data = JSON.parse(txt);
    if (!data || typeof data !== 'object') throw new Error('ملف غير صالح');
    if (data.config) APP_CONFIG = Object.assign({}, APP_CONFIG, data.config);
    if (data.liquidGlass) {
      lgConfig = Object.assign({}, DEFAULT_LG_CFG, data.liquidGlass);
      applyLiquidGlassConfig();
      try { localStorage.setItem(LG_STORAGE_KEY, JSON.stringify(lgConfig)); } catch (e) {}
    }
    if (Array.isArray(data.learnedPriceRules)) learnedPriceRules = data.learnedPriceRules;
    if (Array.isArray(data.learnedPlaceRules)) {
      learnedPlaceRules = data.learnedPlaceRules;
      if (typeof invalidateLearnedPlaceLookup === 'function') invalidateLearnedPlaceLookup();
    }
    if (Array.isArray(data.walletTransactions)) {
      walletTransactions = data.walletTransactions;
      SERVER_DB.walletTransactions = walletTransactions;
    }
    if (Array.isArray(data.courierRows)) {
      courierRows = data.courierRows;
      SERVER_DB.courierRows = courierRows;
    }
    await saveCurrentConfig();
    await saveDatabaseToDisk(true);
    updateWalletBadgeCount();
    updateCourierBadgeCount();
    if (typeof updatePlacesBadgeCount === 'function') updatePlacesBadgeCount();
    closeSettingsModal();
    showToast('✅ تمت استعادة النسخة الاحتياطية بالكامل بنجاح!', '#059669');
  } catch (e) {
    showToast('❌ تعذر استعادة الملف: ' + e.message, '#dc2626');
  }
}

// ================= OPERATIONS INSIGHTS & CUSTOMER HISTORY MODALS =================
function openInsightsModal() {
  const modal = document.getElementById('insightsModal');
  const body = document.getElementById('insightsModalBody');
  if (!modal || !body) return;

  const todayStr = getLocalDateStr(new Date());
  const monthPrefix = todayStr.slice(0, 7);
  const allWallet = Array.isArray(walletTransactions) ? walletTransactions : [];
  const todayOrders = allWallet.filter(t => String(t.dateStr || '').startsWith(todayStr));
  const monthOrders = allWallet.filter(t => String(t.dateStr || '').startsWith(monthPrefix));

  const sumField = (arr, k) => arr.reduce((a, x) => a + (Number(x[k]) || 0), 0);
  const sumDep = arr => arr.reduce((a, x) => a + (Number(x.depositPaid ?? x.depositAmount) || 0), 0);
  const todayDep = sumDep(todayOrders);
  const todayTot = sumField(todayOrders, 'orderTotal');
  const monthDep = sumDep(monthOrders);
  const monthTot = sumField(monthOrders, 'orderTotal');

  const colMissions = (turboLiveMissions || []).filter(m => isCollectionMission(m));
  const settledMissions = colMissions.filter(m => Number(m.status) === 5);
  const pendingMissions = colMissions.filter(m => Number(m.status) !== 5 && Number(m.status) !== 6);
  const settledSum = settledMissions.reduce((a, m) => a + (Number(m.amount) || 0), 0);
  const pendingSum = pendingMissions.reduce((a, m) => a + (Number(m.amount) || 0), 0);

  const liveCouriers = Array.isArray(turboLiveCouriers) ? turboLiveCouriers : [];
  const delayedCouriers = liveCouriers.filter(c => !!c.postponeReason);
  const liveCourierCod = liveCouriers.reduce((a, c) => a + (Number(c.codAmount) || 0), 0);

  // Top governorates from wallet
  const govCounts = {};
  for (const t of allWallet) {
    const g = String(t.gov || 'غير محدد').trim() || 'غير محدد';
    govCounts[g] = (govCounts[g] || 0) + 1;
  }
  const topGovs = Object.entries(govCounts).sort((a, b) => b[1] - a[1]).slice(0, 6);

  // Top captains with delayed shipments
  const capDelays = {};
  for (const c of delayedCouriers) {
    const k = String(c.captainName || 'مندوب غير مسجل').trim();
    capDelays[k] = (capDelays[k] || 0) + 1;
  }
  const topDelayedCaps = Object.entries(capDelays).sort((a, b) => b[1] - a[1]).slice(0, 5);

  // Dynamic Sales Reps breakdown (across Permanent Ledger + Live Sheet + Couriers)
  const salesMap = {};
  const addRepStat = (repName, cod, dep, isSent, offersCnt) => {
    const clean = normalizeSalesName(repName) || 'بدون سيلز';
    if (!salesMap[clean]) salesMap[clean] = { name: clean, orders: 0, cod: 0, dep: 0, sent: 0, offers: 0 };
    salesMap[clean].orders++;
    salesMap[clean].cod += Number(cod) || 0;
    salesMap[clean].dep += Number(dep) || 0;
    salesMap[clean].offers += Number(offersCnt) || 0;
    if (isSent) salesMap[clean].sent++;
  };
  const salesSource = allWallet.length ? allWallet : (Array.isArray(convertedRows) ? convertedRows : []);
  for (const item of salesSource) {
    const oi = detectOfferBundleInfo(item.content, item.notes || item.note);
    addRepStat(
      item.sales,
      item.remainingCod ?? item.cod ?? 0,
      item.depositPaid ?? item.depositAmount ?? 0,
      item.sentStatus === 'sent' || item.apiStatus === 'sent' || !!item.apiCode,
      oi.offerCount
    );
  }
  const salesRanking = Object.values(salesMap).sort((a, b) => b.orders - a.orders || b.cod - a.cod);
  const todayOffers = todayOrders.reduce((s, x) => s + detectOfferBundleInfo(x.content, x.notes).offerCount, 0);
  const monthOffers = monthOrders.reduce((s, x) => s + detectOfferBundleInfo(x.content, x.notes).offerCount, 0);

  const esc = escHtmlSafe;
  body.innerHTML =
    '<div class="presend-summary-grid" style="grid-template-columns:repeat(4,1fr);margin-bottom:0;">' +
      '<div class="presend-stat"><div class="ps-lbl">📦 أوردرات اليوم (' + esc(todayStr) + ')</div><div class="ps-val" style="color:var(--primary);">' + todayOrders.length + '</div><div style="font-size:0.72rem;color:var(--text-muted);margin-top:3px;">🎁 عروض: ' + todayOffers + ' • ' + fmtMoneyAr(todayTot) + ' ج</div></div>' +
      '<div class="presend-stat"><div class="ps-lbl">💳 عربون اليوم</div><div class="ps-val" style="color:var(--emerald);">' + fmtMoneyAr(todayDep) + ' ج</div><div style="font-size:0.72rem;color:var(--text-muted);margin-top:3px;">الشهر: ' + fmtMoneyAr(monthDep) + ' ج</div></div>' +
      '<div class="presend-stat"><div class="ps-lbl">📅 إجمالي هذا الشهر</div><div class="ps-val" style="color:var(--sky);">' + monthOrders.length + ' أوردر</div><div style="font-size:0.72rem;color:var(--text-muted);margin-top:3px;">🎁 عروض: ' + monthOffers + ' • ' + fmtMoneyAr(monthTot) + ' ج</div></div>' +
      '<div class="presend-stat"><div class="ps-lbl">🚚 جاري مع المناديب</div><div class="ps-val" style="color:var(--amber);">' + liveCouriers.length + ' شحنة</div><div style="font-size:0.72rem;color:var(--text-muted);margin-top:3px;">COD ' + fmtMoneyAr(liveCourierCod) + ' ج • مؤجل ' + delayedCouriers.length + '</div></div>' +
    '</div>' +
    '<div class="lg-ctrl-card">' +
      '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;flex-wrap:wrap;gap:6px;">' +
        '<div style="font-weight:800;font-size:0.90rem;">🧑‍💼 أداء السيلز (توزيع الأوردرات والعروض والتحصيل تلقائياً)</div>' +
        '<span class="mini-badge badge-info">' + salesRanking.filter(x => x.name !== 'بدون سيلز').length + ' سيلز مسجلين</span>' +
      '</div>' +
      (salesRanking.length ?
        '<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:8px;">' +
          salesRanking.map(rep =>
            '<div style="padding:8px 10px;border-radius:12px;border:1px solid var(--border-color);background:var(--bg-subtle);display:flex;flex-direction:column;gap:4px;">' +
              '<div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">' +
                '<strong style="font-size:0.84rem;color:' + (rep.name === 'بدون سيلز' ? 'var(--text-muted)' : 'var(--primary)') + ';">🧑‍💼 ' + esc(rep.name) + '</strong>' +
                '<span class="mini-badge badge-ok">' + rep.orders + ' أوردر</span>' +
              '</div>' +
              '<div style="font-size:0.75rem;color:var(--text-secondary);display:flex;justify-content:space-between;flex-wrap:wrap;gap:4px;">' +
                '<span>تحصيل: <strong style="color:var(--emerald);">' + fmtMoneyAr(rep.cod) + ' ج</strong></span>' +
                '<span style="color:#7c3aed;">🎁 عروض: <strong>' + rep.offers + '</strong></span>' +
                '<span>مشحون: <strong>' + rep.sent + '</strong></span>' +
              '</div>' +
            '</div>'
          ).join('') +
        '</div>'
      : '<div style="font-size:0.8rem;color:var(--text-muted);">ارفع شيت أوردرات لتجميع تقارير السيلز تلقائياً.</div>') +
    '</div>' +
    '<div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;">' +
      '<div class="lg-ctrl-card">' +
        '<div style="font-weight:800;font-size:0.88rem;margin-bottom:8px;">💰 موقف مهمات التحصيل من تربو</div>' +
        '<div style="display:flex;flex-direction:column;gap:6px;font-size:0.82rem;">' +
          '<div style="display:flex;justify-content:space-between;"><span>مهمات تم تسليمها (' + settledMissions.length + '):</span><strong style="color:var(--emerald);">' + fmtMoneyAr(settledSum) + ' ج.م</strong></div>' +
          '<div style="display:flex;justify-content:space-between;"><span>مهمات قيد الانتظار/التوصيل (' + pendingMissions.length + '):</span><strong style="color:var(--amber);">' + fmtMoneyAr(pendingSum) + ' ج.م</strong></div>' +
        '</div>' +
      '</div>' +
      '<div class="lg-ctrl-card">' +
        '<div style="font-weight:800;font-size:0.88rem;margin-bottom:8px;">🗺️ أكثر المحافظات طلباً (السجل الدائم)</div>' +
        '<div style="display:flex;flex-wrap:wrap;gap:6px;">' +
          (topGovs.length ? topGovs.map(([g, cnt]) => '<span class="mini-badge badge-info">' + esc(g) + ': ' + cnt + '</span>').join('') : '<span style="color:var(--text-muted);font-size:0.78rem;">لا توجد بيانات بعد</span>') +
        '</div>' +
      '</div>' +
    '</div>' +
    (topDelayedCaps.length ?
      '<div class="lg-ctrl-card" style="border-color:rgba(245,158,11,0.4);">' +
        '<div style="font-weight:800;font-size:0.86rem;margin-bottom:6px;color:var(--amber-text);">⚠️ تنبيه الشحنات المؤجلة مع الكباتن (' + delayedCouriers.length + ')</div>' +
        '<div style="display:flex;flex-wrap:wrap;gap:6px;">' +
          topDelayedCaps.map(([name, cnt]) => '<span class="mini-badge badge-warn">🛵 ' + esc(name) + ' (' + cnt + ' مؤجل)</span>').join('') +
        '</div>' +
      '</div>' : '');

  modal.classList.remove('hidden');
}

function closeInsightsModal() {
  document.getElementById('insightsModal')?.classList.add('hidden');
}

function openCustomerHistoryModal(phone, name) {
  const modal = document.getElementById('customerHistoryModal');
  const titleEl = document.getElementById('chModalTitle');
  const body = document.getElementById('chModalBody');
  if (!modal || !body) return;

  const cleanTarget = String(phone || '').replace(/\\D/g, '').slice(-10);
  const matches = (walletTransactions || []).filter(t => {
    const p1 = String(t.customerPhone || '').replace(/\\D/g, '').slice(-10);
    const p2 = String(t.senderWalletPhone || '').replace(/\\D/g, '').slice(-10);
    return cleanTarget && (p1 === cleanTarget || p2 === cleanTarget);
  });

  if (titleEl) {
    titleEl.textContent = '🔍 سجل العميل السابق: ' + (name || phone || '-') + (phone ? ' (' + phone + ')' : '');
  }

  if (!matches.length) {
    body.innerHTML = '<div style="padding:28px;text-align:center;color:var(--text-muted);font-weight:700;">لا توجد طلبات أو عربون مسجل سابقاً لهذا الرقم في السجل الدائم.</div>';
  } else {
    const totalDep = matches.reduce((a, x) => a + (Number(x.depositAmount) || 0), 0);
    const totalOrd = matches.reduce((a, x) => a + (Number(x.orderTotal) || 0), 0);
    body.innerHTML =
      '<div class="recon-banner ok"><span>✅ هذا العميل له <strong>' + matches.length + '</strong> معاملة سابقة في السجل</span><span>إجمالي الطلبات: <strong>' + fmtMoneyAr(totalOrd) + ' ج</strong> • إجمالي العربون: <strong>' + fmtMoneyAr(totalDep) + ' ج</strong></span></div>' +
      '<table class="settlement-table" style="margin:0;"><thead><tr><th>التاريخ</th><th>المحافظة/المنطقة</th><th>المحتوى</th><th>الإجمالي</th><th>العربون</th><th>المتبقي COD</th><th>الفاتورة/الكود</th></tr></thead><tbody>' +
      matches.map(t =>
        '<tr>' +
          '<td style="font-family:monospace;direction:ltr;text-align:center;">' + escHtmlSafe(t.dateStr || '-') + '</td>' +
          '<td>' + escHtmlSafe([t.gov, t.area].filter(Boolean).join(' - ') || '-') + '</td>' +
          '<td>' + escHtmlSafe(t.content || '-') + '</td>' +
          '<td style="text-align:center;font-weight:700;">' + fmtMoneyAr(t.orderTotal || 0) + ' ج</td>' +
          '<td style="text-align:center;color:var(--emerald);font-weight:800;">' + fmtMoneyAr(t.depositAmount || 0) + ' ج</td>' +
          '<td style="text-align:center;color:var(--amber);font-weight:800;">' + fmtMoneyAr(t.remainingCod || 0) + ' ج</td>' +
          '<td style="font-family:monospace;text-align:center;">' + escHtmlSafe(t.inv || t.apiCode || '-') + '</td>' +
        '</tr>'
      ).join('') +
      '</tbody></table>';
  }
  modal.classList.remove('hidden');
}

function closeCustomerHistoryModal() {
  document.getElementById('customerHistoryModal')?.classList.add('hidden');
}

function initLiquidGlassMotion() {
  if (typeof document === 'undefined' || typeof document.addEventListener !== 'function') return;
  loadLiquidGlassConfig();

  const targets = '.app-navbar, .kpi-card, .control-panel, .wallet-filter-bar, .hero-upload, .drop-hero, .modal-box, liquid-glass';
  const elasticTargets = Array.from(document.querySelectorAll('liquid-glass.lg-preview-pill'));

  document.addEventListener('pointermove', function (e) {
    const panel = e.target && typeof e.target.closest === 'function' ? e.target.closest(targets) : null;
    if (panel && panel.style && typeof panel.getBoundingClientRect === 'function') {
      const r = panel.getBoundingClientRect();
      const lx = e.clientX - r.left;
      const ly = e.clientY - r.top;
      panel.style.setProperty('--lx', Math.round(lx) + 'px');
      panel.style.setProperty('--ly', Math.round(ly) + 'px');
      const offsetX = ((lx - r.width / 2) / Math.max(1, r.width)) * 100;
      panel.style.setProperty('--lg-angle', (offsetX * 0.45).toFixed(1) + 'deg');
    }

    const elVal = Number(lgConfig.elasticity) || 0;
    if (elVal > 0 && elasticTargets.length) {
      const mx = e.clientX;
      const my = e.clientY;
      for (let i = 0; i < elasticTargets.length; i++) {
        const card = elasticTargets[i];
        if (!card || card.offsetParent === null) continue;
        const cr = card.getBoundingClientRect();
        const cx = cr.left + cr.width / 2;
        const cy = cr.top + cr.height / 2;
        const dx = mx - cx;
        const dy = my - cy;
        const edgeX = Math.max(0, Math.abs(dx) - cr.width / 2);
        const edgeY = Math.max(0, Math.abs(dy) - cr.height / 2);
        const edgeDist = Math.sqrt(edgeX * edgeX + edgeY * edgeY);
        const zone = 170;
        if (edgeDist > zone) {
          if (card.style.getPropertyValue('--lg-tx')) {
            card.style.removeProperty('--lg-tx');
            card.style.removeProperty('--lg-ty');
            card.style.removeProperty('--lg-sx');
            card.style.removeProperty('--lg-sy');
          }
          continue;
        }
        const fade = 1 - edgeDist / zone;
        const cDist = Math.sqrt(dx * dx + dy * dy) || 1;
        const nx = dx / cDist;
        const ny = dy / cDist;
        const stretch = Math.min(cDist / 280, 1) * elVal * fade * 0.35;
        const sx = (1 + Math.abs(nx) * stretch * 0.22 - Math.abs(ny) * stretch * 0.10).toFixed(4);
        const sy = (1 + Math.abs(ny) * stretch * 0.22 - Math.abs(nx) * stretch * 0.10).toFixed(4);
        const tx = (dx * elVal * 0.035 * fade).toFixed(1) + 'px';
        const ty = (dy * elVal * 0.035 * fade).toFixed(1) + 'px';
        card.style.setProperty('--lg-tx', tx);
        card.style.setProperty('--lg-ty', ty);
        card.style.setProperty('--lg-sx', sx);
        card.style.setProperty('--lg-sy', sy);
      }
    }
  }, { passive: true });

  if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
    let resizeTimer = null;
    window.addEventListener('resize', function () {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(autoGrowVisibleTextareas, 120);
    }, { passive: true });

    const scrollBtn = document.getElementById('scrollTopGlassBtn');
    window.addEventListener('scroll', function () {
      if (scrollBtn) scrollBtn.classList.toggle('hidden', window.scrollY < 320);
    }, { passive: true });
  }
}

if (typeof document !== 'undefined' && typeof document.addEventListener === 'function') {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initLiquidGlassMotion);
  } else {
    initLiquidGlassMotion();
  }
}

</script>
</body>
</html>`;

fs.writeFileSync(path.join(__dirname, 'Smart_Shipping_App_Win11.html'), html, 'utf8');
console.log('Successfully generated upgraded Smart_Shipping_App_Win11.html (' + html.length + ' chars)');

// Also emit static web bundle into public/ for Vercel web deployment
const pubDir = path.join(__dirname, 'public');
if (!fs.existsSync(pubDir)) fs.mkdirSync(pubDir, { recursive: true });
fs.writeFileSync(path.join(pubDir, 'index.html'), html, 'utf8');
for (const [srcName, dstName] of [
  ['xlsx.full.min.js', 'xlsx.full.min.js'],
  ['app_icon.png', 'app_icon.png'],
  ['app_icon.ico', 'favicon.ico'],
  ['app_icon.ico', 'app_icon.ico']
]) {
  const srcP = path.join(__dirname, srcName);
  if (fs.existsSync(srcP)) fs.copyFileSync(srcP, path.join(pubDir, dstName));
}
console.log('Synced web assets to public/ (index.html, xlsx.full.min.js, icons)');


