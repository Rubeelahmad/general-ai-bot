import swaggerJSDoc from "swagger-jsdoc";

export function buildSwaggerSpec(baseUrl?: string) {
  return swaggerJSDoc({
    definition: {
      openapi: "3.0.3",
      info: {
        title: "General AI Bot API",
        version: "1.0.0",
        description: "API documentation for the WhatsApp AI bot service."
      },
      servers: [
        {
          url: baseUrl || "http://localhost:3000"
        }
      ],
      tags: [
        { name: "Webhook", description: "WhatsApp webhook endpoints" },
        { name: "Admin", description: "Admin and testing endpoints" }
      ],
      paths: {
        "/webhook/whatsapp": {
          get: {
            tags: ["Webhook"],
            summary: "Verify WhatsApp webhook",
            description: "Meta calls this to verify the webhook URL.",
            parameters: [
              {
                name: "hub.mode",
                in: "query",
                required: true,
                schema: { type: "string", example: "subscribe" }
              },
              {
                name: "hub.verify_token",
                in: "query",
                required: true,
                schema: { type: "string", example: "verify_token_example" }
              },
              {
                name: "hub.challenge",
                in: "query",
                required: true,
                schema: { type: "string", example: "123456" }
              }
            ],
            responses: {
              "200": {
                description: "Verification challenge response",
                content: {
                  "text/plain": {
                    schema: { type: "string" },
                    example: "123456"
                  }
                }
              },
              "403": {
                description: "Verification failed",
                content: {
                  "text/plain": {
                    schema: { type: "string" },
                    example: "forbidden"
                  }
                }
              }
            }
          },
          post: {
            tags: ["Webhook"],
            summary: "Receive WhatsApp messages",
            description: "Handles incoming WhatsApp webhook events.",
            requestBody: {
              required: true,
              content: {
                "application/json": {
                  schema: { $ref: "#/components/schemas/WhatsAppWebhook" }
                }
              }
            },
            responses: {
              "200": { description: "Event handled" },
              "500": { description: "Server error" }
            }
          }
        },
        "/admin/business": {
          post: {
            tags: ["Admin"],
            summary: "Create or update a business",
            requestBody: {
              required: true,
              content: {
                "application/json": {
                  schema: { $ref: "#/components/schemas/Business" }
                }
              }
            },
            responses: {
              "200": {
                description: "Upserted business",
                content: {
                  "application/json": {
                    schema: { $ref: "#/components/schemas/Business" }
                  }
                }
              },
              "400": { description: "Missing businessId" },
              "500": { description: "Server error" }
            }
          }
        },
        "/admin/business/{id}/ingest": {
          post: {
            tags: ["Admin"],
            summary: "Ingest business data into vector DB",
            parameters: [
              {
                name: "id",
                in: "path",
                required: true,
                schema: { type: "string" }
              }
            ],
            responses: {
              "200": {
                description: "Ingest completed",
                content: {
                  "application/json": {
                    schema: { type: "object", properties: { ok: { type: "boolean" } } },
                    example: { ok: true }
                  }
                }
              },
              "500": { description: "Ingest failed" }
            }
          }
        },
        "/admin/test-send": {
          get: {
            tags: ["Admin"],
            summary: "Send a test WhatsApp message",
            parameters: [
              {
                name: "to",
                in: "query",
                required: true,
                schema: { type: "string", example: "+15551234567" }
              },
              {
                name: "text",
                in: "query",
                required: false,
                schema: { type: "string", example: "Hello from test-send" }
              }
            ],
            responses: {
              "200": {
                description: "Message sent",
                content: {
                  "application/json": {
                    schema: {
                      type: "object",
                      properties: {
                        ok: { type: "boolean" },
                        result: { type: "object" }
                      }
                    }
                  }
                }
              },
              "400": { description: "Missing 'to' query" },
              "500": { description: "Send failed" }
            }
          }
        },
        "/admin/rag-test": {
          get: {
            tags: ["Admin"],
            summary: "Test vector search (RAG)",
            parameters: [
              {
                name: "query",
                in: "query",
                required: true,
                schema: { type: "string", example: "What are your delivery hours?" }
              },
              {
                name: "businessId",
                in: "query",
                required: false,
                schema: { type: "string", example: "biz001" }
              }
            ],
            responses: {
              "200": {
                description: "RAG results",
                content: {
                  "application/json": {
                    schema: {
                      type: "object",
                      properties: {
                        query: { type: "string" },
                        businessId: { type: "string" },
                        embeddingDim: { type: "integer" },
                        resultsCount: { type: "integer" },
                        results: {
                          type: "array",
                          items: {
                            type: "object",
                            properties: {
                              score: { type: "number" },
                              payload: { type: "object" },
                              id: { type: "string" }
                            }
                          }
                        }
                      }
                    }
                  }
                }
              },
              "400": { description: "Missing query" },
              "500": { description: "RAG test failed" }
            }
          }
        }
      },
      components: {
        schemas: {
          Business: {
            type: "object",
            required: ["businessId"],
            properties: {
              businessId: { type: "string", example: "biz001" },
              name: { type: "string", example: "Demo Cafe" },
              type: { type: "string", example: "restaurant" },
              locale: { type: "string", example: "en-US" },
              currency: { type: "string", example: "AED" },
              contact: {
                type: "object",
                properties: {
                  whatsappPhoneId: { type: "string", example: "896691463528377" },
                  metaToken: { type: "string", example: "<META_TOKEN>" }
                }
              },
              hours: { type: "object", additionalProperties: true },
              policies: { type: "string", example: "No refunds after 24 hours" },
              catalog: {
                type: "array",
                items: { $ref: "#/components/schemas/CatalogItem" }
              },
              createdAt: { type: "string", format: "date-time" }
            }
          },
          CatalogItem: {
            type: "object",
            properties: {
              id: { type: "string", example: "item_001" },
              name: { type: "string", example: "Latte" },
              aliases: { type: "array", items: { type: "string" }, example: ["cafe latte", "latte"] },
              price: { type: "number", example: 18.5 },
              currency: { type: "string", example: "AED" },
              available: { type: "boolean", example: true },
              stock: { type: "integer", nullable: true, example: 12 },
              meta: { type: "object", additionalProperties: true }
            }
          },
          WhatsAppWebhook: {
            type: "object",
            properties: {
              entry: {
                type: "array",
                items: {
                  type: "object",
                  properties: {
                    changes: {
                      type: "array",
                      items: {
                        type: "object",
                        properties: {
                          value: {
                            type: "object",
                            properties: {
                              metadata: {
                                type: "object",
                                properties: {
                                  phone_number_id: { type: "string" }
                                }
                              },
                              messages: {
                                type: "array",
                                items: {
                                  type: "object",
                                  properties: {
                                    from: { type: "string" },
                                    text: { type: "object", properties: { body: { type: "string" } } },
                                    button: { type: "object", properties: { text: { type: "string" } } }
                                  }
                                }
                              }
                            }
                          }
                        }
                      }
                    }
                  }
                }
              }
            }
          }
        }
      }
    },
    apis: []
  });
}
