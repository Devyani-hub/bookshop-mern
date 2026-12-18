const mongoose = require('mongoose');
const dotenv = require('dotenv');
const Book = require('./models/Book');

dotenv.config();

const sampleBooks = [
  {
    title: 'Clean Code',
    author: 'Robert C. Martin',
    genre: 'Tech',
    price: 499,
    stock: 15,
    description: 'A handbook of agile software craftsmanship.',
    coverImage: 'https://placehold.co/300x420/1e293b/ffffff?text=Clean+Code',
  },
  {
    title: 'Atomic Habits',
    author: 'James Clear',
    genre: 'Self-Help',
    price: 399,
    stock: 20,
    description: 'Tiny changes, remarkable results.',
    coverImage: 'https://placehold.co/300x420/0f766e/ffffff?text=Atomic+Habits',
  },
  {
    title: 'The Psychology of Money',
    author: 'Morgan Housel',
    genre: 'Finance',
    price: 350,
    stock: 12,
    description: 'Timeless lessons on wealth, greed, and happiness.',
    coverImage: 'https://placehold.co/300x420/334155/ffffff?text=Psychology+of+Money',
  },
  {
    title: 'The Alchemist',
    author: 'Paulo Coelho',
    genre: 'Fiction',
    price: 299,
    stock: 18,
    description: 'A classic fable about following your dream.',
    coverImage: 'https://placehold.co/300x420/b45309/ffffff?text=The+Alchemist',
  },
  {
    title: 'You Don’t Know JS',
    author: 'Kyle Simpson',
    genre: 'Tech',
    price: 450,
    stock: 10,
    description: 'Deep dive into the core mechanisms of JavaScript.',
    coverImage: 'https://placehold.co/300x420/1d4ed8/ffffff?text=YDKJS',
  },
  {
    title: 'Deep Work',
    author: 'Cal Newport',
    genre: 'Self-Help',
    price: 375,
    stock: 14,
    description: 'Rules for focused success in a distracted world.',
    coverImage: 'https://placehold.co/300x420/4338ca/ffffff?text=Deep+Work',
  },
  {
    title: 'Wings of Fire',
    author: 'A.P.J. Abdul Kalam',
    genre: 'Biography',
    price: 250,
    stock: 25,
    description: 'An autobiography of India’s Missile Man.',
    coverImage: 'https://placehold.co/300x420/047857/ffffff?text=Wings+of+Fire',
  },
  {
    title: 'Rich Dad Poor Dad',
    author: 'Robert T. Kiyosaki',
    genre: 'Finance',
    price: 320,
    stock: 16,
    description: 'What the rich teach their kids about money.',
    coverImage: 'https://placehold.co/300x420/6d28d9/ffffff?text=Rich+Dad+Poor+Dad',
  },
];

mongoose
  .connect(process.env.MONGO_URI)
  .then(async () => {
    await Book.deleteMany();
    await Book.insertMany(sampleBooks);
    console.log('Seeded 8 books successfully!');
    process.exit(0);
  })
  .catch((err) => {
    console.error('Seed Error:', err.message);
    process.exit(1);
  });