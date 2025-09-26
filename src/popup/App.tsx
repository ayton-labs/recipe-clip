import React, { useState, useEffect } from 'react';
import { Card } from './components/ui/card';
import { Button } from './components/ui/button';
import { Input } from './components/ui/input';
import { Badge } from './components/ui/badge';
import { 
  BookmarkIcon, 
  SearchIcon, 
  Clock, 
  Users, 
  Download,
  Copy,
  AlertCircle,
  ExternalLink,
  Menu,
  FileDown,
  FileUp
} from 'lucide-react';
import { 
  DropdownMenu, 
  DropdownMenuContent, 
  DropdownMenuItem, 
  DropdownMenuTrigger 
} from './components/ui/dropdown-menu';
import { RecipeDetailView } from './components/RecipeDetailView';
import { ConstrainedUpgradeModal } from './components/ConstrainedUpgradeModal';
import { PopupPortalProvider } from './components/PopupPortalProvider';
import { useToast } from './hooks/use-toast';
import { Toaster } from './components/ui/toaster';

// Import our lib functions
import { extractFromActiveTab } from './api';
import { getRecipes, saveOrUpdateRecipe, deleteRecipe as deleteRecipeStorage } from '../lib/storage';
import { normalizeUrl, deriveSource } from '../lib/url';
import { track } from '../lib/analytics';
import { printRecipe } from '../lib/pdf';
import type { Recipe } from '../types/recipe';

type Plan = 'free' | 'pro';
type ActiveView = 'recipe' | 'library' | 'detail';

