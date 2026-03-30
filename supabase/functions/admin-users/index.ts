import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { MongoClient } from "npm:mongodb";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// Helper function to check if user is admin
async function isUserAdmin(userId: string, rolesCollection: any): Promise<boolean> {
  const userRole = await rolesCollection.findOne({ user_id: userId });
  return userRole?.role === 'admin';
}

serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  const client = new MongoClient(Deno.env.get('MONGODB_URI')!);

  try {
    await client.connect();
    const db = client.db();
    const profiles = db.collection('profiles');
    const roles = db.collection('user_roles');

    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      throw new Error('No authorization header');
    }

    const token = authHeader.replace('Bearer ', '');
    const payload = JSON.parse(atob(token.split('.')[1]));
    const requestUserId = payload.sub;

    // Check if requester is admin
    const isAdmin = await isUserAdmin(requestUserId, roles);
    if (!isAdmin) {
      return new Response(
        JSON.stringify({ error: 'Unauthorized: Admin access required' }),
        { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // GET all users
    if (req.method === 'GET') {
      const allUsers = await profiles.find({}).toArray();
      
      // Get roles for each user
      const usersWithRoles = await Promise.all(
        allUsers.map(async (user) => {
          const userRole = await roles.findOne({ user_id: user.id });
          return {
            ...user,
            role: userRole?.role || 'user'
          };
        })
      );

      return new Response(
        JSON.stringify(usersWithRoles),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // UPDATE user
    if (req.method === 'PUT') {
      const body = await req.json();
      const { userId, ...updateData } = body;

      if (!userId) {
        throw new Error('User ID is required');
      }

      // Update profile
      await profiles.updateOne(
        { id: userId },
        { 
          $set: { 
            ...updateData,
            updated_at: new Date().toISOString()
          }
        }
      );

      // Update role if provided
      if (updateData.role) {
        await roles.updateOne(
          { user_id: userId },
          { 
            $set: { 
              role: updateData.role,
              updated_at: new Date().toISOString()
            }
          },
          { upsert: true }
        );
      }

      const updatedUser = await profiles.findOne({ id: userId });
      const userRole = await roles.findOne({ user_id: userId });

      return new Response(
        JSON.stringify({
          ...updatedUser,
          role: userRole?.role || 'user'
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // DELETE user
    if (req.method === 'DELETE') {
      const url = new URL(req.url);
      const userId = url.searchParams.get('userId');

      if (!userId) {
        throw new Error('User ID is required');
      }

      // Prevent admin from deleting themselves
      if (userId === requestUserId) {
        return new Response(
          JSON.stringify({ error: 'Cannot delete your own account' }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      await profiles.deleteOne({ id: userId });
      await roles.deleteOne({ user_id: userId });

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
    console.error('Error in admin-users:', error);
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } finally {
    await client.close();
  }
});
