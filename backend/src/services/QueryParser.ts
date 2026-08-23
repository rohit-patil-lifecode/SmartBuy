import { ParsedQuery } from '../types/index.js';
import { LLMService } from './LLMService.js';

export class QueryParser {
  /**
   * LLM-Powered natural language query understanding.
   * Leverages Gemini / OpenAI / Groq / OpenRouter / AI Intelligence
   * to dynamically extract brand, product, pack size, machine type, and preferences.
   */
  static async parse(rawQuery: string): Promise<ParsedQuery> {
    return LLMService.parseQueryWithLLM(rawQuery);
  }
}
