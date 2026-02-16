# General AI WhatsApp Bot

A full-stack Node.js, TypeScript, and Express-based AI bot platform for WhatsApp, featuring:
- WhatsApp Business API integration (Meta Graph API)
- OpenAI-powered chat and RAG (Retrieval-Augmented Generation)
- MongoDB (via Mongoose) for data persistence
- Qdrant for vector search and embeddings
- Swagger API documentation
- Admin endpoints for business management, ingestion, and testing
- Ngrok support for local development and webhook testing

## Features
- **WhatsApp Integration:** Receive and send messages via WhatsApp Business API
- **AI Chat:** Uses OpenAI for intelligent responses
- **RAG:** Retrieves relevant business data using Qdrant vector search
- **Admin APIs:** Manage businesses, ingest data, test messaging, and run RAG queries
- **Swagger Docs:** Interactive API documentation at `/docs`
- **Secure Config:** Uses `.env` for all secrets and tokens

## Architecture
- `src/index.ts` — Main server entry, mounts routes and Swagger docs
- `src/routes/webhook.ts` — WhatsApp webhook (GET for verification, POST for messages)
- `src/routes/admin.ts` — Admin endpoints (business, ingest, test-send, rag-test)
- `src/services/whatsapp.ts` — WhatsApp API client
- `src/services/openaiClient.ts` — OpenAI API client
- `src/services/vector.ts` — Qdrant vector search integration
- `src/models/` — Mongoose models for Business, CatalogItem, Conversation, Order
- `src/scripts/seed.ts` — Data seeding script
- `src/config/db.ts` — MongoDB connection
- `src/utils/` — Logger and parser utilities

## Setup
1. **Clone the repo:**
   ```sh
   git clone https://github.com/yourusername/general-ai-bot.git
   cd general-ai-bot
   ```
2. **Install dependencies:**
   ```sh
   npm install
   ```
3. **Configure environment:**
   - Copy `.env.example` to `.env` and fill in all required values (MongoDB URI, OpenAI key, WhatsApp tokens, Qdrant URL, etc.)
4. **Start the server:**
   ```sh
   npm run dev
   ```
5. **Expose local server (for webhooks):**
   ```sh
   ngrok http 3000
   ```
6. **Access Swagger docs:**
   - Visit `http://localhost:3000/docs`

## WhatsApp API Integration
- Set up a WhatsApp Business App in Meta
- Use your ngrok public URL for webhook configuration
- Set the verify token in Meta to match your `.env` value
- Ensure your WhatsApp Business Account is unlocked and approved

## API Endpoints
- **Webhook:** `/webhook/whatsapp` (GET for verification, POST for messages)
- **Admin:** `/admin/business`, `/admin/ingest`, `/admin/test-send`, `/admin/rag-test`
- **Swagger Docs:** `/docs` (UI), `/docs.json` (raw spec)

## Technologies Used
- Node.js, TypeScript, Express
- MongoDB, Mongoose
- OpenAI API
- Qdrant
- Swagger (swagger-jsdoc, swagger-ui-express)
- Ngrok

## Contributing
Pull requests are welcome! For major changes, please open an issue first to discuss what you would like to change.

## License
MIT
