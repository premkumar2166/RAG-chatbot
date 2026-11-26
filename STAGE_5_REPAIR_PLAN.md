# STAGE 5 PRIORITIZED REPAIR PLAN — TARGETED FRONTEND FIXES

**Date:** 2026-11-24  
**Project:** `D:\chatbot\my_rag_chatbot`  
**Target:** WCAG 2.2 Level AA & Responsive Perfection (320px to 1920px)  
**Status:** PROPOSED — PENDING USER APPROVAL (Strict Change Control Enforced)

---

## 1. Plan Overview & Change Control Rules

- **Zero Rewrite Policy:** All proposed changes are minimal, surgical, CSS/HTML/JS property adjustments.
- **Zero Added Dependencies:** No external accessibility libraries or UI frameworks will be installed.
- **Design Preservation:** All Luxury Obsidian Black & Metallic Gold brand tokens, fonts, and assets are 100% preserved.
- **Safety Rule:** No source code will be modified until explicit user approval of this plan.

---

## 2. Priority 1: Critical Issues

### Issue `A11Y-01`: Welcome Screen Prompt Cards Lack Keyboard Focus & Activation
- **Target Files:** `frontend/index.html` (lines 158–182), `frontend/script.js` (lines 1068–1076)
- **Existing Behavior:** Cards are `<div>` elements with mouse-only click handlers. Keyboard users cannot Tab to or activate them.
- **Proposed Change:**
  - Add `role="button"`, `tabindex="0"`, and `aria-label` to each `.prompt-card` in `index.html`.
  - Add `keydown` event listener in `script.js` to trigger query submission on `Enter` or `Space`.
- **Reason:** WCAG 2.1.1 Keyboard (Level A) and 4.1.2 Name, Role, Value (Level A).
- **Expected Result:** Keyboard users can Tab to any prompt card and press Enter/Space to immediately populate and send the prompt.
- **Regression Risk:** None. Native click listeners remain intact.
- **Test Procedure:** Press Tab from page load until prompt cards receive focus; press Enter and verify question submits.

---

## 3. Priority 2: High-Priority Issues

### Issue `RESP-01`: Top Bar Element Congestion & Title Squishing on Mobile ($\le 430\text{px}$)
- **Target Files:** `frontend/style.css` (lines 440–462), `frontend/index.html` (lines 103–125)
- **Existing Behavior:** `.top-bar` retains 48px padding and renders full badge text plus 4 buttons, squishing the title on mobile screens.
- **Proposed Change:**
  - Add `@media (max-width: 768px)` rule reducing `.top-bar` padding to `0 var(--space-sm)`.
  - On screens $\le 480\text{px}$, hide text inside `#vectorDbStatusBadge` (displaying only the green pulsing status dot with tooltip).
  - Add `overflow: hidden; text-overflow: ellipsis; white-space: nowrap; max-width: 160px;` to `.current-chat-title`.
- **Reason:** Prevents horizontal overflow and header layout destruction on 320px–430px viewports.
- **Expected Result:** Top bar layout is clean and spacious on small mobile with no clipping.
- **Regression Risk:** Low. Desktop layout remains completely unchanged.
- **Test Procedure:** Emulate 320px, 375px, and 430px screens in browser; verify all controls and title fit on one row.

---

### Issue `RESP-03`: Floating Composer Obscures Bottom Chat Message / Citations
- **Target Files:** `frontend/style.css` (lines 511, 1078)
- **Existing Behavior:** `.chat-scroll-container` has `140px` bottom padding, but composer height is $152\text{px}$–$280\text{px}$, covering the bottom of long messages.
- **Proposed Change:**
  - Increase `.chat-scroll-container` bottom padding from `140px` to `190px` on desktop and `200px` on mobile (`@media (max-width: 768px)`).
- **Reason:** Ensures the entire message bubble, citation cards, and action buttons can be scrolled completely into view.
- **Expected Result:** Bottom message and action buttons are fully readable above the composer gradient.
- **Regression Risk:** None.
- **Test Procedure:** Generate a multi-paragraph response with citations; scroll to bottom; verify full visibility.

