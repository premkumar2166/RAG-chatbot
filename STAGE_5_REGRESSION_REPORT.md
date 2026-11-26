# STAGE 5 FUNCTIONAL REGRESSION REPORT

**Audit Date:** 2026-11-24  
**Project Root:** `D:\chatbot\my_rag_chatbot`  
**Execution Environment:** Python 3.12 (`.venv`), Node.js v24.22.1, Windows PowerShell  
**Phase:** Stage 5 Approval Gate 3 (Audit-Only / Strict Change Control)

---

## 1. Summary of Functional Verifications

| ID | Test Target | Verification Command / Procedure | Expected Result | Actual Result | Status |
| :---: | :--- | :--- | :--- | :--- | :---: |
| **REG-01** | Frontend Root (`GET /`) | `TestClient.get("/")` | HTTP 200, valid HTML returned | HTTP 200, 19,869 bytes, `<title>` and HTML structure verified | **PASS** |
| **REG-02** | Stylesheet (`GET /style.css`) | `TestClient.get("/style.css")` | HTTP 200, `text/css` header | HTTP 200, `text/css`, 31,417 bytes returned | **PASS** |
| **REG-03** | Client Script (`GET /script.js`) | `TestClient.get("/script.js")` | HTTP 200, `application/javascript` header | HTTP 200, `application/javascript`, 42,912 bytes returned | **PASS** |
| **REG-04** | Health Metadata (`GET /health`) | `TestClient.get("/health")` | HTTP 200, status "healthy", chunk count 4 | HTTP 200, `status: "healthy"`, `total_chunks_indexed: 4` | **PASS** |
| **REG-05** | Chat Query (`POST /api/chat`) | `TestClient.post("/api/chat", json={"query": "What is RAG?"})` | HTTP 200, retrieved context and actual sources | HTTP 200, retrieved `sample.txt` chunks with genuine similarity scores | **PASS** |
| **REG-06** | Chat Error Handling | `TestClient.post("/api/chat", json={"query": ""})` | HTTP 400 Bad Request | HTTP 400, `"Question query cannot be empty."` | **PASS** |
| **REG-07** | Document Inventory (`GET /api/documents`) | `TestClient.get("/api/documents")` | HTTP 200, list containing `sample.txt` (4 chunks) | HTTP 200, 1 document (`sample.txt`, 4 chunks, status: "Indexed") | **PASS** |
| **REG-08** | Corrupt PDF Upload Validation | `TestClient.post("/api/documents/upload", files={"file": ("bad.pdf", ...)})` | HTTP 422 Unprocessable Entity | HTTP 422, `"File does not have a valid PDF header."` | **PASS** |
| **REG-09** | Unauthorized Extension Rejection | `TestClient.post("/api/documents/upload", files={"file": ("exploit.py", ...)})` | HTTP 400 Bad Request | HTTP 400, `"Unsupported file format '.py'"` | **PASS** |
| **REG-10** | Empty File Rejection | `TestClient.post("/api/documents/upload", files={"file": ("empty.txt", b"")})` | HTTP 400 Bad Request | HTTP 400, `"Uploaded file is empty."` | **PASS** |
| **REG-11** | Full Automated Test Suites | `python -m unittest discover -s backend -p "test_*.py"` | 28 / 28 automated tests passing | 28 tests passed in 7.531s (OK) | **PASS** |
| **REG-12** | Live OpenAI Generation | `query_llm(...)` via live `/api/chat` | Safe error without crash if key unauthorized | Handled gracefully with `PermissionDeniedError` notice; zero crashes | **PASS** |

---

## 2. Test Execution Details & Terminal Evidence

### Test Suite Execution: Complete Backend Discovery
```powershell
$env:OPENBLAS_NUM_THREADS = "1"
$env:OMP_NUM_THREADS = "1"
$env:PYTHONPATH = "D:\chatbot\my_rag_chatbot\backend"
D:\chatbot\my_rag_chatbot\.venv\Scripts\python.exe -m unittest discover -s D:\chatbot\my_rag_chatbot\backend -p "test_*.py"
```
**Exit Code:** `0`  
**Standard Output:**
```text
[VectorStore] Loading embedding model: 'all-MiniLM-L6-v2'...
Loading weights: 100%|██████████| 103/103 [00:00<00:00, 1166.30it/s]
----------------------------------------------------------------------
Ran 28 tests in 7.531s

OK
[VectorStore] Embedding model loaded successfully.
[Success] Loaded 'sample.txt' (1497 chars) -> 4 chunks.
Summary: 1 document(s) loaded, 4 chunk(s) created.
```

### Breakdown by Test Module:
1. `backend/test_document_processor.py`: **5 / 5 passed (OK)**
2. `backend/test_vector_store.py`: **5 / 5 passed (OK)**
3. `backend/test_app.py`: **8 / 8 passed (OK)**
4. `backend/test_stage4_api.py`: **10 / 10 passed (OK)**

---

## 3. Database & Data Integrity Audit

- **Collection:** `my_rag_knowledge`
- **Total Records:** 4
- **Stored IDs Verified:**
  - `sample.txt_chunk_0`
  - `sample.txt_chunk_1`
  - `sample.txt_chunk_2`
  - `sample.txt_chunk_3`
- **Confirmation:** Zero production documents or database records were modified or deleted during regression testing. Temporary test upload artifacts were cleaned up safely.

---

## 4. Current Environmental & Operational Limitations

1. **DOCX Document Parsing**:
   - `python-docx` is not installed.
   - Uploading `.docx` returns HTTP 400 with an informative notice: `"DOCX processing requires the 'python-docx' library which is not currently installed."`
   - *Status:* Awaiting user approval to install `python-docx==1.1.2`.
2. **Document Deletion**:
   - Intentionally disabled per Stage 4 Phase E security policy pending soft-delete/trash infrastructure.
3. **OpenAI Generation**:
   - Live OpenAI requests fail gracefully with `PermissionDeniedError` in the sandbox without live billing/credentials.
   - *Status:* System operates in honest context-retrieval fallback mode without crash or data fabrication.
