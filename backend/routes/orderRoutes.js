const express = require('express');
const mongoose = require('mongoose');
const Book = require('../models/Book');
const Order = require('../models/Order');

const router = express.Router();

router.post('/', async (req, res) => {
  const { customerName, customerEmail, shippingAddress, items } = req.body;

  if (
    typeof customerName !== 'string' ||
    !customerName.trim() ||
    typeof customerEmail !== 'string' ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customerEmail.trim()) ||
    typeof shippingAddress !== 'string' ||
    !shippingAddress.trim() ||
    !Array.isArray(items) ||
    items.length === 0
  ) {
    return res.status(400).json({ message: 'Please provide valid customer details and at least one item.' });
  }

  const quantities = new Map();
  for (const item of items) {
    if (
      !item ||
      typeof item.bookId !== 'string' ||
      !mongoose.isValidObjectId(item.bookId) ||
      !Number.isInteger(item.quantity) ||
      item.quantity < 1
    ) {
      return res.status(400).json({ message: 'Each item must have a valid book ID and positive integer quantity.' });
    }

    const bookId = String(item.bookId);
    quantities.set(bookId, (quantities.get(bookId) || 0) + item.quantity);
  }

  const session = await mongoose.startSession();
  try {
    let order;
    await session.withTransaction(async () => {
      const bookIds = [...quantities.keys()];
      const books = await Book.find({ _id: { $in: bookIds } }).session(session);
      if (books.length !== bookIds.length) {
        const foundIds = new Set(books.map((book) => String(book._id)));
        const unavailableId = bookIds.find((id) => !foundIds.has(id));
        const error = new Error(`Book ${unavailableId} was not found.`);
        error.status = 404;
        throw error;
      }

      const booksById = new Map(books.map((book) => [String(book._id), book]));
      const orderItems = [];
      let totalAmount = 0;

      for (const [bookId, quantity] of quantities) {
        const book = booksById.get(bookId);
        if (book.stock < quantity) {
          const error = new Error(`Not enough stock for "${book.title}". Available: ${book.stock}.`);
          error.status = 409;
          throw error;
        }

        const stockUpdate = await Book.updateOne(
          { _id: book._id, stock: { $gte: quantity } },
          { $inc: { stock: -quantity } },
          { session },
        );
        if (stockUpdate.modifiedCount !== 1) {
          const error = new Error(`Stock changed for "${book.title}". Please review your cart.`);
          error.status = 409;
          throw error;
        }

        const price = book.price;
        totalAmount += price * quantity;
        orderItems.push({ bookId: book._id, title: book.title, price, quantity });
      }

      [order] = await Order.create(
        [
          {
            customerName: customerName.trim(),
            customerEmail: customerEmail.trim().toLowerCase(),
            shippingAddress: shippingAddress.trim(),
            items: orderItems,
            totalAmount,
          },
        ],
        { session },
      );
    });

    return res.status(201).json(order);
  } catch (error) {
    if (error.status) {
      return res.status(error.status).json({ message: error.message });
    }
    console.error('Failed to create order:', error.message);
    return res.status(500).json({ message: 'Unable to place order right now.' });
  } finally {
    await session.endSession();
  }
});

router.get('/', async (req, res) => {
  try {
    const orders = await Order.find().sort({ createdAt: -1 }).limit(100);
    return res.json(orders);
  } catch (error) {
    console.error('Failed to fetch orders:', error.message);
    return res.status(500).json({ message: 'Unable to retrieve orders right now.' });
  }
});

module.exports = router;