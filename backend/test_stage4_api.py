"""
Unit and Integration Tests for Stage 4 REST APIs:
- POST /api/chat
- GET /api/documents
- POST /api/documents/upload
"""

import os
import sys
import io
import unittest
from unittest.mock import patch, MagicMock
import chromadb

CURRENT_DIR = os.path.dirname(os.path.abspath(__file__))
if CURRENT_DIR not in sys.path:
    sys.path.insert(0, CURRENT_DIR)

from fastapi.testclient import TestClient
from app import app


class TestStage4ApiEndpoints(unittest.TestCase):

    @classmethod
    def setUpClass(cls):
        cls.client = TestClient(app)

    def test_01_api_chat_empty_query(self):
        """POST /api/chat with empty or whitespace query returns 400."""
        res1 = self.client.post("/api/chat", json={"query": ""})
        self.assertEqual(res1.status_code, 400)
        self.assertIn("cannot be empty", res1.json()["detail"])

        res2 = self.client.post("/api/chat", json={"query": "    "})
        self.assertEqual(res2.status_code, 400)

    def test_02_api_chat_missing_key_honest_context(self):
        """POST /api/chat without valid API key returns retrieved context and sources honestly."""
        with patch("app.get_llm_config", return_value=("", "gpt-4o-mini")):
            res = self.client.post("/api/chat", json={"query": "What is RAG?", "top_k": 2})
            self.assertEqual(res.status_code, 200)
            data = res.json()
            self.assertEqual(data["question"], "What is RAG?")
            self.assertFalse(data["api_key_configured"])
            self.assertEqual(data["retrieval_status"], "context_only")
            self.assertIn("Configuration Notice", data["answer"])
            self.assertIsInstance(data["sources"], list)
            self.assertGreater(len(data["sources"]), 0)
            # Verify source contains actual scores
            first_src = data["sources"][0]
            self.assertIn("source", first_src)
            self.assertIn("chunk_id", first_src)
            self.assertIn("similarity_score", first_src)
            self.assertIn("distance", first_src)

    def test_03_api_chat_mocked_llm_success(self):
        """POST /api/chat with valid key and mocked LLM returns answer and sources."""
        mock_answer = "RAG combines vector retrieval with language model generation."

        with patch("app.get_llm_config", return_value=("sk-mock-valid-key", "gpt-4o-mini")), \
             patch("app.query_llm", return_value=mock_answer):

            res = self.client.post("/api/chat", json={"query": "Explain RAG", "top_k": 3})
            self.assertEqual(res.status_code, 200)
            data = res.json()
            self.assertEqual(data["question"], "Explain RAG")
            self.assertEqual(data["answer"], mock_answer)
            self.assertTrue(data["api_key_configured"])
            self.assertEqual(data["retrieval_status"], "success")
            self.assertGreaterEqual(len(data["sources"]), 1)

    def test_04_api_chat_llm_failure_handling(self):
        """POST /api/chat handles OpenAI API exceptions safely without crashing."""
        with patch("app.get_llm_config", return_value=("sk-mock-valid-key", "gpt-4o-mini")), \
             patch("app.query_llm", side_effect=RuntimeError("Simulated API connection failure")):

            res = self.client.post("/api/chat", json={"query": "What is AI?"})
            self.assertEqual(res.status_code, 200)
            data = res.json()
            self.assertTrue(data.get("error"))
            self.assertIn("OpenAI API Error", data["answer"])
            self.assertIn("RuntimeError", data["answer"])

    def test_05_get_documents_inventory(self):
        """GET /api/documents returns list of files and chunk metrics."""
        res = self.client.get("/api/documents")
        self.assertEqual(res.status_code, 200)
        data = res.json()
        self.assertIn("documents", data)
        self.assertIn("total_documents", data)
        self.assertIn("total_chunks", data)
        self.assertGreaterEqual(data["total_documents"], 1)

        # Check sample.txt is listed
        names = [d["name"] for d in data["documents"]]
        self.assertIn("sample.txt", names)
        sample_doc = next(d for d in data["documents"] if d["name"] == "sample.txt")
        self.assertEqual(sample_doc["format"], "TXT")
        self.assertEqual(sample_doc["status"], "Indexed")
        self.assertEqual(sample_doc["chunks"], 4)

    def test_06_upload_invalid_extension(self):
        """POST /api/documents/upload rejects disallowed file extensions."""
        bad_file = io.BytesIO(b"print('malicious')")
        res = self.client.post(
            "/api/documents/upload",
            files={"file": ("malicious.py", bad_file, "text/x-python")}
        )
        self.assertEqual(res.status_code, 400)
        self.assertIn("Unsupported file format", res.json()["detail"])

    def test_07_upload_empty_file(self):
        """POST /api/documents/upload rejects empty files."""
        empty_file = io.BytesIO(b"")
        res = self.client.post(
            "/api/documents/upload",
            files={"file": ("empty.txt", empty_file, "text/plain")}
        )
        self.assertEqual(res.status_code, 400)
        self.assertIn("empty", res.json()["detail"].lower())

    def test_08_upload_invalid_pdf_header(self):
        """POST /api/documents/upload validates PDF magic bytes."""
        corrupt_pdf = io.BytesIO(b"NOT_A_REAL_PDF_CONTENT")
        res = self.client.post(
            "/api/documents/upload",
            files={"file": ("fake.pdf", corrupt_pdf, "application/pdf")}
        )
        self.assertEqual(res.status_code, 422)
        self.assertIn("PDF header", res.json()["detail"])

    def test_09_upload_docx_missing_parser_notice(self):
        """POST /api/documents/upload handles DOCX when python-docx is not installed."""
        fake_docx = io.BytesIO(b"PK\x03\x04test_docx")
        with patch.dict("sys.modules", {"docx": None}):
            res = self.client.post(
                "/api/documents/upload",
                files={"file": ("document.docx", fake_docx, "application/vnd.openxmlformats-officedocument.wordprocessingml.document")}
            )
            # Expect either 400 describing python-docx requirement or unprocessable
            self.assertIn(res.status_code, [400, 422])
            self.assertIn("python-docx", res.json()["detail"])

    def test_10_upload_valid_text_and_indexing(self):
        """POST /api/documents/upload indexes valid text document safely into an isolated ephemeral collection."""
        test_content = (
            "Knowledge management systems allow teams to organize and retrieve institutional knowledge. "
            "Dense vector embeddings represent text semantics in multi-dimensional space, facilitating accurate "
            "semantic retrieval even when keyword matches differ. Retrieval-Augmented Generation connects vector stores "
            "with LLMs to provide factual, grounded answers."
        )
        test_file = io.BytesIO(test_content.encode("utf-8"))
        test_filename = "test_upload_integration.txt"
        test_collection_name = "test_stage4_upload_isolated"
        ephemeral_client = chromadb.EphemeralClient()

        with patch("app.get_chroma_client", return_value=ephemeral_client), \
             patch("app.COLLECTION_NAME", test_collection_name):
            try:
                res = self.client.post(
                    "/api/documents/upload",
                    files={"file": (test_filename, test_file, "text/plain")}
                )
                self.assertEqual(res.status_code, 200)
                data = res.json()
                self.assertEqual(data["status"], "success")
                self.assertEqual(data["filename"], test_filename)
                self.assertGreaterEqual(data["chunks_indexed"], 1)

                # Verify test collection in ephemeral client received the chunk
                test_col = ephemeral_client.get_collection(test_collection_name)
                test_records = test_col.get()
                self.assertGreaterEqual(len(test_records["ids"]), 1)
                self.assertTrue(any(test_filename in id_ for id_ in test_records["ids"]))

                # Test duplicate upload
                test_file.seek(0)
                res_dup = self.client.post(
                    "/api/documents/upload",
                    files={"file": (test_filename, test_file, "text/plain")}
                )
                self.assertEqual(res_dup.status_code, 200)
                self.assertTrue(res_dup.json()["is_duplicate"])
            finally:
                # Clean up test document from documents directory if created
                doc_path = os.path.join(CURRENT_DIR, "documents", test_filename)
                if os.path.exists(doc_path):
                    os.remove(doc_path)

    def test_11_upload_test_isolation_regression(self):
        """Verify integration test uploads do not alter or leak into production ChromaDB."""
        from vector_store import get_chroma_client, COLLECTION_NAME

        # 1. Inspect production collection IDs before isolated upload
        prod_client = get_chroma_client()
        prod_collection = prod_client.get_collection(COLLECTION_NAME)
        pre_ids = set(prod_collection.get()["ids"])

        # 2. Execute an upload using an isolated ephemeral client
        test_content = "Document text specifically testing ChromaDB isolation regression."
        test_file = io.BytesIO(test_content.encode("utf-8"))
        test_filename = "test_isolation_verification.txt"
        test_col_name = "test_isolation_probe_collection"
        ephemeral_client = chromadb.EphemeralClient()

        with patch("app.get_chroma_client", return_value=ephemeral_client), \
             patch("app.COLLECTION_NAME", test_col_name):
            try:
                res = self.client.post(
                    "/api/documents/upload",
                    files={"file": (test_filename, test_file, "text/plain")}
                )
                self.assertEqual(res.status_code, 200)

                # 3. Verify the test chunk exists in the isolated collection
                isolated_col = ephemeral_client.get_collection(test_col_name)
                isolated_records = isolated_col.get()
                self.assertGreaterEqual(len(isolated_records["ids"]), 1)
                isolated_chunk_ids = set(isolated_records["ids"])
                self.assertTrue(any(test_filename in cid for cid in isolated_chunk_ids))

                # 4. Verify the test chunk ID does not appear in the production collection
                post_ids = set(prod_collection.get()["ids"])
                for cid in isolated_chunk_ids:
                    self.assertNotIn(cid, post_ids)

                # 5. Verify production collection IDs are completely unchanged
                self.assertEqual(pre_ids, post_ids)
            finally:
                doc_path = os.path.join(CURRENT_DIR, "documents", test_filename)
                if os.path.exists(doc_path):
                    os.remove(doc_path)


if __name__ == "__main__":
    unittest.main()
