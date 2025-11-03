import { createClient } from 'npm:@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Client-Info, Apikey',
};

interface PDFProcessRequest {
  bookId: string;
  text: string;
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, {
      status: 200,
      headers: corsHeaders,
    });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    const { bookId, text }: PDFProcessRequest = await req.json();

    // Split text into chunks (approximately 1000 characters each)
    const chunkSize = 1000;
    const chunks: string[] = [];
    
    for (let i = 0; i < text.length; i += chunkSize) {
      const chunk = text.slice(i, i + chunkSize);
      if (chunk.trim().length > 0) {
        chunks.push(chunk.trim());
      }
    }

    // Generate embeddings for each chunk using OpenAI
    const openaiApiKey = Deno.env.get('OPENAI_API_KEY');
    
    if (!openaiApiKey) {
      return new Response(
        JSON.stringify({ error: 'OpenAI API key not configured' }),
        {
          status: 500,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    const embeddings: Array<{ chunk: string; embedding: number[]; index: number }> = [];

    for (let i = 0; i < chunks.length; i++) {
      const chunk = chunks[i];
      
      // Call OpenAI embeddings API
      const embeddingResponse = await fetch('https://api.openai.com/v1/embeddings', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${openaiApiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          input: chunk,
          model: 'text-embedding-ada-002',
        }),
      });

      if (!embeddingResponse.ok) {
        throw new Error(`Failed to generate embedding: ${await embeddingResponse.text()}`);
      }

      const embeddingData = await embeddingResponse.json();
      const embedding = embeddingData.data[0].embedding;

      embeddings.push({
        chunk,
        embedding,
        index: i,
      });
    }

    // Store embeddings in database
    for (const { chunk, embedding, index } of embeddings) {
      await supabase.from('book_embeddings').insert({
        book_id: bookId,
        chunk_text: chunk,
        chunk_index: index,
        embedding: embedding,
      });
    }

    // Update book as processed
    await supabase
      .from('medical_books')
      .update({ processed: true, total_chunks: chunks.length })
      .eq('id', bookId);

    return new Response(
      JSON.stringify({ 
        success: true, 
        chunksProcessed: chunks.length,
        message: 'PDF processed successfully' 
      }),
      {
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  } catch (error) {
    console.error('Error processing PDF:', error);
    return new Response(
      JSON.stringify({ error: error.message }),
      {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  }
});