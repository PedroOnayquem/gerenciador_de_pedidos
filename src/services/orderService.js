const AppError = require("../errors/AppError");
const { getDatabase } = require("../database");
const orderRepository = require("../repositories/orderRepository");

function normalizeOrderId(rawOrderId) {
  if (typeof rawOrderId !== "string") {
    return "";
  }

  return rawOrderId.trim().split("-")[0];
}

function toIsoDate(rawDate) {
  const parsedDate = new Date(rawDate);

  if (Number.isNaN(parsedDate.getTime())) {
    throw new AppError('Campo "dataCriacao" inválido. Use uma data ISO 8601 válida.', 400);
  }

  return parsedDate.toISOString();
}

function mapItem(item, index) {
  if (!item || typeof item !== "object") {
    throw new AppError(`Item ${index + 1} inválido.`, 400);
  }

  const productId = Number.parseInt(String(item.idItem), 10);
  const quantity = Number(item.quantidadeItem);
  const price = Number(item.valorItem);

  if (!Number.isInteger(productId)) {
    throw new AppError(`Campo "idItem" inválido no item ${index + 1}.`, 400);
  }

  if (!Number.isInteger(quantity) || quantity <= 0) {
    throw new AppError(
      `Campo "quantidadeItem" inválido no item ${index + 1}. Informe inteiro maior que zero.`,
      400
    );
  }

  if (!Number.isFinite(price) || price < 0) {
    throw new AppError(
      `Campo "valorItem" inválido no item ${index + 1}. Informe número maior ou igual a zero.`,
      400
    );
  }

  return {
    productId,
    quantity,
    price,
  };
}

function mapIncomingPayload(payload) {
  if (!payload || typeof payload !== "object") {
    throw new AppError("Body inválido. Envie um JSON com os campos do pedido.", 400);
  }

  const orderId = normalizeOrderId(payload.numeroPedido);
  const value = Number(payload.valorTotal);
  const creationDate = toIsoDate(payload.dataCriacao);

  if (!orderId) {
    throw new AppError('Campo "numeroPedido" é obrigatório.', 400);
  }

  if (!Number.isFinite(value) || value < 0) {
    throw new AppError('Campo "valorTotal" inválido. Informe número maior ou igual a zero.', 400);
  }

  if (!Array.isArray(payload.items) || payload.items.length === 0) {
    throw new AppError('Campo "items" é obrigatório e deve conter pelo menos um item.', 400);
  }

  const items = payload.items.map((item, index) => mapItem(item, index));

  return {
    orderId,
    value,
    creationDate,
    items,
  };
}

function mapOutput(order) {
  const creationDate =
    order.creationDate instanceof Date
      ? order.creationDate.toISOString()
      : new Date(order.creationDate).toISOString();

  return {
    orderId: order.orderId,
    value: Number(order.value),
    creationDate,
    items: order.items.map((item) => ({
      productId: Number(item.productId),
      quantity: Number(item.quantity),
      price: Number(item.price),
    })),
  };
}

async function createOrder(payload) {
  const database = getDatabase();
  const mappedOrder = mapIncomingPayload(payload);
  const existingOrder = await orderRepository.getOrderById(database, mappedOrder.orderId);

  if (existingOrder) {
    throw new AppError(`Pedido "${mappedOrder.orderId}" já existe.`, 409);
  }

  await orderRepository.createOrder(database, mappedOrder);
  return mapOutput(mappedOrder);
}

async function getOrderById(rawOrderId) {
  const database = getDatabase();
  const orderId = normalizeOrderId(rawOrderId);

  if (!orderId) {
    throw new AppError("Parâmetro orderId inválido.", 400);
  }

  const order = await orderRepository.getOrderById(database, orderId);

  if (!order) {
    throw new AppError(`Pedido "${orderId}" não encontrado.`, 404);
  }

  return mapOutput(order);
}

async function listOrders() {
  const database = getDatabase();
  const orders = await orderRepository.listOrders(database);
  return orders.map(mapOutput);
}

async function updateOrder(rawOrderId, payload) {
  const database = getDatabase();
  const orderId = normalizeOrderId(rawOrderId);

  if (!orderId) {
    throw new AppError("Parâmetro orderId inválido.", 400);
  }

  const payloadWithOrderId = {
    ...payload,
    numeroPedido: payload?.numeroPedido ?? orderId,
  };
  const mappedOrder = mapIncomingPayload(payloadWithOrderId);

  if (mappedOrder.orderId !== orderId) {
    throw new AppError(
      'O "numeroPedido" informado no body não corresponde ao orderId da URL.',
      400
    );
  }

  const updatedOrder = await orderRepository.updateOrder(database, orderId, mappedOrder);

  if (!updatedOrder) {
    throw new AppError(`Pedido "${orderId}" não encontrado.`, 404);
  }

  return mapOutput(updatedOrder);
}

async function deleteOrder(rawOrderId) {
  const database = getDatabase();
  const orderId = normalizeOrderId(rawOrderId);

  if (!orderId) {
    throw new AppError("Parâmetro orderId inválido.", 400);
  }

  const deleted = await orderRepository.deleteOrder(database, orderId);

  if (!deleted) {
    throw new AppError(`Pedido "${orderId}" não encontrado.`, 404);
  }
}

module.exports = {
  createOrder,
  getOrderById,
  listOrders,
  updateOrder,
  deleteOrder,
};
