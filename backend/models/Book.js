const mongoose = require('mongoose');

const bookSchema = new mongoose.Schema(
  {
    title: { type: String, required: true },
    author: { type: String, required: true },
    genre: { type: String, required: true },
    price: { type: Number, required: true },
    stock: { type: Number, default: 10 },
    description: { type: String, default: '' },
    coverImage: { type: String, default: 'https://placehold.co/300x420?text=Book+Cover' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Book', bookSchema);