/**
 * Topic formatter helper for the smart home system
 */

/**
 * Formats a topic template by replacing placeholders with actual values
 * @param topicTemplate The topic template with placeholders in {placeholderName} format
 * @param params Object containing key-value pairs for placeholder replacement
 * @returns Formatted topic string
 */
export function formatTopic(topicTemplate: string, params: Record<string, string>): string {
  let formattedTopic = topicTemplate;
  for (const [key, value] of Object.entries(params)) {
    formattedTopic = formattedTopic.replace(`{${key}}`, value);
  }
  return formattedTopic;
}

/**
 * Extracts parameters from a topic based on a template
 * @param topicTemplate The topic template with placeholders in {placeholderName} format
 * @param actualTopic The actual topic string
 * @returns Object with extracted parameters or null if the topic doesn't match the template
 */
export function extractTopicParams(topicTemplate: string, actualTopic: string): Record<string, string> | null {
  const templateParts = topicTemplate.split('/');
  const actualParts = actualTopic.split('/');
  
  if (templateParts.length !== actualParts.length) {
    return null;
  }
  
  const params: Record<string, string> = {};
  
  for (let i = 0; i < templateParts.length; i++) {
    const templatePart = templateParts[i];
    const actualPart = actualParts[i];
    
    if (templatePart.startsWith('{') && templatePart.endsWith('}')) {
      const paramName = templatePart.substring(1, templatePart.length - 1);
      params[paramName] = actualPart;
    } else if (templatePart !== actualPart) {
      return null;
    }
  }
  
  return params;
}