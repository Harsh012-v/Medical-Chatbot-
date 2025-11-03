/*
  # Create Medical Chatbot Tables

  1. New Tables
    - `medical_books`
      - `id` (uuid, primary key) - Unique identifier for each uploaded book
      - `filename` (text) - Original filename of the PDF
      - `file_path` (text) - Storage path for the PDF file
      - `upload_date` (timestamptz) - When the book was uploaded
      - `processed` (boolean) - Whether the book has been processed for embeddings
      - `total_chunks` (int) - Number of text chunks extracted from the book
      
    - `book_embeddings`
      - `id` (uuid, primary key) - Unique identifier for each text chunk
      - `book_id` (uuid, foreign key) - Reference to the medical book
      - `chunk_text` (text) - The actual text content of the chunk
      - `chunk_index` (int) - Position of this chunk in the book
      - `embedding` (vector(1536)) - Vector embedding of the text chunk
      - `created_at` (timestamptz) - When the embedding was created
      
    - `llm_responses`
      - `id` (uuid, primary key) - Unique identifier for each LLM response
      - `query` (text) - The user's original query
      - `response` (text) - The response from the LLM (GPT/Gemini)
      - `model_used` (text) - Which LLM model was used
      - `created_at` (timestamptz) - When the response was generated
      
    - `chat_messages`
      - `id` (uuid, primary key) - Unique identifier for each chat message
      - `query` (text) - The user's query
      - `llm_answer` (text) - Answer from the LLM
      - `book_answer` (text) - Answer extracted from the book
      - `final_answer` (text) - The best answer selected for display
      - `similarity_score` (float) - Similarity score for the book answer
      - `created_at` (timestamptz) - When the message was created
      
  2. Security
    - Enable RLS on all tables
    - Add policies for public access (since this is a chatbot application)
    - Users can read all data
    - Users can insert their own queries and responses
*/

-- Create medical_books table
CREATE TABLE IF NOT EXISTS medical_books (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  filename text NOT NULL,
  file_path text NOT NULL,
  upload_date timestamptz DEFAULT now(),
  processed boolean DEFAULT false,
  total_chunks int DEFAULT 0
);

-- Create book_embeddings table with vector column
CREATE TABLE IF NOT EXISTS book_embeddings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  book_id uuid REFERENCES medical_books(id) ON DELETE CASCADE,
  chunk_text text NOT NULL,
  chunk_index int NOT NULL,
  embedding vector(1536),
  created_at timestamptz DEFAULT now()
);

-- Create index for vector similarity search
CREATE INDEX IF NOT EXISTS book_embeddings_embedding_idx ON book_embeddings 
USING ivfflat (embedding vector_cosine_ops)
WITH (lists = 100);

-- Create llm_responses table
CREATE TABLE IF NOT EXISTS llm_responses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  query text NOT NULL,
  response text NOT NULL,
  model_used text DEFAULT 'gpt-3.5-turbo',
  created_at timestamptz DEFAULT now()
);

-- Create chat_messages table
CREATE TABLE IF NOT EXISTS chat_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  query text NOT NULL,
  llm_answer text NOT NULL,
  book_answer text,
  final_answer text NOT NULL,
  similarity_score float,
  created_at timestamptz DEFAULT now()
);

-- Enable Row Level Security
ALTER TABLE medical_books ENABLE ROW LEVEL SECURITY;
ALTER TABLE book_embeddings ENABLE ROW LEVEL SECURITY;
ALTER TABLE llm_responses ENABLE ROW LEVEL SECURITY;
ALTER TABLE chat_messages ENABLE ROW LEVEL SECURITY;

-- Create policies for medical_books (allow all to read and insert)
CREATE POLICY "Anyone can view medical books"
  ON medical_books
  FOR SELECT
  USING (true);

CREATE POLICY "Anyone can upload medical books"
  ON medical_books
  FOR INSERT
  WITH CHECK (true);

CREATE POLICY "Anyone can update medical books"
  ON medical_books
  FOR UPDATE
  USING (true)
  WITH CHECK (true);

-- Create policies for book_embeddings (allow all to read and insert)
CREATE POLICY "Anyone can view book embeddings"
  ON book_embeddings
  FOR SELECT
  USING (true);

CREATE POLICY "Anyone can insert book embeddings"
  ON book_embeddings
  FOR INSERT
  WITH CHECK (true);

-- Create policies for llm_responses (allow all to read and insert)
CREATE POLICY "Anyone can view LLM responses"
  ON llm_responses
  FOR SELECT
  USING (true);

CREATE POLICY "Anyone can insert LLM responses"
  ON llm_responses
  FOR INSERT
  WITH CHECK (true);

-- Create policies for chat_messages (allow all to read and insert)
CREATE POLICY "Anyone can view chat messages"
  ON chat_messages
  FOR SELECT
  USING (true);

CREATE POLICY "Anyone can insert chat messages"
  ON chat_messages
  FOR INSERT
  WITH CHECK (true);