1. Color Palette
Theme Mode: Light mode (palette.mode: 'light'). Crisp whisper-gray workspace canvas (#F6F7F9), pure white hairline-bordered cards (#FFFFFF), anchored by high-contrast Obsidian focal surfaces (#16181D / #1A1C21), Royal Cobalt interactive accents (#1B52AA), and Sovereign Gold editorial highlights (#E9A815 / #E5A91A).
CSS Custom Properties (src/index.css)
CSS
:root {
  --brand-ink: #16181D;
  --brand-charcoal: #2B2F36;
  --brand-cobalt: #1B52AA;
  --brand-cobalt-dark: #143F85;
  --brand-cobalt-soft: #EBF2FE;
  --brand-cobalt-tint: #DCE8FA;
  --brand-gold: #E9A815;
  --brand-gold-text: #9A6B06;
  --brand-gold-soft: #FDF3D7;
  --brand-surface: #F6F7F9;
  --brand-border: #E4E7EC;
}
Complete Token Reference
Role	Token / Usage	Hex Code	Notes
App Canvas (Workspace)	Dashboard / Docs / Contact / Login canvas	#F6F7F9	Whisper cool-gray page background (--brand-surface)
App Canvas (Marketing/Hero)	Landing page & card interior surface	#FFFFFF	Pure white surface
Obsidian Focal Surface	Lead KPI card, table header, dark card header	#1A1C21	High-contrast anchor paired with #E5A91A top/bottom rule
Primary Brand Ink	Headings, primary text, contained primary buttons	#16181D	--brand-ink (hover: #2B2F36, dark: #0A0B0E)
Primary Interactive Accent	Active nav tabs, links, primary CTAs, focus rings	#1B52AA	Royal Cobalt (--brand-cobalt)
Primary Accent Hover	Hover state for cobalt links & buttons	#143F85	Dark Cobalt (--brand-cobalt-dark)
Primary Accent Soft Tint	Active tab fill, icon tiles, selected table row	#DCE7FB / #EBF2FE	Used at /40–/75 opacity for soft cobalt wash
Secondary / Editorial Accent	Accent bars, step indicators, gold top borders	#E9A815 / #E5A91A	Sovereign Gold (--brand-gold)
Secondary Accent Text	Section eyebrows, stage labels, warning figures	#9A6B06 / #B57800	High-contrast dark amber/gold for AA legibility on white
Secondary Accent Soft Fill	Warning callouts, Optimize/Redesign cells	#FDF3D7 / #FCECC0	Soft warm cream tint
Hairline Card Border	Cards, headers, dividers, tables	#E4E7EC	--brand-border
Subtle Inner Divider	Row dividers, toolbar separators	#EEF0F4	Hairline inner divider
Input & Control Border	Outlined buttons, text fields, segmented controls	#D0D5DD	Hover: #98A2B3, Focus: #1B52AA (1.5px)
Text — Primary	Titles, strong values, active labels	#16181D	
Text — Body / Secondary	Paragraphs, form labels, nav links	#344054 / #4B5563 / #525866	Progressive cool-slate hierarchy
Text — Muted / Captions	Subtitles, metadata, placeholders, axis ticks	#667085 / #98A2B3	
Text — On Dark Surface	Primary / secondary / muted on #1A1C21	#FFFFFF / #CBD5E1 / #94A3B8	
Semantic — Success	Compliant / Realized / Sustain	#157F52 (bg #ECFDF5, border #A7F3D0)	Emerald
Semantic — Warning	Attention / Monitoring / Optimize	#9A6B06 (bg #FDF3D7, border #F5D680)	Deep Gold
Semantic — Error / Risk	Validation errors, Destructive actions, Retire	#B42318 (bg #FEF3F2, border #FECDCA)	Crimson
Data Viz Palette (Charts)	Cost vs. Benefit & Decision Mix charts	#93B4E8 (Cost), #1B52AA (Benefit/Scale), #4C82D4 (Sustain), #B8D0F7 (Optimize), #E5A91A (Redesign), #23252A (Remediate), #94A3B8 (Retire)	Cohesive cobalt-slate-gold boardroom sequence
2. Typography
Google Fonts Import (index.html)
Html
<link rel="preconnect" href="https://fonts.googleapis.com" />
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
<link
  href="https://fonts.googleapis.com/css2?family=DM+Sans:ital,opsz,wght@0,9..40,400;0,9..40,500;0,9..40,600;0,9..40,700&family=IBM+Plex+Mono:wght@400;500;600&family=Plus+Jakarta+Sans:wght@500;600;700;800&display=swap"
  rel="stylesheet"
/>
CSS Font Stacks (src/index.css)
CSS
:root {
  --font-display: 'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, sans-serif;
  --font-body: 'DM Sans', -apple-system, BlinkMacSystemFont, sans-serif;
  --font-mono: 'IBM Plex Mono', ui-monospace, SFMono-Regular, monospace;
}

html {
  font-family: var(--font-body);
  color: var(--brand-ink);
  background-color: #ffffff;
}

h1, h2, h3, h4, h5, h6 {
  font-family: var(--font-display);
}

.tabular-nums {
  font-variant-numeric: tabular-nums;
}

.font-mono-num {
  font-family: var(--font-mono);
  font-variant-numeric: tabular-nums;
}
Type Scale & Weights
Element	Font Family	Size	Weight	Tracking / Leading	Example Tailwind Classes
Hero Display (h1)	Plus Jakarta Sans	30px–45.6px	700	-0.025em / 1.12	text-3xl sm:text-4xl lg:text-[2.85rem] font-bold tracking-tight leading-[1.12] text-[#16181D]
Page Title (h1)	Plus Jakarta Sans	24px–30.4px	700	-0.02em	text-2xl sm:text-[1.9rem] font-bold tracking-tight text-[#16181D]
Card / Section Title (h2)	Plus Jakarta Sans	16px–18px	600–700	-0.015em	text-base font-semibold text-[#16181D] or text-lg font-bold text-[#16181D]
Brand Wordmark	Plus Jakarta Sans	15px–16.5px	700	tracking-tight	text-[15px] xl:text-[16.5px] font-bold tracking-tight text-[#16181D]
KPI Hero Value	IBM Plex Mono	27.5px (1.72rem)	700	leading-none tracking-tight	text-[1.72rem] leading-none font-bold font-mono-num tracking-tight
Eyebrow / Section Kicker	DM Sans	11px–12px	600–700	0.12em uppercase	text-[11px] font-semibold uppercase tracking-[0.12em] text-[#E5A91A]
Stage Indicator Label	DM Sans	14px	600	normal	text-sm font-semibold text-[#9A6B06]
Body Copy	DM Sans	14px–15px	400–500	leading-relaxed	text-sm text-[#525866] or text-[14.5px] text-[#525866]
Form Field Label	DM Sans	12px–14px	600	wider (native) / -0.005em (MUI)	block text-xs font-semibold uppercase tracking-wider text-[#525866] mb-1.5
Table Cells & Metadata	DM Sans / IBM Plex Mono	12px–14px	400–600	tabular-nums	text-sm (rows), text-xs text-[#667085] (sub-meta)
3. Layout & Spacing
Container Widths & Padding
Full App Shell & Dashboard / Docs Header: max-w-[1600px] mx-auto px-4 sm:px-6 xl:px-7 2xl:px-10
Dashboard Main Canvas: max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-10 py-6 space-y-5
Focused Content Pages (Contact / Mode Selection): max-w-[1160px] mx-auto px-5 sm:px-8 py-6 lg:py-8
Login Split Canvas: max-w-[1320px] mx-auto px-6 sm:px-10 pt-8 pb-12 lg:pt-12
Sticky Top Header (72px height)
Sticky translucent white header with hairline bottom border:
Html
<header class="sticky top-0 z-20 bg-white/95 backdrop-blur-sm border-b border-[#E4E7EC]">
  <div class="max-w-[1600px] mx-auto px-4 sm:px-6 xl:px-7 2xl:px-10 h-[72px] flex items-center justify-between gap-3 xl:gap-4">
    <!-- Left: Brand wordmark -->
    <!-- Center: Full-height desktop tab strip (hidden md:flex items-center h-full) -->
    <!-- Right: Workflow action buttons + User account button -->
  </div>
  <!-- Mobile (< md): Secondary horizontal tab strip with border-t border-[#EEF0F4] -->
</header>
Active Header Tab: h-full justify-center inline-flex items-center gap-1.5 text-[#1B52AA] font-semibold border-b-[3px] border-[#1B52AA] bg-[#DCE7FB]/40 px-2.5 lg:px-3 xl:px-3.5 2xl:px-5 whitespace-nowrap shrink-0 cursor-pointer
Inactive Header Tab: h-full justify-center inline-flex items-center gap-1.5 text-[#4B5563] hover:text-[#16181D] hover:bg-[#F6F7F9]/90 border-b-[3px] border-transparent hover:border-[#D0D5DD] px-2.5 lg:px-3 xl:px-3.5 2xl:px-5 transition-colors whitespace-nowrap shrink-0 cursor-pointer
Sidebar & Sticky Bottom Stepper Patterns
Documentation Split Sidebar: w-full lg:w-[290px] xl:w-[300px] shrink-0 bg-white border-b lg:border-b-0 lg:border-r border-[#E4E7EC] lg:sticky lg:top-[72px] lg:h-[calc(100vh-72px)] lg:overflow-y-auto with inner padding p-4 sm:p-5 space-y-4.
Sticky Bottom Progress Stepper (64px height): sticky bottom-0 z-30 w-full bg-white/95 backdrop-blur-sm border-t border-[#E4E7EC] shadow-[0_-2px_12px_rgba(22,24,29,0.05)].
Grid Patterns
5-Column KPI Strip: grid grid-cols-2 lg:grid-cols-5 gap-4 (Card 5 spans col-span-2 lg:col-span-1 on mobile).
12-Column Asymmetric Split (Charts / Forms / Contact / Login):
grid grid-cols-1 lg:grid-cols-12 gap-4 (or gap-5 / gap-6) with lg:col-span-7 + lg:col-span-5 pairing.
3x2 Executive KPI Grid: grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4.
4. Component Styling
Cards & Surfaces
Standard Executive Card (Flat Hairline):
Html
<section class="bg-white border border-[#E4E7EC] rounded-xl p-5 sm:p-6">...</section>
Accent-Bar Top-Rule Card (KPIs & Composers):
Html
<div class="bg-white border border-[#E4E7EC] rounded-xl overflow-hidden flex flex-col">
  <div class="h-[3px] w-full bg-[#1B52AA]" aria-hidden="true"></div>
  <div class="p-5 flex-1 flex flex-col justify-between">...</div>
</div>
Obsidian Lead Anchor Card:
Html
<div class="bg-[#1A1C21] text-white border border-[#1A1C21] rounded-xl overflow-hidden flex flex-col">
  <div class="h-[3px] w-full bg-[#E5A91A]" aria-hidden="true"></div>
  <div class="p-5 flex-1 flex flex-col justify-between">...</div>
</div>
Elevated Showcase / Modal Card (subtle ambient shadow only):
Border radius: rounded-xl (12px) for standard cards, rounded-2xl (16px) for hero preview card.
Shadows: Flat (shadow-none) by default on cards; shadow-[0_1px_2px_rgba(22,24,29,0.04)] on MUI Paper outlined; shadow-[0_8px_28px_rgba(22,24,29,0.05)] on hero showcase; 0 8px 24px rgba(22,24,29,0.08) on popovers/tooltips.
Buttons (MUI Button + Tailwind)
Global MUI rules (src/theme.ts): disableElevation: true, textTransform: 'none', borderRadius: 8px, fontWeight: 600, transition: 'all 180ms cubic-bezier(0.16, 1, 0.3, 1)'.
Primary Contained (Obsidian — Default CTA):
bg-[#16181D] text-white hover:bg-[#2B2F36] rounded-lg px-5 py-[9px] text-sm font-semibold
Secondary / Interactive Contained (Royal Cobalt — Export, Submit, Send):
bg-[#1B52AA] text-white hover:bg-[#143F85] rounded-lg px-5 py-[9px] text-sm font-semibold
Outlined / Secondary Action:
bg-white border border-[#D0D5DD] text-[#16181D] hover:border-[#1B52AA] hover:bg-[#F6F7F9] rounded-lg px-4 py-[7px] text-[13.5px] font-semibold
Compact Utility / Copy Button:
inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border border-[#E4E7EC] text-xs font-semibold text-[#344054] hover:border-[#1B52AA] hover:text-[#1B52AA] transition-colors cursor-pointer
Segmented Filter Control:
Track: inline-flex items-center p-1 bg-[#F2F4F7] border border-[#E4E7EC] rounded-lg gap-1
Active (Obsidian): px-3.5 py-1.5 text-sm rounded-md bg-[#1A1C21] text-white font-semibold
Active (Sovereign Gold variant for report lenses): px-4 py-2 text-sm rounded-md bg-[#E9A815] text-[#16181D] font-semibold shadow-xs
Inactive: px-3.5 py-1.5 text-sm rounded-md text-[#525866] hover:text-[#16181D] font-medium
Inputs & Selectable Controls
Native Input / Textarea:
Html
<input class="w-full px-3.5 py-2.5 text-sm bg-white border border-[#D0D5DD] rounded-lg text-[#16181D] placeholder:text-[#98A2B3] focus:outline-none focus:border-[#1B52AA] transition-colors" />
Sidebar Search Input:
Html
<input class="w-full pl-9 pr-3 py-2 text-sm bg-[#F6F7F9] border border-[#E4E7EC] rounded-lg text-[#16181D] placeholder:text-[#667085] focus:outline-none focus:border-[#1B52AA] focus:bg-white transition-colors" />
MUI Outlined TextField (src/theme.ts):
size="small", backgroundColor: '#FFFFFF', borderRadius: 8 (10px on Login), default border #D0D5DD, hover #98A2B3, focus #1B52AA at 1.5px width, floating label color #2B2F36 (focus #1B52AA, error #B42318).
Selectable Radio Cards (Decision / Topic Pickers):
Selected: border-[#16181D] bg-[#F6F7F9] ring-1 ring-[#16181D] (or solid bg-[#1A1C21] text-white border-[#1A1C21] for compact topic buttons)
Unselected: border-[#E4E7EC] hover:border-[#D0D5DD] bg-white (or bg-[#F6F7F9])
Status Indicators, Decision Cells & Badges (Zero-Pill Discipline)
This design system intentionally avoids floating rounded-full pill clutter; statuses are communicated via clean inline typography, sharp colored matrix cells, or squared soft-tinted micro-blocks:
Inline Status Text (preferred in tables & metadata):
Positive / Compliant: text-[#1B52AA] or text-[#157F52] font-semibold
Caution / Monitoring: text-[#B57800] or text-[#9A6B06] font-semibold
Critical / Error: text-[#B42318] font-semibold
Matrix Decision Cell (Table Column — Full-Bleed Colored Cell):
py-4 px-5 text-center font-semibold whitespace-nowrap border-x border-white/60
Scale: bg #1B52AA, text #FFFFFF
Sustain: bg #DCE7FB, text #1B52AA
Optimize: bg #FCECC0, text #16181D
Redesign: bg #F7DC88, text #16181D
Remediate: bg #23252A, text #FFFFFF
Retire: bg #E5E7EB, text #374151
Icon Tile (Squared rounded-lg Container):
w-9 h-9 rounded-lg bg-[#DCE7FB]/70 text-[#1B52AA] flex items-center justify-center shrink-0
Avatar / Brand Monogram Tile:
w-6 h-6 rounded-md bg-[#16181D] text-[#E9A815] font-bold text-xs flex items-center justify-center shrink-0 (or bg-[#1B52AA] text-white for brand mark)
Tables (Boardroom Matrix Style)
Wrapper: bg-white border border-[#E4E7EC] rounded-xl overflow-hidden + inner overflow-x-auto
Table Element: w-full text-left border-collapse text-sm
Header Row (thead tr): bg-[#1A1C21] text-white font-semibold with cells py-3.5 px-5 whitespace-nowrap (right-aligned for numeric columns: text-right)
Body (tbody): divide-y divide-[#E4E7EC]
Standard Row (tr): hover:bg-[#F6F7F9]/80 transition-colors
Active / Selected Row: bg-[#DCE7FB]/25 hover:bg-[#DCE7FB]/40
Cells (td): py-4 px-5; numeric cells always add text-right font-mono-num font-semibold whitespace-nowrap.
5. Icon Library & Visual Tone Rules
Libraries Used
Icons: lucide-react (^0.546.0) — crisp 1.5px–2px outline stroke icons. Standard sizes: w-3.5 h-3.5 (inline alerts/copy/chevrons), w-4 h-4 (nav tabs, buttons, form adornments). Always mark decorative icons aria-hidden="true".
Charts: recharts (^3.11.1) — flat horizontal dashed gridlines (strokeDasharray="3 3" stroke="#EEF0F4" vertical={false}), no Y-axis line (axisLine={false} tickLine={false}), crisp radius={[4, 4, 0, 0]} bar tops, white popover tooltips (border: 1px solid #E4E7EC, borderRadius: 10, boxShadow: 0 10px 24px rgba(22, 24, 29, 0.08)).
Motion: motion (motion/react, ^12.23.24) + CSS transitions (180ms–300ms, cubic-bezier(0.16, 1, 0.3, 1)), with @media (prefers-reduced-motion: reduce) fallbacks.
Visual Tone Rules (Do's & Don'ts)
Boardroom Slide Authority: Lead with one high-contrast Obsidian focal anchor (#1A1C21 with #E5A91A 3px accent bar) surrounded by crisp white #FFFFFF cards on a #F6F7F9 whisper canvas.
Hairlines Over Drop Shadows: Define visual hierarchy using 1px solid #E4E7EC borders, 3px top/bottom color rules, and clean spacing—reserve shadows strictly for sticky bars, dropdown menus, and tooltips.
Tabular Precision for Every Number: Always apply .font-mono-num (IBM Plex Mono + tabular-nums) to currency, percentages, multipliers, IDs, and KPI counters so columns align vertically like a financial ledger.
Restrained Palette Discipline: Stick strictly to the 4-tone core (Obsidian #16181D, Royal Cobalt #1B52AA, Ice Blue #DCE7FB, Sovereign Gold #E9A815) and reserve Emerald (#157F52) and Crimson (#B42318) solely for true semantic pass/fail or error states.
Minimalist, Zero-Clutter Chrome: Avoid rounded-full pill overload, gradients on cards/buttons, neon glows, or decorative filler copy; keep navigation tabs flat with a 3px active bottom border and soft tint.