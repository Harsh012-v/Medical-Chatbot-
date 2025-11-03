/*
  # Create vector similarity search function
  
  1. Functions
    - `match_book_chunks` - Searches for similar text chunks using vector similarity
      - Takes query embedding, similarity threshold, match count, and optional book ID filter
      - Returns matching chunks with similarity scores
      - Uses cosine similarity for comparison
  
  2. Notes
    - This function enables semantic search across medical book content
    - Returns results ordered by similarity (most similar first)
*/

CREATE OR REPLACE FUNCTION match_book_chunks(
  query_embedding vector(1536),
  match_threshold float DEFAULT 0.5,
  match_count int DEFAULT 5,
  book_id_filter uuid DEFAULT NULL
)
RETURNS TABLE (
  id uuid,
  book_id uuid,
  chunk_text text,
  chunk_index int,
  similarity float
)
LANGUAGE plpgsql
AS $$
BEGIN
  RETURN QUERY
  SELECT
    book_embeddings.id,
    book_embeddings.book_id,
    book_embeddings.chunk_text,
    book_embeddings.chunk_index,
    1 - (book_embeddings.embedding <=> query_embedding) as similarity
  FROM book_embeddings
  WHERE 
    (book_id_filter IS NULL OR book_embeddings.book_id = book_id_filter)
    AND 1 - (book_embeddings.embedding <=> query_embedding) > match_threshold
  ORDER BY book_embeddings.embedding <=> query_embedding
  LIMIT match_count;
END;
$$;