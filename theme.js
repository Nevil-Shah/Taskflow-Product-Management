(function () {
    const THEME_KEY = "karma_theme_prefs_v2";

    const DEFAULT_PREFS = {
        mode: "light",
        preset: "emerald",
        customHex: "#0d9488",
        radius: "balanced",
        density: "comfortable",
        font: "sans",
        orbs: "on"
    };

    const PRESETS = {
        emerald: {
            name: "Emerald",
            swatch: "#15803d",
            light: { accent: "#15803d", bright: "#16a34a", tint: "#ecfdf5", orb1: "#bbf7d0", orb2: "#d1fae5", pageBg: "#f6f8f7" },
            dark:  { accent: "#34d399", bright: "#10b981", tint: "rgba(52, 211, 153, 0.14)", orb1: "rgba(16, 185, 129, 0.16)", orb2: "rgba(5, 150, 105, 0.12)", pageBg: "#0c110f" }
        },
        cobalt: {
            name: "Cobalt",
            swatch: "#1d4ed8",
            light: { accent: "#1d4ed8", bright: "#2563eb", tint: "#eff6ff", orb1: "#bfdbfe", orb2: "#dbeafe", pageBg: "#f6f8fb" },
            dark:  { accent: "#60a5fa", bright: "#3b82f6", tint: "rgba(96, 165, 250, 0.14)", orb1: "rgba(37, 99, 235, 0.18)", orb2: "rgba(59, 130, 246, 0.12)", pageBg: "#0b0f17" }
        },
        violet: {
            name: "Violet",
            swatch: "#6d28d9",
            light: { accent: "#6d28d9", bright: "#7c3aed", tint: "#f5f3ff", orb1: "#ddd6fe", orb2: "#ede9fe", pageBg: "#f8f7fb" },
            dark:  { accent: "#a78bfa", bright: "#8b5cf6", tint: "rgba(167, 139, 250, 0.14)", orb1: "rgba(124, 58, 237, 0.18)", orb2: "rgba(139, 92, 246, 0.12)", pageBg: "#0f0c16" }
        },
        amber: {
            name: "Amber",
            swatch: "#b45309",
            light: { accent: "#b45309", bright: "#d97706", tint: "#fffbeb", orb1: "#fde68a", orb2: "#fef3c7", pageBg: "#faf8f5" },
            dark:  { accent: "#fbbf24", bright: "#f59e0b", tint: "rgba(251, 191, 36, 0.14)", orb1: "rgba(217, 119, 6, 0.16)", orb2: "rgba(245, 158, 11, 0.12)", pageBg: "#13100c" }
        },
        crimson: {
            name: "Crimson",
            swatch: "#be123c",
            light: { accent: "#be123c", bright: "#e11d48", tint: "#fff1f2", orb1: "#fecdd3", orb2: "#ffe4e6", pageBg: "#faf6f7" },
            dark:  { accent: "#fb7185", bright: "#f43f5e", tint: "rgba(251, 113, 133, 0.14)", orb1: "rgba(225, 29, 72, 0.16)", orb2: "rgba(244, 63, 94, 0.12)", pageBg: "#140c0e" }
        },
        slate: {
            name: "Slate",
            swatch: "#0f172a",
            light: { accent: "#0f172a", bright: "#334155", tint: "#f1f5f9", orb1: "#cbd5e1", orb2: "#e2e8f0", pageBg: "#f8fafc" },
            dark:  { accent: "#e2e8f0", bright: "#cbd5e1", tint: "rgba(226, 232, 240, 0.12)", orb1: "rgba(148, 163, 184, 0.12)", orb2: "rgba(100, 116, 139, 0.10)", pageBg: "#0b0e13" }
        }
    };

    function hexToRgb(hex) {
        const clean = (hex || "#0d9488").replace("#", "").trim();
        const full = clean.length === 3 ? clean.split("").map((c) => c + c).join("") : clean;
        const num = parseInt(full, 16);
        if (Number.isNaN(num)) return { r: 13, g: 148, b: 136 };
        return {
            r: (num >> 16) & 255,
            g: (num >> 8) & 255,
            b: num & 255
        };
    }

    function rgbToHex({ r, g, b }) {
        const toHex = (n) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, "0");
        return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
    }

    function getLuminance({ r, g, b }) {
        const chan = [r, g, b].map((v) => {
            const s = v / 255;
            return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
        });
        return 0.2126 * chan[0] + 0.7152 * chan[1] + 0.0722 * chan[2];
    }

    function mixRgb(c1, c2, weight) {
        return {
            r: c1.r * (1 - weight) + c2.r * weight,
            g: c1.g * (1 - weight) + c2.g * weight,
            b: c1.b * (1 - weight) + c2.b * weight
        };
    }

    // Ensures accent color always has strong readability against light or dark cards
    function ensureContrastHex(hex, isDark) {
        let rgb = hexToRgb(hex);
        let lum = getLuminance(rgb);

        if (isDark && lum < 0.34) {
            for (let w = 0.15; w <= 0.85; w += 0.05) {
                const candidate = mixRgb(rgb, { r: 248, g: 250, b: 252 }, w);
                if (getLuminance(candidate) >= 0.36) {
                    rgb = candidate;
                    break;
                }
            }
        } else if (!isDark && lum > 0.36) {
            for (let w = 0.15; w <= 0.85; w += 0.05) {
                const candidate = mixRgb(rgb, { r: 15, g: 23, b: 42 }, w);
                if (getLuminance(candidate) <= 0.30) {
                    rgb = candidate;
                    break;
                }
            }
        }
        return rgbToHex(rgb);
    }

    function getPrefs() {
        try {
            const saved = JSON.parse(localStorage.getItem(THEME_KEY) || "{}");
            return {
                mode: saved.mode === "dark" ? "dark" : "light",
                preset: saved.preset === "custom" || PRESETS[saved.preset] ? saved.preset : "emerald",
                customHex: /^#[0-9a-fA-F]{6}$/.test(saved.customHex) ? saved.customHex : DEFAULT_PREFS.customHex,
                radius: ["sharp", "balanced", "soft"].includes(saved.radius) ? saved.radius : "balanced",
                density: ["comfortable", "compact"].includes(saved.density) ? saved.density : "comfortable",
                font: ["sans", "system", "mono"].includes(saved.font) ? saved.font : "sans",
                orbs: saved.orbs === "off" ? "off" : "on"
            };
        } catch {
            return { ...DEFAULT_PREFS };
        }
    }

    function savePrefs(prefs) {
        localStorage.setItem(THEME_KEY, JSON.stringify(prefs));
    }

    function resolvePalette(prefs) {
        const isDark = prefs.mode === "dark";
        let base;

        if (prefs.preset === "custom") {
            const safeAccent = ensureContrastHex(prefs.customHex, isDark);
            const { r, g, b } = hexToRgb(safeAccent);
            base = {
                accent: safeAccent,
                bright: safeAccent,
                tint: `rgba(${r}, ${g}, ${b}, ${isDark ? 0.16 : 0.10})`,
                orb1: `rgba(${r}, ${g}, ${b}, ${isDark ? 0.18 : 0.16})`,
                orb2: `rgba(${r}, ${g}, ${b}, ${isDark ? 0.12 : 0.11})`,
                pageBg: isDark ? "#0c0f12" : "#f6f8fa"
            };
        } else {
            base = (PRESETS[prefs.preset] || PRESETS.emerald)[prefs.mode];
        }

        const accentLum = getLuminance(hexToRgb(base.accent));
        const onGreen = accentLum > 0.34 ? "#09110d" : "#ffffff";

        const rawRgb = hexToRgb(prefs.preset === "custom" ? prefs.customHex : base.accent);
        const showcaseBg = isDark
            ? `linear-gradient(155deg, ${rgbToHex(mixRgb({ r: 15, g: 23, b: 42 }, rawRgb, 0.24))} 0%, #0f172a 100%)`
            : `linear-gradient(155deg, ${base.accent} 0%, ${base.bright} 100%)`;
        const showcaseInk = isDark ? "#f1f5f9" : onGreen;

        return { ...base, onGreen, showcaseBg, showcaseInk };
    }

    function applyTheme(prefs) {
        const palette = resolvePalette(prefs);
        const root = document.documentElement;

        root.setAttribute("data-theme-mode", prefs.mode);
        root.setAttribute("data-theme-preset", prefs.preset);
        root.setAttribute("data-theme-radius", prefs.radius);
        root.setAttribute("data-theme-density", prefs.density);
        root.setAttribute("data-theme-font", prefs.font);
        root.setAttribute("data-theme-orbs", prefs.orbs);
        root.style.colorScheme = prefs.mode;

        root.style.setProperty("--green", palette.accent);
        root.style.setProperty("--green-bright", palette.bright);
        root.style.setProperty("--green-light", palette.tint);
        root.style.setProperty("--on-green", palette.onGreen);
        root.style.setProperty("--showcase-bg", palette.showcaseBg);
        root.style.setProperty("--showcase-ink", palette.showcaseInk);
        root.style.setProperty("--page", palette.pageBg);
        root.style.setProperty("--orb-c1", palette.orb1);
        root.style.setProperty("--orb-c2", palette.orb2);

        if (prefs.mode === "dark") {
            root.style.setProperty("--ink", "#f1f5f9");
            root.style.setProperty("--muted", "#94a3b8");
            root.style.setProperty("--surface", "rgba(20, 26, 24, 0.94)");
            root.style.setProperty("--surface-solid", "#141a18");
            root.style.setProperty("--line", "rgba(255, 255, 255, 0.11)");
        } else {
            root.style.setProperty("--ink", "#0f172a");
            root.style.setProperty("--muted", "#64748b");
            root.style.setProperty("--surface", "rgba(255, 255, 255, 0.94)");
            root.style.setProperty("--surface-solid", "#ffffff");
            root.style.setProperty("--line", "#e2e8f0");
        }
    }

    const style = document.createElement("style");
    style.textContent = `
        body {
            -webkit-font-smoothing: antialiased;
            -moz-osx-font-smoothing: grayscale;
        }

        .summary-value, .kpi-val, .count-num, #prod-count, #prod-price,
        .bar-numbers, .stock-count, .sku-badge, .zone-tag {
            font-variant-numeric: tabular-nums;
        }

        .bg-orb {
            opacity: 0.24 !important;
            animation: none !important;
        }
        html[data-theme-mode="dark"] .bg-orb {
            opacity: 0.15 !important;
        }
        html[data-theme-orbs="off"] .bg-orb {
            display: none !important;
        }
        .orb-1 { background: radial-gradient(circle, var(--orb-c1, #bbf7d0) 0%, transparent 70%) !important; }
        .orb-2 { background: radial-gradient(circle, var(--orb-c2, #d1fae5) 0%, transparent 70%) !important; }

        .summary-card, .product-card, .showcase-card, .control-card,
        .panel, .kpi-card, .gate-card, .auth-shell, .card, .modal-card {
            box-shadow: 0 1px 3px rgba(15, 23, 42, 0.04), 0 1px 2px rgba(15, 23, 42, 0.02) !important;
            transition: transform 0.18s cubic-bezier(0.2, 0, 0, 1), box-shadow 0.18s cubic-bezier(0.2, 0, 0, 1), border-color 0.18s ease, background-color 0.2s ease !important;
        }

        .summary-card:hover, .product-card:hover, .kpi-card:hover {
            transform: translateY(-2px) !important;
            box-shadow: 0 10px 24px -6px rgba(15, 23, 42, 0.09) !important;
            border-color: var(--green) !important;
        }

        .brand:hover .brand-mark {
            transform: scale(1.03) !important;
        }

        .product-visual img, .stage img {
            transition: transform 0.22s cubic-bezier(0.2, 0, 0, 1) !important;
        }

        .product-card:hover .product-visual img {
            transform: scale(1.03) !important;
        }

        .topbar {
            box-shadow: 0 1px 0 var(--line) !important;
        }

        .brand-mark {
            background: var(--green-light) !important;
            color: var(--green) !important;
        }

        /* Auto-contrast buttons & login showcase */
        .showcase-side {
            background: var(--showcase-bg) !important;
            color: var(--showcase-ink) !important;
        }
        .showcase-side h2, .showcase-side p, .showcase-side .cred-card, .showcase-side .role-badge {
            color: var(--showcase-ink) !important;
        }

        .nav-btn, .submit-btn, .unlock-btn, .btn-primary,
        .action-btn.primary, .action-pill.primary, .reset-btn {
            background: var(--green) !important;
            color: var(--on-green) !important;
        }

        .restock-btn:hover {
            background: var(--green) !important;
            color: var(--on-green) !important;
        }

        /* Font Presets */
        html[data-theme-font="system"] body {
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif !important;
        }
        html[data-theme-font="mono"] body {
            font-family: ui-monospace, "SF Mono", Menlo, Monaco, Consolas, monospace !important;
        }

        /* Corner Geometry Presets */
        html[data-theme-radius="sharp"] .summary-card,
        html[data-theme-radius="sharp"] .product-card,
        html[data-theme-radius="sharp"] .showcase-card,
        html[data-theme-radius="sharp"] .control-card,
        html[data-theme-radius="sharp"] .panel,
        html[data-theme-radius="sharp"] .kpi-card,
        html[data-theme-radius="sharp"] .gate-card,
        html[data-theme-radius="sharp"] .auth-shell,
        html[data-theme-radius="sharp"] .card,
        html[data-theme-radius="sharp"] .modal-card,
        html[data-theme-radius="sharp"] .empty-state {
            border-radius: 6px !important;
        }
        html[data-theme-radius="sharp"] .controls input,
        html[data-theme-radius="sharp"] .controls select,
        html[data-theme-radius="sharp"] input,
        html[data-theme-radius="sharp"] select,
        html[data-theme-radius="sharp"] button,
        html[data-theme-radius="sharp"] .nav-link,
        html[data-theme-radius="sharp"] .category-pills,
        html[data-theme-radius="sharp"] .pill,
        html[data-theme-radius="sharp"] .live-pill,
        html[data-theme-radius="sharp"] .brand-mark,
        html[data-theme-radius="sharp"] .shelf-row,
        html[data-theme-radius="sharp"] .stock-meter-box,
        html[data-theme-radius="sharp"] .stage {
            border-radius: 5px !important;
        }

        html[data-theme-radius="balanced"] .summary-card,
        html[data-theme-radius="balanced"] .product-card,
        html[data-theme-radius="balanced"] .showcase-card,
        html[data-theme-radius="balanced"] .control-card,
        html[data-theme-radius="balanced"] .panel,
        html[data-theme-radius="balanced"] .kpi-card,
        html[data-theme-radius="balanced"] .gate-card,
        html[data-theme-radius="balanced"] .auth-shell,
        html[data-theme-radius="balanced"] .card,
        html[data-theme-radius="balanced"] .modal-card,
        html[data-theme-radius="balanced"] .empty-state {
            border-radius: 12px !important;
        }
        html[data-theme-radius="balanced"] .controls input,
        html[data-theme-radius="balanced"] .controls select,
        html[data-theme-radius="balanced"] input,
        html[data-theme-radius="balanced"] select,
        html[data-theme-radius="balanced"] .action-btn,
        html[data-theme-radius="balanced"] .action-pill,
        html[data-theme-radius="balanced"] .submit-btn,
        html[data-theme-radius="balanced"] .unlock-btn,
        html[data-theme-radius="balanced"] .btn-primary,
        html[data-theme-radius="balanced"] .btn-secondary,
        html[data-theme-radius="balanced"] .qty-btn,
        html[data-theme-radius="balanced"] .restock-btn,
        html[data-theme-radius="balanced"] .brand-mark,
        html[data-theme-radius="balanced"] .shelf-row,
        html[data-theme-radius="balanced"] .stock-meter-box,
        html[data-theme-radius="balanced"] .spec-box,
        html[data-theme-radius="balanced"] .feed-item,
        html[data-theme-radius="balanced"] .stage {
            border-radius: 8px !important;
        }

        html[data-theme-radius="soft"] .summary-card,
        html[data-theme-radius="soft"] .product-card,
        html[data-theme-radius="soft"] .showcase-card,
        html[data-theme-radius="soft"] .control-card,
        html[data-theme-radius="soft"] .panel,
        html[data-theme-radius="soft"] .kpi-card,
        html[data-theme-radius="soft"] .gate-card,
        html[data-theme-radius="soft"] .auth-shell,
        html[data-theme-radius="soft"] .card,
        html[data-theme-radius="soft"] .modal-card {
            border-radius: 22px !important;
        }

        /* Density Presets */
        html[data-theme-density="compact"] main {
            margin-top: 22px !important;
            margin-bottom: 40px !important;
        }
        html[data-theme-density="compact"] .summary,
        html[data-theme-density="compact"] .kpi-grid,
        html[data-theme-density="compact"] .product-grid {
            gap: 12px !important;
        }
        html[data-theme-density="compact"] .summary-card,
        html[data-theme-density="compact"] .kpi-card {
            padding: 14px 16px !important;
        }
        html[data-theme-density="compact"] .product-visual {
            height: 148px !important;
            padding: 10px !important;
        }
        html[data-theme-density="compact"] .product-info {
            padding: 13px 15px !important;
        }
        html[data-theme-density="compact"] .shelf-row {
            padding: 10px 12px !important;
        }

        /* Comprehensive Dark Mode Overrides Across All 12 Pages */
        html[data-theme-mode="dark"] body {
            background: var(--page) !important;
            color: var(--ink) !important;
        }

        html[data-theme-mode="dark"] .topbar {
            background: rgba(14, 19, 17, 0.90) !important;
            border-bottom-color: var(--line) !important;
        }

        html[data-theme-mode="dark"] .brand,
        html[data-theme-mode="dark"] .brand-name,
        html[data-theme-mode="dark"] h1,
        html[data-theme-mode="dark"] h2,
        html[data-theme-mode="dark"] h3,
        html[data-theme-mode="dark"] h4,
        html[data-theme-mode="dark"] label,
        html[data-theme-mode="dark"] .product-name,
        html[data-theme-mode="dark"] .shelf-name,
        html[data-theme-mode="dark"] .summary-value,
        html[data-theme-mode="dark"] .kpi-val,
        html[data-theme-mode="dark"] .stock-count,
        html[data-theme-mode="dark"] .bar-numbers,
        html[data-theme-mode="dark"] .feed-msg,
        html[data-theme-mode="dark"] #prod-title,
        html[data-theme-mode="dark"] #prod-count,
        html[data-theme-mode="dark"] #prod-price {
            color: var(--ink) !important;
        }

        html[data-theme-mode="dark"] .subtitle,
        html[data-theme-mode="dark"] .sub,
        html[data-theme-mode="dark"] .brand-caption,
        html[data-theme-mode="dark"] .summary-label,
        html[data-theme-mode="dark"] .summary-note,
        html[data-theme-mode="dark"] .kpi-label,
        html[data-theme-mode="dark"] .kpi-sub,
        html[data-theme-mode="dark"] .shelf-meta,
        html[data-theme-mode="dark"] .feed-time,
        html[data-theme-mode="dark"] .activity-time,
        html[data-theme-mode="dark"] .panel-hint,
        html[data-theme-mode="dark"] .upload-hint,
        html[data-theme-mode="dark"] .stock-count span,
        html[data-theme-mode="dark"] #prod-desc,
        html[data-theme-mode="dark"] #capacity-pct,
        html[data-theme-mode="dark"] .divider-links,
        html[data-theme-mode="dark"] .bottom-links,
        html[data-theme-mode="dark"] footer {
            color: var(--muted) !important;
        }

        html[data-theme-mode="dark"] .nav-link { color: var(--muted) !important; }
        html[data-theme-mode="dark"] .nav-link:hover { color: var(--ink) !important; background: rgba(255, 255, 255, 0.06) !important; }
        html[data-theme-mode="dark"] .nav-link.active { color: var(--green) !important; background: var(--green-light) !important; }

        html[data-theme-mode="dark"] .category-pills { background: rgba(255, 255, 255, 0.06) !important; }
        html[data-theme-mode="dark"] .pill { color: var(--muted) !important; }
        html[data-theme-mode="dark"] .pill:hover { color: var(--ink) !important; }
        html[data-theme-mode="dark"] .pill.active { background: #1e2824 !important; color: var(--green) !important; }

        html[data-theme-mode="dark"] .summary-card,
        html[data-theme-mode="dark"] .product-card,
        html[data-theme-mode="dark"] .showcase-card,
        html[data-theme-mode="dark"] .control-card,
        html[data-theme-mode="dark"] .panel,
        html[data-theme-mode="dark"] .kpi-card,
        html[data-theme-mode="dark"] .gate-card,
        html[data-theme-mode="dark"] .auth-shell,
        html[data-theme-mode="dark"] .card,
        html[data-theme-mode="dark"] .modal-card,
        html[data-theme-mode="dark"] .empty-state,
        html[data-theme-mode="dark"] .live-pill,
        html[data-theme-mode="dark"] .action-btn.secondary,
        html[data-theme-mode="dark"] .action-pill:not(.primary) {
            background: var(--surface-solid) !important;
            border-color: var(--line) !important;
            color: var(--ink) !important;
        }

        html[data-theme-mode="dark"] .live-pill,
        html[data-theme-mode="dark"] .eyebrow,
        html[data-theme-mode="dark"] .category,
        html[data-theme-mode="dark"] .feed-prod,
        html[data-theme-mode="dark"] .link-green,
        html[data-theme-mode="dark"] .gate-footer a,
        html[data-theme-mode="dark"] .bottom-links a {
            color: var(--green) !important;
        }

        html[data-theme-mode="dark"] .status {
            background: var(--green-light) !important;
            color: var(--green) !important;
        }
        html[data-theme-mode="dark"] .status.low {
            background: rgba(245, 158, 11, 0.16) !important;
            color: #fbbf24 !important;
        }
        html[data-theme-mode="dark"] .status.out {
            background: rgba(239, 68, 68, 0.16) !important;
            color: #f87171 !important;
        }

        html[data-theme-mode="dark"] .controls input,
        html[data-theme-mode="dark"] .controls select,
        html[data-theme-mode="dark"] input:not([type="color"]):not([type="file"]),
        html[data-theme-mode="dark"] select,
        html[data-theme-mode="dark"] textarea {
            background: #0f1513 !important;
            color: #f1f5f9 !important;
            border-color: rgba(255, 255, 255, 0.14) !important;
        }

        html[data-theme-mode="dark"] .stock-line { border-top-color: rgba(255, 255, 255, 0.08) !important; }

        html[data-theme-mode="dark"] .product-visual,
        html[data-theme-mode="dark"] .stage {
            background: linear-gradient(180deg, #e8eef0 0%, #dce4e7 100%) !important;
        }

        html[data-theme-mode="dark"] .spec-box,
        html[data-theme-mode="dark"] .stock-meter-box,
        html[data-theme-mode="dark"] .activity-item,
        html[data-theme-mode="dark"] .shelf-row,
        html[data-theme-mode="dark"] .feed-item,
        html[data-theme-mode="dark"] .sku-badge,
        html[data-theme-mode="dark"] .btn-secondary,
        html[data-theme-mode="dark"] .qty-btn,
        html[data-theme-mode="dark"] .cred-hint,
        html[data-theme-mode="dark"] .upload-box {
            background: rgba(255, 255, 255, 0.04) !important;
            border-color: rgba(255, 255, 255, 0.10) !important;
            color: #f1f5f9 !important;
        }

        html[data-theme-mode="dark"] .shelf-row:hover { background: rgba(255, 255, 255, 0.08) !important; }
        html[data-theme-mode="dark"] .progress-track,
        html[data-theme-mode="dark"] .mini-track { background: rgba(255, 255, 255, 0.12) !important; }

        /* Sleek Workspace Customizer Dock */
        .karma-theme-dock {
            position: fixed;
            bottom: 18px;
            left: 18px;
            z-index: 9999;
            font-family: "Plus Jakarta Sans", -apple-system, sans-serif;
        }

        .karma-theme-trigger {
            display: inline-flex;
            align-items: center;
            gap: 8px;
            padding: 8px 13px;
            border-radius: 8px;
            border: 1px solid var(--line, #e2e8f0);
            background: var(--surface-solid, #ffffff);
            color: var(--ink, #0f172a);
            font: inherit;
            font-size: 12px;
            font-weight: 600;
            cursor: pointer;
            box-shadow: 0 4px 12px rgba(15, 23, 42, 0.08);
            transition: border-color 0.15s ease, transform 0.15s ease;
        }

        .karma-theme-trigger:hover {
            transform: translateY(-1px);
            border-color: var(--green);
        }

        .karma-swatch-dot {
            width: 9px;
            height: 9px;
            border-radius: 50%;
            background: var(--green);
        }

        .karma-theme-panel {
            position: absolute;
            bottom: 44px;
            left: 0;
            width: 268px;
            max-height: 80vh;
            overflow-y: auto;
            padding: 14px;
            border-radius: 12px;
            border: 1px solid var(--line, #e2e8f0);
            background: var(--surface-solid, #ffffff);
            color: var(--ink, #0f172a);
            box-shadow: 0 16px 36px -8px rgba(15, 23, 42, 0.18);
            display: none;
        }

        .karma-theme-panel.open {
            display: block;
        }

        .karma-panel-head {
            display: flex;
            align-items: center;
            justify-content: space-between;
            margin-bottom: 12px;
            padding-bottom: 8px;
            border-bottom: 1px solid var(--line, #e2e8f0);
        }

        .karma-panel-title {
            font-size: 12px;
            font-weight: 700;
            letter-spacing: -0.01em;
        }

        .karma-reset-link {
            border: none;
            background: none;
            padding: 0;
            font: inherit;
            font-size: 11px;
            font-weight: 600;
            color: var(--green);
            cursor: pointer;
        }

        .karma-reset-link:hover {
            text-decoration: underline;
        }

        .karma-section {
            margin-bottom: 12px;
        }

        .karma-section:last-child {
            margin-bottom: 0;
        }

        .karma-panel-label {
            font-size: 10px;
            font-weight: 700;
            letter-spacing: 0.06em;
            text-transform: uppercase;
            color: var(--muted, #64748b);
            margin-bottom: 6px;
        }

        .karma-seg-2 {
            display: grid;
            grid-template-columns: repeat(2, 1fr);
            gap: 5px;
        }

        .karma-seg-3 {
            display: grid;
            grid-template-columns: repeat(3, 1fr);
            gap: 5px;
        }

        .karma-opt-btn {
            padding: 6px 8px;
            border-radius: 6px;
            border: 1px solid var(--line, #e2e8f0);
            background: transparent;
            color: var(--ink, #0f172a);
            font: inherit;
            font-size: 11px;
            font-weight: 600;
            cursor: pointer;
            text-align: center;
            transition: border-color 0.15s ease, background-color 0.15s ease;
        }

        .karma-opt-btn:hover {
            border-color: var(--green);
        }

        .karma-opt-btn.active {
            background: var(--green-light);
            border-color: var(--green);
            color: var(--green);
        }

        .karma-preset-grid {
            display: grid;
            grid-template-columns: repeat(2, 1fr);
            gap: 5px;
        }

        .karma-preset-btn {
            display: flex;
            align-items: center;
            gap: 7px;
            padding: 6px 8px;
            border-radius: 6px;
            border: 1px solid var(--line, #e2e8f0);
            background: transparent;
            color: var(--ink, #0f172a);
            font: inherit;
            font-size: 11px;
            font-weight: 600;
            cursor: pointer;
            transition: border-color 0.15s ease, background-color 0.15s ease;
        }

        .karma-preset-btn.active {
            border-color: var(--green);
            background: var(--green-light);
        }

        .karma-preset-circle {
            width: 10px;
            height: 10px;
            border-radius: 50%;
            flex-shrink: 0;
        }

        .karma-custom-row {
            margin-top: 6px;
            display: flex;
            align-items: center;
            justify-content: space-between;
            padding: 5px 8px;
            border-radius: 6px;
            border: 1px solid var(--line, #e2e8f0);
            font-size: 11px;
            font-weight: 600;
        }

        .karma-custom-row input[type="color"] {
            width: 24px;
            height: 18px;
            border: none;
            padding: 0;
            background: transparent !important;
            cursor: pointer;
        }
    `;
    (document.head || document.documentElement).appendChild(style);

    const initialPrefs = getPrefs();
    applyTheme(initialPrefs);

    function mountDock() {
        if (document.querySelector(".karma-theme-dock")) return;

        const dock = document.createElement("div");
        dock.className = "karma-theme-dock";
        dock.innerHTML = `
            <div class="karma-theme-panel" id="karma-theme-panel">
                <div class="karma-panel-head">
                    <span class="karma-panel-title">Appearance Settings</span>
                    <button type="button" class="karma-reset-link" id="karma-theme-reset">Reset</button>
                </div>

                <div class="karma-section">
                    <div class="karma-panel-label">Color Mode</div>
                    <div class="karma-seg-2">
                        <button type="button" class="karma-opt-btn" data-key="mode" data-val="light">Light</button>
                        <button type="button" class="karma-opt-btn" data-key="mode" data-val="dark">Dark</button>
                    </div>
                </div>

                <div class="karma-section">
                    <div class="karma-panel-label">Brand Accent</div>
                    <div class="karma-preset-grid">
                        ${Object.entries(PRESETS).map(([key, val]) => `
                            <button type="button" class="karma-preset-btn" data-preset="${key}">
                                <span class="karma-preset-circle" style="background: ${val.swatch}"></span>
                                <span>${val.name}</span>
                            </button>
                        `).join("")}
                    </div>
                    <label class="karma-custom-row">
                        <span>Custom Hex</span>
                        <input type="color" id="karma-custom-color" value="#0d9488">
                    </label>
                </div>

                <div class="karma-section">
                    <div class="karma-panel-label">Corner Geometry</div>
                    <div class="karma-seg-3">
                        <button type="button" class="karma-opt-btn" data-key="radius" data-val="sharp">Sharp</button>
                        <button type="button" class="karma-opt-btn" data-key="radius" data-val="balanced">Default</button>
                        <button type="button" class="karma-opt-btn" data-key="radius" data-val="soft">Rounded</button>
                    </div>
                </div>

                <div class="karma-section">
                    <div class="karma-panel-label">Table &amp; Grid Density</div>
                    <div class="karma-seg-2">
                        <button type="button" class="karma-opt-btn" data-key="density" data-val="comfortable">Comfortable</button>
                        <button type="button" class="karma-opt-btn" data-key="density" data-val="compact">Compact</button>
                    </div>
                </div>

                <div class="karma-section">
                    <div class="karma-panel-label">Typography</div>
                    <div class="karma-seg-3">
                        <button type="button" class="karma-opt-btn" data-key="font" data-val="sans">Sans</button>
                        <button type="button" class="karma-opt-btn" data-key="font" data-val="system">System</button>
                        <button type="button" class="karma-opt-btn" data-key="font" data-val="mono">Mono</button>
                    </div>
                </div>

                <div class="karma-section">
                    <div class="karma-panel-label">Ambient Backdrop</div>
                    <div class="karma-seg-2">
                        <button type="button" class="karma-opt-btn" data-key="orbs" data-val="on">Subtle</button>
                        <button type="button" class="karma-opt-btn" data-key="orbs" data-val="off">Off</button>
                    </div>
                </div>
            </div>

            <button type="button" class="karma-theme-trigger" id="karma-theme-trigger" aria-label="Customize appearance">
                <span class="karma-swatch-dot"></span>
                <span>Customize</span>
            </button>
        `;
        document.body.appendChild(dock);

        const panel = document.getElementById("karma-theme-panel");
        const trigger = document.getElementById("karma-theme-trigger");
        const colorInput = document.getElementById("karma-custom-color");
        const resetBtn = document.getElementById("karma-theme-reset");

        function syncUI() {
            const current = getPrefs();
            dock.querySelectorAll(".karma-opt-btn").forEach((btn) => {
                btn.classList.toggle("active", current[btn.dataset.key] === btn.dataset.val);
            });
            dock.querySelectorAll(".karma-preset-btn").forEach((btn) => {
                btn.classList.toggle("active", current.preset === btn.dataset.preset);
            });
            colorInput.value = current.customHex;
        }

        trigger.addEventListener("click", (e) => {
            e.stopPropagation();
            panel.classList.toggle("open");
        });

        document.addEventListener("click", (e) => {
            if (!dock.contains(e.target)) panel.classList.remove("open");
        });

        dock.querySelectorAll(".karma-opt-btn").forEach((btn) => {
            btn.addEventListener("click", () => {
                const prefs = getPrefs();
                prefs[btn.dataset.key] = btn.dataset.val;
                savePrefs(prefs);
                applyTheme(prefs);
                syncUI();
            });
        });

        dock.querySelectorAll(".karma-preset-btn").forEach((btn) => {
            btn.addEventListener("click", () => {
                const prefs = getPrefs();
                prefs.preset = btn.dataset.preset;
                savePrefs(prefs);
                applyTheme(prefs);
                syncUI();
            });
        });

        colorInput.addEventListener("input", (e) => {
            const prefs = getPrefs();
            prefs.preset = "custom";
            prefs.customHex = e.target.value;
            savePrefs(prefs);
            applyTheme(prefs);
            syncUI();
        });

        resetBtn.addEventListener("click", () => {
            savePrefs({ ...DEFAULT_PREFS });
            applyTheme({ ...DEFAULT_PREFS });
            syncUI();
        });

        syncUI();
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", mountDock);
    } else {
        mountDock();
    }
})();