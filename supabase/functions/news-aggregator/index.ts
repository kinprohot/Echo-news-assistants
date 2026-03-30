import { serve } from "https://deno.land/std@0.190.0/http/server.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { category = '', page = '1', language = 'en' } = await req.json().catch(() => ({}));
    const NEWSDATA_API_KEY = Deno.env.get('NEWSDATA_API_KEY');

    if (!NEWSDATA_API_KEY) {
      throw new Error('NEWSDATA_API_KEY not configured');
    }

    // Build API URL with parameters
    let apiUrl = `https://newsdata.io/api/1/news?apikey=${NEWSDATA_API_KEY}&language=${language}`;
    
    if (category && category !== 'all') {
      apiUrl += `&category=${category}`;
    }

    console.log('Fetching news from:', apiUrl);

    const response = await fetch(apiUrl);
    
    if (!response.ok) {
      const errorText = await response.text();
      console.error('Newsdata API error:', response.status, errorText);
      throw new Error(`Newsdata API error: ${response.status}`);
    }

    const data = await response.json();

    // Transform the data to match our app's structure
    const articles = data.results?.map((article: any) => ({
      id: article.article_id,
      title: article.title,
      description: article.description || article.content || '',
      image: article.image_url || article.link,
      category: article.category?.[0] || 'general',
      date: article.pubDate,
      source: article.source_name || article.source_id,
      url: article.link,
      content: article.content || article.description || '',
      author: article.creator?.[0] || article.source_name,
    })) || [];

    return new Response(
      JSON.stringify({ 
        articles,
        nextPage: data.nextPage,
        totalResults: data.totalResults 
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error: any) {
    console.error('Error in news-aggregator:', error);
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
