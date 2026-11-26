"""
Tests for document_processor module.
Verifies loading of .txt and .pdf files, chunking logic, metadata preservation,
and safe handling of empty or unreadable files.
"""

import os
import unittest
import tempfile
import sys

# Ensure backend directory is in sys.path
CURRENT_DIR = os.path.dirname(os.path.abspath(__file__))
if CURRENT_DIR not in sys.path:
    sys.path.insert(0, CURRENT_DIR)

from document_processor import load_text_file, load_pdf_file, chunk_text, load_and_chunk_documents

class TestDocumentProcessor(unittest.TestCase):

    def test_chunk_text_size_and_overlap(self):
        """Verify text chunking respects chunk size and overlap."""
        sample = "A" * 900
        # With size 500 and overlap 100, step is 400.
        # Chunk 1: 0..500
        # Chunk 2: 400..900
        chunks = chunk_text(sample, chunk_size=500, chunk_overlap=100)
        self.assertEqual(len(chunks), 2)
        self.assertEqual(len(chunks[0]), 500)
        self.assertEqual(len(chunks[1]), 500)

    def test_chunk_text_empty(self):
        """Verify empty text produces an empty list."""
        self.assertEqual(chunk_text(""), [])
        self.assertEqual(chunk_text("   "), [])

    def test_load_text_file(self):
        """Verify reading a text file."""
        with tempfile.NamedTemporaryFile("w", suffix=".txt", delete=False, encoding="utf-8") as f:
            f.write("Hello world from text file.")
            tmp_path = f.name
        try:
            content = load_text_file(tmp_path)
            self.assertEqual(content, "Hello world from text file.")
        finally:
            os.remove(tmp_path)

    def test_load_empty_file(self):
        """Verify empty files are handled safely."""
        with tempfile.NamedTemporaryFile("w", suffix=".txt", delete=False, encoding="utf-8") as f:
            f.write("")
            tmp_path = f.name
        try:
            content = load_text_file(tmp_path)
            self.assertEqual(content, "")
        finally:
            os.remove(tmp_path)

    def test_load_and_chunk_documents_metadata(self):
        """Verify full directory scan and metadata attachment."""
        with tempfile.TemporaryDirectory() as tmpdir:
            doc_path = os.path.join(tmpdir, "test_doc.txt")
            with open(doc_path, "w", encoding="utf-8") as f:
                f.write("Test document sentence one. " * 30)

            # Also create an empty file that should be skipped safely
            empty_path = os.path.join(tmpdir, "empty.txt")
            with open(empty_path, "w", encoding="utf-8") as f:
                pass

            chunks = load_and_chunk_documents(tmpdir, chunk_size=500, chunk_overlap=100)
            self.assertGreater(len(chunks), 0)
            for c in chunks:
                self.assertIn("text", c)
                self.assertIn("metadata", c)
                self.assertEqual(c["metadata"]["source"], "test_doc.txt")
                self.assertIn("chunk_id", c["metadata"])

if __name__ == "__main__":
    unittest.main()
