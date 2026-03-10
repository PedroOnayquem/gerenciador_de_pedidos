require("dotenv").config({ quiet: true });

const express = require("express");
const swaggerUi = require("swagger-ui-express");
const { initializeDatabase } = require("./database");
const orderRoutes = require("./routes/orderRoutes");
const swaggerDocument = require("./docs/swagger");
const { notFoundHandler, errorHandler } = require("./middlewares/errorHandlers");

const PORT = Number(process.env.PORT) || 3000;

async function bootstrap() {
  await initializeDatabase();

  const app = express();
  app.use(express.json({ limit: "1mb" }));

  app.get("/", (req, res) => {
    res.status(200).json({
      name: "API de Pedidos",
      status: "online",
      endpoints: [
        "GET /health",
        "GET /docs",
        "POST /order",
        "GET /order/list",
        "GET /order/:orderId",
        "PUT /order/:orderId",
        "DELETE /order/:orderId",
      ],
    });
  });

  // Evita 404 de favicon quando a API é aberta no navegador.
  app.get("/favicon.ico", (req, res) => {
    res.status(204).end();
  });

  app.get("/health", (req, res) => {
    res.status(200).json({ status: "ok" });
  });

  app.use("/docs", swaggerUi.serve, swaggerUi.setup(swaggerDocument));

  app.use(orderRoutes);
  app.use(notFoundHandler);
  app.use(errorHandler);

  app.listen(PORT, () => {
    console.log(`API de pedidos disponível em http://localhost:${PORT}`);
  });
}

bootstrap().catch((error) => {
  console.error("Falha ao iniciar a API:", error.message || error);
  process.exit(1);
});
