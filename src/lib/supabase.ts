import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('Missing Supabase environment variables');
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export interface MedicalBook {
  id: string;
  filename: string;
  file_path: string;
  upload_date: string;
  processed: boolean;
  total_chunks: number;
}

export interface ChatMessage {
  id: string;
  query: string;
  llm_answer: string;
  book_answer: string | null;
  final_answer: string;
  similarity_score: number | null;
  created_at: string;
}
