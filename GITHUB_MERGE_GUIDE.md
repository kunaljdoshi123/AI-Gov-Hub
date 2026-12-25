# Merging AI Risk Advisor into AI Value Advisor (GitHub Playbook)

This repository is pre-configured to mount cleanly inside **AI Value Advisor** (`https://ai-value-advisor.ai.studio/`) as one unified **AI Governance Platform** without breaking either app's login, layout, scoring math, or browser-saved data.

---

## Why This Strategy Is Zero-Breakage

- **Host Repo = AI Value Advisor**: Keeps its existing login/authentication, published URL, bookmarks, and saved `localStorage` origin untouched.
- **Self-Contained Module**: `AiRiskAdvisorModule` wraps the entire DCT-ERM-PY-001 workspace inside a dedicated React Error Boundary (`ModuleErrorBoundary`) and supports `embedded` mode so there is no duplicate brand wordmark or double scrolling.
- **Isolated Storage Keys**: Risk Advisor reads/writes strictly to `dct_ai_risk_advisor_state_v1`. Existing Value Advisor keys are never touched.
- **Read-Only Launcher Helper**: `getRiskAdvisorSummarySnapshot()` lets the Unified Governance Home card display live Risk KPIs without mutating or coupling storage schemas.

---

## Step 1 — Sync Both Apps to GitHub

1. In **this app (AI Risk Advisor)**, use the **GitHub** button to push to a new repo (e.g., `ai-risk-advisor`).
2. Ensure **AI Value Advisor** is pushed to its own GitHub repo (e.g., `ai-value-advisor`) and confirm `main` builds cleanly.

---

## Step 2 — Import into a Feature Branch (Never Directly on `main`)

Run these commands locally inside your `ai-value-advisor` repo:

```bash
# 1. Create a safe integration branch
git checkout main
git pull origin main
git checkout -b feat/embed-risk-advisor

# 2. Copy Risk Advisor source into an isolated folder so ZERO filenames collide
mkdir -p src/modules/risk-advisor
cp -R /path/to/ai-risk-advisor/src/components src/modules/risk-advisor/
cp -R /path/to/ai-risk-advisor/src/data       src/modules/risk-advisor/
cp -R /path/to/ai-risk-advisor/src/types      src/modules/risk-advisor/
cp -R /path/to/ai-risk-advisor/src/utils      src/modules/risk-advisor/
cp /path/to/ai-risk-advisor/src/AiRiskAdvisorModule.tsx src/modules/risk-advisor/
```

---

## Step 3 — Check Host Dependencies (`package.json`)

Only add packages that are missing in `ai-value-advisor`. **Do not downgrade** React, Vite, Tailwind, or TypeScript versions already used by the host:

- `recharts` (`^3.11.3` or host compatible)
- `lucide-react` (`^0.546.0` or host compatible)
- `motion` (`^12.23.24` or host compatible)

If you add any, run `npm install`.

---

## Step 4 — Append Risk CSS Tokens & Keyframes

In the host global stylesheet (`src/index.css`), **keep all existing host rules** and append only what is missing:

```css
/* Inside @layer base :root { ... } */
--risk-extreme: #B42318;
--risk-extreme-bg: #FEF3F2;
--risk-extreme-border: #FECDCA;
--risk-high: #9A6B06;
--risk-high-bg: #FDF3D7;
--risk-high-border: #F5D680;
--risk-medium: #1B52AA;
--risk-medium-bg: #EBF2FE;
--risk-medium-border: #DCE8FA;
--risk-low: #157F52;
--risk-low-bg: #ECFDF5;
--risk-low-border: #A7F3D0;

/* Outside @layer base if not already present */
.tabular-nums { font-variant-numeric: tabular-nums; }
.font-mono-num {
  font-family: var(--font-mono);
  font-variant-numeric: tabular-nums;
}
```

Also copy the `@keyframes journeyNodePulse`, `@keyframes checkDraw`, and `@media (prefers-reduced-motion: reduce)` blocks if your host stylesheet does not already have them.

Ensure `index.html` loads **Plus Jakarta Sans**, **DM Sans**, and **IBM Plex Mono** (once) and update `<title>` / `<meta name="description">` to **AI Governance Platform**.

---

## Step 5 — Wire the Unified Governance Home & Module Switcher

Inside the **authenticated** layout of `ai-value-advisor` (after login succeeds), lazy-load `AiRiskAdvisorModule` and switch between `'home' | 'value' | 'risk'`:

