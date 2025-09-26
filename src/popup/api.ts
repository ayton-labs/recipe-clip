export async function extractFromActiveTab(): Promise<Partial<import('../types/recipe').Recipe> | null> {
  try {
    // Get the active tab in the current window
    const [activeTab] = await chrome.tabs.query({ active: true, currentWindow: true })
    
    if (!activeTab?.id) {
      console.warn('No active tab found')
      return null
    }
    
    // Check if we can access the tab (not a chrome:// or extension page)
    if (activeTab.url?.startsWith('chrome://') || 
        activeTab.url?.startsWith('chrome-extension://') ||
        activeTab.url?.startsWith('edge://') ||
        activeTab.url?.startsWith('about:')) {
      console.warn('Cannot extract from restricted pages:', activeTab.url)
      return null
    }
    
    // Send message to content script to extract recipe data
    const response = await chrome.tabs.sendMessage(activeTab.id, { 
      type: 'recipeclip:extract' 
    })
    
    return response || null
  } catch (error) {
    console.error('Failed to extract from active tab:', error)
    
    // Handle common errors
    if (error instanceof Error) {
      if (error.message.includes('Could not establish connection')) {
        console.warn('Content script not injected or page not loaded')
      } else if (error.message.includes('The extensions gallery cannot be scripted')) {
        console.warn('Cannot extract from extension store pages')
      }
    }
    
    return null
  }
}