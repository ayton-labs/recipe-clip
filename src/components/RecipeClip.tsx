import React, { useState, useEffect, useRef } from 'react';
import { Card } from '../popup/components/ui/card';
import { Button } from '../popup/components/ui/button';
import { Input } from '../popup/components/ui/input';
import { Badge } from '../popup/components/ui/badge';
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
} from '../popup/components/ui/dropdown-menu';
import { useRecipeClip, Recipe } from '../hooks/useRecipeClip';
import { RecipeDetailView } from '../popup/components/RecipeDetailView';
import { UpgradeModal } from './UpgradeModal';
import { track } from '../utils/analytics';

// Mock current recipe data
const mockCurrentRecipe: Recipe = {
  id: 'current',
  title: 'Creamy Garlic Tuscan Salmon',
  url: 'https://cafedelites.com/creamy-garlic-tuscan-salmon',
  domain: 'cafedelites.com',
  favicon: '🐟',
  thumbnail: undefined,
  cookTime: '15 mins',
  prepTime: '10 mins',
  totalTime: '25 mins',
  servings: 4,
  ingredients: [
    '4 salmon fillets (6 oz each)',
    '2 tablespoons olive oil',
    '4 cloves garlic, minced',
    '1 cup heavy cream',
    '1/2 cup sun-dried tomatoes, chopped',
    '3 cups fresh spinach',
    '1/2 cup parmesan cheese, grated',
    'Salt and pepper to taste',
    '1 teaspoon Italian seasoning'
  ],
  instructions: [
    'Season salmon fillets with salt, pepper, and Italian seasoning.',
    'Heat olive oil in a large skillet over medium-high heat.',
    'Add salmon fillets and cook for 4-5 minutes per side until golden. Remove and set aside.',
    'In the same skillet, add minced garlic and cook for 30 seconds.',
    'Pour in heavy cream and bring to a gentle simmer.',
    'Add sun-dried tomatoes and cook for 2-3 minutes.',
    'Add spinach and cook until wilted.',
    'Stir in parmesan cheese until melted.',
    'Return salmon to the skillet and simmer for 2-3 minutes.',
    'Serve immediately with your favorite sides.'
  ],
  savedAt: null
};

// Mock recipe detection state
const hasRecipeOnPage = true; // Would be determined by content script

export default function RecipeClip() {
  const [activeView, setActiveView] = useState<'recipe' | 'library' | 'detail'>('recipe');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedRecipe, setSelectedRecipe] = useState<Recipe | null>(null);
  const [showUpgrade, setShowUpgrade] = useState(false);
  const [currentRecipe] = useState(mockCurrentRecipe);
  
  const {
    plan,
    setPlan,
    savedRecipes,
    canSaveRecipe,
    maxRecipes,
    saveRecipe,
    deleteRecipe,
    copyRecipe,
    exportPDF,
    exportJSON,
    importJSON,
  } = useRecipeClip();

  const fileInputRef = useRef<HTMLInputElement>(null);

  const filteredRecipes = savedRecipes.filter(recipe =>
    recipe.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    recipe.ingredients.some(ingredient => 
      ingredient.toLowerCase().includes(searchQuery.toLowerCase())
    )
  );

  const handleSaveRecipe = () => {
    const success = saveRecipe(currentRecipe);
    if (!success) {
      setShowUpgrade(true);
    }
  };

  const handleRecipeClick = (recipe: Recipe) => {
    setSelectedRecipe(recipe);
    setActiveView('detail');
  };

  const handleBackToLibrary = () => {
    setSelectedRecipe(null);
    setActiveView('library');
  };

  const handleDelete = (id: string) => {
    deleteRecipe(id);
    if (selectedRecipe?.id === id) {
      handleBackToLibrary();
    }
  };

  const handleExport = (recipe: Recipe) => {
    const success = exportPDF(recipe);
    if (!success) {
      setShowUpgrade(true);
    }
    return success;
  };

  const isRecipeSaved = savedRecipes.some(recipe => recipe.title === currentRecipe.title);

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (activeView === 'library') {
        if (e.key === 'Escape') {
          setSearchQuery('');
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeView]);

  // Runtime check to confirm correct components are rendered
  console.log("RecipeClip popup using", require.resolve("../hooks/useRecipeClip"));

  return (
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
            onClick={() => activeView === 'detail' ? handleBackToLibrary() : setActiveView('library')}
            className="flex-1"
          >
            Library ({savedRecipes.length})
          </Button>
        </div>
      </div>

      {/* Content */}
      <div className="p-4 overflow-y-auto" style={{ height: 'calc(600px - 160px)' }}>
        {activeView === 'recipe' ? (
          <RecipeView 
            recipe={currentRecipe} 
            hasRecipe={hasRecipeOnPage}
            onSave={handleSaveRecipe}
            onCopy={copyRecipe}
            isSaved={isRecipeSaved}
          />
        ) : activeView === 'detail' && selectedRecipe ? (
          <RecipeDetailView
            recipe={selectedRecipe}
            plan={plan}
            onBack={handleBackToLibrary}
            onDelete={handleDelete}
            onCopy={copyRecipe}
            onExport={handleExport}
            onUpgrade={() => setShowUpgrade(true)}
          />
        ) : (
          <LibraryView 
            recipes={filteredRecipes}
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            onRecipeClick={handleRecipeClick}
            savedCount={savedRecipes.length}
            onExportJSON={exportJSON}
            onImportJSON={(file) => importJSON(file)}
            fileInputRef={fileInputRef}
          />
        )}
      </div>

      {/* Portal Container for Modals */}
      <div id="modal-portal-root"></div>

      {/* Upgrade Modal */}
      <UpgradeModal 
        open={showUpgrade} 
        onOpenChange={(open) => {
          setShowUpgrade(open);
          if (open) {
            track('paywall_show', { trigger: 'manual' });
          }
        }}
      />
    </div>
  );
}

