const express = require("express");
const orderService = require("../services/orderService");

const router = express.Router();

router.post("/order", async (req, res, next) => {
  try {
    const createdOrder = await orderService.createOrder(req.body);
    res.status(201).json(createdOrder);
  } catch (error) {
    next(error);
  }
});

router.get("/order/list", async (req, res, next) => {
  try {
    const orders = await orderService.listOrders();
    res.status(200).json({ orders });
  } catch (error) {
    next(error);
  }
});

router.get("/order/:orderId", async (req, res, next) => {
  try {
    const order = await orderService.getOrderById(req.params.orderId);
    res.status(200).json(order);
  } catch (error) {
    next(error);
  }
});

router.put("/order/:orderId", async (req, res, next) => {
  try {
    const updatedOrder = await orderService.updateOrder(req.params.orderId, req.body);
    res.status(200).json(updatedOrder);
  } catch (error) {
    next(error);
  }
});

router.delete("/order/:orderId", async (req, res, next) => {
  try {
    await orderService.deleteOrder(req.params.orderId);
    res.status(204).send();
  } catch (error) {
    next(error);
  }
});

module.exports = router;
