// Simple analytics tracking function
export function track(event: string, properties?: Record<string, any>) {
  console.log('Analytics:', event, properties);
  // In a real app, this would send to your analytics service
}