// Convert our Recipe type to match the component's expected interface
interface LovableRecipe {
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

const App = () => {
  const { toast } = useToast();
  const [plan, setPlan] = useState<Plan>('free');
  const [activeView, setActiveView] = useState<ActiveView>('recipe');
  const [currentRecipe, setCurrentRecipe] = useState<LovableRecipe | null>(null);
  const [extracting, setExtracting] = useState(false);
  const [savedRecipes, setSavedRecipes] = useState<LovableRecipe[]>([]);
  const [selectedRecipe, setSelectedRecipe] = useState<LovableRecipe | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [showUpgrade, setShowUpgrade] = useState(false);

  const maxRecipes = plan === 'free' ? 10 : Infinity;

  // Load saved recipes on mount
  useEffect(() => {
    loadSavedRecipes();
  }, []);

  // Extract recipe when Recipe tab is mounted
  useEffect(() => {
    if (activeView === 'recipe') {
      extractRecipe();
    }
  }, [activeView]);

  const loadSavedRecipes = async () => {
    try {
      const recipes = await getRecipes();
      const lovableRecipes = recipes.map(convertToLovableRecipe);
      setSavedRecipes(lovableRecipes);
    } catch (error) {
      console.error('Failed to load recipes:', error);
    }
  };

  const convertToLovableRecipe = (recipe: Recipe): LovableRecipe => ({
    id: recipe.id,
    title: recipe.title,
    url: recipe.url,
    domain: recipe.source,
    favicon: '🍽️', // Default favicon
    thumbnail: recipe.image,
    cookTime: recipe.time?.cook || '',
    prepTime: recipe.time?.prep,
    totalTime: recipe.time?.total,
    servings: recipe.servings ? parseInt(recipe.servings) : 0,
    ingredients: recipe.ingredients,
    instructions: recipe.instructions,
    savedAt: new Date(recipe.savedAt)
  });

  const convertFromLovableRecipe = (lovableRecipe: LovableRecipe): Recipe => ({
    id: lovableRecipe.id,
    title: lovableRecipe.title,
    url: lovableRecipe.url,
    source: lovableRecipe.domain || deriveSource(lovableRecipe.url),
    ingredients: lovableRecipe.ingredients,
    instructions: lovableRecipe.instructions,
    time: {
      prep: lovableRecipe.prepTime,
      cook: lovableRecipe.cookTime,
      total: lovableRecipe.totalTime
    },
    servings: lovableRecipe.servings?.toString(),
    image: lovableRecipe.thumbnail,
    savedAt: lovableRecipe.savedAt?.getTime() || Date.now()
  });

  const extractRecipe = async () => {
    setExtracting(true);
    try {
      const extracted = await extractFromActiveTab();
      if (extracted && extracted.title) {
        const lovableRecipe: LovableRecipe = {
          id: 'current',
          title: extracted.title,
          url: extracted.url || window.location.href,
          domain: extracted.source || deriveSource(extracted.url || window.location.href),
          favicon: '🍽️',
          thumbnail: extracted.image,
          cookTime: extracted.time?.cook || '',
          prepTime: extracted.time?.prep,
          totalTime: extracted.time?.total,
          servings: extracted.servings ? parseInt(extracted.servings) : 0,
          ingredients: extracted.ingredients || [],
          instructions: extracted.instructions || [],
          savedAt: null
        };
        setCurrentRecipe(lovableRecipe);
        track('extract_success', { source: lovableRecipe.domain });
      } else {
        track('extract_fallback');
        // Set a fallback recipe for demo
        setCurrentRecipe({
          id: 'current',
          title: 'Recipe not found',
          url: window.location.href,
          domain: deriveSource(window.location.href),
          favicon: '❓',
          cookTime: '',
          servings: 0,
          ingredients: [],
          instructions: [],
          savedAt: null
        });
      }
    } catch (error) {
      track('extract_fail', { error: error?.toString() });
      console.error('Recipe extraction failed:', error);
      toast({
        title: "Extraction failed",
        description: "Could not extract recipe from this page.",
        variant: "destructive",
      });
    } finally {
      setExtracting(false);
    }
  };

  const handleSaveRecipe = async () => {
    if (!currentRecipe) return;

    track('save_click', { source: currentRecipe.domain });

    // Check free limit
    if (plan === 'free' && savedRecipes.length >= maxRecipes) {
      track('paywall_show', { trigger: 'save_limit' });
      setShowUpgrade(true);
      return;
    }

    try {
      const recipeToSave = convertFromLovableRecipe(currentRecipe);
      recipeToSave.id = `recipe_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      recipeToSave.url = normalizeUrl(recipeToSave.url);

      const result = await saveOrUpdateRecipe(recipeToSave);
      
      if (result === 'created') {
        track('save_success', { source: currentRecipe.domain });
        toast({
          title: "Recipe saved!",
          description: `"${currentRecipe.title}" added to your library.`,
        });
      } else {
        track('duplicate_update', { source: currentRecipe.domain });
        toast({
          title: "Recipe updated!",
          description: `"${currentRecipe.title}" was already saved and has been updated.`,
        });
      }

      await loadSavedRecipes();
    } catch (error) {
      console.error('Save failed:', error);
      toast({
        title: "Save failed",
        description: "Could not save recipe. Please try again.",
        variant: "destructive",
      });
    }
  };

  const handleCopy = (recipe: LovableRecipe) => {
    const text = `${recipe.title}\n\nIngredients:\n${recipe.ingredients.map(i => `• ${i}`).join('\n')}\n\nInstructions:\n${recipe.instructions.map((inst, idx) => `${idx + 1}. ${inst}`).join('\n')}`;
    
    navigator.clipboard.writeText(text).then(() => {
      toast({
        title: "Copied!",
        description: "Recipe copied to clipboard.",
      });
    }).catch(() => {
      toast({
        title: "Copy failed",
        description: "Could not copy to clipboard.",
        variant: "destructive",
      });
    });
  };

  const handleExport = (recipe: LovableRecipe): boolean => {
    if (plan === 'free') {
      track('paywall_show', { trigger: 'export_pdf' });
      return false; // This will trigger upgrade modal
    }
    
    const fullRecipe = convertFromLovableRecipe(recipe);
    printRecipe(fullRecipe);
    track('export_pdf', { source: recipe.domain });
    return true;
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteRecipeStorage(id);
      await loadSavedRecipes();
      
      if (selectedRecipe?.id === id) {
        setSelectedRecipe(null);
        setActiveView('library');
      }
      
      toast({
        title: "Recipe deleted",
        description: "Recipe removed from your library.",
      });
    } catch (error) {
      console.error('Delete failed:', error);
      toast({
        title: "Delete failed",
        description: "Could not delete recipe.",
        variant: "destructive",
      });
    }
  };

  const handleRecipeClick = (recipe: LovableRecipe) => {
    setSelectedRecipe(recipe);
    setActiveView('detail');
  };

  const handleBackToLibrary = () => {
    setSelectedRecipe(null);
    setActiveView('library');
  };

  const filteredRecipes = savedRecipes.filter(recipe => 
    recipe.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    recipe.ingredients.some(ingredient => 
      ingredient.toLowerCase().includes(searchQuery.toLowerCase())
    )
  );

  const isRecipeSaved = currentRecipe && savedRecipes.some(recipe => 
    normalizeUrl(recipe.url) === normalizeUrl(currentRecipe.url)
  );

  return (
    <PopupPortalProvider>
      <div className="popup-container bg-card mx-auto my-8">
      {/* Header */}
      <div className="p-4 border-b bg-gradient-to-r from-primary/5 to-accent/5">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
              <BookmarkIcon className="w-5 h-5 text-primary-foreground" />
            </div>
            <h1 className="text-lg font-bold text-foreground">RecipeClip</h1>
            <Badge variant="outline" className="text-xs capitalize">
              {plan}
            </Badge>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="sm"
              className="text-xs"
              onClick={() => setPlan(plan === 'free' ? 'pro' : 'free')}
            >
              Toggle Plan
            </Button>
            <Button
              variant="ghost"
              size="sm"
              className="text-xs cursor-pointer hover:underline"
              onClick={() => setShowUpgrade(true)}
            >
              {savedRecipes.length}/{maxRecipes === Infinity ? '∞' : maxRecipes} saved
            </Button>
          </div>
        </div>
        
        {/* Signature gradient streak */}
        <div className="gradient-streak w-16 mb-3"></div>
        
        {/* Navigation */}
        <div className="flex gap-2">
          <Button
            variant={activeView === 'recipe' ? 'default' : 'secondary'}
            size="sm"
            onClick={() => setActiveView('recipe')}
            className="flex-1"
            disabled={activeView === 'detail'}
          >
            Recipe
          </Button>
          <Button
            variant={activeView === 'library' || activeView === 'detail' ? 'default' : 'secondary'}
            size="sm"
            onClick={() => setActiveView('library')}
            className="flex-1"
          >
            Library ({savedRecipes.length})
          </Button>
        </div>
      </div>

      {/* Content */}
      <div className="p-4 h-[520px] overflow-y-auto">
        {activeView === 'recipe' && (
          <div className="space-y-4">
            {extracting ? (
              <div className="text-center py-8">
                <div className="animate-spin w-6 h-6 border-2 border-primary border-t-transparent rounded-full mx-auto mb-3"></div>
                <p className="text-sm text-muted-foreground">Extracting recipe...</p>
              </div>
            ) : currentRecipe ? (
              <>
                {/* Recipe Card */}
                <Card className="p-6 recipe-card-main">
                  <div className="space-y-4">
                    {/* Title and Source */}
                    <div>
                      <h3 className="font-semibold text-lg leading-tight mb-1">{currentRecipe.title}</h3>
                      <div className="flex items-center gap-2 text-sm text-muted-foreground">
                        <span>{currentRecipe.favicon}</span>
                        <span>{currentRecipe.domain}</span>
                      </div>
                    </div>

                    {/* Meta info */}
                    {(currentRecipe.cookTime || currentRecipe.servings > 0) && (
                      <div className="flex gap-4 text-sm text-muted-foreground">
                        {currentRecipe.cookTime && (
                          <div className="flex items-center gap-1">
                            <Clock className="w-4 h-4" />
                            {currentRecipe.cookTime}
                          </div>
                        )}
                        {currentRecipe.servings > 0 && (
                          <div className="flex items-center gap-1">
                            <Users className="w-4 h-4" />
                            {currentRecipe.servings} servings
                          </div>
                        )}
                      </div>
                    )}

                    {/* Ingredients preview */}
                    {currentRecipe.ingredients.length > 0 && (
                      <div>
                        <h4 className="font-medium mb-2">Ingredients ({currentRecipe.ingredients.length})</h4>
                        <div className="text-sm text-muted-foreground space-y-1">
                          {currentRecipe.ingredients.slice(0, 3).map((ingredient, idx) => (
                            <div key={idx}>• {ingredient}</div>
                          ))}
                          {currentRecipe.ingredients.length > 3 && (
                            <div className="text-xs">+ {currentRecipe.ingredients.length - 3} more...</div>
                          )}
                        </div>
                      </div>
                    )}

                    {/* Actions */}
                    <div className="flex gap-2 pt-2">
                      <Button
                        onClick={handleSaveRecipe}
                        className="flex-1"
                        disabled={isRecipeSaved}
                      >
                        <BookmarkIcon className="w-4 h-4 mr-2" />
                        {isRecipeSaved ? 'Saved' : 'Save Recipe'}
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleCopy(currentRecipe)}
                      >
                        <Copy className="w-4 h-4" />
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          if (!handleExport(currentRecipe)) {
                            setShowUpgrade(true);
                          }
                        }}
                      >
                        <Download className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                </Card>
              </>
            ) : (
              <div className="text-center py-8">
                <AlertCircle className="w-12 h-12 text-muted-foreground mx-auto mb-3" />
                <p className="text-sm text-muted-foreground">No recipe found on this page</p>
              </div>
            )}
          </div>
        )}

        {activeView === 'library' && (
          <div className="space-y-4">
            {/* Search */}
            <div className="relative">
              <SearchIcon className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="Search recipes or ingredients..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
              />
            </div>

            {/* Search Results Info */}
            {searchQuery && (
              <p className="text-sm text-muted-foreground">
                Results for "{searchQuery}" ({filteredRecipes.length})
              </p>
            )}

            {/* Recipes List */}
            <div className="space-y-3">
              {filteredRecipes.length === 0 ? (
                <div className="text-center py-8">
                  <BookmarkIcon className="w-12 h-12 text-muted-foreground mx-auto mb-3" />
                  <p className="text-sm text-muted-foreground">
                    {searchQuery ? 'No recipes match your search' : 'No saved recipes yet'}
                  </p>
                </div>
              ) : (
                filteredRecipes.map((recipe) => (
                  <Card 
                    key={recipe.id} 
                    className="p-4 cursor-pointer recipe-card"
                    onClick={() => handleRecipeClick(recipe)}
                  >
                    <div className="flex gap-3">
                      {recipe.thumbnail && (
                        <img 
                          src={recipe.thumbnail} 
                          alt={recipe.title}
                          className="w-16 h-16 object-cover rounded-lg"
                        />
                      )}
                      <div className="flex-1 min-w-0">
                        <h4 className="font-medium truncate">{recipe.title}</h4>
                        <div className="flex items-center gap-2 text-sm text-muted-foreground mt-1">
                          <span>{recipe.favicon}</span>
                          <span>{recipe.domain}</span>
                        </div>
                        <div className="flex items-center gap-4 text-xs text-muted-foreground mt-2">
                          {recipe.cookTime && (
                            <div className="flex items-center gap-1">
                              <Clock className="w-3 h-3" />
                              {recipe.cookTime}
                            </div>
                          )}
                          {recipe.servings > 0 && (
                            <div className="flex items-center gap-1">
                              <Users className="w-3 h-3" />
                              {recipe.servings}
                            </div>
                          )}
                          {recipe.savedAt && (
                            <span>Saved {recipe.savedAt.toLocaleDateString()}</span>
                          )}
                        </div>
                      </div>
                    </div>
                  </Card>
                ))
              )}
            </div>
          </div>
        )}

        {activeView === 'detail' && selectedRecipe && (
          <RecipeDetailView
            recipe={selectedRecipe}
            plan={plan}
            onBack={handleBackToLibrary}
            onDelete={handleDelete}
            onCopy={handleCopy}
            onExport={handleExport}
            onUpgrade={() => setShowUpgrade(true)}
          />
        )}
      </div>

        {/* Upgrade Modal */}
        <ConstrainedUpgradeModal 
          open={showUpgrade} 
          onOpenChange={setShowUpgrade}
        />

        <Toaster />
      </div>
    </PopupPortalProvider>
  );
};

export default App;
