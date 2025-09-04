import OpenAI from "openai";
import { storage } from "./storage";
import { Document } from "@shared/schema";

// the newest OpenAI model is "gpt-5" which was released August 7, 2025. do not change this unless explicitly requested by the user
const openai = new OpenAI({ 
  apiKey: process.env.OPENAI_API_KEY || process.env.OPENAI_API_KEY_ENV_VAR || "default_key" 
});

export class RAGService {
  private static readonly CHUNK_SIZE = 1000;
  private static readonly CHUNK_OVERLAP = 100;

  async processDocument(document: Document, content: string): Promise<void> {
    try {
      // Split content into chunks
      const chunks = this.splitIntoChunks(content);
      
      // Generate embeddings for each chunk
      for (let i = 0; i < chunks.length; i++) {
        const chunk = chunks[i];
        const embedding = await this.generateEmbedding(chunk);
        await storage.createDocumentChunk(document.id, chunk, embedding, i);
      }

      // Update document status
      await storage.updateDocumentStatus(document.id, "ready", chunks.length);
    } catch (error) {
      console.error("Error processing document:", error);
      await storage.updateDocumentStatus(document.id, "failed");
      throw error;
    }
  }

  private splitIntoChunks(text: string): string[] {
    const chunks: string[] = [];
    const sentences = text.split(/[.!?]+/).filter(s => s.trim().length > 0);
    
    let currentChunk = "";
    
    for (const sentence of sentences) {
      const trimmedSentence = sentence.trim();
      if (!trimmedSentence) continue;
      
      const potentialChunk = currentChunk + (currentChunk ? ". " : "") + trimmedSentence;
      
      if (potentialChunk.length <= RAGService.CHUNK_SIZE) {
        currentChunk = potentialChunk;
      } else {
        if (currentChunk) {
          chunks.push(currentChunk + ".");
        }
        currentChunk = trimmedSentence;
      }
    }
    
    if (currentChunk) {
      chunks.push(currentChunk + ".");
    }
    
    return chunks;
  }

  private async generateEmbedding(text: string): Promise<number[]> {
    try {
      const response = await openai.embeddings.create({
        model: "text-embedding-3-small",
        input: text,
      });
      
      return response.data[0].embedding;
    } catch (error) {
      console.error("Error generating embedding:", error);
      throw error;
    }
  }

  async searchRelevantContent(tenantId: string, query: string, limit = 5): Promise<string[]> {
    try {
      // Generate embedding for the query
      const queryEmbedding = await this.generateEmbedding(query);
      
      // Search for similar chunks
      const similarChunks = await storage.searchSimilarChunks(tenantId, queryEmbedding, limit);
      
      return similarChunks.map(chunk => chunk.content);
    } catch (error) {
      console.error("Error searching relevant content:", error);
      return [];
    }
  }

  async generateResponse(
    tenantId: string, 
    chatbotId: string, 
    userMessage: string, 
    conversationHistory: { role: string; content: string }[]
  ): Promise<{ response: string; sources: string[] }> {
    try {
      // Get chatbot configuration
      const chatbot = await storage.getChatbot(chatbotId);
      if (!chatbot) {
        throw new Error("Chatbot not found");
      }

      // Search for relevant content
      const relevantContent = await this.searchRelevantContent(tenantId, userMessage);
      
      // Build context for the AI
      const context = relevantContent.length > 0 
        ? `Here is relevant information from the knowledge base:\n${relevantContent.join("\n\n")}\n\n`
        : "";

      const systemPrompt = chatbot.systemPrompt || 
        `You are a helpful customer service assistant. Use the provided context to answer questions accurately. 
        If you cannot find relevant information in the context, politely say so and offer to help in other ways.
        Always be friendly, professional, and concise.`;

      const messages = [
        { role: "system", content: systemPrompt },
        ...conversationHistory.slice(-10), // Keep last 10 messages for context
        { role: "user", content: context + userMessage }
      ];

      const response = await openai.chat.completions.create({
        model: "gpt-5",
        messages: messages as any,
        temperature: 0.7,
        max_tokens: 500,
      });

      const aiResponse = response.choices[0].message.content || "I apologize, but I couldn't generate a response. Please try again.";
      
      return {
        response: aiResponse,
        sources: relevantContent.slice(0, 3), // Return top 3 sources
      };
    } catch (error) {
      console.error("Error generating AI response:", error);
      return {
        response: "I apologize, but I'm experiencing technical difficulties. Please try again later or contact support.",
        sources: [],
      };
    }
  }

  async categorizeConversation(messages: { role: string; content: string }[]): Promise<string> {
    try {
      const conversationText = messages
        .filter(m => m.role === "user")
        .map(m => m.content)
        .join(" ");

      const response = await openai.chat.completions.create({
        model: "gpt-5",
        messages: [
          {
            role: "system",
            content: `Categorize this customer conversation into one of these categories: 
            Product Support, Order Status, Returns, General Inquiry, Technical Issue, Billing, Other. 
            Respond with only the category name.`
          },
          {
            role: "user",
            content: conversationText.slice(0, 500) // Limit text length
          }
        ],
        temperature: 0.1,
        max_tokens: 20,
      });

      return response.choices[0].message.content || "General Inquiry";
    } catch (error) {
      console.error("Error categorizing conversation:", error);
      return "General Inquiry";
    }
  }
}

export const ragService = new RAGService();
