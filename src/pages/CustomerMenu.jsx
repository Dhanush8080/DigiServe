import { useEffect, useState } from "react";
import {
  ShoppingCart,
  Plus,
  Minus,
  Coffee,
  Utensils,
  CakeSlice,
  Trash2,
  CheckCircle2,
  CalendarDays
} from "lucide-react";
import { Turnstile } from "@marsidev/react-turnstile";
import { supabase } from "../lib/supabaseClient";
import "./CustomerMenu.css";

function getLocalDate() {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

const BUSINESS_ID = import.meta.env.VITE_DIGISERVE_BUSINESS_ID;
const TURNSTILE_SITE_KEY = import.meta.env.VITE_TURNSTILE_SITE_KEY;

function mapDatabaseMenuItem(item) {
  return {
    id: item.id,
    name: item.name,
    category: item.category || "Other",
    price: Number(item.price),
    description: item.description || "",
    available: item.is_available !== false
  };
}

function CustomerMenu() {
  const [menuItems, setMenuItems] = useState([]);
  const [menuLoading, setMenuLoading] = useState(true);
  const [menuError, setMenuError] = useState("");
  const [activeCategory, setActiveCategory] = useState("All");

  const [cart, setCart] = useState([]);
  const [showCart, setShowCart] = useState(false);
  const [customer, setCustomer] = useState({
    name: "",
    phone: ""
  });

  const [orderPlaced, setOrderPlaced] = useState(false);
  const [orderNumber, setOrderNumber] = useState("");
  const [orderSubmitting, setOrderSubmitting] = useState(false);
  const [orderError, setOrderError] = useState("");
  const [orderCaptchaToken, setOrderCaptchaToken] = useState(null);
  const [orderCaptchaKey, setOrderCaptchaKey] = useState(0);
  const [orderIdempotencyKey, setOrderIdempotencyKey] = useState(null);

  const [showBooking, setShowBooking] = useState(false);
  const [bookingForm, setBookingForm] = useState({
    name: "",
    phone: "",
    date: "",
    time: "",
    guests: "2"
  });

  const [bookingPlaced, setBookingPlaced] = useState(false);
  const [bookingNumber, setBookingNumber] = useState("");
  const [bookingSubmitting, setBookingSubmitting] = useState(false);
  const [bookingError, setBookingError] = useState("");
  const [bookingCaptchaToken, setBookingCaptchaToken] = useState(null);
  const [bookingCaptchaKey, setBookingCaptchaKey] = useState(0);
  const [bookingIdempotencyKey, setBookingIdempotencyKey] = useState(null);

  useEffect(() => {
    loadMenu();
  }, []);

  async function loadMenu() {
    if (!BUSINESS_ID) {
      setMenuError(
        "Business ID is missing. Add VITE_DIGISERVE_BUSINESS_ID to .env.local."
      );
      setMenuLoading(false);
      return;
    }

    setMenuLoading(true);
    setMenuError("");

    const { data, error } = await supabase
      .from("menu_items")
      .select("id, name, description, price, category, is_available")
      .eq("business_id", BUSINESS_ID)
      .eq("is_available", true)
      .order("category")
      .order("name");

    if (error) {
      console.error("Unable to load menu from Supabase:", error);
      setMenuError(error.message);
      setMenuLoading(false);
      return;
    }

    const latestMenu = (data || []).map(mapDatabaseMenuItem);

    setMenuItems(latestMenu);

    setCart((current) =>
      current.filter((cartItem) =>
        latestMenu.some((item) => item.id === cartItem.id)
      )
    );

    setActiveCategory("All");
    setMenuLoading(false);
  }

  const availableItems = menuItems.filter(
    (item) => item.available !== false
  );

  const categories = [
    { name: "All", icon: Utensils },
    ...[...new Set(availableItems.map((item) => item.category))]
      .map((name) => ({
        name,
        icon:
          name.toLowerCase().includes("coffee") ||
          name.toLowerCase().includes("drink")
            ? Coffee
            : name.toLowerCase().includes("dessert")
              ? CakeSlice
              : Utensils
      }))
  ];

  const filteredItems = availableItems.filter(
    (item) =>
      activeCategory === "All" ||
      item.category === activeCategory
  );

  const totalItems = cart.reduce(
    (sum, item) => sum + item.quantity,
    0
  );

  const totalPrice = cart.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0
  );

  function refreshMenu() {
    loadMenu();
  }

  function addToCart(item) {
    setOrderIdempotencyKey(null);

    setCart((current) => {
      const existing = current.find(
        (cartItem) => cartItem.id === item.id
      );

      if (existing) {
        return current.map((cartItem) =>
          cartItem.id === item.id
            ? {
                ...cartItem,
                quantity: cartItem.quantity + 1
              }
            : cartItem
        );
      }

      return [...current, { ...item, quantity: 1 }];
    });
  }

  function changeQuantity(id, amount) {
    setOrderIdempotencyKey(null);

    setCart((current) =>
      current
        .map((item) =>
          item.id === id
            ? {
                ...item,
                quantity: item.quantity + amount
              }
            : item
        )
        .filter((item) => item.quantity > 0)
    );
  }

 
async function placeOrder(event) {
  event.preventDefault();

  if (cart.length === 0 || orderSubmitting) return;

  if (!BUSINESS_ID) {
    setOrderError("Business ID is missing. Please contact the café.");
    return;
  }

  if (!orderCaptchaToken) {
    setOrderError("Please complete the CAPTCHA verification.");
    return;
  }

  // Reuse the key after a failed request.
  const submissionKey = orderIdempotencyKey || crypto.randomUUID();

  setOrderIdempotencyKey(submissionKey);
  setOrderSubmitting(true);
  setOrderError("");

  try {
    const { data, error } = await supabase.functions.invoke(
      "submit-customer-request",
      {
        body: {
          action: "order",
          captchaToken: orderCaptchaToken,
          payload: {
            business_id: BUSINESS_ID,
            idempotency_key: submissionKey,
            customer_name: customer.name.trim(),
            phone: customer.phone.trim(),
            items: cart.map((item) => ({
              menu_item_id: item.id,
              quantity: item.quantity
            }))
          }
        }
      }
    );

    if (error) {
      throw error;
    }

    if (!data?.success || !data?.data?.order_id) {
      throw new Error(
        data?.error || "Order confirmation ID was not returned."
      );
    }

    const newOrderNumber = `DC-${data.data.order_id
      .slice(-6)
      .toUpperCase()}`;

    setOrderNumber(newOrderNumber);
    setOrderPlaced(true);
    setCart([]);
    setCustomer({ name: "", phone: "" });
    setShowCart(false);

    // A new order needs a new key.
    setOrderIdempotencyKey(null);

  } catch (error) {
    console.error("Order submission error:", error);

    let message = error.message || "Order submission failed.";

    if (error.context instanceof Response) {
      try {
        const result = await error.context.clone().json();
        message = result.error || message;
      } catch {
        message = "Unable to read server error response.";
      }
    }

    setOrderError(message);
  } finally {
    setOrderSubmitting(false);
    setOrderCaptchaToken(null);
    setOrderCaptchaKey((key) => key + 1);
  }
}


async function submitBooking(event) {
  event.preventDefault();

  if (bookingSubmitting) return;

  if (!BUSINESS_ID) {
    setBookingError("Business ID is missing. Please contact the café.");
    return;
  }

  if (
    bookingForm.name.trim().length < 2 ||
    !/^[0-9]{10}$/.test(bookingForm.phone.trim()) ||
    !bookingForm.date ||
    !bookingForm.time ||
    Number(bookingForm.guests) < 1 ||
    Number(bookingForm.guests) > 20
  ) {
    setBookingError("Please check your booking details.");
    return;
  }

  if (bookingForm.date < getLocalDate()) {
    setBookingError("Please select today or a future date.");
    return;
  }

  if (!bookingCaptchaToken) {
    setBookingError("Please complete the CAPTCHA verification.");
    return;
  }

  // Reuse the key after a failed request.
  const submissionKey =
    bookingIdempotencyKey || crypto.randomUUID();

  setBookingIdempotencyKey(submissionKey);
  setBookingSubmitting(true);
  setBookingError("");

  try {
    const { data, error } = await supabase.functions.invoke(
      "submit-customer-request",
      {
        body: {
          action: "booking",
          captchaToken: bookingCaptchaToken,
          payload: {
            business_id: BUSINESS_ID,
            idempotency_key: submissionKey,
            customer_name: bookingForm.name.trim(),
            phone: bookingForm.phone.trim(),
            booking_date: bookingForm.date,
            booking_time: bookingForm.time,
            guests: Number(bookingForm.guests)
          }
        }
      }
    );

    if (error) {
      throw error;
    }

    if (!data?.success || !data?.data?.booking_id) {
      throw new Error(
        data?.error || "Booking confirmation ID was not returned."
      );
    }

    const newBookingNumber = `BK-${data.data.booking_id
      .slice(-6)
      .toUpperCase()}`;

    setBookingNumber(newBookingNumber);
    setBookingPlaced(true);
    setShowBooking(false);

    setBookingForm({
      name: "",
      phone: "",
      date: "",
      time: "",
      guests: "2"
    });

    // A new booking needs a new key.
    setBookingIdempotencyKey(null);

  } catch (error) {
    console.error("Booking submission error:", error);

    let message = error.message || "Booking submission failed.";

    if (error.context instanceof Response) {
      try {
        const result = await error.context.clone().json();
        message = result.error || message;
      } catch {
        message = "Unable to read server error response.";
      }
    }

    setBookingError(message);
  } finally {
    setBookingSubmitting(false);
    setBookingCaptchaToken(null);
    setBookingCaptchaKey((key) => key + 1);
  }
}


  return (
    <div className="customer-page">
      <header className="customer-header">
        <a href="/" className="customer-brand">
          <span>D</span>
          DigiCafe
        </a>

        <div className="customer-header-actions">
          <button
            className="menu-refresh-button"
            onClick={refreshMenu}
            disabled={menuLoading}
          >
            {menuLoading ? "Refreshing..." : "Refresh Menu"}
          </button>

          <button
            className="booking-open-button"
            onClick={() => {
              setBookingError("");
              setShowBooking(true);
            }}
          >
            <CalendarDays size={17} />
            Book a Table
          </button>

          <button
            className="cart-button"
            onClick={() => setShowCart(!showCart)}
          >
            <ShoppingCart size={19} />
            Cart
            <span>{totalItems}</span>
          </button>
        </div>
      </header>

      <section className="customer-hero">
        <span>WELCOME TO DIGICAFE</span>
        <h1>Good food. Great coffee.</h1>
        <p>
          Explore our menu, place your order, or reserve a table.
        </p>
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
                className={
                  activeCategory === category.name
                    ? "selected"
                    : ""
                }
                onClick={() =>
                  setActiveCategory(category.name)
                }
              >
                <Icon size={17} />
                {category.name}
              </button>
            );
          })}
        </div>

        {menuLoading && (
          <div className="customer-empty-menu">
            <p>Loading menu...</p>
          </div>
        )}

        {!menuLoading && menuError && (
          <div className="customer-empty-menu">
            <h3>Unable to load menu</h3>
            <p>{menuError}</p>
            <button onClick={refreshMenu}>
              Try again
            </button>
          </div>
        )}

        {!menuLoading && !menuError && (
          <div className="customer-menu-grid">
            {filteredItems.map((item) => {
              const cartItem = cart.find(
                (entry) => entry.id === item.id
              );

              return (
                <article
                  className="customer-menu-card"
                  key={item.id}
                >
                  <div className="food-placeholder">
                    {item.category.toLowerCase().includes("coffee") ||
                    item.category.toLowerCase().includes("drink") ? (
                      <Coffee size={35} />
                    ) : item.category
                        .toLowerCase()
                        .includes("dessert") ? (
                      <CakeSlice size={35} />
                    ) : (
                      <Utensils size={35} />
                    )}
                  </div>

                  <div className="food-details">
                    <span className="food-category">
                      {item.category}
                    </span>

                    <h3>{item.name}</h3>
                    <p>{item.description}</p>

                    <div className="food-footer">
                      <strong>₹{item.price}</strong>

                      {cartItem ? (
                        <div className="quantity-control">
                          <button
                            onClick={() =>
                              changeQuantity(item.id, -1)
                            }
                          >
                            <Minus size={15} />
                          </button>

                          <span>{cartItem.quantity}</span>

                          <button
                            onClick={() => addToCart(item)}
                          >
                            <Plus size={15} />
                          </button>
                        </div>
                      ) : (
                        <button
                          className="add-button"
                          onClick={() => addToCart(item)}
                        >
                          <Plus size={16} />
                          Add
                        </button>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {!menuLoading &&
          !menuError &&
          filteredItems.length === 0 && (
            <div className="customer-empty-menu">
              <Utensils size={30} />
              <h3>No items available</h3>
              <p>
                There are no available items in this category.
              </p>
            </div>
          )}

        {showCart && (
          <div
            className="cart-overlay"
            onClick={() => setShowCart(false)}
          >
            <div
              className="cart-panel"
              onClick={(event) => event.stopPropagation()}
            >
              <div className="cart-heading">
                <div>
                  <h2>Your Cart</h2>
                  <p>{totalItems} items selected</p>
                </div>

                <button
                  onClick={() => {
                    setShowCart(false);
                    setOrderError("");
                  }}
                >
                  ×
                </button>
              </div>

              {cart.length === 0 ? (
                <p className="empty-cart">
                  Your cart is empty.
                </p>
              ) : (
                <>
                  <div className="cart-items">
                    {cart.map((item) => (
                      <div
                        className="cart-item"
                        key={item.id}
                      >
                        <div>
                          <strong>{item.name}</strong>
                          <span>
                            ₹{item.price} × {item.quantity}
                          </span>
                        </div>

                        <div className="cart-item-actions">
                          <strong>
                            ₹{item.price * item.quantity}
                          </strong>

                          <button
                            onClick={() =>
                              changeQuantity(
                                item.id,
                                -item.quantity
                              )
                            }
                          >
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

                  <form
                    className="checkout-form"
                    onSubmit={placeOrder}
                  >
                    <h3>Customer details</h3>

                    <input
                      type="text"
                      placeholder="Your name"
                      value={customer.name}
                      onChange={(event) => {
                        setCustomer({
                          ...customer,
                          name: event.target.value
                        });
                        setOrderIdempotencyKey(null);
                      }}
                      minLength={2}
                      maxLength={100}
                      required
                    />

                    <input
                      type="tel"
                      placeholder="10-digit phone number"
                      value={customer.phone}
                      onChange={(event) => {
                        setCustomer({
                          ...customer,
                          phone: event.target.value
                        });
                        setOrderIdempotencyKey(null);
                      }}
                      pattern="[0-9]{10}"
                      maxLength="10"
                      required
                    />

                    {TURNSTILE_SITE_KEY ? (
                      <Turnstile
                        key={orderCaptchaKey}
                        siteKey={TURNSTILE_SITE_KEY}
                        options={{
                          action: "order",
                        }}
                        onSuccess={setOrderCaptchaToken}
                        onExpire={() => setOrderCaptchaToken(null)}
                        onError={() => setOrderCaptchaToken(null)}
                      />
                    ) : (
                      <p className="checkout-error">
                        CAPTCHA configuration is missing.
                      </p>
                    )}

                    {orderError && (
                      <p className="checkout-error">
                        {orderError}
                      </p>
                    )}

                    <button
                      type="submit"
                      className="place-order-button"
                      disabled={
                        orderSubmitting ||
                        cart.length === 0 ||
                        !orderCaptchaToken
                      }
                    >
                      {orderSubmitting
                        ? "Submitting order..."
                        : `Place demo order · ₹${totalPrice}`}
                    </button>

                    <small>
                      This is a demonstration. No payment is
                      collected.
                    </small>
                  </form>
                </>
              )}
            </div>
          </div>
        )}

        {showBooking && (
          <div
            className="booking-overlay"
            onClick={() => {
              if (!bookingSubmitting) {
                setShowBooking(false);
              }
            }}
          >
            <div
              className="booking-panel"
              onClick={(event) => event.stopPropagation()}
            >
              <div className="booking-heading">
                <div>
                  <h2>Reserve a Table</h2>
                  <p>Submit your reservation request.</p>
                </div>

                <button
                  type="button"
                  disabled={bookingSubmitting}
                  onClick={() => setShowBooking(false)}
                >
                  ×
                </button>
              </div>

              <form
                className="booking-form"
                onSubmit={submitBooking}
              >
                <label>
                  Your name
                  <input
                    type="text"
                    placeholder="Enter your name"
                    value={bookingForm.name}
                    onChange={(event) => {
                      setBookingForm({
                        ...bookingForm,
                        name: event.target.value
                      });
                      setBookingIdempotencyKey(null);
                    }}
                    minLength={2}
                    maxLength={100}
                    required
                  />
                </label>

                <label>
                  Phone number
                  <input
                    type="tel"
                    placeholder="10-digit phone number"
                    value={bookingForm.phone}
                    onChange={(event) => {
                      setBookingForm({
                        ...bookingForm,
                        phone: event.target.value
                      });
                      setBookingIdempotencyKey(null);
                    }}
                    pattern="[0-9]{10}"
                    maxLength="10"
                    required
                  />
                </label>

                <div className="booking-form-row">
                  <label>
                    Date
                    <input
                      type="date"
                      min={getLocalDate()}
                      value={bookingForm.date}
                      onChange={(event) => {
                        setBookingForm({
                          ...bookingForm,
                          date: event.target.value
                        });
                        setBookingIdempotencyKey(null);
                      }}
                      required
                    />
                  </label>

                  <label>
                    Time
                    <input
                      type="time"
                      value={bookingForm.time}
                      onChange={(event) => {
                        setBookingForm({
                          ...bookingForm,
                          time: event.target.value
                        });
                        setBookingIdempotencyKey(null);
                      }}
                      required
                    />
                  </label>
                </div>

                <label>
                  Number of guests
                  <input
                    type="number"
                    min="1"
                    max="20"
                    value={bookingForm.guests}
                    onChange={(event) => {
                      setBookingForm({
                        ...bookingForm,
                        guests: event.target.value
                      });
                      setBookingIdempotencyKey(null);
                    }}
                    required
                  />
                </label>

                {TURNSTILE_SITE_KEY ? (
                  <Turnstile
                    key={bookingCaptchaKey}
                    siteKey={TURNSTILE_SITE_KEY}
                    options={{
                      action: "booking",
                    }}
                    onSuccess={setBookingCaptchaToken}
                    onExpire={() => setBookingCaptchaToken(null)}
                    onError={() => setBookingCaptchaToken(null)}
                  />
                ) : (
                  <p className="checkout-error">
                    CAPTCHA configuration is missing.
                  </p>
                )}

                {bookingError && (
                  <p className="checkout-error">
                    {bookingError}
                  </p>
                )}

                <button
                  type="submit"
                  className="booking-submit-button"
                  disabled={
                    bookingSubmitting || !bookingCaptchaToken
                  }
                >
                  {bookingSubmitting
                    ? "Submitting booking..."
                    : "Submit Booking Request"}
                </button>

                <small>
                  Your request starts as Pending. The café must
                  confirm it.
                </small>
              </form>
            </div>
          </div>
        )}
      </main>

      <footer className="customer-footer">
        <p>Powered by DigiServe</p>
        <span>Demo ordering and booking system</span>
      </footer>
    </div>
  );
}

export default CustomerMenu;