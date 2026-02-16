# General AI Bot for WhatsApp 🤖💬

A powerful AI-powered chatbot for WhatsApp built with Node.js, OpenAI, and Twilio. This bot provides intelligent, context-aware responses to WhatsApp messages using advanced language models.

## Features

- 🧠 **AI-Powered Responses**: Uses OpenAI's GPT models for intelligent conversations
- 💬 **WhatsApp Integration**: Seamless integration with WhatsApp via Twilio
- 🔄 **Conversation Context**: Maintains conversation history for context-aware responses
- ⚡ **Real-time Processing**: Instant message processing and responses
- 🔒 **Secure**: Environment-based configuration for sensitive credentials
- 📊 **Health Monitoring**: Built-in health check endpoint
- 🎯 **Easy Setup**: Simple configuration and deployment

## Prerequisites

Before you begin, ensure you have:

- Node.js (v14 or higher)
- npm or yarn package manager
- OpenAI API key ([Get one here](https://platform.openai.com/api-keys))
- Twilio account ([Sign up here](https://www.twilio.com/try-twilio))
- Twilio WhatsApp Sandbox enabled or approved WhatsApp Business API

## Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/Rubeelahmad/general-ai-bot.git
   cd general-ai-bot
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Configure environment variables**
   
   Copy the example environment file:
   ```bash
   cp .env.example .env
   ```
   
   Edit `.env` and add your credentials:
   ```env
   OPENAI_API_KEY=sk-your-openai-api-key
   OPENAI_MODEL=gpt-3.5-turbo
   TWILIO_ACCOUNT_SID=your-twilio-account-sid
   TWILIO_AUTH_TOKEN=your-twilio-auth-token
   TWILIO_WHATSAPP_NUMBER=whatsapp:+14155238886
   PORT=3000
   ```

## Twilio Setup

1. **Create a Twilio Account**
   - Sign up at [twilio.com](https://www.twilio.com/try-twilio)
   - Get your Account SID and Auth Token from the dashboard

2. **Enable WhatsApp Sandbox** (for testing)
   - Go to Twilio Console → Messaging → Try it out → Send a WhatsApp message
   - Follow the instructions to join the sandbox
   - Note the sandbox number (usually +1 415 523 8886)

3. **Configure Webhook**
   - In Twilio Console, go to WhatsApp Sandbox Settings
   - Set "When a message comes in" to: `https://your-domain.com/webhook`
   - For local testing, use ngrok: `ngrok http 3000`
   - Set the webhook URL to your ngrok URL: `https://xxxx.ngrok.io/webhook`

## Usage

1. **Start the server**
   ```bash
   npm start
   ```

2. **Test locally with ngrok** (for development)
   ```bash
   # In a separate terminal
   ngrok http 3000
   
   # Copy the ngrok URL and set it as your Twilio webhook
   ```

3. **Send a message**
   - Send a WhatsApp message to your Twilio number
   - The bot will respond with AI-generated replies!

## API Endpoints

### Webhook (POST /webhook)
Receives incoming WhatsApp messages from Twilio.

### Health Check (GET /health)
Returns server health status and statistics.
```json
{
  "status": "ok",
  "timestamp": "2024-01-15T10:30:00.000Z",
  "conversationsActive": 5
}
```

### Root (GET /)
Returns API information and available endpoints.

## Configuration

### Environment Variables

| Variable | Description | Default | Required |
|----------|-------------|---------|----------|
| `OPENAI_API_KEY` | Your OpenAI API key | - | Yes |
| `OPENAI_MODEL` | OpenAI model to use | gpt-3.5-turbo | No |
| `TWILIO_ACCOUNT_SID` | Twilio Account SID | - | Yes |
| `TWILIO_AUTH_TOKEN` | Twilio Auth Token | - | Yes |
| `TWILIO_WHATSAPP_NUMBER` | Twilio WhatsApp number | whatsapp:+14155238886 | No |
| `PORT` | Server port | 3000 | No |

### Conversation Management

- Conversations are stored in-memory (Map)
- Each user's last 10 messages are kept for context
- Old conversations are automatically cleared every hour
- For production, consider using Redis or a database

## Deployment

### Deploy to Heroku

1. Create a new Heroku app
   ```bash
   heroku create your-app-name
   ```

2. Set environment variables
   ```bash
   heroku config:set OPENAI_API_KEY=your-key
   heroku config:set TWILIO_ACCOUNT_SID=your-sid
   heroku config:set TWILIO_AUTH_TOKEN=your-token
   ```

3. Deploy
   ```bash
   git push heroku main
   ```

4. Update Twilio webhook URL to your Heroku app URL

### Deploy to Render, Railway, or AWS

Follow similar steps:
1. Create a new web service
2. Set environment variables
3. Deploy from GitHub
4. Update Twilio webhook URL

## Architecture

```
┌─────────────┐         ┌──────────────┐         ┌─────────────┐
│   WhatsApp  │ ────▶   │    Twilio    │ ────▶   │  Your Bot   │
│    User     │         │   (Webhook)  │         │  (Express)  │
└─────────────┘         └──────────────┘         └─────────────┘
                                                         │
                                                         │
                                                         ▼
                                                  ┌─────────────┐
                                                  │  OpenAI API │
                                                  │   (GPT-3.5) │
                                                  └─────────────┘
```

## Troubleshooting

### Bot not responding
- Check if server is running (`npm start`)
- Verify webhook URL is correctly set in Twilio
- Check logs for error messages
- Ensure environment variables are set correctly

### OpenAI API errors
- Verify API key is valid
- Check API usage limits and billing
- Ensure model name is correct (e.g., gpt-3.5-turbo)

### Twilio webhook errors
- Ensure webhook URL is publicly accessible (use ngrok for local testing)
- Check webhook URL format: `https://your-domain.com/webhook`
- Verify Twilio credentials are correct

## Development

### Project Structure
```
general-ai-bot/
├── index.js           # Main application file
├── package.json       # Node.js dependencies
├── .env              # Environment variables (not committed)
├── .env.example      # Example environment file
├── .gitignore        # Git ignore rules
└── README.md         # This file
```

### Adding Features

To extend the bot:
1. Modify `index.js` to add new message handlers
2. Add new endpoints for additional functionality
3. Integrate other APIs or services as needed

## Security Best Practices

- ✅ Never commit `.env` file to version control
- ✅ Use environment variables for all secrets
- ✅ Keep dependencies updated
- ✅ Use HTTPS in production
- ✅ Validate incoming webhook requests
- ✅ Implement rate limiting for production use

## Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

## License

This project is licensed under the MIT License.

## Support

For issues or questions:
- Open an issue on [GitHub](https://github.com/Rubeelahmad/general-ai-bot/issues)
- Check [Twilio documentation](https://www.twilio.com/docs/whatsapp)
- Check [OpenAI documentation](https://platform.openai.com/docs)

## Acknowledgments

- [OpenAI](https://openai.com/) for the GPT API
- [Twilio](https://www.twilio.com/) for WhatsApp integration
- [Express.js](https://expressjs.com/) for the web framework

---

Made with ❤️ by the community