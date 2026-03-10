async function createOrder(db, order) {
  const client = await db.connect();

  try {
    await client.query("BEGIN");
    await client.query(
      `INSERT INTO "Order" ("orderId", "value", "creationDate") VALUES ($1, $2, $3)`,
      [order.orderId, order.value, order.creationDate]
    );

    for (const item of order.items) {
      await client.query(
        `INSERT INTO "Items" ("orderId", "productId", "quantity", "price") VALUES ($1, $2, $3, $4)`,
        [order.orderId, item.productId, item.quantity, item.price]
      );
    }

    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }

  return order;
}

async function getOrderById(db, orderId) {
  const orderResult = await db.query(
    `SELECT "orderId" AS "orderId", "value" AS "value", "creationDate" AS "creationDate"
     FROM "Order"
     WHERE "orderId" = $1`,
    [orderId]
  );
  const order = orderResult.rows[0];

  if (!order) {
    return null;
  }

  const itemsResult = await db.query(
    `SELECT "productId" AS "productId", "quantity" AS "quantity", "price" AS "price"
     FROM "Items"
     WHERE "orderId" = $1
     ORDER BY "id" ASC`,
    [orderId]
  );
  const items = itemsResult.rows;

  return {
    ...order,
    items,
  };
}

async function listOrders(db) {
  const ordersResult = await db.query(
    `SELECT "orderId" AS "orderId", "value" AS "value", "creationDate" AS "creationDate"
     FROM "Order"
     ORDER BY "creationDate" DESC, "orderId" DESC`
  );
  const orders = ordersResult.rows;

  if (orders.length === 0) {
    return [];
  }

  const orderIds = orders.map((order) => order.orderId);
  const itemsResult = await db.query(
    `SELECT "orderId" AS "orderId",
            "productId" AS "productId",
            "quantity" AS "quantity",
            "price" AS "price"
     FROM "Items"
     WHERE "orderId" = ANY($1::text[])
     ORDER BY "id" ASC`,
    [orderIds]
  );
  const items = itemsResult.rows;

  const itemsByOrderId = items.reduce((accumulator, item) => {
    if (!accumulator[item.orderId]) {
      accumulator[item.orderId] = [];
    }

    accumulator[item.orderId].push({
      productId: item.productId,
      quantity: item.quantity,
      price: item.price,
    });

    return accumulator;
  }, {});

  return orders.map((order) => ({
    ...order,
    items: itemsByOrderId[order.orderId] || [],
  }));
}

async function updateOrder(db, orderId, updatedOrder) {
  const client = await db.connect();

  try {
    await client.query("BEGIN");
    const updateResult = await client.query(
      `UPDATE "Order"
       SET "value" = $1, "creationDate" = $2
       WHERE "orderId" = $3`,
      [updatedOrder.value, updatedOrder.creationDate, orderId]
    );

    if (updateResult.rowCount === 0) {
      await client.query("ROLLBACK");
      return null;
    }

    await client.query(`DELETE FROM "Items" WHERE "orderId" = $1`, [orderId]);

    for (const item of updatedOrder.items) {
      await client.query(
        `INSERT INTO "Items" ("orderId", "productId", "quantity", "price") VALUES ($1, $2, $3, $4)`,
        [orderId, item.productId, item.quantity, item.price]
      );
    }

    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }

  return {
    orderId,
    value: updatedOrder.value,
    creationDate: updatedOrder.creationDate,
    items: updatedOrder.items,
  };
}

async function deleteOrder(db, orderId) {
  const deleteResult = await db.query(`DELETE FROM "Order" WHERE "orderId" = $1`, [orderId]);
  return deleteResult.rowCount > 0;
}

module.exports = {
  createOrder,
  getOrderById,
  listOrders,
  updateOrder,
  deleteOrder,
};
