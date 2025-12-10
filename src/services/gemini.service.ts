import { Injectable } from '@angular/core';
import { GoogleGenAI, Type } from '@google/genai';

@Injectable({
  providedIn: 'root',
})
export class GeminiService {
  private ai: GoogleGenAI;

  constructor() {
    // This is a placeholder for a secure API key handling mechanism.
    // The environment variable is expected to be set in the execution environment.
    const apiKey = process.env.API_KEY;
    if (!apiKey) {
      console.error('API_KEY environment variable not set.');
      throw new Error('API_KEY is not configured.');
    }
    this.ai = new GoogleGenAI({ apiKey });
  }

  async generateCaptions(imageBase64: string, mimeType: string): Promise<string[]> {
    const prompt = `
      Analyze this image and generate 5 short, funny, and viral meme captions for it.
      The captions should be in the style of popular internet memes.
      They must be concise and witty.
    `;
    
    try {
      const response = await this.ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: {
          parts: [
            {
              inlineData: {
                data: imageBase64,
                mimeType: mimeType,
              },
            },
            { text: prompt },
          ],
        },
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              captions: {
                type: Type.ARRAY,
                items: {
                  type: Type.STRING,
                  description: 'A funny meme caption.'
                },
                description: 'An array of 5 meme captions.'
              }
            }
          }
        }
      });
      
      const jsonText = response.text.trim();
      const result = JSON.parse(jsonText);

      if (result && Array.isArray(result.captions)) {
        return result.captions;
      } else {
        console.error("Unexpected JSON structure:", result);
        throw new Error('Failed to parse captions from AI response.');
      }

    } catch (error) {
      console.error('Error calling Gemini API:', error);
      // Re-throw the error to be caught by the component
      throw error;
    }
  }
}
