"""
Integration and End-to-End Tests for Simple RAG Chatbot.

Tests:
1. Backend startup and FastAPI app instance.
2. GET / endpoint returns valid HTML.
3. GET /health returns valid JSON status.
4. Empty question submission returns friendly warning.
5. Document retrieval correctly fetches relevant chunks.
6. LLM configuration validation (missing key notice).
7. HTML response structure correctness.
8. Source filename display in HTML response.
9. HTML injection (XSS) protection.
10. API failure handling and mocked LLM generation.
"""

import os
import sys
import unittest
from unittest.mock import patch, MagicMock

# Ensure backend directory is in sys.path
CURRENT_DIR = os.path.dirname(os.path.abspath(__file__))
if CURRENT_DIR not in sys.path:
    sys.path.insert(0, CURRENT_DIR)

from fastapi.testclient import TestClient
from app import app, query_llm, render_html_page


class TestRAGChatbotApp(unittest.TestCase):

    @classmethod
    def setUpClass(cls):
        cls.client = TestClient(app)

    def test_01_backend_startup_and_get_root(self):
        """Test GET / returns 200 and serves valid HTML."""
        response = self.client.get("/")
        self.assertEqual(response.status_code, 200)
        self.assertIn("text/html", response.headers["content-type"])
        self.assertIn("Simple RAG Chatbot", response.text)
        self.assertIn("<form action=\"/chat\" method=\"post\">", response.text)

    def test_02_get_health(self):
        """Test GET /health returns JSON with healthy status and metadata."""
        response = self.client.get("/health")
        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertEqual(data["status"], "healthy")
        self.assertEqual(data["embedding_model"], "all-MiniLM-L6-v2")
        self.assertEqual(data["chroma_collection"], "my_rag_knowledge")
        self.assertIn("total_chunks_indexed", data)
        self.assertGreaterEqual(data["total_chunks_indexed"], 0)

    def test_03_empty_question_submission(self):
        """Test submitting an empty query returns friendly error without crashing."""
        response = self.client.post("/chat", data={"query": ""})
        self.assertEqual(response.status_code, 200)
        self.assertIn("Please enter a non-empty question", response.text)

        # Whitespace query
        response_spaces = self.client.post("/chat", data={"query": "     "})
        self.assertEqual(response_spaces.status_code, 200)
        self.assertIn("Please enter a non-empty question", response_spaces.text)

    def test_04_missing_api_key_honest_fallback(self):
        """Test that without a valid API key, retrieved context is shown with clear notice."""
        with patch.dict(os.environ, {"OPENAI_API_KEY": "your_api_key_here"}):
            response = self.client.post("/chat", data={"query": "What is machine learning?"})
            self.assertEqual(response.status_code, 200)
            self.assertIn("Configuration Notice: OpenAI API key is missing or set to a placeholder", response.text)
            self.assertIn("sample.txt", response.text)

    def test_05_mocked_llm_successful_response(self):
        """Test complete RAG pipeline with a mocked LLM response."""
        mock_answer = "Retrieval-Augmented Generation enhances models by fetching relevant external documents."

        with patch("app.get_llm_config", return_value=("sk-mock-valid-key-12345", "gpt-4o-mini")), \
             patch("app.query_llm", return_value=mock_answer):

            response = self.client.post("/chat", data={"query": "Explain RAG"})
            self.assertEqual(response.status_code, 200)
            self.assertIn("Explain RAG", response.text)
            self.assertIn(mock_answer, response.text)
            self.assertIn("sample.txt", response.text)
            self.assertIn("Source Documents:", response.text)

    def test_06_html_injection_protection(self):
        """Verify user questions containing HTML tags or scripts are properly escaped."""
        malicious_input = "<script>alert('xss');</script><b>Bold Question</b>"
        
        response = self.client.post("/chat", data={"query": malicious_input})
        self.assertEqual(response.status_code, 200)
        # Should be escaped, not rendered as executable tags
        self.assertNotIn("<script>alert('xss');</script>", response.text)
        self.assertIn("&lt;script&gt;alert(&#x27;xss&#x27;);&lt;/script&gt;", response.text)

    def test_07_api_failure_handling(self):
        """Verify API exceptions are caught and displayed safely without exposing stack traces."""
        with patch("app.get_llm_config", return_value=("sk-mock-valid-key-12345", "gpt-4o-mini")), \
             patch("app.query_llm", side_effect=RuntimeError("Simulated OpenAI connection timeout")):

            response = self.client.post("/chat", data={"query": "What is AI?"})
            self.assertEqual(response.status_code, 200)
            self.assertIn("OpenAI API Error: Unable to complete LLM generation", response.text)
            # Ensure internal traceback is not exposed
            self.assertNotIn("Traceback (most recent call last)", response.text)

    def test_08_semantic_html_only(self):
        """Verify the generated page contains only valid semantic HTML and zero CSS/JS."""
        page = render_html_page(question="Test Q", answer="Test A", sources=["sample.txt"])
        self.assertNotIn("<script", page.lower())
        self.assertNotIn("<style", page.lower())
        self.assertNotIn("style=", page.lower())
        self.assertNotIn("stylesheet", page.lower())
        for tag in ["html", "head", "body", "header", "main", "section", "article", "form"]:
            self.assertIn(f"<{tag}", page.lower())


if __name__ == "__main__":
    unittest.main()