```tsx
import { lazy, Suspense, useEffect, useState } from 'react';
import { getRiskAdvisorSummarySnapshot } from './modules/risk-advisor/utils/summarySnapshot';

const AiRiskAdvisorModule = lazy(() =>
  import('./modules/risk-advisor/AiRiskAdvisorModule').then((m) => ({
    default: m.AiRiskAdvisorModule,
  }))
);

type GovernanceModule = 'home' | 'value' | 'risk';

export function AuthenticatedGovernanceShell() {
  const [activeModule, setActiveModule] = useState<GovernanceModule>(() => {
    const saved = window.localStorage.getItem('gov_active_module');
    return saved === 'value' || saved === 'risk' ? saved : 'home';
  });

  useEffect(() => {
    window.localStorage.setItem('gov_active_module', activeModule);
    window.scrollTo(0, 0);
  }, [activeModule]);

  const riskSummary =
    activeModule === 'home' ? getRiskAdvisorSummarySnapshot() : null;

  return (
    <div className="min-h-screen flex flex-col bg-[#F6F7F9]">
      {/* Persistent 56px Global Platform Bar */}
      <div className="sticky top-0 z-40 h-14 bg-[#16181D] text-white border-b border-[#2B2F36] px-4 sm:px-6 flex items-center justify-between no-print">
        <span className="text-sm font-bold tracking-tight">
          AI Governance Platform
        </span>
        <div className="flex items-center gap-1">
          {(['home', 'value', 'risk'] as const).map((mod) => (
            <button
              key={mod}
              type="button"
              onClick={() => setActiveModule(mod)}
              className={
                activeModule === mod
                  ? 'px-3 py-1.5 rounded-lg bg-[#1B52AA] text-white text-xs font-semibold cursor-pointer'
                  : 'px-3 py-1.5 rounded-lg text-[#D0D5DD] hover:bg-[#2B2F36] text-xs font-semibold cursor-pointer'
              }
            >
              {mod === 'home'
                ? 'Governance Home'
                : mod === 'value'
                  ? 'Value Advisor'
                  : 'Risk Advisor'}
            </button>
          ))}
        </div>
      </div>

      {/* Module Views */}
      {activeModule === 'home' && (
        <main className="max-w-[1200px] w-full mx-auto px-6 py-12 grid md:grid-cols-2 gap-6">
          {/* Card 1: Launch AI Value Advisor */}
          <button
            type="button"
            onClick={() => setActiveModule('value')}
            className="text-left bg-white border border-[#E4E7EC] rounded-xl p-6 hover:border-[#1B52AA] transition-colors cursor-pointer"
          >
            <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#9A6B06]">
              Module 1
            </p>
            <h2 className="text-xl font-bold text-[#16181D] mt-1">
              AI Value Advisor
            </h2>
            <p className="text-sm text-[#525866] mt-2">
              Model 3-year net value, BCR, and KPI realization across AI use cases.
            </p>
          </button>

          {/* Card 2: Launch AI Risk Advisor (with live read-only summary) */}
          <button
            type="button"
            onClick={() => setActiveModule('risk')}
            className="text-left bg-white border border-[#E4E7EC] rounded-xl p-6 hover:border-[#1B52AA] transition-colors cursor-pointer"
          >
            <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#9A6B06]">
              Module 2
            </p>
            <h2 className="text-xl font-bold text-[#16181D] mt-1">
              AI Risk Advisor
            </h2>
            <p className="text-sm text-[#525866] mt-2">
              {riskSummary?.hasSavedAssessment
                ? `Active: ${riskSummary.useCaseName || 'Untitled'} · Confirmed Tier: ${riskSummary.confirmedTier} · ${riskSummary.scoredCount}/${riskSummary.applicableTotal} scored`
                : 'DCT-ERM-PY-001 intake screening, detailed scoring, and mitigation tracker.'}
            </p>
          </button>
        </main>
      )}

      {activeModule === 'value' && (
        <div className="flex-1 flex flex-col">
          {/* Render your existing AI Value Advisor App content here unchanged */}
        </div>
      )}

      {activeModule === 'risk' && (
        <Suspense
          fallback={
            <div className="p-10 text-sm text-[#525866]">
              Loading AI Risk Advisor…
            </div>
          }
        >
          <AiRiskAdvisorModule
            embedded
            topOffsetPx={56}
            onReturnToPlatformHome={() => setActiveModule('home')}
          />
        </Suspense>
      )}
    </div>
  );
}
```

> **Sticky header alignment:** `topOffsetPx={56}` automatically offsets both the Risk Module navigation bar and the sticky Stage 1 Provisional Tier card so nothing scrolls under the host platform bar.

---

## Step 6 — Verify Before Merging to `main`

1. Run the deterministic DCT-ERM-PY-001 scoring tests:
   ```bash
   npx tsx --test src/modules/risk-advisor/utils/scoringEngine.test.ts
   ```
   Confirm **12/12 pass**.
2. Run type-check and build:
   ```bash
   npm run lint && npm run build
   ```
3. Smoke-test in a browser:
   - Login succeeds through AI Value Advisor's existing auth gate.
   - Switching to **Value Advisor** loads existing records and its 7-stage tracker unchanged.
   - Switching to **Risk Advisor** loads Stage 1 → Stage 2 : Detailed Risk Screening → Action Tracker → Executive Dashboard cleanly with its 4-stage tracker (and no duplicate footer).
   - Refreshing the page preserves state in both modules independently.
4. Merge `feat/embed-risk-advisor` into `main` on GitHub and sync back into AI Studio. Keep this standalone **AI Risk Advisor** app as a backup until you verify the live unified deployment, then update the published URL/name if desired.
