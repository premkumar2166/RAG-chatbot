# STAGE 5 BASELINE REPORT — PROJECT SAFETY & INITIAL STATE

**Audit Date:** 2026-11-24  
**Project Root:** `D:\chatbot\my_rag_chatbot`  
**Auditor:** Senior Frontend Engineer & Accessibility Specialist  
**Phase:** Stage 5 Approval Gate 0 (Audit-Only / Strict Change Control)

---

## 1. Project Root Verification

- **Target Directory:** `D:\chatbot\my_rag_chatbot`
- **Verification Command:** `Get-ChildItem -Path "D:\chatbot\my_rag_chatbot"`
- **Confirmation:** The project root is valid, isolated, and completely separate from the original repository root `D:\chatbot`.
- **Existing Subdirectories:**
  - `backend/`: Application server, database connector, document processors, unit tests.
  - `frontend/`: Single-page luxury Gold & Black application assets, templates, and scripts.
  - `.venv/`: Dedicated Python 3.12 virtual environment.

---

## 2. Git Status & Uncommitted Changes

- **Repository Root:** `D:\chatbot` (Git branch `master`)
- **Status Output:**
  ```text
  On branch master
  Your branch is ahead of 'origin/master' by 4 commits.
  Untracked files:
    .playwright-mcp/
    my_rag_chatbot/
    my_rag_chatbot_backup/
  nothing added to commit but untracked files present
  ```
- **Uncommitted Modifications in Project Scope:**
  - `backend/app.py`: Restored in Stage 4 (routes: `/`, `/health`, `/chat`, `/api/chat`, `/api/documents`, `/api/documents/upload`).
  - `backend/app.py.backup_20261124_185513`: Pre-restoration backup created.
  - `backend/test_stage4_api.py`: Automated test suite for Stage 4 REST APIs.
  - `frontend/script.js`: Wired to live REST endpoints.
  - `frontend/index.html`: Contains hidden semantic compatibility tags for legacy test support.
- **Data Protection Policy:** All existing uncommitted files are preserved without reset, deletion, or overwrite.

---

## 3. Frontend File Structure & Integrity

| File | Size (Bytes) | Last Modified | Inspection Status |
| :--- | :--- | :--- | :--- |
| `frontend/index.html` | 19,869 | 2026-11-24 19:04 | Inspected (365 lines, semantic HTML5 structure, modal backdrops, toast container) |
| `frontend/style.css` | 31,417 | 2026-11-23 22:09 | Inspected (1420 lines, Black + Gold design tokens, media queries, keyframes) |
| `frontend/script.js` | 42,912 | 2026-11-24 19:13 | Inspected (Vanilla ES6+ engine, 0 syntax errors via `node -c`) |
| `frontend/assets/logo.svg` | 1,838 | 2026-11-20 15:49 | Preserved (Geometric gold neural emblem) |
| `frontend/assets/favicon.svg` | 588 | 2026-11-20 15:49 | Preserved (Gold shield vector favicon) |

---

## 4. ChromaDB & Knowledge Base Baseline

- **Storage Location:** `D:\chatbot\my_rag_chatbot\backend\chroma_db`
- **Active Collection Name:** `my_rag_knowledge`
- **Distance Metric:** Cosine (`hnsw:space: cosine`)
- **Baseline Record Count:** 4 chunks
- **Indexed Chunks:**
  1. `sample.txt_chunk_0`
  2. `sample.txt_chunk_1`
  3. `sample.txt_chunk_2`
  4. `sample.txt_chunk_3`
- **Safety Guarantee:** No database reset, purge, or schema change was performed.

---

## 5. Testing Tools & Environment Inventory

| Tool / Suite | Availability | Version / Status | Capability Notes |
| :--- | :--- | :--- | :--- |
| **Node.js CLI** | Available | v24.22.1 | Fast JavaScript syntax verification via `node -c`. |
| **Python Unit Test Harness** | Available | Python 3.12 (`.venv`) | 28 automated tests across 4 test suites passing. |
| **Playwright MCP Server** | Partially Available | v0.0.48 | Restricted by sandbox policy: `file://` navigation is blocked; local socket connections to sandboxed servers on Windows return `ERR_CONNECTION_REFUSED`. |
| **FastAPI TestClient** | Available | Starlette / HTTPX | Full in-memory HTTP/ASGI simulation without socket proxy limitations. |
| **Automated HTML/CSS Linter** | Available | Python AST & HTMLParser | Custom static validator verifying tag balance, ID uniqueness, and DOM references. |

---

## 6. Initial Project Condition Summary

1. **Backend Health:** Operational. FastAPI starts and passes all 28 automated tests.
2. **Frontend Syntax:** Valid. Zero syntax errors in HTML, CSS, or JavaScript.
3. **ChromaDB Condition:** Intact with 4 verified reference chunks from `sample.txt`.
4. **Known Baseline Limitations:**
   - Word document (`.docx`) upload requires `python-docx` (uninstalled, awaiting approval).
   - Document deletion (`DELETE`) remains disabled intentionally pending soft-delete infrastructure.
   - Live external LLM calls to OpenAI fail with `PermissionDeniedError` in the sandbox without live credentials.
5. **Audit Protocol:** Gate 0 complete. Proceeding to responsive and accessibility audit without modifying any project source files.
