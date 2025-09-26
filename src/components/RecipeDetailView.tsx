import React from 'react';
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft, ExternalLink, Copy, Download, Trash2, Clock, Users } from "lucide-react";
import { Recipe } from "@/types/recipe";

interface RecipeDetailViewProps {
  recipe: Recipe;
  onBack: () => void;
  onOpenSource: () => void;
  onCopy: () => void;
  onDownload: () => void;
  onDelete: () => void;
}

export default function RecipeDetailView({ 
  recipe, 
  onBack, 
  onOpenSource, 
  onCopy, 
  onDownload, 
  onDelete 
}: RecipeDetailViewProps) {
  return (
    <div className="h-full bg-gradient-to-br from-green-50 to-emerald-50 overflow-y-auto">
      <div className="p-6 space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <Button 
            variant="ghost" 
            size="sm" 
            onClick={onBack}
            className="text-gray-600 hover:text-gray-800"
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Library
          </Button>
        </div>

        {/* Recipe Title & Meta */}
        <div className="space-y-4">
          <h1 className="text-2xl font-bold text-gray-900">{recipe.name}</h1>
          
          {recipe.url && (
            <div className="flex items-center text-sm text-gray-600">
              <span className="mr-2">🔗</span>
              <span className="truncate">{new URL(recipe.url).hostname}</span>
              {recipe.datePublished && (
                <span className="ml-4">{new Date(recipe.datePublished).toLocaleDateString()}</span>
              )}
            </div>
          )}

          {/* Cook time and servings */}
          <div className="flex items-center gap-4 text-sm text-gray-600">
            {(recipe.prepTime || recipe.cookTime || recipe.totalTime) && (
              <div className="flex items-center">
                <Clock className="w-4 h-4 mr-1" />
                <span>
                  {recipe.totalTime || 
                   (recipe.prepTime && recipe.cookTime 
                     ? `${recipe.prepTime} + ${recipe.cookTime}` 
                     : recipe.prepTime || recipe.cookTime)}
                </span>
              </div>
            )}
            {recipe.recipeYield && (
              <div className="flex items-center">
                <Users className="w-4 h-4 mr-1" />
                <span>{recipe.recipeYield}</span>
              </div>
            )}
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex gap-2">
          <Button 
            variant="outline" 
            size="sm" 
            onClick={onOpenSource}
            className="flex-1"
          >
            <ExternalLink className="w-4 h-4 mr-2" />
            Open Source
          </Button>
          <Button 
            variant="outline" 
            size="sm" 
            onClick={onCopy}
          >
            <Copy className="w-4 h-4" />
          </Button>
          <Button 
            variant="outline" 
            size="sm" 
            onClick={onDownload}
          >
            <Download className="w-4 h-4" />
          </Button>
          <Button 
            variant="outline" 
            size="sm" 
            onClick={onDelete}
            className="text-red-600 hover:text-red-700 hover:bg-red-50"
          >
            <Trash2 className="w-4 h-4" />
          </Button>
        </div>

        {/* Ingredients */}
        <div className="space-y-3">
          <h2 className="text-lg font-semibold text-gray-900 border-b border-orange-200 pb-2">
            Ingredients
          </h2>
          <div className="space-y-2">
            {recipe.recipeIngredient?.map((ingredient, index) => (
              <div key={index} className="flex items-start">
                <div className="w-2 h-2 bg-green-500 rounded-full mt-2 mr-3 flex-shrink-0"></div>
                <span className="text-gray-700 leading-relaxed">{ingredient}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Instructions */}
        {recipe.recipeInstructions && recipe.recipeInstructions.length > 0 && (
          <div className="space-y-3">
            <h2 className="text-lg font-semibold text-gray-900 border-b border-orange-200 pb-2">
              Instructions
            </h2>
            <div className="space-y-3">
              {recipe.recipeInstructions.map((instruction, index) => (
                <div key={index} className="flex items-start">
                  <Badge 
                    variant="secondary" 
                    className="bg-green-100 text-green-800 mr-3 mt-0.5 flex-shrink-0"
                  >
                    {index + 1}
                  </Badge>
                  <span className="text-gray-700 leading-relaxed">{instruction}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Additional info */}
        {recipe.description && (
          <div className="space-y-3">
            <h2 className="text-lg font-semibold text-gray-900 border-b border-orange-200 pb-2">
              Description
            </h2>
            <p className="text-gray-700 leading-relaxed">{recipe.description}</p>
          </div>
        )}
      </div>
    </div>
  );
}