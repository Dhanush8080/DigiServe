
import { useState } from "react";
import {
  ShoppingCart,
  Plus,
  Minus,
  Coffee,
  Utensils,
  CakeSlice,
  Trash2,
  CheckCircle2,
  ArrowLeft
} from "lucide-react";
import "./CustomerMenu.css";

const menuItems = [
  { id: 1, name: "Cappuccino", category: "Coffee", price: 180, description: "Freshly brewed espresso with steamed milk" },
  { id: 2, name: "Cold Coffee", category: "Coffee", price: 160, description: "Chilled coffee served with creamy milk" },
  { id: 3, name: "Latte", category: "Coffee", price: 190, description: "Smooth espresso with steamed milk" },
  { id: 4, name: "Veg Sandwich", category: "Food", price: 150, description: "Fresh vegetables with toasted bread" },
  { id: 5, name: "Paneer Sandwich", category: "Food", price: 190, description: "Grilled sandwich with paneer filling" },
  { id: 6, name: "French Fries", category: "Food", price: 120, description: "Crispy golden potato fries" },
  { id: 7, name: "Chocolate Cake", category: "Dessert", price: 220, description: "Rich chocolate layered cake" },
  { id: 8, name: "Brownie", category: "Dessert", price: 140, description: "Soft chocolate brownie" }
];

const categories = [
  { name: "All", icon: Utensils },
  { name: "Coffee", icon: Coffee },
  { name: "Food", icon: Utensils },
  { name: "Dessert", icon: CakeSlice }
];

