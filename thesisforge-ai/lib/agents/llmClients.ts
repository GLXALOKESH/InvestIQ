import OpenAI from 'openai';

/**
 * Groq client — OpenAI-compatible SDK pointed at Groq's API.
 * Used for Bull Agent (llama-3.1-8b-instant) and Judge Agent (llama-3.3-70b-versatile).
 */
export function getGroqClient(): OpenAI {
  return new OpenAI({
    apiKey: process.env.GROQ_API_KEY || '',
    baseURL: 'https://api.groq.com/openai/v1',
  });
}

/**
 * OpenRouter client — OpenAI-compatible SDK pointed at OpenRouter's API.
 * Used for Bear Agent (free model).
 */
export function getOpenRouterClient(): OpenAI {
  return new OpenAI({
    apiKey: process.env.OPENROUTER_API_KEY || '',
    baseURL: 'https://openrouter.ai/api/v1',
    defaultHeaders: {
      'HTTP-Referer': 'https://thesisforge.ai',
      'X-Title': 'ThesisForge AI',
    },
  });
}

// Model identifiers
export const MODELS = {
  BULL: 'llama-3.1-8b-instant',                          // Groq — fast, focused
  BEAR: 'meta-llama/llama-3.2-3b-instruct:free',         // OpenRouter — different provider
  JUDGE: 'llama-3.3-70b-versatile',                       // Groq — best reasoning
} as const;