function RecipeView({ 
  recipe, 
  hasRecipe, 
  onSave, 
  onCopy, 
  isSaved 
}: { 
  recipe: Recipe; 
  hasRecipe: boolean;
  onSave: () => void; 
  onCopy: (recipe: Recipe) => void;
  isSaved: boolean;
}) {
  if (!hasRecipe) {
    return (
      <div className="text-center py-12">
        <AlertCircle className="w-12 h-12 text-muted-foreground mx-auto mb-3" />
        <h3 className="font-semibold mb-2">Couldn't find a recipe here</h3>
        <p className="text-sm text-muted-foreground mb-4">
          Try another page?
        </p>
        <Button variant="outline" size="sm" onClick={() => onCopy(recipe)}>
          <Copy className="w-4 h-4 mr-2" />
          Copy Page Text
        </Button>
        <div className="gradient-streak w-16 mx-auto mt-4"></div>
      </div>
    );
  }

  return (
    <div className="space-y-4 animate-fade-in">
      {/* Recipe Header */}
      <div>
        <h2 className="text-xl font-bold mb-2">{recipe.title}</h2>
        
        {/* Source info */}
        <div className="flex items-center gap-2 text-sm text-muted-foreground mb-2">
          <span className="text-base">{recipe.favicon}</span>
          <span>{recipe.domain}</span>
        </div>

        {/* Meta info */}
        <div className="flex items-center gap-4 text-sm text-muted-foreground mb-3">
          <div className="flex items-center gap-1">
            <Clock className="w-4 h-4" />
            {recipe.totalTime || recipe.cookTime}
          </div>
          <div className="flex items-center gap-1">
            <Users className="w-4 h-4" />
            {recipe.servings} servings
          </div>
        </div>
        
        <div className="gradient-streak w-12 animate-slide-in"></div>
      </div>

      {/* Action Buttons */}
      <div className="flex gap-2">
        <Button 
          onClick={onSave}
          disabled={isSaved}
          className="flex-1 save-pop"
          variant={isSaved ? "secondary" : "default"}
        >
          <BookmarkIcon className="w-4 h-4 mr-2" />
          {isSaved ? 'Saved!' : 'Save Recipe'}
        </Button>
        <Button variant="outline" size="sm" onClick={() => onCopy(recipe)}>
          <Copy className="w-4 h-4" />
        </Button>
        <Button variant="outline" size="sm" onClick={() => window.open(recipe.url, '_blank')}>
          <ExternalLink className="w-4 h-4" />
        </Button>
      </div>

      {/* Ingredients */}
      <div>
        <h3 className="font-semibold mb-2 flex items-center gap-2">
          Ingredients
          <div className="gradient-accent w-8 h-0.5 rounded"></div>
        </h3>
        <ul className="space-y-1.5">
          {recipe.ingredients.map((ingredient, index) => (
            <li key={index} className="text-sm flex items-start gap-2">
              <div className="w-1.5 h-1.5 bg-primary rounded-full mt-2 flex-shrink-0"></div>
              {ingredient}
            </li>
          ))}
        </ul>
      </div>

      {/* Instructions */}
      <div>
        <h3 className="font-semibold mb-2 flex items-center gap-2">
          Instructions
          <div className="gradient-accent w-8 h-0.5 rounded"></div>
        </h3>
        <ol className="space-y-2">
          {recipe.instructions.map((instruction, index) => (
            <li key={index} className="text-sm flex gap-3">
              <Badge variant="secondary" className="w-6 h-6 rounded-full flex items-center justify-center text-xs flex-shrink-0">
                {index + 1}
              </Badge>
              <span className="pt-0.5">{instruction}</span>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}

function LibraryView({ 
  recipes, 
  searchQuery, 
  onSearchChange,
  onRecipeClick,
  savedCount,
  onExportJSON,
  onImportJSON,
  fileInputRef
}: { 
  recipes: Recipe[]; 
  searchQuery: string; 
  onSearchChange: (query: string) => void;
  onRecipeClick: (recipe: Recipe) => void;
  savedCount: number;
  onExportJSON: () => void;
  onImportJSON: (file: File) => void;
  fileInputRef: React.RefObject<HTMLInputElement>;
}) {
  const handleFileImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onImportJSON(file);
    }
  };
  if (savedCount === 0) {
    return (
      <div className="text-center py-12 animate-fade-in">
        <BookmarkIcon className="w-12 h-12 text-muted-foreground mx-auto mb-3" />
        <h3 className="font-semibold mb-2">No saved recipes yet</h3>
        <p className="text-sm text-muted-foreground mb-4">
          Clip one you love!
        </p>
        <div className="gradient-streak w-16 mx-auto"></div>
      </div>
    );
  }

  return (
    <div className="space-y-4 animate-fade-in">
      {/* Search and Menu */}
      <div className="space-y-2">
        <div className="flex gap-2">
          <div className="relative flex-1">
            <SearchIcon className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Search recipes or ingredients..."
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              className="pl-10"
              onKeyDown={(e) => {
                if (e.key === 'Enter' && recipes.length > 0) {
                  onRecipeClick(recipes[0]);
                }
                if (e.key === 'Escape') {
                  onSearchChange('');
                }
              }}
            />
          </div>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="sm">
                <Menu className="w-4 h-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={onExportJSON}>
                <FileDown className="w-4 h-4 mr-2" />
                Export JSON
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => fileInputRef.current?.click()}>
                <FileUp className="w-4 h-4 mr-2" />
                Import JSON
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
        {searchQuery && (
          <p className="text-xs text-muted-foreground">
            Results for '{searchQuery}'
          </p>
        )}
      </div>

      {/* Hidden file input */}
      <input
        ref={fileInputRef}
        type="file"
        accept=".json"
        onChange={handleFileImport}
        style={{ display: 'none' }}
      />

      {/* Recipe List */}
      <div className="space-y-3">
        {recipes.length === 0 ? (
          <div className="text-center py-8">
            <SearchIcon className="w-8 h-8 text-muted-foreground mx-auto mb-2" />
            <p className="text-sm text-muted-foreground">
              No recipes match your search
            </p>
          </div>
        ) : (
          recipes.map((recipe) => (
            <Card 
              key={recipe.id} 
              className="p-3 recipe-card cursor-pointer hover:shadow-md transition-all hover-scale"
              onClick={() => onRecipeClick(recipe)}
            >
              <div className="flex justify-between items-start mb-2">
                <div className="flex items-start gap-2 flex-1 min-w-0">
                  <span className="text-base flex-shrink-0">{recipe.favicon}</span>
                  <div className="min-w-0 flex-1">
                    <h3 className="font-medium text-sm line-clamp-2">{recipe.title}</h3>
                    <p className="text-xs text-muted-foreground">{recipe.domain}</p>
                  </div>
                </div>
                <Badge variant="outline" className="text-xs ml-2 flex-shrink-0">
                  {recipe.savedAt ? recipe.savedAt.toLocaleDateString('en-GB') : 'Today'}
                </Badge>
              </div>
              <div className="flex items-center gap-3 text-xs text-muted-foreground">
                <div className="flex items-center gap-1">
                  <Clock className="w-3 h-3" />
                  {recipe.totalTime || recipe.cookTime}
                </div>
                <div className="flex items-center gap-1">
                  <Users className="w-3 h-3" />
                  {recipe.servings} servings
                </div>
              </div>
              <div className="gradient-subtle w-8 h-0.5 rounded mt-2"></div>
            </Card>
          ))
        )}
      </div>

      {/* Pro teaser at bottom */}
      {savedCount >= 8 && (
        <Card className="p-3 bg-gradient-to-r from-warning/10 to-accent/10 border-warning/20">
          <div className="flex items-center gap-2 text-sm">
            <BookmarkIcon className="w-4 h-4 text-warning" />
            <span className="font-medium">Almost at your limit!</span>
          </div>
          <p className="text-xs text-muted-foreground mt-1">
            Upgrade to Pro for unlimited saves + PDF export
          </p>
        </Card>
      )}
    </div>
  );
}