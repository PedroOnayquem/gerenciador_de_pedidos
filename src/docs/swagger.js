const swaggerDocument = {
  openapi: "3.0.3",
  info: {
    title: "API de Pedidos",
    version: "1.0.0",
    description:
      "API para criação, leitura, atualização e exclusão de pedidos com mapeamento do payload de entrada.",
  },
  servers: [
    {
      url: "http://localhost:3000",
      description: "Servidor local",
    },
  ],
  tags: [
    { name: "Health", description: "Verificação de saúde da API" },
    { name: "Order", description: "Operações de pedidos" },
  ],
  components: {
    schemas: {
      IncomingItem: {
        type: "object",
        required: ["idItem", "quantidadeItem", "valorItem"],
        properties: {
          idItem: { type: "string", example: "2434" },
          quantidadeItem: { type: "integer", example: 1 },
          valorItem: { type: "number", example: 1000 },
        },
      },
      IncomingOrder: {
        type: "object",
        required: ["numeroPedido", "valorTotal", "dataCriacao", "items"],
        properties: {
          numeroPedido: { type: "string", example: "v10089015vdb-01" },
          valorTotal: { type: "number", example: 10000 },
          dataCriacao: { type: "string", format: "date-time" },
          items: {
            type: "array",
            minItems: 1,
            items: { $ref: "#/components/schemas/IncomingItem" },
          },
        },
      },
      OrderItem: {
        type: "object",
        properties: {
          productId: { type: "integer", example: 2434 },
          quantity: { type: "integer", example: 1 },
          price: { type: "number", example: 1000 },
        },
      },
      Order: {
        type: "object",
        properties: {
          orderId: { type: "string", example: "v10089015vdb" },
          value: { type: "number", example: 10000 },
          creationDate: {
            type: "string",
            format: "date-time",
            example: "2023-07-19T12:24:11.529Z",
          },
          items: {
            type: "array",
            items: { $ref: "#/components/schemas/OrderItem" },
          },
        },
      },
      ErrorResponse: {
        type: "object",
        properties: {
          error: { type: "string", example: "Pedido não encontrado." },
          details: { nullable: true },
        },
      },
      OrderListResponse: {
        type: "object",
        properties: {
          orders: {
            type: "array",
            items: { $ref: "#/components/schemas/Order" },
          },
        },
      },
    },
  },
  paths: {
    "/health": {
      get: {
        tags: ["Health"],
        summary: "Verifica status da API",
        responses: {
          "200": {
            description: "API ativa",
          },
        },
      },
    },
    "/order": {
      post: {
        tags: ["Order"],
        summary: "Cria novo pedido",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/IncomingOrder" },
            },
          },
        },
        responses: {
          "201": {
            description: "Pedido criado",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/Order" },
              },
            },
          },
          "400": {
            description: "Payload inválido",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/ErrorResponse" },
              },
            },
          },
          "409": {
            description: "Pedido já existe",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/ErrorResponse" },
              },
            },
          },
        },
      },
    },
    "/order/list": {
      get: {
        tags: ["Order"],
        summary: "Lista todos os pedidos",
        responses: {
          "200": {
            description: "Lista de pedidos",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/OrderListResponse" },
              },
            },
          },
        },
      },
    },
    "/order/{orderId}": {
      get: {
        tags: ["Order"],
        summary: "Busca pedido por ID",
        parameters: [
          {
            in: "path",
            name: "orderId",
            required: true,
            schema: { type: "string" },
          },
        ],
        responses: {
          "200": {
            description: "Pedido encontrado",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/Order" },
              },
            },
          },
          "404": {
            description: "Pedido não encontrado",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/ErrorResponse" },
              },
            },
          },
        },
      },
      put: {
        tags: ["Order"],
        summary: "Atualiza pedido por ID",
        parameters: [
          {
            in: "path",
            name: "orderId",
            required: true,
            schema: { type: "string" },
          },
        ],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/IncomingOrder" },
            },
          },
        },
        responses: {
          "200": {
            description: "Pedido atualizado",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/Order" },
              },
            },
          },
          "400": {
            description: "Payload inválido",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/ErrorResponse" },
              },
            },
          },
          "404": {
            description: "Pedido não encontrado",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/ErrorResponse" },
              },
            },
          },
        },
      },
      delete: {
        tags: ["Order"],
        summary: "Remove pedido por ID",
        parameters: [
          {
            in: "path",
            name: "orderId",
            required: true,
            schema: { type: "string" },
          },
        ],
        responses: {
          "204": {
            description: "Pedido removido",
          },
          "404": {
            description: "Pedido não encontrado",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/ErrorResponse" },
              },
            },
          },
        },
      },
    },
  },
};

module.exports = swaggerDocument;