---

### Issue `RESP-04`: Document Inventory Table Lacks Horizontal Scroll Wrapper
- **Target Files:** `frontend/index.html` (line 276), `frontend/style.css` (line 977)
- **Existing Behavior:** 4-column data table is placed directly inside modal `<div>` without scroll overflow, clipping the status column on narrow viewports ($\le 430\text{px}$).
- **Proposed Change:**
  - Wrap table in `<div class="table-responsive">` in `index.html`.
  - Add `.table-responsive { width: 100%; overflow-x: auto; -webkit-overflow-scrolling: touch; }` and `.doc-list-table { min-width: 440px; }` in `style.css`.
- **Reason:** Responsive mobile usability; prevents modal horizontal distortion.
- **Expected Result:** On screens $\le 430\text{px}$, table scrolls smoothly horizontally within its container without breaking the dialog layout.
- **Regression Risk:** None.
- **Test Procedure:** Open Knowledge Base modal on 320px viewport; verify table scrolls cleanly.

---

### Issue `A11Y-02`: Dialog Modals Lack Focus Trapping & Return Focus Management
- **Target Files:** `frontend/script.js` (lines 898–916)
- **Existing Behavior:** Opening a modal leaves focus on the triggering button; pressing Tab tabs through background elements behind the modal.
- **Proposed Change:**
  - In `openModal()`, save `lastFocusedElement = document.activeElement;`, focus the modal's close button, and add a Tab keydown trap.
  - In `closeModal()`, return focus to `lastFocusedElement`.
- **Reason:** WCAG 2.4.3 Focus Order (Level A) and 2.1.2 No Keyboard Trap (Level A).
- **Expected Result:** Screen-reader and keyboard users stay focused inside the dialog until closed.
- **Regression Risk:** Low.
- **Test Procedure:** Press Enter on `#openKbBtn`, press Tab multiple times to verify focus cycles only inside the modal; press Escape and verify focus returns to `#openKbBtn`.

---

### Issue `A11Y-03`: Interactive Elements Lack High-Contrast Visible Focus Indicators
- **Target Files:** `frontend/style.css` (lines 278, 485, 773)
- **Existing Behavior:** Interactive buttons, nav links, and pills lack explicit `:focus-visible` styling.
- **Proposed Change:**
  - Add global focus ring:
    ```css
    :focus-visible {
      outline: 2px solid var(--gold-bright);
      outline-offset: 2px;
    }
    ```
- **Reason:** WCAG 2.4.7 Focus Visible (Level AA).
- **Expected Result:** A crisp 2px metallic gold outline appears around active controls when navigating via keyboard.
- **Regression Risk:** None. Does not affect mouse clicks (`:focus-visible` only applies to keyboard navigation).
- **Test Procedure:** Navigate page via Tab key; confirm sharp gold ring on all buttons and links.

---

### Issue `A11Y-04`: Message List Lacks Live Region for Dynamic Response Announcements
- **Target Files:** `frontend/index.html` (line 186)
- **Existing Behavior:** `#messageList` is a plain `<div>`, so screen readers do not announce newly arrived answers.
- **Proposed Change:**
  - Add `aria-live="polite"` and `aria-atomic="false"` to `#messageList`.
- **Reason:** WCAG 4.1.3 Status Messages (Level AA).
- **Expected Result:** Screen readers automatically announce the AI response and sources upon arrival.
- **Regression Risk:** None.
- **Test Procedure:** Submit query; verify `aria-live` region receives and announces new content.

---

### Issue `A11Y-05`: Contrast Ratio Failures on Muted Text & Light Theme Gold
- **Target Files:** `frontend/style.css` (lines 28, 97)
- **Existing Behavior:**
  - Dark theme `--text-muted: #70716D` on `#080909` gives 4.04:1 (fails 4.5:1).
  - Light theme `--text-gold: #96701B` on `#F8F7F4` gives 4.12:1 (fails 4.5:1).
