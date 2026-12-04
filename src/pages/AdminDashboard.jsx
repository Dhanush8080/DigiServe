
import { useState } from "react";
import {
  LayoutDashboard,
  ShoppingBag,
  Utensils,
  Users,
  CalendarDays,
  Bell,
  Menu,
  Clock,
  TrendingUp,
  RefreshCw
} from "lucide-react";
import "./AdminDashboard.css";

// Sample orders
const initialOrders = [
  {
    id: "ORD-101",
    customer: "Aarav",
    phone: "Not provided",
    item: "Cappuccino",
    amount: 180,
    createdAt: "Sample order",
    status: "New"
  },
  {
    id: "ORD-102",
    customer: "Priya",
    phone: "Not provided",
    item: "Veg Sandwich",
    amount: 150,
    createdAt: "Sample order",
    status: "Preparing"
  },
  {
    id: "ORD-103",
    customer: "Rahul",
    phone: "Not provided",
    item: "Cold Coffee",
    amount: 160,
    createdAt: "Sample order",
    status: "Completed"
  },
  {
    id: "ORD-104",
    customer: "Ananya",
    phone: "Not provided",
    item: "Chocolate Cake",
    amount: 220,
    createdAt: "Sample order",
    status: "New"
  }
];

// Load customer orders from browser storage
function getCustomerOrders() {
  try {
    const saved = JSON.parse(
      localStorage.getItem("digicafe-orders") || "[]"
    );

    if (!Array.isArray(saved)) return [];

    return saved.map((order) => ({
      id: order.id,
      customer: order.customer || "Customer",
      phone: order.phone || "Not provided",
      createdAt: order.createdAt || "Date unavailable",
      item: Array.isArray(order.items)
        ? order.items
            .map((item) => {
              const name = item.name || item.title || "Item";
              const quantity = Number(item.quantity) || 1;
              return `${name} x${quantity}`;
            })
            .join(", ")
        : order.item || "Order",
      amount: Number(order.amount) || 0,
      status: order.status || "New"
    }));
  } catch (error) {
    console.error("Unable to load customer orders:", error);
    return [];
  }
}

// Sample menu
const menuItems = [
  { name: "Cappuccino", category: "Coffee", price: "₹180" },
  { name: "Cold Coffee", category: "Coffee", price: "₹160" },
  { name: "Veg Sandwich", category: "Food", price: "₹150" },
  { name: "Chocolate Cake", category: "Dessert", price: "₹220" }
];

// Sample customers
const customers = [
  { name: "Aarav", email: "aarav@example.com", orders: 5 },
  { name: "Priya", email: "priya@example.com", orders: 3 },
  { name: "Rahul", email: "rahul@example.com", orders: 7 },
  { name: "Ananya", email: "ananya@example.com", orders: 2 }
];

// Sample bookings
const bookings = [
  { name: "Meera", date: "Today, 6:00 PM", guests: 4, status: "Confirmed" },
  { name: "Kiran", date: "Today, 7:30 PM", guests: 2, status: "Pending" },
  { name: "Sana", date: "Tomorrow, 1:00 PM", guests: 5, status: "Confirmed" }
];

const navigation = [
  { name: "Overview", icon: LayoutDashboard },
  { name: "Orders", icon: ShoppingBag },
  { name: "Menu", icon: Utensils },
  { name: "Customers", icon: Users },
  { name: "Bookings", icon: CalendarDays }
];

