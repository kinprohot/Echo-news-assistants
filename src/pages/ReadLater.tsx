import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { User } from "@supabase/supabase-js";
import { NewsCard } from "@/components/NewsCard";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Bookmark } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface ReadLaterArticle {
  id: string;
  article_data: any;
  created_at: string;
}

const ReadLater = () => {
  const [user, setUser] = useState<User | null>(null);
  const [readLaterArticles, setReadLaterArticles] = useState<ReadLaterArticle[]>([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();
  const { toast } = useToast();

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (!session) {
        navigate("/auth");
      } else {
        setUser(session.user);
      }
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      setUser(session?.user ?? null);
      if (!session) {
        navigate("/auth");
      }
    });

    return () => subscription.unsubscribe();
  }, [navigate]);

  useEffect(() => {
    if (user) {
      fetchReadLaterArticles();
    }
  }, [user]);

  const fetchReadLaterArticles = async () => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) throw new Error('No session');

      const { data, error } = await supabase.functions.invoke('read-later-articles', {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${session.access_token}`
        }
      });

      if (error) throw error;
      setReadLaterArticles(data || []);
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleRemove = async (articleId: string) => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) throw new Error('No session');

      const { error } = await supabase.functions.invoke('read-later-articles', {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${session.access_token}`
        }
      });

      if (error) throw error;
      setReadLaterArticles(readLaterArticles.filter(a => a.article_data.id !== articleId));
      toast({ title: "Removed from read later" });
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#1E2A5D] via-[#3D4A8D] to-[#1E2A5D]">
      <header className="bg-background/95 backdrop-blur-sm shadow-elegant sticky top-0 z-50 border-b border-border/50">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="icon" onClick={() => navigate("/")}>
              <ArrowLeft className="h-5 w-5" />
            </Button>
            <div className="flex items-center gap-2">
              <Bookmark className="h-6 w-6 text-accent fill-accent" />
              <h1 className="text-2xl font-bold">Read Later</h1>
            </div>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        {loading ? (
          <div className="text-center text-muted-foreground">Loading...</div>
        ) : readLaterArticles.length === 0 ? (
          <div className="text-center py-12">
            <Bookmark className="h-16 w-16 mx-auto mb-4 text-muted-foreground" />
            <p className="text-xl text-muted-foreground">No articles saved for later</p>
            <p className="text-sm text-muted-foreground mt-2">Save articles to read them later!</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {readLaterArticles.map((article) => (
              <NewsCard
                key={article.id}
                {...article.article_data}
                onClick={() => {}}
              />
            ))}
          </div>
        )}
      </main>
    </div>
  );
};

export default ReadLater;
