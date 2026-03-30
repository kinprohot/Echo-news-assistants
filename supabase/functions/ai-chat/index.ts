import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { MongoClient } from "npm:mongodb";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  const client = new MongoClient(Deno.env.get('MONGODB_URI')!);

  try {
    await client.connect();
    const db = client.db();
    const chatHistory = db.collection('chat_history');

    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      throw new Error('No authorization header');
    }

    const token = authHeader.replace('Bearer ', '');
    const payload = JSON.parse(atob(token.split('.')[1]));
    const userId = payload.sub;

    // GET chat history
    if (req.method === 'GET') {
      const history = await chatHistory
        .find({ user_id: userId })
        .sort({ timestamp: 1 })
        .toArray();

      return new Response(
        JSON.stringify(history),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // POST new chat message
    if (req.method === 'POST') {
      const { message, conversationId } = await req.json();
      const GEMINI_API_KEY = Deno.env.get('GEMINI_API_KEY');

      if (!GEMINI_API_KEY) {
        throw new Error('GEMINI_API_KEY not configured');
      }

      // Save user message
      const userMessage = {
        user_id: userId,
        conversation_id: conversationId || userId,
        role: 'user',
        message,
        timestamp: new Date().toISOString()
      };
      await chatHistory.insertOne(userMessage);

      // Get recent chat history for context
      const recentHistory = await chatHistory
        .find({ 
          user_id: userId,
          conversation_id: conversationId || userId 
        })
        .sort({ timestamp: -1 })
        .limit(10)
        .toArray();

      // Vector search for context (if you have embeddings set up in MongoDB Atlas)
      // This is a placeholder - you'll need to configure vector search index in Atlas
      let vectorContext = '';
      try {
        const vectorResults = await db.collection('news_embeddings').aggregate([
          {
            $search: {
              index: 'vector_index', // Create this index in MongoDB Atlas
              text: {
                query: message,
                path: 'content'
              }
            }
          },
          { $limit: 3 }
        ]).toArray();
        
        vectorContext = vectorResults.map(doc => doc.content).join('\n\n');
      } catch (vectorError) {
        console.log('Vector search not available:', vectorError);
        // Continue without vector context
      }

      // Build conversation history for Gemini
      const conversationContext = recentHistory
        .reverse()
        .map(msg => `${msg.role === 'user' ? 'User' : 'Assistant'}: ${msg.message}`)
        .join('\n');

      // Call Gemini API
      const geminiResponse = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-pro:generateContent?key=${GEMINI_API_KEY}`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            contents: [{
              parts: [{
                text: `You are a helpful news assistant. Here is some relevant context from our news database:\n\n${vectorContext}\n\nConversation history:\n${conversationContext}\n\nUser: ${message}\n\nProvide a helpful, informative response based on the context and conversation history.`
              }]
            }],
            generationConfig: {
              temperature: 0.7,
              topK: 40,
              topP: 0.95,
              maxOutputTokens: 1024,
            }
          })
        }
      );

      if (!geminiResponse.ok) {
        const errorText = await geminiResponse.text();
        console.error('Gemini API error:', geminiResponse.status, errorText);
        throw new Error(`Gemini API error: ${geminiResponse.status}`);
      }

      const geminiData = await geminiResponse.json();
      const aiResponse = geminiData.candidates?.[0]?.content?.parts?.[0]?.text || 'Sorry, I could not generate a response.';

      // Save AI response
      const aiMessage = {
        user_id: userId,
        conversation_id: conversationId || userId,
        role: 'assistant',
        message: aiResponse,
        timestamp: new Date().toISOString()
      };
      await chatHistory.insertOne(aiMessage);

      return new Response(
        JSON.stringify({ 
          response: aiResponse,
          conversation_id: conversationId || userId
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // DELETE conversation history
    if (req.method === 'DELETE') {
      const url = new URL(req.url);
      const conversationId = url.searchParams.get('conversationId');

      if (conversationId) {
        await chatHistory.deleteMany({ 
          user_id: userId,
          conversation_id: conversationId 
        });
      } else {
        // Delete all chat history for user
        await chatHistory.deleteMany({ user_id: userId });
      }

      return new Response(
        JSON.stringify({ success: true }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    return new Response(
      JSON.stringify({ error: 'Method not allowed' }),
      { status: 405, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error: any) {
    console.error('Error in ai-chat:', error);
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } finally {
    await client.close();
  }
});
