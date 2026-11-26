"""
Vector Store and Semantic Retrieval for Simple RAG Chatbot.

This module is responsible for:
1. Converting text chunks into mathematical vectors (embeddings) using 'all-MiniLM-L6-v2'.
2. Storing chunks and their embeddings in a ChromaDB vector database.
3. Preventing duplicate entries during re-indexing.
4. Performing semantic similarity search to retrieve the top matching chunks for a user query.
"""

import os
from typing import List, Dict, Any, Optional
import chromadb
from sentence_transformers import SentenceTransformer

# Define paths
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DOCUMENTS_DIR = os.path.join(BASE_DIR, "documents")
CHROMA_DB_DIR = os.path.join(BASE_DIR, "chroma_db")

# Model configuration
MODEL_NAME = "all-MiniLM-L6-v2"
COLLECTION_NAME = "my_rag_knowledge"

# Lazy-loaded globals for efficiency
_embedding_model: Optional[SentenceTransformer] = None
_chroma_client: Optional[chromadb.ClientAPI] = None


def get_embedding_model() -> SentenceTransformer:
    """
    Load and return the Sentence Transformer embedding model.
    Reuses the model instance once loaded into memory.
    """
    global _embedding_model
    if _embedding_model is None:
        print(f"[VectorStore] Loading embedding model: '{MODEL_NAME}'...")
        _embedding_model = SentenceTransformer(MODEL_NAME)
        print("[VectorStore] Embedding model loaded successfully.")
    return _embedding_model


def get_chroma_client(persist_path: Optional[str] = CHROMA_DB_DIR) -> chromadb.ClientAPI:
    """
    Initialize and return a ChromaDB client.
    Uses PersistentClient to save vectors on disk, or ephemeral Client if persist_path is None.
    """
    global _chroma_client
    if _chroma_client is None or persist_path is None:
        if persist_path:
            client = chromadb.PersistentClient(path=persist_path)
            _chroma_client = client
            return client
        else:
            return chromadb.Client()
    return _chroma_client


def get_or_create_collection(client: chromadb.ClientAPI, collection_name: str = COLLECTION_NAME):
    """
    Retrieve or create the ChromaDB collection for storing document embeddings.
    """
    return client.get_or_create_collection(
        name=collection_name,
        metadata={"hnsw:space": "cosine"}
    )


def generate_embedding(text: str) -> List[float]:
    """
    Convert a single string into a 384-dimensional dense vector embedding.
    
    Args:
        text: The text string to embed.
        
    Returns:
        A list of floats representing the embedding vector.
    """
    if not text or not text.strip():
        return []
    model = get_embedding_model()
    embedding = model.encode(text, convert_to_numpy=True)
    return embedding.tolist()


