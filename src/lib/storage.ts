import type { Recipe } from '../types/recipe'
import { normalizeUrl } from './url'

const STORAGE_PREFIX = 'recipe-clip'
const RECIPES_KEY = `${STORAGE_PREFIX}:recipes`

// Chrome storage wrapper with localStorage fallback
const isExtension = typeof chrome !== 'undefined' && chrome.storage

export async function get<T>(key: string, defaultValue: T): Promise<T> {
  const fullKey = `${STORAGE_PREFIX}:${key}`
  
  if (isExtension) {
    try {
      const result = await chrome.storage.local.get([fullKey])
      return result[fullKey] !== undefined ? result[fullKey] : defaultValue
    } catch (error) {
      console.warn('Chrome storage get failed, falling back to localStorage:', error)
    }
  }
  
  // Fallback to localStorage
  try {
    const item = localStorage.getItem(fullKey)
    return item ? JSON.parse(item) : defaultValue
  } catch (error) {
    console.warn('localStorage get failed:', error)
    return defaultValue
  }
}

export async function set(key: string, value: any): Promise<void> {
  const fullKey = `${STORAGE_PREFIX}:${key}`
  
  if (isExtension) {
    try {
      await chrome.storage.local.set({ [fullKey]: value })
      return
    } catch (error) {
      console.warn('Chrome storage set failed, falling back to localStorage:', error)
    }
  }
  
  // Fallback to localStorage
  try {
    localStorage.setItem(fullKey, JSON.stringify(value))
  } catch (error) {
    console.warn('localStorage set failed:', error)
    throw error
  }
}

export async function getRecipes(): Promise<Recipe[]> {
  return get('recipes', [])
}

export async function setRecipes(recipes: Recipe[]): Promise<void> {
  return set('recipes', recipes)
}

export async function saveOrUpdateRecipe(recipe: Recipe): Promise<'created' | 'updated'> {
  const recipes = await getRecipes()
  const normalizedUrl = normalizeUrl(recipe.url)
  const canonicalUrl = recipe.canonicalUrl ? normalizeUrl(recipe.canonicalUrl) : null
  
  // Find existing recipe by canonicalUrl or normalized URL
  const existingIndex = recipes.findIndex(r => {
    const rNormalizedUrl = normalizeUrl(r.url)
    const rCanonicalUrl = r.canonicalUrl ? normalizeUrl(r.canonicalUrl) : null
    
    // Match by canonical URL first, then by normalized URL
    if (canonicalUrl && rCanonicalUrl) {
      return canonicalUrl === rCanonicalUrl
    }
    if (canonicalUrl) {
      return canonicalUrl === rNormalizedUrl || canonicalUrl === rCanonicalUrl
    }
    if (rCanonicalUrl) {
      return normalizedUrl === rCanonicalUrl
    }
    return normalizedUrl === rNormalizedUrl
  })
  
  if (existingIndex >= 0) {
    // Update existing recipe
    recipes[existingIndex] = { ...recipe, savedAt: Date.now() }
    await setRecipes(recipes)
    return 'updated'
  } else {
    // Create new recipe
    const newRecipe = { ...recipe, savedAt: Date.now() }
    recipes.unshift(newRecipe) // Add to beginning (newest first)
    await setRecipes(recipes)
    return 'created'
  }
}

export async function deleteRecipe(id: string): Promise<void> {
  const recipes = await getRecipes()
  const updatedRecipes = recipes.filter(r => r.id !== id)
  await setRecipes(updatedRecipes)
}