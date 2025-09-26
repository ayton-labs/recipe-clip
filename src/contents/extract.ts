import type { Recipe } from '../types/recipe'

type PartialRecipe = Partial<Recipe>

function extractFromJsonLd(): PartialRecipe | null {
  try {
    const scripts = document.querySelectorAll('script[type="application/ld+json"]')
    
    for (const script of scripts) {
      try {
        const data = JSON.parse(script.textContent || '')
        const items = Array.isArray(data) ? data : [data]
        
        for (const item of items) {
          const isRecipe = item['@type'] === 'Recipe' || 
                          (Array.isArray(item['@type']) && item['@type'].includes('Recipe'))
          const hasRecipeInGraph = item['@graph'] && item['@graph'].some((g: any) => 
            g['@type'] === 'Recipe' || (Array.isArray(g['@type']) && g['@type'].includes('Recipe'))
          )
          
          if (isRecipe || hasRecipeInGraph) {
            const recipe = isRecipe ? item : item['@graph'].find((g: any) => 
              g['@type'] === 'Recipe' || (Array.isArray(g['@type']) && g['@type'].includes('Recipe'))
            )
            
            if (recipe) {
              return {
                title: recipe.name || '',
                ingredients: extractIngredients(recipe.recipeIngredient || []),
                instructions: extractInstructions(recipe.recipeInstructions || []),
                time: extractTime(recipe),
                servings: recipe.recipeYield ? String(recipe.recipeYield) : undefined,
                image: extractImage(recipe.image),
                url: location.href,
                source: location.hostname.replace(/^www\./, '')
              }
            }
          }
        }
      } catch (e) {
        // Skip invalid JSON
        continue
      }
    }
  } catch (error) {
    console.warn('JSON-LD extraction failed:', error)
  }
  
  return null
}

function extractFromMicrodata(): PartialRecipe | null {
  try {
    const recipeElement = document.querySelector('[itemtype*="schema.org/Recipe"]')
    if (!recipeElement) return null
    
    const title = recipeElement.querySelector('[itemprop="name"]')?.textContent?.trim() || ''
    
    // Extract ingredients
    const ingredientElements = recipeElement.querySelectorAll('[itemprop="recipeIngredient"], [itemprop="ingredients"]')
    const ingredients = Array.from(ingredientElements).map(el => el.textContent?.trim() || '').filter(Boolean)
    
    // Extract instructions
    const instructionElements = recipeElement.querySelectorAll('[itemprop="recipeInstructions"]')
    const instructions = Array.from(instructionElements).map(el => {
      // Handle nested instruction text
      const instructionText = el.querySelector('[itemprop="text"]')?.textContent || el.textContent
      return instructionText?.trim() || ''
    }).filter(Boolean)
    
    // Extract times
    const prepTime = recipeElement.querySelector('[itemprop="prepTime"]')?.getAttribute('datetime') || 
                    recipeElement.querySelector('[itemprop="prepTime"]')?.textContent?.trim()
    const cookTime = recipeElement.querySelector('[itemprop="cookTime"]')?.getAttribute('datetime') || 
                    recipeElement.querySelector('[itemprop="cookTime"]')?.textContent?.trim()
    const totalTime = recipeElement.querySelector('[itemprop="totalTime"]')?.getAttribute('datetime') || 
                     recipeElement.querySelector('[itemprop="totalTime"]')?.textContent?.trim()
    
    const time = {
      ...(prepTime && { prep: prepTime }),
      ...(cookTime && { cook: cookTime }),
      ...(totalTime && { total: totalTime })
    }
    
    // Extract servings/yield
    const yieldElement = recipeElement.querySelector('[itemprop="recipeYield"]')
    const servings = yieldElement?.textContent?.trim()
    
    // Extract image
    const imageElement = recipeElement.querySelector('[itemprop="image"]')
    const image = imageElement?.getAttribute('src') || imageElement?.getAttribute('content')
    
    if (title || ingredients.length > 0 || instructions.length > 0) {
      return {
        title,
        ingredients,
        instructions,
        time: Object.keys(time).length > 0 ? time : undefined,
        servings,
        image,
        url: location.href,
        source: location.hostname.replace(/^www\./, '')
      }
    }
  } catch (error) {
    console.warn('Microdata extraction failed:', error)
  }
  
  return null
}