def index_documents(
    documents_dir: str = DOCUMENTS_DIR,
    collection_name: str = COLLECTION_NAME,
    client: Optional[chromadb.ClientAPI] = None
) -> Dict[str, Any]:
    """
    Load documents from the specified directory, chunk them, compute embeddings,
    and upsert them into ChromaDB.
    
    Uses deterministic IDs (e.g., 'sample.txt_chunk_0') to prevent duplicates
    when run multiple times.
    
    Returns:
        A summary dictionary with indexing metrics.
    """
    # Import document loader from Step 5
    from document_processor import load_and_chunk_documents

    if client is None:
        client = get_chroma_client()

    collection = get_or_create_collection(client, collection_name)

    print(f"\n[VectorStore] Starting document indexing from: {documents_dir}")
    chunks = load_and_chunk_documents(documents_dir)

    if not chunks:
        print("[VectorStore] No document chunks found to index.")
        return {
            "documents_indexed": 0,
            "chunks_indexed": 0,
            "total_collection_count": collection.count(),
            "model": MODEL_NAME,
            "collection": collection_name
        }

    # Extract distinct document filenames
    distinct_docs = set(c["metadata"]["source"] for c in chunks)

    # Prepare batch arrays for ChromaDB
    ids = []
    documents = []
    metadatas = []

    for c in chunks:
        source_file = c["metadata"]["source"]
        chunk_id = c["metadata"]["chunk_id"]
        
        # Deterministic unique ID prevents duplicate insertion on re-runs
        unique_id = f"{source_file}_chunk_{chunk_id}"
        
        ids.append(unique_id)
        documents.append(c["text"])
        metadatas.append({
            "source": str(source_file),
            "chunk_id": int(chunk_id),
            "character_count": int(c["metadata"].get("character_count", len(c["text"])))
        })

    # Generate embeddings in batch
    model = get_embedding_model()
    print(f"[VectorStore] Computing embeddings for {len(documents)} chunks...")
    embeddings = model.encode(documents, convert_to_numpy=True).tolist()

    # Upsert into ChromaDB: updates if exists, inserts if new
    collection.upsert(
        ids=ids,
        documents=documents,
        metadatas=metadatas,
        embeddings=embeddings
    )

    total_count = collection.count()
    print(f"[VectorStore] Indexing complete! Indexed {len(chunks)} chunks across {len(distinct_docs)} document(s).")
    print(f"[VectorStore] Current total records in collection '{collection_name}': {total_count}")

    return {
        "documents_indexed": len(distinct_docs),
        "chunks_indexed": len(chunks),
        "total_collection_count": total_count,
        "model": MODEL_NAME,
        "collection": collection_name
    }


def search_documents(
    query: str,
    top_k: int = 3,
    collection_name: str = COLLECTION_NAME,
    client: Optional[chromadb.ClientAPI] = None
) -> List[Dict[str, Any]]:
    """
    Perform semantic search for a query string against the ChromaDB collection.
    
    Args:
        query: The user's search query or question.
        top_k: Maximum number of most relevant chunks to return (default: 3).
        collection_name: Target ChromaDB collection name.
        client: Optional ChromaDB client instance.
        
    Returns:
        A list of result dictionaries containing matching text, metadata, and distance.
    """
    if not query or not query.strip():
        return []

    if client is None:
        client = get_chroma_client()

    collection = get_or_create_collection(client, collection_name)
    count = collection.count()

    if count == 0:
        print(f"[VectorStore] Warning: Collection '{collection_name}' is empty. Nothing to search.")
        return []

    # Ensure top_k does not exceed total items available
    effective_k = min(top_k, count)
    if effective_k <= 0:
        return []

    # Embed the user query
    query_vector = generate_embedding(query)
    if not query_vector:
        return []

    # Query ChromaDB
    results = collection.query(
        query_embeddings=[query_vector],
        n_results=effective_k,
        include=["documents", "metadatas", "distances"]
    )

    formatted_results = []
    if results and "documents" in results and results["documents"]:
        docs_list = results["documents"][0]
        meta_list = results["metadatas"][0]
        dist_list = results["distances"][0]

        for text, meta, dist in zip(docs_list, meta_list, dist_list):
            formatted_results.append({
                "text": text,
                "source": meta.get("source", "unknown"),
                "chunk_id": meta.get("chunk_id", 0),
                "distance": round(float(dist), 4),
                "similarity_score": round(max(0.0, 1.0 - float(dist)), 4)
            })

    return formatted_results


if __name__ == "__main__":
    # Self-test: index documents and run a test query
    print("=== Step 6: Testing Vector Store & Retrieval ===")
    index_res = index_documents()
    
    test_query = "What is Retrieval-Augmented Generation?"
    print(f"\n--- Testing Semantic Search for: '{test_query}' ---")
    matches = search_documents(test_query, top_k=3)
    
    for i, match in enumerate(matches, 1):
        print(f"\n[Result {i}] Source: {match['source']} (Chunk {match['chunk_id']})")
        print(f"Similarity Score: {match['similarity_score']} (Cosine Distance: {match['distance']})")
        print(f"Snippet: {match['text'][:200]}...")
