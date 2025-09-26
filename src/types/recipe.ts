export type Recipe = {
  id: string
  url: string
  canonicalUrl?: string
  source: string
  title: string
  ingredients: string[]
  instructions: string[]
  time?: { prep?: string; cook?: string; total?: string }
  servings?: string
  image?: string
  savedAt: number
}