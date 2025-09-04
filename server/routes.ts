import type { Express } from "express";
import { createServer, type Server } from "http";
import { WebSocketServer, WebSocket } from "ws";
import { storage } from "./storage";
import { setupAuth, isAuthenticated } from "./replitAuth";
import { ObjectStorageService, ObjectNotFoundError } from "./objectStorage";
import { ObjectPermission } from "./objectAcl";
import { ragService } from "./ragService";
import { stripeService } from "./stripeService";
import { insertTenantSchema, insertChatbotSchema, insertDocumentSchema } from "@shared/schema";
import multer from "multer";

// Configure multer for file uploads
const upload = multer({ storage: multer.memoryStorage() });

export async function registerRoutes(app: Express): Promise<Server> {
  // Auth middleware
  await setupAuth(app);

  // Auth routes
  app.get('/api/auth/user', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }
      
      // Get user's tenants
      const tenants = await storage.getUserTenants(userId);
      
      res.json({ ...user, tenants });
    } catch (error) {
      console.error("Error fetching user:", error);
      res.status(500).json({ message: "Failed to fetch user" });
    }
  });

  // Tenant routes
  app.post('/api/tenants', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const tenantData = insertTenantSchema.parse(req.body);
      
      const tenant = await storage.createTenant(tenantData);
      await storage.addUserToTenant(userId, tenant.id, "admin");
      
      res.json(tenant);
    } catch (error) {
      console.error("Error creating tenant:", error);
      res.status(500).json({ message: "Failed to create tenant" });
    }
  });

  app.get('/api/tenants/:id', isAuthenticated, async (req: any, res) => {
    try {
      const tenant = await storage.getTenant(req.params.id);
      if (!tenant) {
        return res.status(404).json({ message: "Tenant not found" });
      }
      res.json(tenant);
    } catch (error) {
      console.error("Error fetching tenant:", error);
      res.status(500).json({ message: "Failed to fetch tenant" });
    }
  });

  // Chatbot routes
  app.post('/api/tenants/:tenantId/chatbots', isAuthenticated, async (req: any, res) => {
    try {
      const chatbotData = insertChatbotSchema.parse({
        ...req.body,
        tenantId: req.params.tenantId,
      });
      
      const chatbot = await storage.createChatbot(chatbotData);
      res.json(chatbot);
    } catch (error) {
      console.error("Error creating chatbot:", error);
      res.status(500).json({ message: "Failed to create chatbot" });
    }
  });

  app.get('/api/tenants/:tenantId/chatbots', isAuthenticated, async (req, res) => {
    try {
      const chatbots = await storage.getChatbotsByTenant(req.params.tenantId);
      res.json(chatbots);
    } catch (error) {
      console.error("Error fetching chatbots:", error);
      res.status(500).json({ message: "Failed to fetch chatbots" });
    }
  });

  app.put('/api/chatbots/:id', isAuthenticated, async (req, res) => {
    try {
      const chatbot = await storage.updateChatbot(req.params.id, req.body);
      res.json(chatbot);
    } catch (error) {
      console.error("Error updating chatbot:", error);
      res.status(500).json({ message: "Failed to update chatbot" });
    }
  });

  // Document routes
  app.post('/api/objects/upload', isAuthenticated, async (req, res) => {
    try {
      const objectStorageService = new ObjectStorageService();
      const uploadURL = await objectStorageService.getObjectEntityUploadURL();
      res.json({ uploadURL });
    } catch (error) {
      console.error("Error creating upload URL:", error);
      res.status(500).json({ message: "Failed to create upload URL" });
    }
  });

  app.post('/api/tenants/:tenantId/documents', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      
      if (!req.body.documentURL || !req.body.name) {
        return res.status(400).json({ error: "documentURL and name are required" });
      }

      const objectStorageService = new ObjectStorageService();
      const objectPath = await objectStorageService.trySetObjectEntityAclPolicy(
        req.body.documentURL,
        {
          owner: userId,
          visibility: "private",
        }
      );

      const documentData = insertDocumentSchema.parse({
        tenantId: req.params.tenantId,
        name: req.body.name,
        filename: req.body.filename || req.body.name,
        fileSize: req.body.fileSize,
        mimeType: req.body.mimeType,
        objectPath,
        status: "processing",
      });

      const document = await storage.createDocument(documentData);
      
      // Process document asynchronously
      processDocumentAsync(document);
      
      res.json(document);
    } catch (error) {
      console.error("Error creating document:", error);
      res.status(500).json({ message: "Failed to create document" });
    }
  });

  app.get('/api/tenants/:tenantId/documents', isAuthenticated, async (req, res) => {
    try {
      const documents = await storage.getDocumentsByTenant(req.params.tenantId);
      res.json(documents);
    } catch (error) {
      console.error("Error fetching documents:", error);
      res.status(500).json({ message: "Failed to fetch documents" });
    }
  });

  // Serve protected documents
  app.get("/objects/:objectPath(*)", isAuthenticated, async (req: any, res) => {
    const userId = req.user?.claims?.sub;
    const objectStorageService = new ObjectStorageService();
    try {
      const objectFile = await objectStorageService.getObjectEntityFile(req.path);
      const canAccess = await objectStorageService.canAccessObjectEntity({
        objectFile,
        userId: userId,
        requestedPermission: ObjectPermission.READ,
      });
      if (!canAccess) {
        return res.sendStatus(401);
      }
      objectStorageService.downloadObject(objectFile, res);
    } catch (error) {
      console.error("Error checking object access:", error);
      if (error instanceof ObjectNotFoundError) {
        return res.sendStatus(404);
      }
      return res.sendStatus(500);
    }
  });

  // Conversation routes
  app.get('/api/tenants/:tenantId/conversations', isAuthenticated, async (req, res) => {
    try {
      const conversations = await storage.getConversationsByTenant(req.params.tenantId);
      res.json(conversations);
    } catch (error) {
      console.error("Error fetching conversations:", error);
      res.status(500).json({ message: "Failed to fetch conversations" });
    }
  });

  app.get('/api/conversations/:id/messages', isAuthenticated, async (req, res) => {
    try {
      const messages = await storage.getMessagesByConversation(req.params.id);
      res.json(messages);
    } catch (error) {
      console.error("Error fetching messages:", error);
      res.status(500).json({ message: "Failed to fetch messages" });
    }
  });

  // Analytics routes
  app.get('/api/tenants/:tenantId/analytics', isAuthenticated, async (req, res) => {
    try {
      const startDate = new Date(req.query.startDate as string || Date.now() - 30 * 24 * 60 * 60 * 1000);
      const endDate = new Date(req.query.endDate as string || Date.now());
      
      const analytics = await storage.getAnalytics(req.params.tenantId, startDate, endDate);
      res.json(analytics);
    } catch (error) {
      console.error("Error fetching analytics:", error);
      res.status(500).json({ message: "Failed to fetch analytics" });
    }
  });

  // Stripe billing routes
  app.post('/api/create-subscription', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const priceId = process.env.STRIPE_PRICE_ID || req.body.priceId;
      
      if (!priceId) {
        return res.status(400).json({ error: "Price ID is required" });
      }

      const result = await stripeService.getOrCreateSubscription(userId, priceId);
      res.json(result);
    } catch (error) {
      console.error("Error creating subscription:", error);
      res.status(500).json({ message: "Failed to create subscription" });
    }
  });

  app.post('/api/stripe/webhook', async (req, res) => {
    try {
      const signature = req.headers['stripe-signature'] as string;
      await stripeService.handleWebhook(req.body, signature);
      res.json({ received: true });
    } catch (error) {
      console.error("Stripe webhook error:", error);
      res.status(400).json({ error: "Webhook handling failed" });
    }
  });

  // Public chatbot API (for embedded widgets)
  app.post('/api/chat/:chatbotId', async (req, res) => {
    try {
      const { message, sessionId, conversationId } = req.body;
      const chatbotId = req.params.chatbotId;

      if (!message || !sessionId) {
        return res.status(400).json({ error: "Message and sessionId are required" });
      }

      const chatbot = await storage.getChatbot(chatbotId);
      if (!chatbot || !chatbot.isActive) {
        return res.status(404).json({ error: "Chatbot not found or inactive" });
      }

      // Get or create conversation
      let conversation;
      if (conversationId) {
        conversation = await storage.getConversation(conversationId);
      }
      
      if (!conversation) {
        conversation = await storage.createConversation({
          tenantId: chatbot.tenantId,
          chatbotId,
          sessionId,
        });
      }

      // Get conversation history
      const messages = await storage.getMessagesByConversation(conversation.id);
      const conversationHistory = messages.map(m => ({
        role: m.role,
        content: m.content,
      }));

      // Save user message
      await storage.createMessage({
        conversationId: conversation.id,
        role: "user",
        content: message,
      });

      // Generate AI response
      const startTime = Date.now();
      const { response, sources } = await ragService.generateResponse(
        chatbot.tenantId,
        chatbotId,
        message,
        conversationHistory
      );
      const responseTime = Date.now() - startTime;

      // Save AI response
      await storage.createMessage({
        conversationId: conversation.id,
        role: "assistant",
        content: response,
        metadata: { sources },
        responseTime,
      });

      res.json({
        response,
        conversationId: conversation.id,
        sources,
      });
    } catch (error) {
      console.error("Error processing chat message:", error);
      res.status(500).json({ error: "Failed to process message" });
    }
  });

  const httpServer = createServer(app);

  // WebSocket server for real-time updates
  const wss = new WebSocketServer({ server: httpServer, path: '/ws' });

  wss.on('connection', (ws: WebSocket, req) => {
    console.log('WebSocket connection established');

    ws.on('message', async (data) => {
      try {
        const message = JSON.parse(data.toString());
        
        // Handle different message types
        switch (message.type) {
          case 'subscribe_tenant':
            // Subscribe to tenant updates
            (ws as any).tenantId = message.tenantId;
            break;
            
          case 'chat_message':
            // Real-time chat processing
            // This would be handled by the REST API, but we can send updates here
            break;
        }
      } catch (error) {
        console.error('WebSocket message error:', error);
      }
    });

    ws.on('close', () => {
      console.log('WebSocket connection closed');
    });
  });

  return httpServer;
}

// Async function to process documents
async function processDocumentAsync(document: any) {
  try {
    // In a real implementation, you'd download the file from object storage
    // and extract text content based on the file type
    const mockContent = `This is mock content for document ${document.name}. 
    In a real implementation, this would be extracted from the actual file.`;
    
    await ragService.processDocument(document, mockContent);
  } catch (error) {
    console.error("Error processing document:", error);
  }
}
