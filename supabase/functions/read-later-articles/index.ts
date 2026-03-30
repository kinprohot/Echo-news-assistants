import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { MongoClient, ObjectId } from "npm:mongodb";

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
    const readLaterArticles = db.collection('read_later_articles');

    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      throw new Error('No authorization header');
    }

    const token = authHeader.replace('Bearer ', '');
    const payload = JSON.parse(atob(token.split('.')[1]));
    const userId = payload.sub;

    if (req.method === 'GET') {
      const articles = await readLaterArticles
        .find({ user_id: userId })
        .sort({ created_at: -1 })
        .toArray();
      
      return new Response(
        JSON.stringify(articles),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    if (req.method === 'POST') {
      const body = await req.json();
      
      const existing = await readLaterArticles.findOne({
        user_id: userId,
        article_id: body.article_id
      });

      if (existing) {
        return new Response(
          JSON.stringify({ message: 'Already saved' }),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      const result = await readLaterArticles.insertOne({
        user_id: userId,
        article_id: body.article_id,
        article_data: body.article_data,
        created_at: new Date().toISOString()
      });

      return new Response(
        JSON.stringify({ id: result.insertedId }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    if (req.method === 'DELETE') {
      const url = new URL(req.url);
      const articleId = url.searchParams.get('article_id');

      await readLaterArticles.deleteOne({
        user_id: userId,
        article_id: articleId
      });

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
    console.error('Error:', error);
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } finally {
    await client.close();
  }
});