function CustomerMenu() {
  const [activeCategory, setActiveCategory] = useState("All");
  const [cart, setCart] = useState([]);
  const [showCart, setShowCart] = useState(false);
  const [customer, setCustomer] = useState({ name: "", phone: "" });
  const [orderPlaced, setOrderPlaced] = useState(false);
  const [orderNumber, setOrderNumber] = useState("");

  const filteredItems = menuItems.filter(
    (item) => activeCategory === "All" || item.category === activeCategory
  );

  const totalItems = cart.reduce((sum, item) => sum + item.quantity, 0);
  const totalPrice = cart.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0
  );

  function addToCart(item) {
    setCart((current) => {
      const existing = current.find((cartItem) => cartItem.id === item.id);

      if (existing) {
        return current.map((cartItem) =>
          cartItem.id === item.id
            ? { ...cartItem, quantity: cartItem.quantity + 1 }
            : cartItem
        );
      }

      return [...current, { ...item, quantity: 1 }];
    });
  }

  function changeQuantity(id, amount) {
    setCart((current) =>
      current
        .map((item) =>
          item.id === id
            ? { ...item, quantity: item.quantity + amount }
            : item
        )
        .filter((item) => item.quantity > 0)
    );
  }

  function placeOrder(event) {
    event.preventDefault();

    if (cart.length === 0) return;

    const newOrderNumber = `DC-${Date.now().toString().slice(-6)}`;

    const order = {
      id: newOrderNumber,
      customer: customer.name.trim(),
      phone: customer.phone.trim(),
      items: cart.map((item) => ({
        name: item.name,
        quantity: item.quantity,
        price: item.price
      })),
      amount: totalPrice,
      status: "New",
      createdAt: new Date().toISOString()
    };

    const existingOrders = JSON.parse(
      localStorage.getItem("digicafe-orders") || "[]"
    );

    localStorage.setItem(
      "digicafe-orders",
      JSON.stringify([...existingOrders, order])
    );

    setOrderNumber(newOrderNumber);
    setOrderPlaced(true);
    setCart([]);
    setCustomer({ name: "", phone: "" });
    setShowCart(false);
  }

  if (orderPlaced) {
    return (
      <div className="customer-page">
        <div className="order-success">
          <CheckCircle2 size={58} />
          <h1>Order placed!</h1>
          <p>Your demo order has been recorded.</p>
          <div className="confirmation-number">
            Order number: <strong>{orderNumber}</strong>
          </div>
          <button onClick={() => setOrderPlaced(false)}>
            Back to menu
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="customer-page">
      <header className="customer-header">
        <a href="/" className="customer-brand">
          <span>D</span>
          DigiCafe
        </a>
        <button
          className="cart-button"
          onClick={() => setShowCart(!showCart)}
        >
          <ShoppingCart size={19} />
          Cart
          <span>{totalItems}</span>
        </button>
      </header>

      <section className="customer-hero">
        <span>WELCOME TO DIGICAFE</span>
        <h1>Good food. Great coffee.</h1>
        <p>Explore our menu and place your order online.</p>
      </section>

      <main className="customer-content">
        <div className="menu-heading">
          <div>
            <h2>Our Menu</h2>
            <p>Choose your favourites.</p>
          </div>
        </div>

        <div className="category-list">
          {categories.map((category) => {
            const Icon = category.icon;

            return (
              <button
                key={category.name}
                className={activeCategory === category.name ? "selected" : ""}
                onClick={() => setActiveCategory(category.name)}
              >
                <Icon size={17} />
                {category.name}
              </button>
            );
          })}
        </div>

        <div className="customer-menu-grid">
          {filteredItems.map((item) => {
            const cartItem = cart.find((entry) => entry.id === item.id);

            return (
              <article className="customer-menu-card" key={item.id}>
                <div className="food-placeholder">
                  {item.category === "Coffee" ? (
                    <Coffee size={35} />
                  ) : item.category === "Dessert" ? (
                    <CakeSlice size={35} />
                  ) : (
                    <Utensils size={35} />
                  )}
                </div>

                <div className="food-details">
                  <span className="food-category">{item.category}</span>
                  <h3>{item.name}</h3>
                  <p>{item.description}</p>

                  <div className="food-footer">
                    <strong>₹{item.price}</strong>

                    {cartItem ? (
                      <div className="quantity-control">
                        <button onClick={() => changeQuantity(item.id, -1)}>
                          <Minus size={15} />
                        </button>
                        <span>{cartItem.quantity}</span>
                        <button onClick={() => addToCart(item)}>
                          <Plus size={15} />
                        </button>
                      </div>
                    ) : (
                      <button
                        className="add-button"
                        onClick={() => addToCart(item)}
                      >
                        <Plus size={16} /> Add
                      </button>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>

        {showCart && (
          <div className="cart-overlay" onClick={() => setShowCart(false)}>
            <div className="cart-panel" onClick={(event) => event.stopPropagation()}>
              <div className="cart-heading">
                <div>
                  <h2>Your Cart</h2>
                  <p>{totalItems} items selected</p>
                </div>
                <button onClick={() => setShowCart(false)}>×</button>
              </div>

              {cart.length === 0 ? (
                <p className="empty-cart">Your cart is empty.</p>
              ) : (
                <>
                  <div className="cart-items">
                    {cart.map((item) => (
                      <div className="cart-item" key={item.id}>
                        <div>
                          <strong>{item.name}</strong>
                          <span>₹{item.price} × {item.quantity}</span>
                        </div>
                        <div className="cart-item-actions">
                          <strong>₹{item.price * item.quantity}</strong>
                          <button onClick={() => changeQuantity(item.id, -item.quantity)}>
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="cart-total">
                    <span>Total</span>
                    <strong>₹{totalPrice}</strong>
                  </div>

                  <form className="checkout-form" onSubmit={placeOrder}>
                    <h3>Customer details</h3>
                    <input
                      type="text"
                      placeholder="Your name"
                      value={customer.name}
                      onChange={(event) =>
                        setCustomer({ ...customer, name: event.target.value })
                      }
                      required
                    />
                    <input
                      type="tel"
                      placeholder="10-digit phone number"
                      value={customer.phone}
                      onChange={(event) =>
                        setCustomer({ ...customer, phone: event.target.value })
                      }
                      pattern="[0-9]{10}"
                      maxLength="10"
                      required
                    />
                    <button type="submit" className="place-order-button">
                      Place demo order · ₹{totalPrice}
                    </button>
                    <small>This is a demonstration. No payment is collected.</small>
                  </form>
                </>
              )}
            </div>
          </div>
        )}
      </main>

      <footer className="customer-footer">
        <p>Powered by DigiServe</p>
        <span>Demo ordering system</span>
      </footer>
    </div>
  );
}

export default CustomerMenu;
