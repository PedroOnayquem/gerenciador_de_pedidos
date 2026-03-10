require("dotenv").config({ quiet: true });

const { Pool } = require("pg");

const REQUIRED_ENV_VARS = ["PGHOST", "PGPORT", "PGDATABASE", "PGUSER", "PGPASSWORD"];
let dbInstance;

function normalizeEnvValue(value, options = {}) {
  if (typeof value !== "string") {
    return value;
  }

  const { trim = true } = options;
  const cleaned = trim ? value.trim() : value;

  if (
    (cleaned.startsWith('"') && cleaned.endsWith('"')) ||
    (cleaned.startsWith("'") && cleaned.endsWith("'"))
  ) {
    return cleaned.slice(1, -1);
  }

  return cleaned;
}

function buildPoolConfigFromEnv() {
  const missingVars = REQUIRED_ENV_VARS.filter((envName) => !(envName in process.env));

  if (missingVars.length > 0) {
    throw new Error(
      `Variáveis ausentes no .env: ${missingVars.join(", ")}. Configure PostgreSQL antes de iniciar a API.`
    );
  }

  const host = normalizeEnvValue(process.env.PGHOST);
  const portRaw = normalizeEnvValue(process.env.PGPORT);
  const database = normalizeEnvValue(process.env.PGDATABASE);
  const user = normalizeEnvValue(process.env.PGUSER);
  const password = normalizeEnvValue(process.env.PGPASSWORD, { trim: false });
  const parsedPort = Number.parseInt(portRaw, 10);

  if (!Number.isInteger(parsedPort) || parsedPort <= 0) {
    throw new Error('Valor inválido em PGPORT. Use uma porta numérica válida, ex: "5432".');
  }

  if (!host || !database || !user) {
    throw new Error("PGHOST, PGDATABASE e PGUSER devem conter valores não vazios no .env.");
  }

  return {
    host,
    port: parsedPort,
    database,
    user,
    password: String(password ?? ""),
  };
}

function logSafeConnectionConfig(config) {
  console.info("[db] Config de conexão:");
  console.info(`[db] host=${config.host}`);
  console.info(`[db] port=${config.port}`);
  console.info(`[db] database=${config.database}`);
  console.info(`[db] user=${config.user}`);
  console.info(`[db] passwordDefined=${Boolean(config.password)}`);
}

function normalizeConnectionError(error) {
  if (!error) {
    return new Error("Erro desconhecido ao conectar no PostgreSQL.");
  }

  if (String(error.message || "").includes("client password must be a string")) {
    return new Error(
      "Senha inválida para PostgreSQL. Defina PGPASSWORD com um valor de texto válido no arquivo .env."
    );
  }

  if (error.code === "28P01") {
    return new Error(
      "Falha na autenticação do PostgreSQL. Verifique PGUSER e PGPASSWORD no arquivo .env."
    );
  }

  if (error.code === "28000") {
    return new Error(
      "Usuário do PostgreSQL inválido ou sem permissão de login. Verifique PGUSER no arquivo .env."
    );
  }

  if (error.code === "3D000") {
    return new Error(
      "Banco PostgreSQL inexistente. Verifique PGDATABASE no .env ou crie o banco informado."
    );
  }

  if (error.code === "57P03" || error.code === "ECONNREFUSED") {
    return new Error(
      "Servidor PostgreSQL indisponível/desligado. Verifique se o serviço está em execução."
    );
  }

  if (error.code === "ENOTFOUND" || error.code === "ETIMEDOUT") {
    return new Error(
      "Não foi possível alcançar o servidor PostgreSQL. Verifique PGHOST, PGPORT e a rede."
    );
  }

  return error;
}

function normalizeSchemaError(error) {
  if (!error) {
    return new Error("Erro desconhecido ao validar esquema no PostgreSQL.");
  }

  if (error.code === "42P01") {
    return new Error(
      'Tabela inexistente no PostgreSQL (42P01). Verifique permissões e execução das queries de criação de schema.'
    );
  }

  return error;
}

async function ensureSchema(pool) {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS "Order" (
      "orderId" TEXT PRIMARY KEY,
      "value" DOUBLE PRECISION NOT NULL,
      "creationDate" TIMESTAMPTZ NOT NULL
    );
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS "Items" (
      "id" BIGSERIAL PRIMARY KEY,
      "orderId" TEXT NOT NULL,
      "productId" INTEGER NOT NULL,
      "quantity" INTEGER NOT NULL,
      "price" DOUBLE PRECISION NOT NULL,
      CONSTRAINT "fk_items_order"
        FOREIGN KEY ("orderId")
        REFERENCES "Order"("orderId")
        ON DELETE CASCADE
    );
  `);
}

async function initializeDatabase() {
  if (dbInstance) {
    return dbInstance;
  }

  const config = buildPoolConfigFromEnv();
  logSafeConnectionConfig(config);

  dbInstance = new Pool(config);

  try {
    // 1) Primeiro valida autenticação e conexão.
    await dbInstance.query("SELECT 1");
  } catch (error) {
    const normalizedError = normalizeConnectionError(error);
    await dbInstance.end().catch(() => undefined);
    dbInstance = undefined;
    throw normalizedError;
  }

  try {
    // 2) Depois valida/cria schema.
    await ensureSchema(dbInstance);
  } catch (error) {
    const normalizedError = normalizeSchemaError(error);
    await dbInstance.end().catch(() => undefined);
    dbInstance = undefined;
    throw normalizedError;
  }

  console.info("[db] Conexão com PostgreSQL validada com sucesso.");
  return dbInstance;
}

function getDatabase() {
  if (!dbInstance) {
    throw new Error("Banco de dados não foi inicializado.");
  }

  return dbInstance;
}

module.exports = {
  initializeDatabase,
  getDatabase,
};
