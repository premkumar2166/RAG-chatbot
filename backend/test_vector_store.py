"""
Unit tests for vector_store module.
Covers:
- Embedding generation and vector dimensions
- Document indexing
- Duplicate indexing prevention (idempotence)
- Retrieval accuracy and metadata preservation
- Empty query handling
- Empty collection handling
- Questions specifically targeting sample.txt
"""

import os
import sys
import unittest
import tempfile
import chromadb

# Ensure backend directory is in sys.path
CURRENT_DIR = os.path.dirname(os.path.abspath(__file__))
if CURRENT_DIR not in sys.path:
    sys.path.insert(0, CURRENT_DIR)

from vector_store import (
    generate_embedding,
    index_documents,
    search_documents,
    MODEL_NAME,
    get_embedding_model
)


class TestVectorStore(unittest.TestCase):

    def setUp(self):
        # Use an ephemeral, in-memory Chroma client for fast, isolated tests
        self.test_client = chromadb.Client()
        self.test_collection = "test_collection_unit"

    def test_embedding_generation(self):
        """Verify embeddings have 384 dimensions and handle text correctly."""
        vec = generate_embedding("Artificial Intelligence and Machine Learning.")
        self.assertEqual(len(vec), 384)
        self.assertTrue(all(isinstance(x, float) for x in vec))

        # Empty string handling
        empty_vec = generate_embedding("")
        self.assertEqual(empty_vec, [])
        whitespace_vec = generate_embedding("   ")
        self.assertEqual(whitespace_vec, [])

    def test_empty_collection_query(self):
        """Verify searching an empty collection returns an empty list safely."""
        results = search_documents(
            query="What is AI?",
            top_k=3,
            collection_name=self.test_collection,
            client=self.test_client
        )
        self.assertEqual(results, [])

    def test_empty_query_handling(self):
        """Verify passing an empty or whitespace query returns empty list."""
        results = search_documents(
            query="",
            top_k=3,
            collection_name=self.test_collection,
            client=self.test_client
        )
        self.assertEqual(results, [])

        results_space = search_documents(
            query="   ",
            top_k=3,
            collection_name=self.test_collection,
            client=self.test_client
        )
        self.assertEqual(results_space, [])

    def test_indexing_and_duplicate_prevention(self):
        """Verify document indexing is idempotent and prevents duplicate chunks."""
        with tempfile.TemporaryDirectory() as tmpdir:
            sample_file = os.path.join(tmpdir, "doc1.txt")
            with open(sample_file, "w", encoding="utf-8") as f:
                f.write("Deep learning models are based on neural networks. " * 20)

            # First indexing run
            stats1 = index_documents(
                documents_dir=tmpdir,
                collection_name=self.test_collection,
                client=self.test_client
            )
            self.assertEqual(stats1["documents_indexed"], 1)
            first_count = stats1["total_collection_count"]
            self.assertGreater(first_count, 0)

            # Second indexing run (re-indexing should not duplicate records)
            stats2 = index_documents(
                documents_dir=tmpdir,
                collection_name=self.test_collection,
                client=self.test_client
            )
            second_count = stats2["total_collection_count"]
            self.assertEqual(first_count, second_count, "Re-indexing must not create duplicate records.")

    def test_semantic_retrieval_on_sample_docs(self):
        """Test semantic search accuracy on the actual sample.txt document."""
        docs_dir = os.path.join(CURRENT_DIR, "documents")
        col_name = "test_sample_knowledge"

        # Index the sample documents
        stats = index_documents(
            documents_dir=docs_dir,
            collection_name=col_name,
            client=self.test_client
        )
        self.assertGreater(stats["chunks_indexed"], 0)

        # Test Question 1: RAG
        results_rag = search_documents(
            query="How does Retrieval-Augmented Generation enhance language models?",
            top_k=3,
            collection_name=col_name,
            client=self.test_client
        )
        self.assertGreater(len(results_rag), 0)
        self.assertIn("Retrieval-Augmented", results_rag[0]["text"])
        self.assertIn("source", results_rag[0])
        self.assertEqual(results_rag[0]["source"], "sample.txt")
        self.assertIn("similarity_score", results_rag[0])
        self.assertIn("distance", results_rag[0])

        # Test Question 2: Machine Learning
        results_ml = search_documents(
            query="What is machine learning and deep learning?",
            top_k=2,
            collection_name=col_name,
            client=self.test_client
        )
        self.assertEqual(len(results_ml), 2)
        top_text = results_ml[0]["text"] + results_ml[1]["text"]
        self.assertTrue("Machine Learning" in top_text or "neural networks" in top_text)


if __name__ == "__main__":
    unittest.main()
