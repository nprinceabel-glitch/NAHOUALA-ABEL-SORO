import { GoogleGenAI } from '@google/genai';
import dotenv from 'dotenv';
dotenv.config();

const apiKey = process.env.GEMINI_API_KEY;
console.log('Testing apiKey length:', apiKey ? apiKey.length : 'none');

const ai = new GoogleGenAI({
  apiKey,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

try {
  const response = await ai.models.generateContent({
    model: 'gemini-3.8-flash',
    contents: 'Bonjour en 3 mots',
  });
  console.log('Gemini output:', response.text);
} catch (e) {
  console.error('Gemini error:', e.message);
}
