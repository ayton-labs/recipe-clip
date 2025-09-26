// URL normalization and deduplication utilities
export function normalizeUrl(url: string): string {
  try {
    const urlObj = new URL(url);
    
    // Lowercase host
    urlObj.hostname = urlObj.hostname.toLowerCase();
    
    // Remove fragment
    urlObj.hash = '';
    
    // Remove UTM and tracking parameters
    const paramsToRemove = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content', 'fbclid', 'gclid'];
    paramsToRemove.forEach(param => {
      urlObj.searchParams.delete(param);
    });
    
    // Remove trailing slash
    urlObj.pathname = urlObj.pathname.replace(/\/$/, '');
    
    return urlObj.toString();
  } catch (error) {
    return url;
  }
}

export function getCanonicalUrl(): string | null {
  if (typeof document === 'undefined') return null;
  
  const canonicalLink = document.querySelector('link[rel="canonical"]');
  return canonicalLink ? (canonicalLink as HTMLLinkElement).href : null;
}