function extractHeuristic(): PartialRecipe | null {
  try {
    const title = document.querySelector('h1')?.textContent?.trim() || 
                 document.querySelector('title')?.textContent?.trim() || ''
    
    // Find ingredients section
    const ingredients: string[] = []
    const ingredientsHeading = findHeadingByText(['ingredients', 'ingredient list'])
    if (ingredientsHeading) {
      const ingredientsList = findListAfterElement(ingredientsHeading)
      if (ingredientsList) {
        const items = ingredientsList.querySelectorAll('li')
        ingredients.push(...Array.from(items).map(li => li.textContent?.trim() || '').filter(Boolean))
      }
    }
    
    // Find instructions section
    const instructions: string[] = []
    const instructionsHeading = findHeadingByText(['instructions', 'method', 'directions', 'preparation'])
    if (instructionsHeading) {
      const instructionsList = findListAfterElement(instructionsHeading)
      if (instructionsList) {
        const items = instructionsList.querySelectorAll('li')
        instructions.push(...Array.from(items).map(li => li.textContent?.trim() || '').filter(Boolean))
      } else {
        // Try to find paragraphs after the heading
        const paragraphs = findParagraphsAfterElement(instructionsHeading)
        instructions.push(...paragraphs.map(p => p.textContent?.trim() || '').filter(Boolean))
      }
    }
    
    if (title || ingredients.length > 0 || instructions.length > 0) {
      return {
        title,
        ingredients,
        instructions,
        url: location.href,
        source: location.hostname.replace(/^www\./, '')
      }
    }
  } catch (error) {
    console.warn('Heuristic extraction failed:', error)
  }
  
  return null
}

// Helper functions
function extractIngredients(ingredients: any[]): string[] {
  return ingredients.map(ingredient => {
    if (typeof ingredient === 'string') return ingredient.trim()
    if (ingredient && typeof ingredient === 'object') {
      return ingredient.text || ingredient.name || String(ingredient)
    }
    return String(ingredient)
  }).filter(Boolean)
}

function extractInstructions(instructions: any): string[] {
  // Handle single HTML string (Food Network style)
  if (typeof instructions === 'string') {
    // Split by <p> tags and clean up HTML
    return instructions
      .split(/<\/?p[^>]*>/)
      .map(step => step.trim())
      .filter(step => step && step.length > 0)
      .map(step => {
        // Remove any remaining HTML tags
        let cleanStep = step.replace(/<[^>]*>/g, '').trim()
        // Remove leading step numbers (1., 2., etc.)
        cleanStep = cleanStep.replace(/^\d+\.\s*/, '')
        return cleanStep
      })
      .filter(Boolean)
  }
  
  // Handle array format (AllRecipes style)
  if (Array.isArray(instructions)) {
    return instructions.map(instruction => {
      if (typeof instruction === 'string') return instruction.trim()
      if (instruction && typeof instruction === 'object') {
        return instruction.text || instruction.name || String(instruction)
      }
      return String(instruction)
    }).filter(Boolean)
  }
  
  // Handle single object
  if (instructions && typeof instructions === 'object') {
    return [instructions.text || instructions.name || String(instructions)].filter(Boolean)
  }
  
  return []
}

function extractTime(recipe: any): { prep?: string; cook?: string; total?: string } | undefined {
  const time: { prep?: string; cook?: string; total?: string } = {}
  
  if (recipe.prepTime) time.prep = recipe.prepTime
  if (recipe.cookTime) time.cook = recipe.cookTime
  if (recipe.totalTime) time.total = recipe.totalTime
  
  return Object.keys(time).length > 0 ? time : undefined
}

function extractImage(image: any): string | undefined {
  if (typeof image === 'string') return image
  if (Array.isArray(image) && image.length > 0) {
    const first = image[0]
    return typeof first === 'string' ? first : first?.url
  }
  if (image && typeof image === 'object') {
    return image.url || image.src
  }
  return undefined
}

function findHeadingByText(searchTerms: string[]): Element | null {
  const headings = document.querySelectorAll('h1, h2, h3, h4, h5, h6')
  
  for (const heading of headings) {
    const text = heading.textContent?.toLowerCase() || ''
    if (searchTerms.some(term => text.includes(term))) {
      return heading
    }
  }
  
  return null
}

function findListAfterElement(element: Element): Element | null {
  let current = element.nextElementSibling
  let attempts = 0
  const maxAttempts = 10
  
  while (current && attempts < maxAttempts) {
    if (current.tagName === 'UL' || current.tagName === 'OL') {
      return current
    }
    // Also check within divs
    const nestedList = current.querySelector('ul, ol')
    if (nestedList) return nestedList
    
    current = current.nextElementSibling
    attempts++
  }
  
  return null
}

function findParagraphsAfterElement(element: Element): Element[] {
  const paragraphs: Element[] = []
  let current = element.nextElementSibling
  let attempts = 0
  const maxAttempts = 20
  
  while (current && attempts < maxAttempts) {
    if (current.tagName === 'P' && current.textContent?.trim()) {
      paragraphs.push(current)
    }
    // Stop if we hit another heading
    if (current.tagName.match(/^H[1-6]$/)) {
      break
    }
    current = current.nextElementSibling
    attempts++
  }
  
  return paragraphs
}

// Main extraction function
function extractRecipe(): PartialRecipe | null {
  // Try extraction methods in order
  return extractFromJsonLd() || extractFromMicrodata() || extractHeuristic()
}

// Listen for messages from popup
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === 'recipeclip:extract') {
    try {
      const recipe = extractRecipe()
      sendResponse(recipe)
    } catch (error) {
      console.error('Recipe extraction failed:', error)
      sendResponse(null)
    }
    return true // Keep message channel open for async response
  }
})

export {}