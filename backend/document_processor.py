"""
Document Processor for Simple RAG Chatbot.

This module is responsible for:
1. Loading text from .txt and .pdf files located in the documents directory.
2. Handling unreadable or empty files safely.
3. Splitting extracted text into overlapping chunks.
4. Attaching document metadata (such as filename and chunk index) to each chunk.
"""

import os
import pypdf

def load_text_file(file_path: str) -> str:
    """
    Read text from a plain text (.txt) file.
    
    Args:
        file_path: Full path to the .txt file.
        
    Returns:
        The extracted string content, or empty string on failure.
    """
    try:
        with open(file_path, "r", encoding="utf-8") as f:
            return f.read().strip()
    except UnicodeDecodeError:
        # Fallback encoding if utf-8 fails
        try:
            with open(file_path, "r", encoding="latin-1") as f:
                return f.read().strip()
        except Exception as e:
            print(f"[Warning] Failed to read text file '{file_path}': {e}")
            return ""
    except Exception as e:
        print(f"[Warning] Error opening '{file_path}': {e}")
        return ""


def load_pdf_file(file_path: str) -> str:
    """
    Extract text content from a PDF (.pdf) file using pypdf.
    
    Args:
        file_path: Full path to the .pdf file.
        
    Returns:
        The extracted combined text from all pages, or empty string on failure.
    """
    try:
        reader = pypdf.PdfReader(file_path)
        extracted_pages = []
        for page_idx, page in enumerate(reader.pages):
            page_text = page.extract_text()
            if page_text:
                extracted_pages.append(page_text.strip())
        return "\n\n".join(extracted_pages).strip()
    except Exception as e:
        print(f"[Warning] Failed to read PDF file '{file_path}': {e}")
        return ""


def chunk_text(text: str, chunk_size: int = 500, chunk_overlap: int = 100) -> list:
    """
    Split text into overlapping chunks using a sliding window.
    
    Args:
        text: The source document text to chunk.
        chunk_size: Target character length of each chunk (approx 500).
        chunk_overlap: Overlapping character count between consecutive chunks (approx 100).
        
    Returns:
        A list of string chunks.
    """
    if not text or not text.strip():
        return []

    text_len = len(text)
    if text_len <= chunk_size:
        return [text.strip()]

    chunks = []
    start = 0
    step = chunk_size - chunk_overlap
    
    # Safety check to avoid zero or negative stepping
    if step <= 0:
        step = chunk_size

    while start < text_len:
        end = start + chunk_size
        chunk = text[start:end].strip()
        if chunk:
            chunks.append(chunk)
        
        # If the current chunk reached or exceeded the end of the text, stop
        if end >= text_len:
            break
            
        start += step

    return chunks


def load_and_chunk_documents(documents_dir: str, chunk_size: int = 500, chunk_overlap: int = 100) -> list:
    """
    Read all supported documents (.txt, .pdf) in documents_dir,
    extract text, and chunk each into segments with preserved metadata.
    
    Args:
        documents_dir: Directory path containing documents to load.
        chunk_size: Approximate character length per chunk (default 500).
        chunk_overlap: Overlap length between chunks (default 100).
        
    Returns:
        A list of dictionaries, each formatted as:
        {
            "text": chunk_string,
            "metadata": {
                "source": filename,
                "chunk_id": index,
                "character_count": len(chunk_string)
            }
        }
    """
    if not os.path.exists(documents_dir):
        print(f"[Error] Documents directory '{documents_dir}' does not exist.")
        return []

    all_chunks = []
    total_docs_loaded = 0

    # Sort files for deterministic processing
    files = sorted(os.listdir(documents_dir))

    for filename in files:
        # Skip hidden files (like .gitkeep) and directories
        if filename.startswith("."):
            continue

        file_path = os.path.join(documents_dir, filename)
        if not os.path.isfile(file_path):
            continue

        _, ext = os.path.splitext(filename)
        ext = ext.lower()

        text = ""
        if ext == ".txt":
            text = load_text_file(file_path)
        elif ext == ".pdf":
            text = load_pdf_file(file_path)
        else:
            print(f"[Info] Skipping unsupported file format: {filename}")
            continue

        # Handle empty or whitespace-only documents safely
        if not text:
            print(f"[Warning] Document '{filename}' is empty or contained no extractable text. Skipping.")
            continue

        total_docs_loaded += 1
        raw_chunks = chunk_text(text, chunk_size=chunk_size, chunk_overlap=chunk_overlap)

        for idx, chunk in enumerate(raw_chunks):
            all_chunks.append({
                "text": chunk,
                "metadata": {
                    "source": filename,
                    "chunk_id": idx,
                    "character_count": len(chunk)
                }
            })

        print(f"[Success] Loaded '{filename}' ({len(text)} chars) -> {len(raw_chunks)} chunks.")

    print(f"\nSummary: {total_docs_loaded} document(s) loaded, {len(all_chunks)} chunk(s) created.")
    return all_chunks


if __name__ == "__main__":
    base_dir = os.path.dirname(os.path.abspath(__file__))
    docs_dir = os.path.join(base_dir, "documents")
    print(f"Testing document processing on: {docs_dir}")
    chunks = load_and_chunk_documents(docs_dir)
    for i, c in enumerate(chunks):
        print(f"\n--- Chunk {i + 1} [{c['metadata']['source']} - Part {c['metadata']['chunk_id']}] ({c['metadata']['character_count']} chars) ---")
        print(c["text"])
