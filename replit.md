# Overview

InsightIQ is a SaaS platform for AI-powered customer support chatbots using RAG (Retrieval-Augmented Generation) technology. The platform allows businesses to create, manage, and deploy intelligent chatbots that can answer customer questions based on their knowledge base documents. It features a multi-tenant architecture supporting multiple organizations, real-time analytics, subscription billing, and embeddable chat widgets.

# User Preferences

Preferred communication style: Simple, everyday language.

# System Architecture

## Frontend Architecture
- **React with TypeScript**: Modern React setup using functional components and hooks
- **Vite Build System**: Fast development server and optimized production builds
- **UI Components**: Shadcn/ui component library built on Radix UI primitives
- **Styling**: Tailwind CSS with custom design tokens and professional SaaS theme
- **Routing**: Wouter for lightweight client-side routing
- **State Management**: TanStack Query for server state management and caching
- **Forms**: React Hook Form with Zod validation for type-safe form handling

## Backend Architecture
- **Express.js**: Node.js web framework for REST API endpoints
- **TypeScript**: Full type safety across the entire codebase
- **Authentication**: Replit Auth with OpenID Connect for secure user authentication
- **Session Management**: Express sessions with PostgreSQL storage
- **API Design**: RESTful endpoints organized by feature (tenants, chatbots, documents, conversations)

## Database Design
- **PostgreSQL with Drizzle ORM**: Type-safe database operations with schema-first approach
- **Multi-tenant Schema**: Separate tenants table with user-tenant relationships and role-based access
- **Document Storage**: Documents table with chunking for RAG processing
- **Vector Embeddings**: Document chunks with embedding storage for semantic search
- **Analytics Tracking**: Comprehensive conversation and message analytics

## AI/RAG System
- **OpenAI Integration**: GPT models for chat responses and text embeddings
- **Document Processing**: Automated chunking of uploaded documents into searchable segments
- **Vector Search**: Semantic similarity search using OpenAI embeddings
- **Context Injection**: Retrieval of relevant document chunks to enhance AI responses
- **Conversation Memory**: Persistent conversation state across chat sessions

## File Storage & Management
- **Google Cloud Storage**: Object storage for document files with ACL-based access control
- **Uppy Integration**: Modern file upload interface with progress tracking and validation
- **Direct Upload**: Presigned URLs for efficient client-to-cloud uploads
- **Access Control**: Custom ACL system for fine-grained file permissions

## Payment Processing
- **Stripe Integration**: Subscription billing with customer and payment management
- **React Stripe Elements**: Secure payment form components
- **Subscription Management**: Automated billing cycles and subscription status tracking
- **Usage Analytics**: Conversation and message tracking for billing purposes

## Multi-tenancy & Security
- **Tenant Isolation**: Database-level tenant separation with user-tenant role mapping
- **Authentication Middleware**: Replit Auth integration with session validation
- **Role-Based Access**: Granular permissions (super_admin, tenant_admin, end_user)
- **API Security**: Request validation and authorization on all protected endpoints

## Embeddable Widget
- **Vanilla JavaScript Widget**: Standalone chat widget for customer websites
- **Customizable Appearance**: Configurable colors, positioning, and branding
- **WebSocket Support**: Real-time chat communication with auto-reconnection
- **Cross-origin Integration**: Secure embedding with configurable domains

# External Dependencies

## Core Services
- **Neon Database**: PostgreSQL hosting with connection pooling via @neondatabase/serverless
- **OpenAI API**: GPT models and text embeddings for AI functionality
- **Google Cloud Storage**: Object storage for document files and media
- **Stripe**: Payment processing and subscription management
- **Replit Auth**: Authentication and user management service

## Development Tools
- **Vite**: Frontend build tool with HMR and optimization
- **Drizzle Kit**: Database schema management and migrations
- **TypeScript**: Type checking and development experience
- **ESBuild**: Fast JavaScript bundling for production

## UI Libraries
- **Radix UI**: Accessible component primitives for complex UI elements
- **Tailwind CSS**: Utility-first CSS framework with custom design system
- **Lucide React**: Icon library for consistent visual elements
- **Uppy**: File upload library with dashboard interface

## Real-time Features
- **WebSocket (ws)**: Real-time chat communication
- **TanStack Query**: Optimistic updates and real-time data synchronization