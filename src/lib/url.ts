export function normalizeUrl(rawUrl: string): string {
  try {
    const url = new URL(rawUrl)
    
    // Lowercase the host
    url.hostname = url.hostname.toLowerCase()
    
    // Remove hash
    url.hash = ''
    
    // Remove tracking parameters
    const paramsToRemove = [
      'utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content',
      'fbclid', 'ref', 'gclid', 'msclkid', '_ga', '_gl'
    ]
    
    paramsToRemove.forEach(param => {
      url.searchParams.delete(param)
    })
    
    // Trim trailing slash (except for root)
    if (url.pathname !== '/' && url.pathname.endsWith('/')) {
      url.pathname = url.pathname.slice(0, -1)
    }
    
    return url.toString()
  } catch (error) {
    // If URL parsing fails, return the original URL trimmed
    return rawUrl.trim()
  }
}

export function deriveSource(url: string): string {
  try {
    const parsedUrl = new URL(url)
    return parsedUrl.hostname.replace(/^www\./, '')
  } catch (error) {
    // If URL parsing fails, try to extract hostname manually
    const match = url.match(/https?:\/\/(?:www\.)?([^\/]+)/)
    return match ? match[1] : url
  }
}