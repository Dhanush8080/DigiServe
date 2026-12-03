
import { useState } from "react";
import {
  LayoutDashboard,
  ShoppingBag,
  Utensils,
  Users,
  CalendarDays,
  Search,
  Bell,
  Menu,
  Clock,
  CheckCircle2,
  TrendingUp
} from "lucide-react";
import "./AdminDashboard.css";

const initialOrders = [
  { id: "ORD-101", customer: "Aarav", item: "Cappuccino", amount: 180, status: "New" },
  { id: "ORD-102", customer: "Priya", item: "Veg Sandwich", amount: 150, status: "Preparing" },
  { id: "ORD-103", customer: "Rahul", item: "Cold Coffee", amount: 160, status: "Completed" },
  { id: "ORD-104", customer: "Ananya", item: "Chocolate Cake", amount: 220, status: "New" }
];

const menuItems = [
  { name: "Cappuccino", category: "Coffee", price: "₹180" },
  { name: "Cold Coffee", category: "Coffee", price: "₹160" },
  { name: "Veg Sandwich", category: "Food", price: "₹150" },
  { name: "Chocolate Cake", category: "Dessert", price: "₹220" }
];

const customers = [
  { name: "Aarav", email: "aarav@example.com", orders: 5 },
  { name: "Priya", email: "priya@example.com", orders: 3 },
  { name: "Rahul", email: "rahul@example.com", orders: 7 },
  { name: "Ananya", email: "ananya@example.com", orders: 2 }
];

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
  const [orders, setOrders] = useState(initialOrders);
  const [searchTerm, setSearchTerm] = useState("");
  const [sidebarOpen, setSidebarOpen] = useState(false);

  function updateOrder(id, status) {
    setOrders((current) =>
      current.map((order) =>
        order.id === id ? { ...order, status } : order
      )
    );
  }

  const filteredOrders = orders.filter((order) =>
    `${order.id} ${order.customer} ${order.item}`
      .toLowerCase()
      .includes(searchTerm.toLowerCase())
  );

  function renderOrders() {
    return (
      <div className="admin-panel">
        <div className="panel-heading">
          <div>
            <h2>Orders</h2>
            <p>View and manage café orders.</p>
          </div>
          <input
            className="admin-search"
            placeholder="Search orders..."
            value={searchTerm}
            onChange={(event) => setSearchTerm(event.target.value)}
          />
        </div>

        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Order ID</th>
                <th>Customer</th>
                <th>Item</th>
                <th>Amount</th>
                <th>Status</th>
                <th>Update status</th>
              </tr>
            </thead>
            <tbody>
              {filteredOrders.map((order) => (
                <tr key={order.id}>
                  <td>{order.id}</td>
                  <td>{order.customer}</td>
                  <td>{order.item}</td>
                  <td>₹{order.amount}</td>
                  <td>
                    <span className={`order-status ${order.status.toLowerCase()}`}>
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
                  <td colSpan="6">No matching orders found.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  function renderContent() {
    if (activePage === "Orders") return renderOrders();

    if (activePage === "Menu") {
      return (
        <div className="admin-panel">
          <div className="panel-heading">
            <div><h2>Menu</h2><p>Sample café menu items.</p></div>
          </div>
          <div className="admin-list">
            {menuItems.map((item) => (
              <div className="admin-list-row" key={item.name}>
                <div><strong>{item.name}</strong><span>{item.category}</span></div>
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
            <div><h2>Customers</h2><p>Sample customer records.</p></div>
          </div>
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead><tr><th>Name</th><th>Email</th><th>Total orders</th></tr></thead>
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
            <div><h2>Bookings</h2><p>Sample table reservations.</p></div>
          </div>
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead><tr><th>Customer</th><th>Date and time</th><th>Guests</th><th>Status</th></tr></thead>
              <tbody>
                {bookings.map((booking) => (
                  <tr key={booking.name}>
                    <td>{booking.name}</td>
                    <td>{booking.date}</td>
                    <td>{booking.guests}</td>
                    <td><span className={`order-status ${booking.status.toLowerCase()}`}>{booking.status}</span></td>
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
            <p>Total orders</p>
            <h3>{orders.length + 124}</h3>
            <small>Sample data</small>
          </div>
          <div className="admin-stat-card">
            <span><TrendingUp size={20} /></span>
            <p>Today's revenue</p>
            <h3>₹12,450</h3>
            <small>Sample data</small>
          </div>
          <div className="admin-stat-card">
            <span><Users size={20} /></span>
            <p>Customers</p>
            <h3>86</h3>
            <small>Sample data</small>
          </div>
          <div className="admin-stat-card">
            <span><CalendarDays size={20} /></span>
            <p>Bookings</p>
            <h3>12</h3>
            <small>Sample data</small>
          </div>
        </div>

        <div className="admin-panel">
          <div className="panel-heading">
            <div><h2>Recent orders</h2><p>Latest café activity.</p></div>
            <button onClick={() => setActivePage("Orders")}>View all orders</button>
          </div>
          {orders.slice(0, 4).map((order) => (
            <div className="admin-list-row" key={order.id}>
              <div>
                <strong>{order.customer}</strong>
                <span>{order.id} · {order.item}</span>
              </div>
              <div className="admin-order-right">
                <strong>₹{order.amount}</strong>
                <span className={`order-status ${order.status.toLowerCase()}`}>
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
      <aside className={`admin-sidebar ${sidebarOpen ? "sidebar-open" : ""}`}>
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
                className={activePage === item.name ? "active" : ""}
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
        <div className="sidebar-bottom">DigiServe Business Desk<br />Demo version 1.0</div>
      </aside>

      <main className="admin-main">
        <header className="admin-topbar">
          <button className="admin-menu-button" onClick={() => setSidebarOpen(!sidebarOpen)}>
            <Menu size={22} />
          </button>
          <div className="admin-breadcrumb">DigiCafe / <strong>{activePage}</strong></div>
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
            <div className="admin-date"><Clock size={16} /> Demo workspace</div>
          </div>
          {renderContent()}
          <p className="admin-demo-note">
            Demo workspace. All displayed records are fictional sample data.
          </p>
        </section>
      </main>
    </div>
  );
}

export default AdminDashboard;

