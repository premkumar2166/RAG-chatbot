# STAGE 5 ACCESSIBILITY AUDIT (WCAG 2.2 LEVEL AA)

**Audit Date:** 2026-11-24  
**Project Root:** `D:\chatbot\my_rag_chatbot`  
**Target Standard:** WCAG 2.2 Level AA (Audit Review — Non-Certification)  
**Phase:** Stage 5 Approval Gate 2 (Audit-Only / Strict Change Control)

---

## 1. Executive Summary & Compliance Overview

| WCAG Principle | Conformance Status | Critical Findings | High Findings | Medium Findings |
| :--- | :--- | :---: | :---: | :---: |
| **1. Perceivable** | Partially Verified | 0 | 1 | 2 |
| **2. Operable** | Fails Requirements | 1 | 2 | 1 |
| **3. Understandable** | Conforms | 0 | 0 | 1 |
| **4. Robust** | Partially Verified | 0 | 1 | 1 |
| **Total** | **Non-Compliant (Remediation Required)** | **1** | **4** | **5** |

---

## 2. Detailed Findings by WCAG 2.2 Success Criteria

### Finding ID: `A11Y-01`
- **Severity:** Critical
- **WCAG Success Criterion:** 2.1.1 Keyboard (Level A), 4.1.2 Name, Role, Value (Level A)
- **Component:** Welcome Screen Prompt Suggestion Cards
- **Affected File & Lines:** `frontend/index.html:158-182`, `frontend/script.js:1068-1076`
- **Current Behavior:**  
  The 4 suggested prompt cards (`Summarize Documents`, `Explain Key Concepts`, `Information Discovery`, `Cross-Reference`) are implemented as `<div class="prompt-card" data-prompt="...">`. They have click event listeners in JavaScript, but lack `tabindex="0"`, lack `role="button"`, and lack keyboard `keydown` listeners for `Enter` or `Space`.
- **Impact:**  
  Keyboard-only users navigating with `Tab` completely bypass these cards. Screen readers do not announce them as interactive controls.
- **Expected Behavior:**  
  Cards must be focusable via `Tab`, announced with an interactive role (e.g. `role="button"` or native `<button>`), and activatable via `Enter` and `Space`.
- **Recommended Repair:**
  - Add `role="button"` and `tabindex="0"` to each `.prompt-card` in `index.html`.
  - Add `keydown` listener in `script.js` triggering `handleSendMessage(prompt)` on `Enter` or `Space`.

---

### Finding ID: `A11Y-02`
- **Severity:** High
- **WCAG Success Criterion:** 2.4.3 Focus Order (Level A), 2.1.2 No Keyboard Trap (Level A)
- **Component:** Dialog Modals (`#kbModal`, `#settingsModal`)
- **Affected File & Lines:** `frontend/script.js:898-916`, `frontend/index.html:224-357`
- **Current Behavior:**  
  When a modal is opened via `#openKbBtn` or `#openSettingsBtn`, focus is not shifted inside the modal dialog. When pressing `Tab`, focus continues cycling through elements in the obscured background page behind the modal backdrop. Upon closing, focus is not restored to the button that triggered the modal.
- **Impact:**  
  Keyboard users cannot navigate modal contents reliably and screen-reader users lose spatial context.
- **Expected Behavior:**  
  Opening a modal must programmatically transfer focus to the modal dialog or its close button. Tab navigation must be trapped inside the modal until dismissed. Dismissing the modal (via `Close` button or `Escape`) must return focus to the triggering element.
- **Recommended Repair:**
  - In `script.js:openModal()`, store `lastActiveElement = document.activeElement;` and focus the close button or first interactive element inside the modal.
  - Implement a keydown listener inside the modal trapping `Tab` and `Shift + Tab` between the first and last focusable elements.
  - In `closeModal()`, return focus to `lastActiveElement`.

---

### Finding ID: `A11Y-03`
- **Severity:** High
- **WCAG Success Criterion:** 2.4.7 Focus Visible (Level AA)
- **Component:** Global Interactive Elements (Buttons, Navigation Items, Icons)
- **Affected File & Lines:** `frontend/style.css:278, 485, 773, 1248`
- **Current Behavior:**  
  Buttons (`.btn-new-chat`, `.btn-icon`, `.action-btn`, `.sidebar-toggle-btn`), navigation links (`.nav-item`, `.conversation-item`), and citation pills (`.citation-pill`) lack explicit `:focus-visible` outline definitions. On dark backgrounds (`#080909`), default browser outline rings are faint or suppressed.
- **Impact:**  
  Keyboard users cannot visibly track where focus currently resides.
- **Expected Behavior:**  
  All focusable elements must display a distinct, high-contrast focus indicator (e.g., `outline: 2px solid var(--gold-bright); outline-offset: 2px;`) when focused via keyboard.
- **Recommended Repair:**
  - Add global `:focus-visible` styles in `style.css`:
    ```css
    :focus-visible {
      outline: 2px solid var(--gold-bright);
      outline-offset: 2px;
    }
    ```

---

### Finding ID: `A11Y-04`
- **Severity:** High
- **WCAG Success Criterion:** 4.1.3 Status Messages (Level AA), 1.3.1 Info and Relationships (Level A)
- **Component:** Dynamic Chat Thread & Responses (`#messageList`)
- **Affected File & Lines:** `frontend/index.html:186`, `frontend/script.js:800-845`
- **Current Behavior:**  
  When user questions are submitted and assistant responses are dynamically appended to `#messageList`, the container lacks `aria-live="polite"` or `role="log"`.
