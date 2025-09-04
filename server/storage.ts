import {
  users,
  tenants,
  userTenants,
  chatbots,
  documents,
  documentChunks,
  conversations,
  messages,
  analytics,
  type User,
  type UpsertUser,
  type Tenant,
  type InsertTenant,
  type Chatbot,
  type InsertChatbot,
  type Document,
  type InsertDocument,
  type Conversation,
  type InsertConversation,
  type Message,
  type InsertMessage,
  type Analytics,
} from "@shared/schema";
import { db } from "./db";
import { eq, and, desc, sql, gte, lte } from "drizzle-orm";

export interface IStorage {
  // User operations (required for Replit Auth)
  getUser(id: string): Promise<User | undefined>;
  upsertUser(user: UpsertUser): Promise<User>;
  updateUserStripeInfo(userId: string, stripeCustomerId: string, stripeSubscriptionId?: string): Promise<User>;

  // Tenant operations
  createTenant(tenant: InsertTenant): Promise<Tenant>;
  getTenant(id: string): Promise<Tenant | undefined>;
  getTenantByDomain(domain: string): Promise<Tenant | undefined>;
  getUserTenants(userId: string): Promise<(Tenant & { role: string })[]>;
  addUserToTenant(userId: string, tenantId: string, role: string): Promise<void>;

  // Chatbot operations
  createChatbot(chatbot: InsertChatbot): Promise<Chatbot>;
  getChatbot(id: string): Promise<Chatbot | undefined>;
  getChatbotsByTenant(tenantId: string): Promise<Chatbot[]>;
  updateChatbot(id: string, updates: Partial<InsertChatbot>): Promise<Chatbot>;

  // Document operations
  createDocument(document: InsertDocument): Promise<Document>;
  getDocument(id: string): Promise<Document | undefined>;
  getDocumentsByTenant(tenantId: string): Promise<Document[]>;
  updateDocumentStatus(id: string, status: string, chunkCount?: number): Promise<Document>;

  // Document chunk operations
  createDocumentChunk(documentId: string, content: string, embedding: number[], chunkIndex: number): Promise<void>;
  searchSimilarChunks(tenantId: string, embedding: number[], limit: number): Promise<{ content: string; documentId: string }[]>;

  // Conversation operations
  createConversation(conversation: InsertConversation): Promise<Conversation>;
  getConversation(id: string): Promise<Conversation | undefined>;
  getConversationsByTenant(tenantId: string, limit?: number): Promise<Conversation[]>;
  updateConversation(id: string, updates: Partial<InsertConversation>): Promise<Conversation>;

  // Message operations
  createMessage(message: InsertMessage): Promise<Message>;
  getMessagesByConversation(conversationId: string): Promise<Message[]>;

  // Analytics operations
  getAnalytics(tenantId: string, startDate: Date, endDate: Date): Promise<Analytics[]>;
  upsertDailyAnalytics(tenantId: string, chatbotId: string, date: Date, data: Partial<Analytics>): Promise<void>;
}

export class DatabaseStorage implements IStorage {
  // User operations
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async upsertUser(userData: UpsertUser): Promise<User> {
    const [user] = await db
      .insert(users)
      .values(userData)
      .onConflictDoUpdate({
        target: users.id,
        set: {
          ...userData,
          updatedAt: new Date(),
        },
      })
      .returning();
    return user;
  }

  async updateUserStripeInfo(userId: string, stripeCustomerId: string, stripeSubscriptionId?: string): Promise<User> {
    const [user] = await db
      .update(users)
      .set({
        stripeCustomerId,
        stripeSubscriptionId,
        updatedAt: new Date(),
      })
      .where(eq(users.id, userId))
      .returning();
    return user;
  }

  // Tenant operations
  async createTenant(tenant: InsertTenant): Promise<Tenant> {
    const [newTenant] = await db.insert(tenants).values(tenant).returning();
    return newTenant;
  }

  async getTenant(id: string): Promise<Tenant | undefined> {
    const [tenant] = await db.select().from(tenants).where(eq(tenants.id, id));
    return tenant;
  }

  async getTenantByDomain(domain: string): Promise<Tenant | undefined> {
    const [tenant] = await db.select().from(tenants)
      .where(sql`${tenants.domain} = ${domain} OR ${tenants.subdomain} = ${domain}`);
    return tenant;
  }

  async getUserTenants(userId: string): Promise<(Tenant & { role: string })[]> {
    const result = await db
      .select({
        id: tenants.id,
        name: tenants.name,
        domain: tenants.domain,
        subdomain: tenants.subdomain,
        logo: tenants.logo,
        primaryColor: tenants.primaryColor,
        secondaryColor: tenants.secondaryColor,
        subscriptionTier: tenants.subscriptionTier,
        maxConversations: tenants.maxConversations,
        maxDocuments: tenants.maxDocuments,
        createdAt: tenants.createdAt,
        updatedAt: tenants.updatedAt,
        role: userTenants.role,
      })
      .from(userTenants)
      .innerJoin(tenants, eq(userTenants.tenantId, tenants.id))
      .where(eq(userTenants.userId, userId));

    return result;
  }

