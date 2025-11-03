# Medical Chatbot - AI-Powered Medical Assistant

An intelligent medical chatbot that combines AI language models with medical textbook knowledge to provide accurate, evidence-based answers to medical questions.

## Features

- **PDF Upload & Processing**: Upload medical textbooks in PDF format
- **Vector Search**: Uses pgvector for semantic similarity search across textbook content
- **Dual Answer System**:
  - Gets answers from OpenAI's GPT-3.5-turbo
  - Searches relevant information from uploaded medical textbooks
  - Compares and selects the best answer
- **Real-time Chat Interface**: Modern, responsive chat UI
- **Answer Transparency**: View both AI and textbook answers separately
- **Supabase Backend**: Leverages Supabase for database and edge functions

## Architecture

### Database (Supabase + pgvector)
- **medical_books**: Stores uploaded PDF metadata
- **book_embeddings**: Stores text chunks and their vector embeddings
- **llm_responses**: Caches LLM responses
- **chat_messages**: Stores complete chat history with all answer sources

### Edge Functions
1. **process-pdf**: Extracts text from PDFs, chunks it, generates embeddings using OpenAI
2. **query-medical-chatbot**: Handles user queries by:
   - Getting LLM response
   - Searching similar textbook content
   - Comparing answers and selecting the best one

### Frontend
- React + TypeScript
- Vite for fast development
- PDF.js for client-side PDF parsing
- Beautiful gradient UI with smooth animations

## Setup

1. **Environment Variables**
   The `.env` file contains your Supabase credentials (already configured)

2. **OpenAI API Key**
   You need to add your OpenAI API key as a secret in Supabase:
   - Go to your Supabase Dashboard
   - Navigate to Project Settings > Edge Functions
   - Add a secret named `OPENAI_API_KEY` with your OpenAI API key
   - Get your key from: https://platform.openai.com/api-keys

3. **Install Dependencies**
   ```bash
   npm install
   ```

4. **Run Development Server**
   ```bash
   npm run dev
   ```

5. **Build for Production**
   ```bash
   npm run build
   ```

## How It Works

1. **Upload a Medical Textbook (PDF)**
   - User uploads a PDF file
   - Text is extracted using PDF.js
   - Text is split into chunks (~1000 characters each)
   - Each chunk is converted to embeddings using OpenAI's text-embedding-ada-002
   - Embeddings are stored in Supabase with pgvector

2. **Ask a Question**
   - User enters a medical question
   - System generates answer from GPT-3.5-turbo
   - User's question is converted to an embedding
   - Vector similarity search finds relevant textbook chunks
   - GPT synthesizes textbook chunks into a coherent answer
   - Both answers are compared using GPT
   - Best answer (or combined answer) is displayed
   - User can expand to see both answers separately

## Technology Stack

- **Frontend**: React, TypeScript, Vite
- **Backend**: Supabase (PostgreSQL + pgvector)
- **Edge Functions**: Deno runtime
- **AI/ML**: OpenAI GPT-3.5-turbo, text-embedding-ada-002
- **PDF Processing**: PDF.js
- **Vector Search**: pgvector with cosine similarity

## Database Schema

### medical_books
- id (uuid)
- filename (text)
- file_path (text)
- upload_date (timestamptz)
- processed (boolean)
- total_chunks (int)

### book_embeddings
- id (uuid)
- book_id (uuid, foreign key)
- chunk_text (text)
- chunk_index (int)
- embedding (vector(1536))
- created_at (timestamptz)

### llm_responses
- id (uuid)
- query (text)
- response (text)
- model_used (text)
- created_at (timestamptz)

### chat_messages
- id (uuid)
- query (text)
- llm_answer (text)
- book_answer (text)
- final_answer (text)
- similarity_score (float)
- created_at (timestamptz)

## API Endpoints

### Edge Functions

**POST /functions/v1/process-pdf**
- Processes uploaded PDF and generates embeddings
- Body: `{ bookId: string, text: string }`

**POST /functions/v1/query-medical-chatbot**
- Handles user queries and returns answers
- Body: `{ query: string, bookId?: string }`
- Returns: `{ query, llmAnswer, bookAnswer, finalAnswer, similarityScore }`

## Security

- Row Level Security (RLS) enabled on all tables
- Public access policies for demo purposes
- API keys stored securely in Supabase secrets
- No sensitive data exposed in client code

## Future Enhancements

- Support for multiple medical textbooks
- Citation system showing exact page numbers
- User authentication and personal chat history
- Advanced filtering by medical specialty
- Export chat history
- Voice input/output
- Multi-language support

## License

MIT

## Contributing

Contributions welcome! Please open an issue or submit a pull request.