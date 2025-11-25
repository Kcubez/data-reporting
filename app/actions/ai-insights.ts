'use server';

import { GoogleGenAI } from "@google/genai";

export async function generateAIInsights(context: string) {
  const apiKey = process.env.GOOGLE_GENAI_API_KEY;
  
  if (!apiKey) {
    return [
      { title: 'Configuration Needed', content: 'Please configure your GOOGLE_GENAI_API_KEY in .env file to receive real AI insights.' },
      { title: 'Sample Insight', content: 'This is a placeholder insight since the API key is missing.' },
      { title: 'Action Item', content: 'Add the API key and restart the server.' }
    ];
  }

  try {
    const client = new GoogleGenAI({ apiKey });
    
    const prompt = `
      Analyze the following sales data summary and provide exactly 3 key actionable insights for the business owner.
      Keep each insight VERY concise (maximum 1-2 sentences).
      Format the response as a raw JSON array of objects with "title" and "content" keys.
      
      Data Context:
      ${context}
    `;

    const response = await client.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
    });

    const text = response.text || '';
    
    // Clean up potential markdown code blocks
    const cleanText = text.replace(/```json/g, '').replace(/```/g, '').trim();
    
    try {
      return JSON.parse(cleanText);
    } catch (e) {
      console.error('Failed to parse AI response:', cleanText);
      return [
        { title: 'Parsing Error', content: 'Failed to parse AI insights.' },
        { title: 'Raw Response', content: cleanText.substring(0, 100) + '...' }
      ];
    }
  } catch (error) {
    console.error('AI Insight Generation Error:', error);
    return [
      { title: 'Error', content: 'Failed to generate insights. Please try again later.' },
      { title: 'Technical Detail', content: error instanceof Error ? error.message : 'Unknown error' }
    ];
  }
}
