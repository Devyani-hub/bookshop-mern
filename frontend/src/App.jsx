import { useEffect, useState } from 'react'
import axios from 'axios'
import './App.css'

const API_URL = 'http://localhost:5000/api/books'
const ORDERS_API_URL = 'http://localhost:5000/api/orders'
const GENRES = ['All', 'Tech', 'Self-Help', 'Finance', 'Fiction', 'Biography']
const FALLBACK_COVER = 'https://placehold.co/480x640/f1eee7/53645b?text=BookHaven'
const CART_STORAGE_KEY = 'bookhaven-cart'

function getBookId(book) {
  return book._id || `${book.title}-${book.author}`
}

function loadCart() {
  try {
    const savedCart = JSON.parse(localStorage.getItem(CART_STORAGE_KEY) || '[]')
    return Array.isArray(savedCart)
      ? savedCart.filter(
          (item) =>
            item &&
            item.book &&
            Number.isInteger(item.quantity) &&
            item.quantity > 0,
        )
      : []
  } catch {
    return []
  }
}

function formatPrice(price) {
  return Number(price || 0).toLocaleString('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 2,
  })
}

function App() {
  const [books, setBooks] = useState([])
  const [search, setSearch] = useState('')
  const [genre, setGenre] = useState('All')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [cart, setCart] = useState(loadCart)
  const [isCartOpen, setIsCartOpen] = useState(false)
  const [isOrdersOpen, setIsOrdersOpen] = useState(false)
  const [orders, setOrders] = useState([])
  const [ordersLoading, setOrdersLoading] = useState(false)
  const [ordersError, setOrdersError] = useState('')
  const [ordersRetry, setOrdersRetry] = useState(0)
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false)
  const [isSubmittingOrder, setIsSubmittingOrder] = useState(false)
  const [checkoutError, setCheckoutError] = useState('')
  const [customerDetails, setCustomerDetails] = useState({
    customerName: '',
    customerEmail: '',
    shippingAddress: '',
  })
  const [confirmedOrder, setConfirmedOrder] = useState(null)
  const [refreshCatalog, setRefreshCatalog] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    const timer = setTimeout(async () => {
      setLoading(true)
      setError('')

      try {
        const response = await axios.get(API_URL, {
          params: { search: search.trim(), genre },
          signal: controller.signal,
        })

        if (!Array.isArray(response.data)) {
          throw new Error('The books response was not in the expected format.')
        }

        setBooks(response.data)
      } catch (requestError) {
        if (!controller.signal.aborted) {
          setError(
            requestError.response?.data?.message ||
              'We could not connect to the book shop. Please make sure the server is running and try again.',
          )
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false)
        }
      }
    }, 250)

    return () => {
      clearTimeout(timer)
      controller.abort()
    }
  }, [search, genre, refreshCatalog])

  useEffect(() => {
    localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart))
  }, [cart])

  useEffect(() => {
    if (books.length === 0) return

    const booksById = new Map(books.map((book) => [getBookId(book), book]))
    setCart((currentCart) =>
      currentCart
        .map((item) => {
          const currentBook = booksById.get(getBookId(item.book))
          if (!currentBook) return item
          const availableStock = Math.max(0, Number(currentBook.stock) || 0)
          return {
            book: currentBook,
            quantity: Math.min(item.quantity, availableStock),
          }
        })
        .filter((item) => item.quantity > 0),
    )
  }, [books])

  useEffect(() => {
    if (!isCartOpen && !isOrdersOpen && !isCheckoutOpen && !confirmedOrder) {
      return undefined
    }

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setIsCartOpen(false)
        setIsOrdersOpen(false)
        setIsCheckoutOpen(false)
        setConfirmedOrder(null)
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    document.body.classList.add('cart-open')
    return () => {
      document.removeEventListener('keydown', handleKeyDown)
      document.body.classList.remove('cart-open')
    }
  }, [isCartOpen, isOrdersOpen, isCheckoutOpen, confirmedOrder])

  useEffect(() => {
    if (!isOrdersOpen) return undefined

    const controller = new AbortController()
    const fetchOrders = async () => {
      setOrdersLoading(true)
      setOrdersError('')

      try {
        const response = await axios.get(ORDERS_API_URL, {
          signal: controller.signal,
        })

        if (!Array.isArray(response.data)) {
          throw new Error('The orders response was not in the expected format.')
        }

        setOrders(response.data)
      } catch (requestError) {
        if (!controller.signal.aborted) {
          setOrdersError(
            requestError.response?.data?.message ||
              'We could not load your order history. Please try again.',
          )
        }
      } finally {
        if (!controller.signal.aborted) {
          setOrdersLoading(false)
        }
      }
    }

    fetchOrders()
    return () => controller.abort()
  }, [isOrdersOpen, ordersRetry])

  const cartCount = cart.reduce((total, item) => total + item.quantity, 0)
  const cartSubtotal = cart.reduce(
    (total, item) => total + Number(item.book.price || 0) * item.quantity,
    0,
  )

  const addToCart = (book) => {
    const bookId = getBookId(book)
    const availableStock = Math.max(0, Number(book.stock) || 0)
    setCart((currentCart) => {
      const currentItem = currentCart.find(
        (item) => getBookId(item.book) === bookId,
      )

      if (currentItem && currentItem.quantity >= availableStock) {
        return currentCart
      }

      if (currentItem) {
        return currentCart.map((item) =>
          getBookId(item.book) === bookId
            ? { book, quantity: item.quantity + 1 }
            : item,
        )
      }

      return availableStock > 0
        ? [...currentCart, { book, quantity: 1 }]
        : currentCart
    })
  }

  const updateQuantity = (bookId, change) => {
    setCart((currentCart) =>
      currentCart
        .map((item) => {
          if (getBookId(item.book) !== bookId) return item
          const availableStock = Math.max(0, Number(item.book.stock) || 0)
          return {
            ...item,
            quantity: Math.min(availableStock, item.quantity + change),
          }
        })
        .filter((item) => item.quantity > 0),
    )
  }

  const removeFromCart = (bookId) => {
    setCart((currentCart) =>
      currentCart.filter((item) => getBookId(item.book) !== bookId),
    )
  }

  const openCheckout = () => {
    setCheckoutError('')
    setIsCartOpen(false)
    setIsCheckoutOpen(true)
  }

  const submitOrder = async (event) => {
    event.preventDefault()
    setCheckoutError('')
    setIsSubmittingOrder(true)

    try {
      const response = await axios.post(ORDERS_API_URL, {
        ...customerDetails,
        items: cart.map(({ book, quantity }) => ({
          bookId: book._id,
          quantity,
        })),
      })
      const order = response.data

      if (!order?._id || !Number.isFinite(Number(order.totalAmount))) {
        throw new Error('The server did not return a valid order confirmation.')
      }

      setCart([])
      localStorage.removeItem(CART_STORAGE_KEY)
      setIsCheckoutOpen(false)
      setCustomerDetails({
        customerName: '',
        customerEmail: '',
        shippingAddress: '',
      })
      setConfirmedOrder(order)
      setRefreshCatalog((value) => value + 1)
    } catch (requestError) {
      setCheckoutError(
        requestError.response?.data?.message ||
          requestError.message ||
          'We could not place your order. Please try again.',
      )
    } finally {
      setIsSubmittingOrder(false)
    }
  }

  return (
    <div className="catalog-page">
      <header className="site-header">
        <a className="brand" href="/" aria-label="BookHaven home">
          <span className="brand-mark" aria-hidden="true">
            <svg viewBox="0 0 32 32" fill="none">
              <path d="M5 7.5c4.3-1.6 8-.9 11 1.4v17c-3-2.3-6.7-3-11-1.4v-17Z" />
              <path d="M27 7.5c-4.3-1.6-8-.9-11 1.4v17c3-2.3 6.7-3 11-1.4v-17Z" />
              <path d="M16 9v17" />
            </svg>
          </span>
          <span>BookHaven</span>
        </a>
        <div className="header-note">A little more wonder, one page at a time</div>
        <div className="header-actions">
          <button
            className="orders-button"
            type="button"
            aria-expanded={isOrdersOpen}
            onClick={() => {
              setIsCartOpen(false)
              setIsOrdersOpen(true)
            }}
          >
            Orders
          </button>
          <button
            className="cart-indicator"
            type="button"
            aria-label={`Open cart, ${cartCount} ${cartCount === 1 ? 'item' : 'items'}`}
            aria-expanded={isCartOpen}
            onClick={() => {
              setIsOrdersOpen(false)
              setIsCartOpen(true)
            }}
          >
            <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path d="M3 4h2l2.2 11.1a2 2 0 0 0 2 1.6h8.5a2 2 0 0 0 1.9-1.4L21 8H6" />
              <circle cx="10" cy="20" r="1" />
              <circle cx="18" cy="20" r="1" />
            </svg>
            <span>Cart</span>
            <span className="cart-count">{cartCount}</span>
          </button>
        </div>
      </header>

      <main>
        <section className="catalog-hero">
          <p className="eyebrow">YOUR NEXT CHAPTER STARTS HERE</p>
          <h1>Stories worth <em>staying for.</em></h1>
          <p className="hero-copy">
            Find your next favorite from our handpicked shelves.
          </p>
          <div className="shelf-decoration" aria-hidden="true">
            <span />
            <span />
            <span />
            <span />
            <span />
          </div>
        </section>

        <section className="catalog-content" aria-label="Book catalog">
          <div className="catalog-toolbar">
            <div className="section-title">
              <h2>Explore the shelves</h2>
              <p>Good books, waiting to be found.</p>
            </div>
            <div className="filters">
              <label className="search-field">
                <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
                  <circle cx="10.8" cy="10.8" r="6.8" />
                  <path d="m16 16 4.5 4.5" />
                </svg>
                <input
                  type="search"
                  placeholder="Search title or author"
                  aria-label="Search by title or author"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                />
              </label>
              <label className="genre-field">
                <span className="visually-hidden">Filter by genre</span>
                <select
                  value={genre}
                  onChange={(event) => setGenre(event.target.value)}
                >
                  {GENRES.map((option) => (
                    <option key={option} value={option}>
                      {option === 'All' ? 'All genres' : option}
                    </option>
                  ))}
                </select>
                <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
                  <path d="m5 7.5 5 5 5-5" />
                </svg>
              </label>
            </div>
          </div>

          {loading ? (
            <div className="catalog-message" role="status">
              <span className="loading-spinner" />
              <span>Finding your next great read...</span>
            </div>
          ) : error ? (
            <div className="catalog-message error-message" role="alert">
              <span className="message-icon" aria-hidden="true">!</span>
              <div>
                <h3>Our shelves are out of reach</h3>
                <p>{error}</p>
              </div>
            </div>
          ) : books.length === 0 ? (
            <div className="catalog-message empty-message" role="status">
              <span className="empty-icon" aria-hidden="true">✦</span>
              <div>
                <h3>No books found just yet</h3>
                <p>Try another search or choose a different genre.</p>
              </div>
            </div>
          ) : (
            <div className="book-grid">
              {books.map((book) => {
                const bookId = getBookId(book)
                const cartItem = cart.find(
                  (item) => getBookId(item.book) === bookId,
                )
                const quantityInCart = cartItem?.quantity || 0
                const isOutOfStock = Number(book.stock) <= 0
                const isStockLimitReached = quantityInCart >= Number(book.stock)

                return (
                  <article className="book-card" key={bookId}>
                    <div className="book-cover-wrap">
                      <img
                        className="book-cover"
                        src={book.coverImage || FALLBACK_COVER}
                        alt={`Cover of ${book.title}`}
                        loading="lazy"
                        onError={(event) => {
                          event.currentTarget.src = FALLBACK_COVER
                          event.currentTarget.onerror = null
                        }}
                      />
                      <span className="genre-badge">{book.genre}</span>
                    </div>
                    <div className="book-details">
                      <h3 className="book-title">{book.title}</h3>
                      <p className="book-author">by {book.author}</p>
                      <p className="book-description">
                        {book.description || 'A new story to discover.'}
                      </p>
                      <div className="book-meta">
                        <span className="book-price">
                          {formatPrice(book.price)}
                        </span>
                        <span
                          className={`stock-count${isOutOfStock ? ' out-of-stock' : ''}`}
                        >
                          {isOutOfStock ? 'Out of stock' : `${book.stock} in stock`}
                        </span>
                      </div>
                      <button
                        className={`add-to-cart${quantityInCart > 0 ? ' is-added' : ''}`}
                        type="button"
                        disabled={isOutOfStock || isStockLimitReached}
                        onClick={() => addToCart(book)}
                      >
                        {isStockLimitReached
                          ? 'Stock limit reached'
                          : quantityInCart > 0
                            ? `In Cart (${quantityInCart})`
                            : 'Add to Cart'}
                        {!isStockLimitReached && <span aria-hidden="true">+</span>}
                      </button>
                    </div>
                  </article>
                )
              })}
            </div>
          )}
        </section>
      </main>

      <footer className="site-footer">
        <span className="footer-brand">BookHaven</span>
        <span>Made for the love of reading.</span>
      </footer>

      <div
        className={`cart-overlay${isCartOpen ? ' is-visible' : ''}`}
        aria-hidden={!isCartOpen}
        onClick={() => setIsCartOpen(false)}
      />
      <aside
        className={`cart-drawer${isCartOpen ? ' is-open' : ''}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby="cart-title"
        aria-hidden={!isCartOpen}
        inert={!isCartOpen}
      >
        <div className="cart-drawer-header">
          <div>
            <p className="cart-kicker">BOOKHAVEN BAG</p>
            <h2 id="cart-title">Your cart <span>({cartCount})</span></h2>
          </div>
          <button
            className="cart-close"
            type="button"
            aria-label="Close cart"
            onClick={() => setIsCartOpen(false)}
          >
            <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path d="m6 6 12 12M18 6 6 18" />
            </svg>
          </button>
        </div>

        <div className="cart-items">
          {cart.length === 0 ? (
            <div className="cart-empty">
              <span className="empty-icon" aria-hidden="true">✦</span>
              <h3>Your next favorite is waiting</h3>
              <p>Your cart is empty. Find a book to get started.</p>
              <button
                className="continue-shopping"
                type="button"
                onClick={() => setIsCartOpen(false)}
              >
                Continue browsing
              </button>
            </div>
          ) : (
            cart.map(({ book, quantity }) => {
              const bookId = getBookId(book)
              const availableStock = Math.max(0, Number(book.stock) || 0)

              return (
                <article className="cart-item" key={bookId}>
                  <img
                    className="cart-item-cover"
                    src={book.coverImage || FALLBACK_COVER}
                    alt={`Cover of ${book.title}`}
                    onError={(event) => {
                      event.currentTarget.src = FALLBACK_COVER
                      event.currentTarget.onerror = null
                    }}
                  />
                  <div className="cart-item-info">
                    <h3>{book.title}</h3>
                    <p className="cart-item-author">by {book.author}</p>
                    <p className="cart-item-price">{formatPrice(book.price)} each</p>
                    <div className="cart-item-controls">
                      <div className="quantity-control" aria-label={`Quantity for ${book.title}`}>
                        <button
                          type="button"
                          aria-label={`Decrease quantity of ${book.title}`}
                          onClick={() => updateQuantity(bookId, -1)}
                        >
                          −
                        </button>
                        <span aria-live="polite">{quantity}</span>
                        <button
                          type="button"
                          aria-label={`Increase quantity of ${book.title}`}
                          disabled={quantity >= availableStock}
                          onClick={() => updateQuantity(bookId, 1)}
                        >
                          +
                        </button>
                      </div>
                      <button
                        className="remove-item"
                        type="button"
                        onClick={() => removeFromCart(bookId)}
                      >
                        Remove
                      </button>
                      <strong className="cart-line-total">
                        {formatPrice(Number(book.price || 0) * quantity)}
                      </strong>
                    </div>
                  </div>
                </article>
              )
            })
          )}
        </div>

        {cart.length > 0 && (
          <div className="cart-summary">
            <div className="cart-summary-items">
              <span>Total items</span>
              <span>{cartCount}</span>
            </div>
            <div className="cart-subtotal">
              <span>Subtotal</span>
              <strong>{formatPrice(cartSubtotal)}</strong>
            </div>
            <p className="checkout-note">Shipping and taxes calculated at checkout.</p>
            <button
              className="checkout-button"
              type="button"
              onClick={openCheckout}
            >
              Proceed to Checkout
              <span aria-hidden="true">→</span>
            </button>
          </div>
        )}
      </aside>

      <div
        className={`cart-overlay orders-overlay${isOrdersOpen ? ' is-visible' : ''}`}
        aria-hidden={!isOrdersOpen}
        onClick={() => setIsOrdersOpen(false)}
      />
      <aside
        className={`cart-drawer orders-drawer${isOrdersOpen ? ' is-open' : ''}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby="orders-title"
        aria-hidden={!isOrdersOpen}
        inert={!isOrdersOpen}
      >
        <div className="cart-drawer-header">
          <div>
            <p className="cart-kicker">YOUR BOOKHAVEN ACCOUNT</p>
            <h2 id="orders-title">Order history</h2>
          </div>
          <button
            className="cart-close"
            type="button"
            aria-label="Close order history"
            onClick={() => setIsOrdersOpen(false)}
          >
            <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path d="m6 6 12 12M18 6 6 18" />
            </svg>
          </button>
        </div>

        <div className="orders-content" aria-live="polite">
          {ordersLoading ? (
            <div className="orders-message" role="status">
              <span className="loading-spinner" />
              <span>Gathering your reading journey...</span>
            </div>
          ) : ordersError ? (
            <div className="orders-message orders-error" role="alert">
              <span className="message-icon" aria-hidden="true">!</span>
              <div>
                <h3>Order history is unavailable</h3>
                <p>{ordersError}</p>
                <button
                  className="orders-retry"
                  type="button"
                  onClick={() => setOrdersRetry((attempt) => attempt + 1)}
                >
                  Try again
                </button>
              </div>
            </div>
          ) : orders.length === 0 ? (
            <div className="orders-message orders-empty">
              <span className="empty-icon" aria-hidden="true">✦</span>
              <div>
                <h3>No orders yet</h3>
                <p>Your future favorites will find a home here.</p>
              </div>
            </div>
          ) : (
            <div className="orders-list">
              {orders.map((order) => (
                <article className="order-card" key={order._id}>
                  <div className="order-card-header">
                    <div className="order-card-heading">
                      <p className="order-reference">ORDER</p>
                      <h3>#{order._id}</h3>
                    </div>
                    <span
                      className={`order-status status-${String(order.status || 'Confirmed').toLowerCase().replace(/[^a-z0-9]+/g, '-')}`}
                    >
                      {order.status || 'Confirmed'}
                    </span>
                  </div>
                  <div className="order-customer">
                    <strong>{order.customerName}</strong>
                    <time dateTime={order.createdAt}>
                      {order.createdAt
                        ? new Date(order.createdAt).toLocaleDateString('en-IN', {
                            day: 'numeric',
                            month: 'short',
                            year: 'numeric',
                          })
                        : 'Date unavailable'}
                    </time>
                  </div>
                  <ul className="order-item-list">
                    {(Array.isArray(order.items) ? order.items : []).map(
                      (item, index) => (
                        <li key={`${item.bookId || item.title}-${index}`}>
                          <span>{item.title}</span>
                          <span>× {item.quantity}</span>
                        </li>
                      ),
                    )}
                  </ul>
                  <div className="order-total">
                    <span>Total</span>
                    <strong>{formatPrice(order.totalAmount)}</strong>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </aside>

      {isCheckoutOpen && (
        <div
          className="checkout-overlay"
          onClick={() => !isSubmittingOrder && setIsCheckoutOpen(false)}
        >
          <section
            className="checkout-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="checkout-title"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="checkout-modal-header">
              <div>
                <p className="cart-kicker">ALMOST YOURS</p>
                <h2 id="checkout-title">Delivery details</h2>
                <p className="checkout-intro">Where should we send your books?</p>
              </div>
              <button
                className="cart-close"
                type="button"
                aria-label="Close checkout"
                disabled={isSubmittingOrder}
                onClick={() => setIsCheckoutOpen(false)}
              >
                <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
                  <path d="m6 6 12 12M18 6 6 18" />
                </svg>
              </button>
            </div>

            <form className="checkout-form" onSubmit={submitOrder}>
              <label>
                <span>Name</span>
                <input
                  type="text"
                  name="customerName"
                  autoComplete="name"
                  required
                  maxLength="120"
                  value={customerDetails.customerName}
                  onChange={(event) =>
                    setCustomerDetails((details) => ({
                      ...details,
                      customerName: event.target.value,
                    }))
                  }
                />
              </label>
              <label>
                <span>Email</span>
                <input
                  type="email"
                  name="customerEmail"
                  autoComplete="email"
                  required
                  maxLength="254"
                  value={customerDetails.customerEmail}
                  onChange={(event) =>
                    setCustomerDetails((details) => ({
                      ...details,
                      customerEmail: event.target.value,
                    }))
                  }
                />
              </label>
              <label>
                <span>Shipping Address</span>
                <textarea
                  name="shippingAddress"
                  autoComplete="street-address"
                  required
                  maxLength="500"
                  rows="3"
                  value={customerDetails.shippingAddress}
                  onChange={(event) =>
                    setCustomerDetails((details) => ({
                      ...details,
                      shippingAddress: event.target.value,
                    }))
                  }
                />
              </label>

              {checkoutError && (
                <p className="checkout-error" role="alert">{checkoutError}</p>
              )}

              <div className="checkout-order-total">
                <span>{cartCount} {cartCount === 1 ? 'book' : 'books'}</span>
                <strong>{formatPrice(cartSubtotal)}</strong>
              </div>
              <button
                className="checkout-button"
                type="submit"
                disabled={isSubmittingOrder || cart.length === 0}
              >
                {isSubmittingOrder ? 'Placing your order...' : 'Place Order'}
                {!isSubmittingOrder && <span aria-hidden="true">→</span>}
              </button>
            </form>
          </section>
        </div>
      )}

      {confirmedOrder && (
        <div
          className="checkout-overlay confirmation-overlay"
          onClick={() => setConfirmedOrder(null)}
        >
          <section
            className="checkout-modal confirmation-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="confirmation-title"
            onClick={(event) => event.stopPropagation()}
          >
            <button
              className="cart-close confirmation-close"
              type="button"
              aria-label="Close order confirmation"
              onClick={() => setConfirmedOrder(null)}
            >
              <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path d="m6 6 12 12M18 6 6 18" />
              </svg>
            </button>
            <span className="confirmation-check" aria-hidden="true">✓</span>
            <p className="cart-kicker">ORDER CONFIRMED</p>
            <h2 id="confirmation-title">Your next chapter is on its way.</h2>
            <p className="confirmation-copy">
              Thank you, {confirmedOrder.customerName}. We’ve received your order.
            </p>
            <div className="confirmation-details">
              <span>Order ID</span>
              <strong>{confirmedOrder._id}</strong>
              <span>Total</span>
              <strong>{formatPrice(confirmedOrder.totalAmount)}</strong>
            </div>
            <button
              className="checkout-button confirmation-done"
              type="button"
              onClick={() => setConfirmedOrder(null)}
            >
              Continue browsing
            </button>
          </section>
        </div>
      )}
    </div>
  )
}

export default App
