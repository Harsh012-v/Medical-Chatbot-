import { createClient } from 'npm:@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Client-Info, Apikey',
};

interface QueryRequest {
  query: string;
  bookId?: string;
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

    const { query, bookId }: QueryRequest = await req.json();

    // Step 1: Get LLM response using OpenAI
    const openaiApiKey = Deno.env.get('OPENAI_API_KEY');
    
    if (!openaiApiKey) {
      return new Response(
        JSON.stringify({ error: 'OpenAI API key not configured. Please add your OpenAI API key to continue.' }),
        {
          status: 500,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    // Get LLM response
    const llmResponse = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${openaiApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'gpt-3.5-turbo',
        messages: [
          {
            role: 'system',
            content: 'You are a helpful medical assistant. Provide accurate and informative answers to medical questions. Keep responses concise and professional.',
          },
          {
            role: 'user',
            content: query,
          },
        ],
        temperature: 0.7,
        max_tokens: 500,
      }),
    });

    if (!llmResponse.ok) {
      const errorText = await llmResponse.text();
      throw new Error(`OpenAI API error: ${errorText}`);
    }

    const llmData = await llmResponse.json();
    const llmAnswer = llmData.choices[0].message.content;

    // Store LLM response
    await supabase.from('llm_responses').insert({
      query,
      response: llmAnswer,
      model_used: 'gpt-3.5-turbo',
    });

    // Step 2: Generate embedding for the query
    const queryEmbeddingResponse = await fetch('https://api.openai.com/v1/embeddings', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${openaiApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        input: query,
        model: 'text-embedding-ada-002',
      }),
    });

    if (!queryEmbeddingResponse.ok) {
      throw new Error('Failed to generate query embedding');
    }

    const queryEmbeddingData = await queryEmbeddingResponse.json();
    const queryEmbedding = queryEmbeddingData.data[0].embedding;

    // Step 3: Search for similar chunks in the book using vector similarity
    const { data: similarChunks, error: searchError } = await supabase.rpc(
      'match_book_chunks',
      {
        query_embedding: queryEmbedding,
        match_threshold: 0.5,
        match_count: 3,
        book_id_filter: bookId,
      }
    );

    if (searchError) {
      console.error('Search error:', searchError);
    }

    let bookAnswer = '';
    let similarityScore = 0;

    if (similarChunks && similarChunks.length > 0) {
      // Combine top matching chunks to form book answer
      bookAnswer = similarChunks
        .map((chunk: any) => chunk.chunk_text)
        .join('\n\n');
      similarityScore = similarChunks[0].similarity;

      // Use LLM to synthesize a coherent answer from the book chunks
      const synthesisResponse = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${openaiApiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: 'gpt-3.5-turbo',
          messages: [
            {
              role: 'system',
              content: 'You are a helpful assistant. Synthesize the following information from a medical textbook to answer the user\'s question. Provide a clear, concise answer based on the textbook content.',
            },
            {
              role: 'user',
              content: `Question: ${query}\n\nRelevant textbook content:\n${bookAnswer}\n\nPlease provide a clear answer based on this textbook content.`,
            },
          ],
          temperature: 0.5,
          max_tokens: 500,
        }),
      });

      if (synthesisResponse.ok) {
        const synthesisData = await synthesisResponse.json();
        bookAnswer = synthesisData.choices[0].message.content;
      }
    } else {
      bookAnswer = 'No relevant information found in the uploaded medical book.';
    }

    // Step 4: Compare and select the best answer
    // Use LLM to determine which answer is better
    const comparisonResponse = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${openaiApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'gpt-3.5-turbo',
        messages: [
          {
            role: 'system',
            content: 'You are an expert evaluator. Compare two medical answers and determine which one is more accurate, comprehensive, and helpful. Respond with either "ANSWER_A" or "ANSWER_B" or "COMBINED" if both have valuable information that should be merged.',
          },
          {
            role: 'user',
            content: `Question: ${query}\n\nAnswer A (from AI model):\n${llmAnswer}\n\nAnswer B (from medical textbook):\n${bookAnswer}\n\nWhich answer is better?`,
          },
        ],
        temperature: 0.3,
        max_tokens: 50,
      }),
    });

    let finalAnswer = llmAnswer;
    
    if (comparisonResponse.ok) {
      const comparisonData = await comparisonResponse.json();
      const verdict = comparisonData.choices[0].message.content.trim();

      if (verdict.includes('ANSWER_B')) {
        finalAnswer = bookAnswer;
      } else if (verdict.includes('COMBINED')) {
        // Combine both answers
        const combinedResponse = await fetch('https://api.openai.com/v1/chat/completions', {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${openaiApiKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            model: 'gpt-3.5-turbo',
            messages: [
              {
                role: 'system',
                content: 'Combine the following two answers into one comprehensive response, taking the best parts from each.',
              },
              {
                role: 'user',
                content: `Question: ${query}\n\nAnswer 1:\n${llmAnswer}\n\nAnswer 2:\n${bookAnswer}\n\nProvide a combined answer:`,
              },
            ],
            temperature: 0.5,
            max_tokens: 600,
          }),
        });

        if (combinedResponse.ok) {
          const combinedData = await combinedResponse.json();
          finalAnswer = combinedData.choices[0].message.content;
        }
      }
    }

    // Step 5: Store the chat message
    await supabase.from('chat_messages').insert({
      query,
      llm_answer: llmAnswer,
      book_answer: bookAnswer,
      final_answer: finalAnswer,
      similarity_score: similarityScore,
    });

    return new Response(
      JSON.stringify({
        query,
        llmAnswer,
        bookAnswer,
        finalAnswer,
        similarityScore,
      }),
      {
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  } catch (error) {
    console.error('Error processing query:', error);
    return new Response(
      JSON.stringify({ error: error.message }),
      {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  }
});