  async addUserToTenant(userId: string, tenantId: string, role: string): Promise<void> {
    await db.insert(userTenants).values({
      userId,
      tenantId,
      role,
    });
  }

  // Chatbot operations
  async createChatbot(chatbot: InsertChatbot): Promise<Chatbot> {
    const [newChatbot] = await db.insert(chatbots).values(chatbot).returning();
    return newChatbot;
  }

  async getChatbot(id: string): Promise<Chatbot | undefined> {
    const [chatbot] = await db.select().from(chatbots).where(eq(chatbots.id, id));
    return chatbot;
  }

  async getChatbotsByTenant(tenantId: string): Promise<Chatbot[]> {
    return await db.select().from(chatbots).where(eq(chatbots.tenantId, tenantId));
  }

  async updateChatbot(id: string, updates: Partial<InsertChatbot>): Promise<Chatbot> {
    const [chatbot] = await db
      .update(chatbots)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(chatbots.id, id))
      .returning();
    return chatbot;
  }

  // Document operations
  async createDocument(document: InsertDocument): Promise<Document> {
    const [newDocument] = await db.insert(documents).values(document).returning();
    return newDocument;
  }

  async getDocument(id: string): Promise<Document | undefined> {
    const [document] = await db.select().from(documents).where(eq(documents.id, id));
    return document;
  }

  async getDocumentsByTenant(tenantId: string): Promise<Document[]> {
    return await db.select().from(documents)
      .where(eq(documents.tenantId, tenantId))
      .orderBy(desc(documents.createdAt));
  }

  async updateDocumentStatus(id: string, status: string, chunkCount?: number): Promise<Document> {
    const updateData: any = { status, updatedAt: new Date() };
    if (chunkCount !== undefined) {
      updateData.chunkCount = chunkCount;
    }

    const [document] = await db
      .update(documents)
      .set(updateData)
      .where(eq(documents.id, id))
      .returning();
    return document;
  }

  // Document chunk operations
  async createDocumentChunk(documentId: string, content: string, embedding: number[], chunkIndex: number): Promise<void> {
    await db.insert(documentChunks).values({
      documentId,
      content,
      embedding,
      chunkIndex,
    });
  }

  async searchSimilarChunks(tenantId: string, embedding: number[], limit: number): Promise<{ content: string; documentId: string }[]> {
    // Note: This is a simplified similarity search. In production, you'd use pgvector extension
    const result = await db
      .select({
        content: documentChunks.content,
        documentId: documentChunks.documentId,
      })
      .from(documentChunks)
      .innerJoin(documents, eq(documentChunks.documentId, documents.id))
      .where(eq(documents.tenantId, tenantId))
      .limit(limit);

    return result;
  }

  // Conversation operations
  async createConversation(conversation: InsertConversation): Promise<Conversation> {
    const [newConversation] = await db.insert(conversations).values(conversation).returning();
    return newConversation;
  }

  async getConversation(id: string): Promise<Conversation | undefined> {
    const [conversation] = await db.select().from(conversations).where(eq(conversations.id, id));
    return conversation;
  }

  async getConversationsByTenant(tenantId: string, limit = 50): Promise<Conversation[]> {
    return await db.select().from(conversations)
      .where(eq(conversations.tenantId, tenantId))
      .orderBy(desc(conversations.createdAt))
      .limit(limit);
  }

  async updateConversation(id: string, updates: Partial<InsertConversation>): Promise<Conversation> {
    const [conversation] = await db
      .update(conversations)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(conversations.id, id))
      .returning();
    return conversation;
  }

  // Message operations
  async createMessage(message: InsertMessage): Promise<Message> {
    const [newMessage] = await db.insert(messages).values(message).returning();
    return newMessage;
  }

  async getMessagesByConversation(conversationId: string): Promise<Message[]> {
    return await db.select().from(messages)
      .where(eq(messages.conversationId, conversationId))
      .orderBy(messages.createdAt);
  }

  // Analytics operations
  async getAnalytics(tenantId: string, startDate: Date, endDate: Date): Promise<Analytics[]> {
    return await db.select().from(analytics)
      .where(
        and(
          eq(analytics.tenantId, tenantId),
          gte(analytics.date, startDate),
          lte(analytics.date, endDate)
        )
      )
      .orderBy(analytics.date);
  }

  async upsertDailyAnalytics(tenantId: string, chatbotId: string, date: Date, data: Partial<Analytics>): Promise<void> {
    await db.insert(analytics)
      .values({
        tenantId,
        chatbotId,
        date,
        ...data,
      })
      .onConflictDoUpdate({
        target: [analytics.tenantId, analytics.chatbotId, analytics.date],
        set: {
          ...data,
          updatedAt: new Date(),
        },
      });
  }
}

export const storage = new DatabaseStorage();
