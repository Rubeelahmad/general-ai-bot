require('dotenv').config();
const express = require('express');
const twilio = require('twilio');
const OpenAI = require('openai');

const app = express();
const port = process.env.PORT || 3000;

// Constants
const ONE_HOUR_MS = 3600000; // Milliseconds in one hour

// Middleware to parse incoming requests
app.use(express.urlencoded({ extended: false }));
app.use(express.json());

// Initialize OpenAI client
const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

// Store conversation history (in-memory for simplicity)
// In production, use Redis or a database
const conversations = new Map();

// Helper function to check if a conversation has expired
function isConversationExpired(conversation, expiryTime) {
  // Empty conversations should not be kept (defensive check, should not occur in practice)
  if (conversation.length === 0) {
    return true;
  }
  const lastMessage = conversation[conversation.length - 1];
  // Delete if no timestamp (should not occur) or if older than expiry time
  return !lastMessage.timestamp || lastMessage.timestamp < expiryTime;
}

// Twilio webhook endpoint for incoming WhatsApp messages
app.post('/webhook', async (req, res) => {
  try {
    const incomingMessage = req.body.Body;
    const from = req.body.From;

    console.log(`Received message from ${from}: ${incomingMessage}`);

    // Get or create conversation history for this user
    if (!conversations.has(from)) {
      conversations.set(from, []);
    }
    const history = conversations.get(from);

    // Add user message to history
    history.push({
      role: 'user',
      content: incomingMessage,
      timestamp: Date.now(),
    });

    // Keep only last 10 messages to manage context window
    if (history.length > 10) {
      history.splice(0, history.length - 10);
    }

    // Get AI response from OpenAI
    // Note: Using 'gpt-3.5-turbo' which points to the latest stable version.
    // For production, consider pinning to a specific version like 'gpt-3.5-turbo-0125'
    const completion = await openai.chat.completions.create({
      model: process.env.OPENAI_MODEL || 'gpt-3.5-turbo',
      messages: [
        {
          role: 'system',
          content: 'You are a helpful AI assistant on WhatsApp. Provide concise, friendly, and accurate responses.',
        },
        // Filter out timestamp field as OpenAI only accepts role and content
        ...history.map(({ role, content }) => ({ role, content })),
      ],
      max_tokens: 500,
      temperature: 0.7,
    });

    const aiResponse = completion.choices[0].message.content;

    // Add AI response to history
    history.push({
      role: 'assistant',
      content: aiResponse,
      timestamp: Date.now(),
    });

    // Send response back via Twilio
    const twiml = new twilio.twiml.MessagingResponse();
    twiml.message(aiResponse);

    res.type('text/xml');
    res.send(twiml.toString());

    console.log(`Sent response to ${from}: ${aiResponse}`);
  } catch (error) {
    console.error('Error processing message:', error);
    
    // Send error message to user
    const twiml = new twilio.twiml.MessagingResponse();
    twiml.message('Sorry, I encountered an error processing your message. Please try again.');
    
    res.type('text/xml');
    res.send(twiml.toString());
  }
});

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ 
    status: 'ok', 
    timestamp: new Date().toISOString(),
    conversationsActive: conversations.size,
  });
});

// Root endpoint
app.get('/', (req, res) => {
  res.json({
    name: 'General AI Bot for WhatsApp',
    version: '1.0.0',
    endpoints: {
      webhook: '/webhook (POST)',
      health: '/health (GET)',
    },
  });
});

// Clear old conversations periodically (every hour)
setInterval(() => {
  const oneHourAgo = Date.now() - ONE_HOUR_MS;
  for (const [key, value] of conversations.entries()) {
    if (isConversationExpired(value, oneHourAgo)) {
      conversations.delete(key);
      console.log(`Cleared conversation for ${key}`);
    }
  }
}, ONE_HOUR_MS);

// Start server
app.listen(port, () => {
  console.log(`WhatsApp AI Bot listening on port ${port}`);
  console.log(`Webhook URL: http://localhost:${port}/webhook`);
  console.log(`Health check: http://localhost:${port}/health`);
});