function AdminDashboard() {
  const [activePage, setActivePage] = useState("Overview");

  const [orders, setOrders] = useState(() => [
    ...getCustomerOrders(),
    ...initialOrders
  ]);

  const [searchTerm, setSearchTerm] = useState("");
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // Refresh orders from browser storage
  function refreshOrders() {
    setOrders([
      ...getCustomerOrders(),
      ...initialOrders
    ]);
  }

  // Update order status
  function updateOrder(id, status) {
    setOrders((current) =>
      current.map((order) =>
        order.id === id ? { ...order, status } : order
      )
    );

    try {
      const saved = JSON.parse(
        localStorage.getItem("digicafe-orders") || "[]"
      );

      const updated = saved.map((order) =>
        order.id === id ? { ...order, status } : order
      );

      localStorage.setItem(
        "digicafe-orders",
        JSON.stringify(updated)
      );
    } catch (error) {
      console.error("Unable to update order:", error);
    }
  }

  // Search orders
  const filteredOrders = orders.filter((order) =>
    `${order.id} ${order.customer} ${order.phone} ${order.item}`
      .toLowerCase()
      .includes(searchTerm.toLowerCase())
  );

  // Orders page
  function renderOrders() {
    return (
      <div className="admin-panel">
        <div className="panel-heading">
          <div>
            <h2>Orders</h2>
            <p>View and manage café orders.</p>
          </div>

          <div className="order-actions">
            <input
              className="admin-search"
              placeholder="Search orders..."
              value={searchTerm}
              onChange={(event) =>
                setSearchTerm(event.target.value)
              }
            />

            <button onClick={refreshOrders}>
              <RefreshCw size={16} />
              Refresh Orders
            </button>
          </div>
        </div>

        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Order ID</th>
                <th>Customer</th>
                <th>Phone</th>
                <th>Item</th>
                <th>Amount</th>
                <th>Date and Time</th>
                <th>Status</th>
                <th>Update Status</th>
              </tr>
            </thead>

            <tbody>
              {filteredOrders.map((order) => (
                <tr key={order.id}>
                  <td>{order.id}</td>
                  <td>{order.customer}</td>
                  <td>{order.phone}</td>
                  <td>{order.item}</td>
                  <td>₹{order.amount}</td>
                  <td>{order.createdAt}</td>

                  <td>
                    <span
                      className={`order-status ${order.status.toLowerCase()}`}
                    >
                      {order.status}
                    </span>
                  </td>

                  <td>
                    <select
                      value={order.status}
                      onChange={(event) =>
                        updateOrder(order.id, event.target.value)
                      }
                    >
                      <option>New</option>
                      <option>Preparing</option>
                      <option>Completed</option>
                      <option>Cancelled</option>
                    </select>
                  </td>
                </tr>
              ))}

              {filteredOrders.length === 0 && (
                <tr>
                  <td colSpan="8">
                    No matching orders found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  // Main dashboard content
  function renderContent() {
    if (activePage === "Orders") {
      return renderOrders();
    }

    if (activePage === "Menu") {
      return (
        <div className="admin-panel">
          <div className="panel-heading">
            <div>
              <h2>Menu</h2>
              <p>Sample café menu items.</p>
            </div>
          </div>

          <div className="admin-list">
            {menuItems.map((item) => (
              <div className="admin-list-row" key={item.name}>
                <div>
                  <strong>{item.name}</strong>
                  <span>{item.category}</span>
                </div>
                <strong>{item.price}</strong>
              </div>
            ))}
          </div>
        </div>
      );
    }

    if (activePage === "Customers") {
      return (
        <div className="admin-panel">
          <div className="panel-heading">
            <div>
              <h2>Customers</h2>
              <p>Sample customer records.</p>
            </div>
          </div>

          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Total Orders</th>
                </tr>
              </thead>

              <tbody>
                {customers.map((customer) => (
                  <tr key={customer.email}>
                    <td>{customer.name}</td>
                    <td>{customer.email}</td>
                    <td>{customer.orders}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      );
    }

    if (activePage === "Bookings") {
      return (
        <div className="admin-panel">
          <div className="panel-heading">
            <div>
              <h2>Bookings</h2>
              <p>Sample table reservations.</p>
            </div>
          </div>

          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Customer</th>
                  <th>Date and Time</th>
                  <th>Guests</th>
                  <th>Status</th>
                </tr>
              </thead>

              <tbody>
                {bookings.map((booking) => (
                  <tr key={booking.name}>
                    <td>{booking.name}</td>
                    <td>{booking.date}</td>
                    <td>{booking.guests}</td>
                    <td>
                      <span
                        className={`order-status ${booking.status.toLowerCase()}`}
                      >
                        {booking.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      );
    }

    return (
      <>
        <div className="admin-stats">
          <div className="admin-stat-card">
            <span><ShoppingBag size={20} /></span>
            <p>Total Orders</p>
            <h3>{orders.length}</h3>
            <small>Including sample orders</small>
          </div>

          <div className="admin-stat-card">
            <span><TrendingUp size={20} /></span>
            <p>Order Revenue</p>
            <h3>
              ₹{orders.reduce(
                (total, order) => total + order.amount,
                0
              )}
            </h3>
            <small>Based on displayed orders</small>
          </div>

          <div className="admin-stat-card">
            <span><Users size={20} /></span>
            <p>Customers</p>
            <h3>{customers.length}</h3>
            <small>Sample customer records</small>
          </div>

          <div className="admin-stat-card">
            <span><CalendarDays size={20} /></span>
            <p>Bookings</p>
            <h3>{bookings.length}</h3>
            <small>Sample bookings</small>
          </div>
        </div>

        <div className="admin-panel">
          <div className="panel-heading">
            <div>
              <h2>Recent Orders</h2>
              <p>Latest café activity.</p>
            </div>

            <button onClick={() => setActivePage("Orders")}>
              View All Orders
            </button>
          </div>

          {orders.slice(0, 4).map((order) => (
            <div className="admin-list-row" key={order.id}>
              <div>
                <strong>{order.customer}</strong>
                <span>{order.id} · {order.item}</span>
              </div>

              <div className="admin-order-right">
                <strong>₹{order.amount}</strong>
                <span
                  className={`order-status ${order.status.toLowerCase()}`}
                >
                  {order.status}
                </span>
              </div>
            </div>
          ))}
        </div>
      </>
    );
  }

  return (
    <div className="admin-layout">
      <aside
        className={`admin-sidebar ${
          sidebarOpen ? "sidebar-open" : ""
        }`}
      >
        <a className="admin-brand" href="/">
          <span className="admin-brand-icon">D</span>
          Digi<span>Serve</span>
        </a>

        <div className="sidebar-label">DIGICAFE DEMO</div>

        <nav>
          {navigation.map((item) => {
            const Icon = item.icon;

            return (
              <button
                key={item.name}
                className={
                  activePage === item.name ? "active" : ""
                }
                onClick={() => {
                  setActivePage(item.name);
                  setSidebarOpen(false);
                }}
              >
                <Icon size={19} />
                {item.name}
              </button>
            );
          })}
        </nav>

        <div className="sidebar-bottom">
          DigiServe Business Desk
          <br />
          Demo version 1.0
        </div>
      </aside>

      <main className="admin-main">
        <header className="admin-topbar">
          <button
            className="admin-menu-button"
            onClick={() => setSidebarOpen(!sidebarOpen)}
          >
            <Menu size={22} />
          </button>

          <div className="admin-breadcrumb">
            DigiCafe / <strong>{activePage}</strong>
          </div>

          <div className="admin-profile">
            <Bell size={19} />
            <span>DC</span>
          </div>
        </header>

        <section className="admin-content">
          <div className="admin-welcome">
            <div>
              <p>BUSINESS MANAGEMENT</p>
              <h1>{activePage}</h1>
              <span>Welcome to your DigiCafe dashboard.</span>
            </div>

            <div className="admin-date">
              <Clock size={16} />
              Demo Workspace
            </div>
          </div>

          {renderContent()}

          <p className="admin-demo-note">
            Demo workspace. Sample records are fictional.
            Customer orders are stored in this browser.
          </p>
        </section>
      </main>
    </div>
  );
}

export default AdminDashboard;
