import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { User as UserType } from "@supabase/supabase-js";
import { NewsCard } from "@/components/NewsCard";
import { ArticleView } from "@/components/ArticleView";
import { AudioPlayer } from "@/components/AudioPlayer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Search, Sparkles, Heart, Bookmark, User, Menu, MessageSquare } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import heroBanner from "@/assets/hero-banner.jpg";

interface Article {
  id: string;
  title: string;
  description: string;
  image: string;
  category: string;
  date: string;
  source: string;
  url: string;
  content: string;
  author: string;
}

const Index = () => {
  const [user, setUser] = useState<UserType | null>(null);
  const [articles, setArticles] = useState<Article[]>([]);
  const [selectedArticle, setSelectedArticle] = useState<string | null>(null);
  const [showAudioPlayer, setShowAudioPlayer] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();
  const { toast } = useToast();

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      setUser(session?.user ?? null);
    });

    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    fetchNews();
  }, [selectedCategory]);

  const fetchNews = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke('news-aggregator', {
        body: {
          category: selectedCategory,
          language: 'en'
        }
      });

      if (error) throw error;
      setArticles(data.articles || []);
    } catch (error: any) {
      console.error("Error fetching news:", error);
      toast({
        title: "Error loading news",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const categories = ["all", "technology", "health", "environment", "science", "sports", "business", "entertainment"];

  const currentArticle = articles.find((a) => a.id === selectedArticle);

  if (selectedArticle && currentArticle) {
    return (
      <>
        <ArticleView 
          article={{
            ...currentArticle,
            imageUrl: currentArticle.image,
            publishedAt: new Date(currentArticle.date).toLocaleDateString(),
            summary: currentArticle.description
          }} 
          onBack={() => setSelectedArticle(null)} 
        />
        {showAudioPlayer && (
          <AudioPlayer
            articleTitle={currentArticle.title}
            onClose={() => setShowAudioPlayer(false)}
          />
        )}
      </>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-primary">
      {/* Header */}
      <header className="sticky top-0 z-40 bg-background/95 backdrop-blur-sm border-b border-border">
        <div className="container max-w-7xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-2">
                <Sparkles className="w-8 h-8 text-accent animate-pulse-glow" />
                <h1 className="text-2xl font-bold text-foreground">
                  Echo<span className="text-accent">Feeds</span>
                </h1>
              </div>
            </div>

            <div className="hidden md:flex flex-1 max-w-2xl mx-8">
              <div className="relative w-full">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                <Input
                  placeholder="Search news, topics, or sources..."
                  className="pl-10 bg-muted border-border focus:border-accent"
                />
              </div>
            </div>

            <div className="flex items-center gap-2">
              {user ? (
                <>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="text-foreground hover:text-accent hidden md:flex"
                    onClick={() => navigate("/chat")}
                  >
                    <MessageSquare className="w-5 h-5 mr-2" />
                    AI Chat
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="text-foreground hover:text-accent hidden md:flex"
                    onClick={() => navigate("/liked")}
                  >
                    <Heart className="w-5 h-5 mr-2" />
                    Liked
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="text-foreground hover:text-accent hidden md:flex"
                    onClick={() => navigate("/read-later")}
                  >
                    <Bookmark className="w-5 h-5 mr-2" />
                    Read Later
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="text-foreground hover:text-accent"
                    onClick={() => navigate("/profile")}
                  >
                    <User className="w-5 h-5" />
                  </Button>
                </>
              ) : (
                <Button
                  size="sm"
                  variant="default"
                  className="bg-accent hover:bg-accent/90"
                  onClick={() => navigate("/auth")}
                >
                  Sign In
                </Button>
              )}
              <Button
                size="sm"
                variant="ghost"
                className="text-foreground hover:text-accent md:hidden"
              >
                <Menu className="w-5 h-5" />
              </Button>
            </div>
          </div>
        </div>
      </header>

      {/* Hero Banner */}
      <div className="relative h-[400px] overflow-hidden">
        <img
          src={heroBanner}
          alt="EchoFeeds AI News"
          className="w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-background via-background/50 to-transparent" />
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="text-center space-y-4 px-4">
            <Badge className="bg-accent text-accent-foreground text-sm px-4 py-1">
              Powered by AI
            </Badge>
            <h2 className="text-4xl md:text-6xl font-bold text-foreground animate-fade-in">
              Your Intelligent News Assistant
            </h2>
            <p className="text-xl text-muted-foreground max-w-2xl mx-auto animate-fade-in">
              Personalized summaries, multi-format content, and AI-powered insights
            </p>
          </div>
        </div>
      </div>

      {/* Categories */}
      <div className="sticky top-[73px] z-30 bg-background/95 backdrop-blur-sm border-b border-border">
        <div className="container max-w-7xl mx-auto px-4 py-4">
          <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide">
            {categories.map((category) => (
              <Button
                key={category}
                size="sm"
                variant={selectedCategory === category ? "default" : "outline"}
                onClick={() => setSelectedCategory(category)}
                className={
                  selectedCategory === category
                    ? "bg-accent text-accent-foreground hover:bg-accent-secondary whitespace-nowrap"
                    : "border-border text-foreground hover:border-accent whitespace-nowrap"
                }
              >
                {category.charAt(0).toUpperCase() + category.slice(1)}
              </Button>
            ))}
          </div>
        </div>
      </div>

      {/* News Feed */}
      <main className="container max-w-7xl mx-auto px-4 py-8">
        <div className="mb-6">
          <h3 className="text-2xl font-bold text-foreground mb-2">
            {selectedCategory === "all" ? "Latest News" : `${selectedCategory.charAt(0).toUpperCase() + selectedCategory.slice(1)} News`}
          </h3>
          <p className="text-muted-foreground">
            {loading ? "Loading..." : `${articles.length} articles • Updated continuously`}
          </p>
        </div>

        {loading ? (
          <div className="text-center py-12">
            <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-accent"></div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {articles.map((article, index) => (
              <div
                key={article.id}
                style={{ animationDelay: `${index * 100}ms` }}
              >
                <NewsCard
                  id={article.id}
                  title={article.title}
                  summary={article.description}
                  source={article.source}
                  category={article.category}
                  imageUrl={article.image}
                  publishedAt={new Date(article.date).toLocaleDateString()}
                  readTime={Math.ceil(article.content.split(' ').length / 200)}
                  onClick={() => setSelectedArticle(article.id)}
                />
              </div>
            ))}
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-border mt-16">
        <div className="container max-w-7xl mx-auto px-4 py-8">
          <div className="flex flex-col md:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <Sparkles className="w-6 h-6 text-accent" />
              <span className="text-sm text-muted-foreground">
                © 2024 EchoFeeds. Powered by AI.
              </span>
            </div>
            <div className="flex gap-6 text-sm text-muted-foreground">
              <a href="#" className="hover:text-accent transition-colors">
                About
              </a>
              <a href="#" className="hover:text-accent transition-colors">
                Privacy
              </a>
              <a href="#" className="hover:text-accent transition-colors">
                Terms
              </a>
              <a href="#" className="hover:text-accent transition-colors">
                Contact
              </a>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default Index;
