const AppError = require("../errors/AppError");

function notFoundHandler(req, res) {
  res.status(404).json({
    error: `Rota "${req.method} ${req.originalUrl}" não encontrada.`,
  });
}

function errorHandler(err, req, res, next) {
  if (res.headersSent) {
    next(err);
    return;
  }

  if (err instanceof AppError) {
    res.status(err.statusCode).json({
      error: err.message,
      details: err.details,
    });
    return;
  }

  if (err?.code === "23505") {
    res.status(409).json({
      error: "Conflito de chave única ao persistir os dados do pedido.",
    });
    return;
  }

  if (err?.code === "23503") {
    res.status(409).json({
      error: "Violação de chave estrangeira ao persistir os dados do pedido.",
    });
    return;
  }

  if (err?.code === "42P01") {
    res.status(500).json({
      error:
        "Tabela inexistente no banco de dados (42P01). Verifique se o schema foi criado corretamente.",
    });
    return;
  }

  if (err?.code === "28P01") {
    res.status(500).json({
      error:
        "Falha de autenticação no PostgreSQL (28P01). Verifique credenciais de conexão no .env.",
    });
    return;
  }

  if (
    err?.code === "3D000" ||
    err?.code === "57P03" ||
    err?.code === "ECONNREFUSED" ||
    err?.code === "ENOTFOUND" ||
    err?.code === "ETIMEDOUT"
  ) {
    res.status(503).json({
      error: "Banco de dados indisponível no momento. Verifique conexão e status do PostgreSQL.",
    });
    return;
  }

  console.error(err);
  res.status(500).json({
    error: "Erro interno do servidor.",
  });
}

module.exports = {
  notFoundHandler,
  errorHandler,
};
