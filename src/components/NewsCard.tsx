import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Volume2, FileText, Share2, Clock } from "lucide-react";

interface NewsCardProps {
  id: string;
  title: string;
  summary: string;
  source: string;
  category: string;
  imageUrl: string;
  publishedAt: string;
  readTime: number;
  onClick: () => void;
}

export const NewsCard = ({
  title,
  summary,
  source,
  category,
  imageUrl,
  publishedAt,
  readTime,
  onClick,
}: NewsCardProps) => {
  return (
    <Card
      className="group overflow-hidden bg-gradient-card border-border hover:border-accent transition-all duration-300 cursor-pointer hover:shadow-accent animate-slide-up"
      onClick={onClick}
    >
      <div className="relative h-48 overflow-hidden">
        <img
          src={imageUrl}
          alt={title}
          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
        />
        <div className="absolute top-3 left-3">
          <Badge className="bg-accent text-accent-foreground font-medium">
            {category}
          </Badge>
        </div>
      </div>

      <div className="p-5 space-y-3">
        <h3 className="text-xl font-bold text-foreground line-clamp-2 group-hover:text-accent transition-colors">
          {title}
        </h3>

        <p className="text-sm text-muted-foreground line-clamp-3">{summary}</p>

        <div className="flex items-center justify-between pt-3 border-t border-border">
          <div className="flex items-center gap-3 text-xs text-muted-foreground">
            <span className="font-medium text-foreground">{source}</span>
            <span>•</span>
            <span>{publishedAt}</span>
            <span>•</span>
            <div className="flex items-center gap-1">
              <Clock className="w-3 h-3" />
              <span>{readTime} min</span>
            </div>
          </div>
        </div>

        <div className="flex gap-2 pt-2">
          <Button
            size="sm"
            variant="outline"
            className="flex-1 border-accent text-accent hover:bg-accent hover:text-accent-foreground"
            onClick={(e) => {
              e.stopPropagation();
              // Handle TTS
            }}
          >
            <Volume2 className="w-4 h-4 mr-1" />
            Listen
          </Button>
          <Button
            size="sm"
            variant="outline"
            className="flex-1 border-accent text-accent hover:bg-accent hover:text-accent-foreground"
            onClick={(e) => {
              e.stopPropagation();
              // Handle summarize
            }}
          >
            <FileText className="w-4 h-4 mr-1" />
            Summarize
          </Button>
          <Button
            size="sm"
            variant="ghost"
            className="text-muted-foreground hover:text-accent"
            onClick={(e) => {
              e.stopPropagation();
              // Handle share
            }}
          >
            <Share2 className="w-4 h-4" />
          </Button>
        </div>
      </div>
    </Card>
  );
};