- **Impact:**  
  Screen-reader users receive no automatic audio notification that a response has arrived, how many sources were retrieved, or that generation is in progress.
- **Expected Behavior:**  
  A screen reader should announce incoming responses and status updates without moving user focus away from the composer.
- **Recommended Repair:**
  - Add `aria-live="polite"` and `aria-atomic="false"` to `#messageList` (or a dedicated status announcer container).

---

### Finding ID: `A11Y-05`
- **Severity:** High
- **WCAG Success Criterion:** 1.4.3 Contrast (Minimum) (Level AA)
- **Component:** Design System Color Variables (Muted Text & Light Theme Gold)
- **Affected File & Lines:** `frontend/style.css:28, 97`
- **Current Behavior:**  
  1. Dark Theme: `--text-muted: #70716D` on `--bg-primary: #080909` has a contrast ratio of **4.04:1**.  
  2. Light Theme: `--text-gold: #96701B` on `--bg-primary: #F8F7F4` has a contrast ratio of **4.12:1**.  
  Both fall below the required **4.5:1** contrast ratio threshold for normal text (< 18pt regular / < 14pt bold).
- **Impact:**  
  Users with low vision or high ambient glare struggle to read muted metadata, disclaimers, and light-theme gold accents.
- **Expected Behavior:**  
  Normal body and caption text must achieve at least 4.5:1 contrast against adjacent background colors.
- **Recommended Repair:**
  - Dark Theme: Lighten `--text-muted` from `#70716D` to `#8A8A85` (yields **5.9:1** contrast).
  - Light Theme: Darken `--text-gold` from `#96701B` to `#855F0E` (yields **4.9:1** contrast).

---

### Finding ID: `A11Y-06`
- **Severity:** Medium
- **WCAG Success Criterion:** 1.3.1 Info and Relationships (Level A), 2.4.6 Headings and Labels (Level AA)
- **Component:** Heading Structure & Hierarchy
- **Affected File & Lines:** `frontend/index.html:136, 236, 272, 314`
- **Current Behavior:**  
  - Main hero uses `<h1>` (`Intelligence begins with knowledge.`).
  - Document inventory uses `<h3>` (`Indexed Documents`), skipping `<h2>`.
  - Modals use `<div class="modal-title">` instead of semantic `<h2 class="modal-title">`.
- **Impact:**  
  Screen-reader heading navigation (`H` key) reports missing heading levels and cannot jump directly to modal headers.
- **Expected Behavior:**  
  Headings must progress sequentially (`h1` -> `h2` -> `h3`), and modal dialogs should have an `h2` linked to `aria-labelledby`.
- **Recommended Repair:**
  - Change modal title elements from `<div class="modal-title">` to `<h2 class="modal-title">`.
  - Introduce an `<h2>` for workspace sections or adjust `<h3>Indexed Documents</h3>` to `<h2>`.

---

### Finding ID: `A11Y-07`
- **Severity:** Medium
- **WCAG Success Criterion:** 1.3.1 Info and Relationships (Level A), 3.3.2 Labels or Instructions (Level A)
- **Component:** Settings Modal Readonly Inputs
- **Affected File & Lines:** `frontend/index.html:329, 335`
- **Current Behavior:**  
  In `#settingsModal`, the inputs displaying "Embedding Model" and "LLM Reasoning Engine" have visual `<label class="settings-label">` elements above them, but the labels lack `for="..."` and the inputs lack matching `id` or `aria-label` attributes.
- **Impact:**  
  Screen-reader users focusing on the inputs hear "Edit text, readonly", without the name of the field.
- **Expected Behavior:**  
  Every form input must be programmatically associated with its descriptive label.
- **Recommended Repair:**
  - Add `id="settingEmbeddingModel"` and `for="settingEmbeddingModel"` to the first group.
  - Add `id="settingLlmModel"` and `for="settingLlmModel"` to the second group.

---

### Finding ID: `A11Y-08`
- **Severity:** Medium
- **WCAG Success Criterion:** 2.5.8 Target Size (Minimum) (Level AA)
- **Component:** Conversation Item Delete Button
- **Affected File & Lines:** `frontend/style.css:1270-1285`
- **Current Behavior:**  
  `.conversation-item-btn` has `padding: 3px;` surrounding a 13px icon, resulting in a touch target size of only $19 \times 19\text{px}$.
- **Impact:**  
  Violates WCAG 2.2 minimum pointer target size of $24 \times 24\text{px}$, causing mis-clicks on mobile or touchscreens.
- **Expected Behavior:**  
  Interactive pointer targets must be at least $24 \times 24\text{px}$ (preferably $44 \times 44\text{px}$ on touch devices).
- **Recommended Repair:**
  - Increase button padding or set `min-width: 28px; min-height: 28px;` with centered flexbox alignment.

---

### Finding ID: `A11Y-09`
- **Severity:** Low
- **WCAG Success Criterion:** 4.1.2 Name, Role, Value (Level A)
- **Component:** Citation Expandable Accordions
- **Affected File & Lines:** `frontend/script.js:620-645`
- **Current Behavior:**  
  Citation pills have `role="button"` and `tabindex="0"`, but do not update an `aria-expanded` attribute when toggling the excerpt preview card.
- **Impact:**  
  Screen readers cannot determine whether the citation's excerpt is currently collapsed or expanded.
- **Expected Behavior:**  
  Pill should carry `aria-expanded="false"` by default, switching to `aria-expanded="true"` upon activation.
- **Recommended Repair:**
  - Set `pill.setAttribute('aria-expanded', isVisible ? 'true' : 'false')` during excerpt toggle in `script.js`.
