export function extractSmartText(element: HTMLElement): string {
  if (element.getAttribute('aria-label')) {
    return element.getAttribute('aria-label')!.trim();
  }
  if (element.getAttribute('title')) {
    return element.getAttribute('title')!.trim();
  }
  
  // Try to find a label
  if (element.id) {
    const label = document.querySelector(`label[for="${element.id}"]`);
    if (label && label.textContent) {
      return label.textContent.trim();
    }
  }
  
  if (element instanceof HTMLInputElement || element instanceof HTMLTextAreaElement) {
    if (element.placeholder) return element.placeholder.trim();
    if (element.name) return element.name.trim();
  }

  // Use text content for buttons or links
  if ((element.tagName === 'BUTTON' || element.tagName === 'A') && element.textContent) {
    const text = element.textContent.trim();
    if (text && text.length <= 60) return text;
  }

  return element.tagName.toLowerCase();
}

export function generateStepTitle(action: string, elementText: string): string {
  switch (action) {
    case 'click':
      return `Click ${elementText}`;
    case 'type':
      return `Type in ${elementText}`;
    case 'navigate':
      return `Navigate to ${elementText}`;
    default:
      return `${action} ${elementText}`;
  }
}
