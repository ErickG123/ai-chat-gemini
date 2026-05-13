import { Injectable } from '@angular/core';
import { environment } from '../../../environments/environment';
import { GoogleGenerativeAI } from '@google/generative-ai';

@Injectable({
  providedIn: 'root'
})
export class AiService {
  private genAI = new GoogleGenerativeAI(environment.geminiApiKey);

  async generateResponse(prompt: string, history: any[] = []): Promise<string> {
    try {
      const model = this.genAI.getGenerativeModel({
        model: 'gemini-2.5-flash',
        systemInstruction: 'Você é um assistente virtual útil e direto.'
      });

      const formattedHistory = history.map(msg => ({
        role: msg.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: msg.content }]
      }));

      const chat = model.startChat({
        history: formattedHistory,
      });

      const result = await chat.sendMessage(prompt);
      const response = await result.response;

      return response.text();

    } catch (error) {
      console.error('Erro na API do Gemini:', error);
      throw error;
    }
  }

  async generateTitle(prompt: string): Promise<string> {
    try {
      const model = this.genAI.getGenerativeModel({
        model: 'gemini-2.5-flash',
        systemInstruction: 'Você é um gerador de títulos. Crie um título curto de no máximo 4 palavras resumindo a intenção do usuário. Responda APENAS com o título, sem aspas ou pontuação.'
      });
      const result = await model.generateContent(prompt);
      return result.response.text().trim() || 'Nova Conversa';
    } catch (error) {
      return 'Nova Conversa';
    }
  }
}
