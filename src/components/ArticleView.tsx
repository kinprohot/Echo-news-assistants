import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Volume2, FileText, ArrowLeft, Share2, Bookmark } from "lucide-react";
import { ScrollArea } from "@/components/ui/scroll-area";

interface ArticleViewProps {
  article: {
    id: string;
    title: string;
    content: string;
    summary: string;
    source: string;
    category: string;
    imageUrl: string;
    publishedAt: string;
    author: string;
  };
  onBack: () => void;
}

export const ArticleView = ({ article, onBack }: ArticleViewProps) => {
  return (
    <div className="min-h-screen bg-gradient-primary">
      <div className="sticky top-0 z-10 bg-background/95 backdrop-blur-sm border-b border-border">
        <div className="container max-w-4xl mx-auto px-4 py-4 flex items-center justify-between">
          <Button
            variant="ghost"
            size="sm"
            onClick={onBack}
            className="text-foreground hover:text-accent"
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Feed
          </Button>
          <div className="flex gap-2">
            <Button
              size="sm"
              className="bg-accent text-accent-foreground hover:bg-accent-secondary"
            >
              <Volume2 className="w-4 h-4 mr-2" />
              Listen
            </Button>
            <Button
              size="sm"
              className="bg-accent text-accent-foreground hover:bg-accent-secondary"
            >
              <FileText className="w-4 h-4 mr-2" />
              Summarize
            </Button>
          </div>
        </div>
      </div>

      <ScrollArea className="h-[calc(100vh-73px)]">
        <article className="container max-w-4xl mx-auto px-4 py-8">
          <div className="space-y-6">
            <div className="space-y-4">
              <Badge className="bg-accent text-accent-foreground">
                {article.category}
              </Badge>
              <h1 className="text-4xl md:text-5xl font-bold text-foreground leading-tight">
                {article.title}
              </h1>
              <div className="flex items-center gap-4 text-sm text-muted-foreground">
                <span className="font-medium text-foreground">{article.source}</span>
                <span>•</span>
                <span>{article.author}</span>
                <span>•</span>
                <span>{article.publishedAt}</span>
              </div>
            </div>

            <div className="relative h-[400px] rounded-xl overflow-hidden">
              <img
                src={article.imageUrl}
                alt={article.title}
                className="w-full h-full object-cover"
              />
            </div>

            <div className="bg-card border border-accent/30 rounded-xl p-6 space-y-3">
              <h3 className="text-lg font-semibold text-accent flex items-center gap-2">
                <FileText className="w-5 h-5" />
                AI Summary
              </h3>
              <p className="text-foreground leading-relaxed">{article.summary}</p>
            </div>

            <div className="prose prose-invert max-w-none">
              <div
                className="text-foreground leading-relaxed space-y-4"
                dangerouslySetInnerHTML={{ __html: article.content }}
              />
            </div>

            <div className="flex gap-3 pt-6 border-t border-border">
              <Button
                variant="outline"
                className="flex-1 border-accent text-accent hover:bg-accent hover:text-accent-foreground"
              >
                <Share2 className="w-4 h-4 mr-2" />
                Share Article
              </Button>
              <Button
                variant="outline"
                className="flex-1 border-accent text-accent hover:bg-accent hover:text-accent-foreground"
              >
                <Bookmark className="w-4 h-4 mr-2" />
                Save for Later
              </Button>
            </div>
          </div>
        </article>
      </ScrollArea>
    </div>
  );
};
