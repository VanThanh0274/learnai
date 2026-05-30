from app.database import get_chroma_client
from app.ai.embedding import embed_text, embed_texts
from langchain_text_splitters import RecursiveCharacterTextSplitter
import uuid


_text_splitter = RecursiveCharacterTextSplitter(
    chunk_size=1000,
    chunk_overlap=200,
    length_function=len,
    separators=["\n\n", "\n", ". ", " ", ""],
)


def chunk_text(text: str) -> list[str]:
    """Split text into chunks for embedding."""
    return _text_splitter.split_text(text)


def create_collection(collection_id: str):
    """Create or get a ChromaDB collection."""
    client = get_chroma_client()
    return client.get_or_create_collection(name=collection_id)


def add_chunks(collection_id: str, chunks: list[str]) -> int:
    """Embed and store text chunks in ChromaDB. Returns chunk count."""
    if not chunks:
        return 0

    collection = create_collection(collection_id)
    embeddings = embed_texts(chunks)
    ids = [str(uuid.uuid4()) for _ in chunks]
    # ChromaDB 0.6.x: metadata values must be str/int/float/bool — no None, no _-prefixed keys
    metadatas = [{"chunk_index": i, "source": "document"} for i in range(len(chunks))]

    collection.add(
        ids=ids,
        embeddings=embeddings,
        documents=chunks,
        metadatas=metadatas,
    )
    return len(chunks)


def query(collection_id: str, query_text: str, top_k: int = 5) -> list[dict]:
    """Query ChromaDB for relevant chunks."""
    client = get_chroma_client()
    try:
        collection = client.get_collection(name=collection_id)
    except Exception:
        return []

    query_embedding = embed_text(query_text)
    results = collection.query(
        query_embeddings=[query_embedding],
        n_results=top_k,
        include=["documents", "metadatas", "distances"],
    )

    items = []
    if results and results["documents"]:
        for i, doc in enumerate(results["documents"][0]):
            items.append({
                "text": doc,
                "metadata": results["metadatas"][0][i] if results["metadatas"] else {},
                "distance": results["distances"][0][i] if results["distances"] else None,
            })
    return items


def delete_collection(collection_id: str):
    """Delete a ChromaDB collection."""
    client = get_chroma_client()
    try:
        client.delete_collection(name=collection_id)
    except Exception:
        pass
