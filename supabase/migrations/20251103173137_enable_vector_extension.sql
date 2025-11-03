/*
  # Enable pgvector extension for embeddings
  
  1. Extensions
    - Enable the `vector` extension for storing and querying embeddings
  
  2. Notes
    - This extension allows us to store vector embeddings and perform similarity searches
    - Required for semantic search functionality in the medical chatbot
*/

CREATE EXTENSION IF NOT EXISTS vector;