import { useState } from 'react';
import { useToast } from "@/hooks/use-toast";
import { track } from '@/utils/analytics';
import { normalizeUrl, getCanonicalUrl } from '@/utils/urlNormalization';

export type Recipe = {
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
};

export type Plan = 'free' | 'pro';

export function useRecipeClip() {
  const { toast } = useToast();
  const [plan, setPlan] = useState<Plan>('free'); // Mock toggle for demo
  const [savedRecipes, setSavedRecipes] = useState<Recipe[]>([
    {
      id: '1',
      title: 'Classic Chocolate Chip Cookies',
      url: 'https://smittenkitchen.com/chocolate-chip-cookies',
      domain: 'smittenkitchen.com',
      favicon: '🍪',
      cookTime: '15 mins',
      prepTime: '10 mins',
      totalTime: '25 mins',
      servings: 24,
      savedAt: new Date('2024-01-15'),
      ingredients: ['2 cups flour', '1 cup butter', '3/4 cup brown sugar', '1/2 cup sugar', '2 eggs', '2 cups chocolate chips'],
      instructions: ['Mix dry ingredients in a bowl.', 'Cream butter and sugars until fluffy.', 'Add eggs one at a time.', 'Combine wet and dry ingredients.', 'Fold in chocolate chips.', 'Bake at 375°F for 9-11 minutes.']
    },
    {
      id: '2',
      title: 'Homemade Pizza Dough',
      url: 'https://kingarthurbaking.com/pizza-dough',
      domain: 'kingarthurbaking.com',
      favicon: '🍕',
      cookTime: '2 hours',
      prepTime: '15 mins',
      totalTime: '2h 15m',
      servings: 8,
      savedAt: new Date('2024-01-10'),
      ingredients: ['3 cups flour', '1 packet yeast', '1 tsp salt', '1 tbsp olive oil', '1 cup warm water'],
      instructions: ['Dissolve yeast in warm water.', 'Mix flour and salt in large bowl.', 'Add yeast mixture and olive oil.', 'Knead for 8-10 minutes.', 'Let rise for 1 hour.', 'Punch down and use.']
    }
  ]);

  const canSaveRecipe = plan === 'pro' || savedRecipes.length < 10;
  const maxRecipes = plan === 'free' ? 10 : Infinity;

  const saveRecipe = (recipe: Recipe) => {
    track('save_click', { title: recipe.title });
    
    if (!canSaveRecipe) {
      track('paywall_show', { trigger: 'save_limit' });
      toast({
        title: "You've saved 10 recipes — go Pro for unlimited + PDF.",
        description: "Upgrade to unlock unlimited saves and PDF export.",
      });
      return false;
    }

    // Normalize URL for deduplication
    const normalizedUrl = normalizeUrl(recipe.url);
    const canonicalUrl = getCanonicalUrl();
    const finalUrl = canonicalUrl ? normalizeUrl(canonicalUrl) : normalizedUrl;
    
    // Check for existing recipe with same normalized URL
    const existingRecipeIndex = savedRecipes.findIndex(r => 
      normalizeUrl(r.url) === finalUrl
    );
    
    if (existingRecipeIndex !== -1) {
      // Update existing recipe
      const updatedRecipe = {
        ...recipe,
        id: savedRecipes[existingRecipeIndex].id,
        savedAt: new Date()
      };
      
      setSavedRecipes(prev => {
        const newRecipes = [...prev];
        newRecipes[existingRecipeIndex] = updatedRecipe;
        return newRecipes.sort((a, b) => (b.savedAt?.getTime() || 0) - (a.savedAt?.getTime() || 0));
      });
      
      track('duplicate_update', { title: recipe.title });
      toast({
        title: "Updated from source.",
        description: "Recipe updated successfully!",
      });
      return true;
    }

    // Add new recipe
    const savedRecipe = {
      ...recipe,
      id: Date.now().toString(),
      savedAt: new Date()
    };
    
    setSavedRecipes(prev => [savedRecipe, ...prev]);
    track('save_success', { title: recipe.title });
    toast({
      title: "Saved to your library. 🍽️",
      description: "Recipe saved successfully!",
    });
    return true;
  };

  const deleteRecipe = (id: string) => {
    setSavedRecipes(prev => prev.filter(r => r.id !== id));
    toast({
      title: "Removed from library.",
      description: "Recipe deleted successfully.",
    });
  };

  const copyRecipe = (recipe: Recipe) => {
    const text = `${recipe.title}

Ingredients:
${recipe.ingredients.map(ing => `• ${ing}`).join('\n')}

Instructions:
${recipe.instructions.map((inst, i) => `${i + 1}. ${inst}`).join('\n')}

Serves: ${recipe.servings} | Total time: ${recipe.totalTime || recipe.cookTime}
Source: ${recipe.url}`;

    navigator.clipboard.writeText(text);
    toast({
      title: "Copied to clipboard!",
      description: "Recipe text copied successfully.",
    });
  };

  const exportPDF = (recipe: Recipe) => {
    if (plan === 'free') {
      track('paywall_show', { trigger: 'export_pdf' });
      return false; // Will trigger upgrade modal
    }
    
    track('export_pdf', { title: recipe.title });
    toast({
      title: "Your PDF is baking…",
      description: "Download will start shortly.",
    });
    return true;
  };

  const exportJSON = () => {
    const dataStr = JSON.stringify(savedRecipes, null, 2);
    const dataBlob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(dataBlob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'recipeclip_export.json';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    
    toast({
      title: "Library exported!",
      description: "Downloaded recipeclip_export.json",
    });
  };

  const importJSON = (file: File) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const importedRecipes = JSON.parse(e.target?.result as string) as Recipe[];
        let importedCount = 0;
        
        importedRecipes.forEach(importedRecipe => {
          const normalizedUrl = normalizeUrl(importedRecipe.url);
          const existingIndex = savedRecipes.findIndex(r => 
            normalizeUrl(r.url) === normalizedUrl
          );
          
          if (existingIndex === -1) {
            importedCount++;
            setSavedRecipes(prev => [...prev, {
              ...importedRecipe,
              id: Date.now().toString() + Math.random(),
              savedAt: new Date(importedRecipe.savedAt || new Date())
            }]);
          }
        });
        
        // Sort by saved date
        setSavedRecipes(prev => 
          prev.sort((a, b) => (b.savedAt?.getTime() || 0) - (a.savedAt?.getTime() || 0))
        );
        
        toast({
          title: `Imported ${importedCount} recipes.`,
          description: "Library updated successfully!",
        });
      } catch (error) {
        toast({
          title: "Import failed",
          description: "Invalid JSON file format.",
        });
      }
    };
    reader.readAsText(file);
  };

  return {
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
  };
}