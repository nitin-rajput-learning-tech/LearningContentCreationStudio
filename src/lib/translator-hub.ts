import { Workflow } from '../types/workflow';

/**
 * Platinum Translator Hub (AnyDoc style)
 * One-click Localization for the Entire Enterprise Workflow
 */

export class TranslatorHub {
    /**
     * Translate every step title and description to a target language.
     */
    static async translateWorkflow(workflow: Workflow, targetLang: string): Promise<Workflow> {
        const translatedWorkflow = { ...workflow };
        
        const translatePromises = translatedWorkflow.steps.map(async (step) => {
            const translatedTitle = await this.translateText(step.title, targetLang);
            const translatedDesc = await this.translateText(step.description, targetLang);
            
            return {
                ...step,
                translations: {
                    ...step.translations,
                    [targetLang]: {
                        title: translatedTitle,
                        description: translatedDesc
                    }
                }
            };
        });

        translatedWorkflow.steps = await Promise.all(translatePromises);
        translatedWorkflow.updatedAt = Date.now();
        
        return translatedWorkflow;
    }

    /**
     * Free translation proxy using Google Translate (Web Scraping style / Public API)
     */
    private static async translateText(text: string, targetLang: string): Promise<string> {
        if (!text) return '';
        try {
            // Using a free Google Translate proxy URL for demo purposes
            // In production, this would be a secure worker or paid API
            const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=${targetLang}&dt=t&q=${encodeURIComponent(text)}`;
            const response = await fetch(url);
            const data = await response.json();
            return data[0].map((s: any) => s[0]).join('');
        } catch (err) {
            console.error('Translation failed:', err);
            return text; // Return original on failure
        }
    }
}