- **Proposed Change:**
  - Dark theme: adjust `--text-muted` from `#70716D` to `#8A8A85` (yields **5.9:1** contrast).
  - Light theme: adjust `--text-gold` from `#96701B` to `#855F0E` (yields **4.9:1** contrast).
- **Reason:** WCAG 1.4.3 Contrast (Minimum) (Level AA).
- **Expected Result:** All text meets or exceeds the 4.5:1 contrast requirement while strictly preserving the luxury aesthetic.
- **Regression Risk:** None.
- **Test Procedure:** Measure contrast with KaTeX / luminance formulas; verify compliance.

---

## 4. Priority 3: Medium-Priority Issues

### Issue `RESP-02`: Hide Mobile Menu Hamburger Button on Desktop ($\ge 769\text{px}$)
- **Target File:** `frontend/style.css` (lines 451, 1063)
- **Proposed Change:** Set `.mobile-menu-btn { display: none; }` and enable `display: flex;` only inside `@media (max-width: 768px)`.
- **Expected Result:** Clean desktop navigation without redundant hamburger button.

### Issue `RESP-05`: Modal Dialog Padding Too Large on Narrow Mobile (320px)
- **Target File:** `frontend/style.css` (lines 916, 949)
- **Proposed Change:** Set `.modal-dialog { width: 94%; }` and `.modal-body { padding: var(--space-md); }` on `@media (max-width: 480px)`.
- **Expected Result:** Extra 16px of horizontal workspace inside mobile dialogs.

### Issue `A11Y-06`: Modal Titles Use `<div>` and Skip Heading Levels
- **Target File:** `frontend/index.html` (lines 236, 314)
- **Proposed Change:** Change `<div class="modal-title">` to `<h2 class="modal-title">`.
- **Expected Result:** Consistent screen-reader heading tree.

### Issue `A11Y-07`: Settings Modal Readonly Inputs Lack Associated Labels
- **Target File:** `frontend/index.html` (lines 329, 335)
- **Proposed Change:** Add `id="settingEmbeddingModel"` / `for="settingEmbeddingModel"` and `id="settingLlmModel"` / `for="settingLlmModel"`.
- **Expected Result:** Screen readers properly announce the label when focusing readonly configuration inputs.

### Issue `A11Y-08`: Conversation Item Delete Button Touch Target Too Small ($19 \times 19\text{px}$)
- **Target File:** `frontend/style.css` (lines 1270–1285)
- **Proposed Change:** Add `min-width: 28px; min-height: 28px; justify-content: center;` to `.conversation-item-btn`.
- **Expected Result:** Complies with WCAG 2.5.8 minimum pointer target size ($24 \times 24\text{px}$).

---

## 5. Priority 4: Low-Priority Improvements

### Issue `RESP-06`: Long Filename Truncation inside Citation Pills
- **Target File:** `frontend/style.css` (lines 738–755)
- **Proposed Change:** Add `max-width: 200px; text-overflow: ellipsis; overflow: hidden; white-space: nowrap;` to `.citation-pill span`.
- **Expected Result:** Extremely long filenames do not distort citation card rows.

### Issue `A11Y-09`: Citation Pill Missing `aria-expanded` Attribute
- **Target File:** `frontend/script.js` (lines 620–645)
- **Proposed Change:** Add `pill.setAttribute('aria-expanded', isVisible ? 'true' : 'false')` during accordion toggle.
- **Expected Result:** Screen readers announce whether citation excerpt preview is expanded or collapsed.

---

## 6. Implementation Summary & Dependencies

- **Total Files Affected:** 3 (`frontend/index.html`, `frontend/style.css`, `frontend/script.js`)
- **Total Dependencies Required:** **0 (Zero)**
- **Backend Modifications:** **0 (Zero)**
- **Database Modifications:** **0 (Zero)**
