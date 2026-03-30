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
    const profiles = db.collection('profiles');

    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      throw new Error('No authorization header');
    }

    // Extract user ID from JWT (simplified - in production verify the JWT)
    const token = authHeader.replace('Bearer ', '');
    const payload = JSON.parse(atob(token.split('.')[1]));
    const userId = payload.sub;

    if (req.method === 'GET') {
      const profile = await profiles.findOne({ id: userId });
      
      // Get user role
      const roles = db.collection('user_roles');
      const userRole = await roles.findOne({ user_id: userId });
      
      return new Response(
        JSON.stringify({
          ...profile,
          role: userRole?.role || 'user'
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    if (req.method === 'POST' || req.method === 'PUT') {
      const body = await req.json();
      
      await profiles.updateOne(
        { id: userId },
        { 
          $set: { 
            ...body,
            id: userId,
            updated_at: new Date().toISOString()
          }
        },
        { upsert: true }
      );

      const profile = await profiles.findOne({ id: userId });
      
      // Get user role
      const roles = db.collection('user_roles');
      const userRole = await roles.findOne({ user_id: userId });
      
      return new Response(
        JSON.stringify({
          ...profile,
          role: userRole?.role || 'user'
        }),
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
