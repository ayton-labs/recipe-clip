import { Button } from './ui/button';
import { Badge } from './ui/badge';
import { 
  ExternalLink, 
  Trash2, 
  Download, 
  Copy, 
  Clock, 
  Users, 
  ArrowLeft,
  Lock
} from 'lucide-react';

// Interface to match the LovableRecipe type from App.tsx
interface Recipe {
  id: string;
  title: string;
  url: string;
  domain?: string;
  favicon?: string;
  thumbnail?: string;
  cookTime: string;
  prepTime?: string;
  totalTime?: string;
  servings: number;
  ingredients: string[];
  instructions: string[];
  savedAt: Date | null;
}

type Plan = 'free' | 'pro';

interface RecipeDetailViewProps {
  recipe: Recipe;
  plan: Plan;
  onBack: () => void;
  onDelete: (id: string) => void;
  onCopy: (recipe: Recipe) => void;
  onExport: (recipe: Recipe) => boolean;
  onUpgrade: () => void;
}

export function RecipeDetailView({ 
  recipe, 
  plan, 
  onBack, 
  onDelete, 
  onCopy, 
  onExport, 
  onUpgrade 
}: RecipeDetailViewProps) {
  const handleExport = () => {
    const success = onExport(recipe);
    if (!success) {
      onUpgrade();
    }
  };

  return (
    <div className="space-y-6">
      {/* Header with back button */}
      <div className="flex items-center gap-2">
        <Button variant="ghost" size="sm" onClick={onBack} className="text-muted-foreground hover:text-foreground">
          <ArrowLeft className="w-4 h-4" />
        </Button>
        <div className="text-sm text-muted-foreground">Back to Library</div>
      </div>

      {/* Recipe Header */}
      <div className="space-y-3">
        <h1 className="text-2xl font-bold leading-tight text-foreground">{recipe.title}</h1>
        
        {/* Source info */}
        <div className="flex items-center gap-3 text-sm text-muted-foreground">
          <span className="text-lg">{recipe.favicon}</span>
          <span className="font-medium">{recipe.domain}</span>
          {recipe.savedAt && (
            <Badge variant="outline" className="text-xs">
              {recipe.savedAt.toLocaleDateString('en-GB')}
            </Badge>
          )}
        </div>

        {/* Meta info */}
        <div className="flex items-center gap-6 text-sm text-muted-foreground">
          <div className="flex items-center gap-1.5">
            <Clock className="w-4 h-4" />
            <span>{recipe.totalTime || recipe.cookTime}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <Users className="w-4 h-4" />
            <span>{recipe.servings} servings</span>
          </div>
        </div>
        
        {/* Colorful gradient streak */}
        <div className="gradient-streak w-20 h-1"></div>
      </div>

      {/* Action Buttons */}
      <div className="flex gap-2">
        <Button 
          variant="outline" 
          size="sm"
          onClick={() => window.open(recipe.url, '_blank')}
          className="flex-1 hover:bg-accent hover:text-accent-foreground"
        >
          <ExternalLink className="w-4 h-4 mr-2" />
          Open Source
        </Button>
        <Button 
          variant="outline" 
          size="sm"
          onClick={() => onCopy(recipe)}
          className="hover:bg-accent hover:text-accent-foreground"
        >
          <Copy className="w-4 h-4" />
        </Button>
        <Button 
          variant="outline" 
          size="sm"
          onClick={handleExport}
          className="relative hover:bg-accent hover:text-accent-foreground"
        >
          {plan === 'free' && (
            <Lock className="w-3 h-3 absolute -top-1 -right-1 text-warning bg-background rounded-full p-0.5" />
          )}
          <Download className="w-4 h-4" />
        </Button>
        <Button 
          variant="destructive" 
          size="sm"
          onClick={() => onDelete(recipe.id)}
          className="hover:bg-destructive/90"
        >
          <Trash2 className="w-4 h-4" />
        </Button>
      </div>

      {/* Ingredients */}
      <div className="space-y-3">
        <div className="flex items-center gap-2">
          <h2 className="text-lg font-semibold text-foreground">Ingredients</h2>
          <div className="gradient-accent w-6 h-0.5 rounded-full"></div>
        </div>
        <ul className="space-y-2">
          {recipe.ingredients.map((ingredient: string, index: number) => (
            <li key={index} className="text-sm flex items-start gap-3">
              <div className="w-2 h-2 bg-herb-green rounded-full mt-1.5 flex-shrink-0"></div>
              <span className="leading-relaxed">{ingredient}</span>
            </li>
          ))}
        </ul>
      </div>

      {/* Instructions */}
      <div className="space-y-3">
        <div className="flex items-center gap-2">
          <h2 className="text-lg font-semibold text-foreground">Instructions</h2>
          <div className="gradient-accent w-6 h-0.5 rounded-full"></div>
        </div>
        <ol className="space-y-3">
          {recipe.instructions.map((instruction: string, index: number) => (
            <li key={index} className="text-sm flex gap-3">
              <Badge variant="secondary" className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-medium flex-shrink-0 bg-secondary text-secondary-foreground">
                {index + 1}
              </Badge>
              <span className="pt-1 leading-relaxed">{instruction}</span>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}