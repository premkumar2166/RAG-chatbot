# Simple RAG Chatbot

A standalone Retrieval-Augmented Generation (RAG) chatbot built with **FastAPI**, **Sentence Transformers**, **ChromaDB**, and **OpenAI**, featuring a pure semantic **HTML-only frontend**.

---

## Architecture Overview

```
my_rag_chatbot/
├── backend/
│   ├── app.py                     # FastAPI web server and RAG pipeline
│   ├── document_processor.py      # .txt / .pdf text extraction & chunking
│   ├── vector_store.py            # Sentence Transformers & ChromaDB integration
│   ├── requirements.txt           # Python dependencies
│   ├── .env.example               # Example configuration file
│   ├── .env                       # Local environment configuration (git ignored)
│   ├── documents/                 # Knowledge base directory
│   │   └── sample.txt             # Reference document
│   ├── chroma_db/                 # Persistent ChromaDB vector storage (auto-generated)
│   ├── test_document_processor.py # Document loader unit tests
│   ├── test_vector_store.py       # Vector store & retrieval unit tests
│   └── test_app.py                # FastAPI integration & pipeline tests
├── frontend/
│   └── index.html                 # Semantic HTML-only interface (zero CSS / zero JS)
├── .gitignore                     # Git ignore rules (.env, .venv, chroma_db)
└── README.md
```

---

## How It Works (The RAG Pipeline)

1. **Document Loading & Chunking** (`document_processor.py`):
   * Reads documents (`.txt`, `.pdf`) from `backend/documents/`.
   * Splits text into overlapping segments of ~500 characters with 100 characters overlap.
2. **Embedding & Vector Storage** (`vector_store.py`):
   * Converts chunks into 384-dimensional dense vectors using `all-MiniLM-L6-v2`.
   * Stores chunks, embeddings, and metadata (`source`, `chunk_id`) in ChromaDB collection `my_rag_knowledge`.
   * Uses deterministic IDs to prevent duplicate records when re-indexed.
3. **Semantic Retrieval** (`app.py`):
   * User submits a question via the HTML form (`POST /chat`).
   * ChromaDB calculates cosine similarity to fetch the **top 3 most relevant chunks**.
4. **LLM Generation** (`app.py`):
   * Assembles retrieved chunks into document context.
   * Prompts the OpenAI model (`gpt-4o-mini`) strictly with context:
     * Instructs the model not to invent missing facts.
     * Returns clear fallback if the answer is absent from documents.
5. **HTML-Only Display**:
   * Returns a complete, semantic HTML response displaying the question, generated answer, and source document filenames.
   * Escapes all user input and model output to prevent HTML injection.

---

## Setup & Running the Project

### 1. Configure the OpenAI API Key
Open `backend/.env` and replace the placeholder with your actual OpenAI API key:
```env
OPENAI_API_KEY=sk-your-actual-openai-api-key
OPENAI_MODEL=gpt-4o-mini
```
*(If left as placeholder, the chatbot will display the retrieved document chunks and a friendly configuration notice without crashing).*

### 2. Activate the Virtual Environment (Windows PowerShell)
```powershell
cd D:\chatbot\my_rag_chatbot\backend
..\.venv\Scripts\Activate.ps1
```

### 3. Start the Chatbot Server
```powershell
uvicorn app:app --reload
```

### 4. Open in Your Browser
Open your browser and navigate to:
```
http://127.0.0.1:8000
```

---

## Running the Automated Test Suite

To verify all components:
```powershell
# Document processing tests
..\.venv\Scripts\python.exe test_document_processor.py

# Vector store & retrieval tests
..\.venv\Scripts\python.exe test_vector_store.py

# FastAPI integration & security tests
..\.venv\Scripts\python.exe test_app.py
```
*(All 18 tests pass).*
