import { LogOut } from "lucide-react";
import { useEffect, useState } from "react";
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
  RefreshCw,
  ArrowLeft,
  UserRound,
  IndianRupee,
  Pencil,
  Trash2,
  X,
  Save,
  BarChart3
} from "lucide-react";

import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart,
  Pie,
  Cell,
  Legend
} from "recharts";

import { supabase } from "../lib/supabaseClient";
import "./AdminDashboard.css";

const BUSINESS_ID = import.meta.env.VITE_DIGISERVE_BUSINESS_ID;

function mapDatabaseMenuItem(item) {
  return {
    id: item.id,
    name: item.name,
    category: item.category,
    price: Number(item.price),
    description: item.description || "",
    available: item.is_available !== false
  };
}

function mapDatabaseBooking(booking) {
  return {
    id: `BK-${booking.id.slice(-6).toUpperCase()}`,
    dbId: booking.id,
    customer: booking.customer_name || "Customer",
    phone: booking.phone || "Not provided",
    date: booking.booking_date || "",
    time: booking.booking_time
      ? String(booking.booking_time).slice(0, 5)
      : "",
    guests: Number(booking.guests) || 1,
    status: booking.status || "Pending",
    createdAt: booking.created_at || "",
    source: "customer"
  };
}

const initialOrders = [
  {
    id: "ORD-101",
    customer: "Aarav",
    phone: "Not provided",
    item: "Cappuccino",
    items: [],
    amount: 180,
    createdAt: "Sample order",
    status: "New",
    source: "sample"
  },
  {
    id: "ORD-102",
    customer: "Priya",
    phone: "Not provided",
    item: "Veg Sandwich",
    items: [],
    amount: 150,
    createdAt: "Sample order",
    status: "Preparing",
    source: "sample"
  },
  {
    id: "ORD-103",
    customer: "Rahul",
    phone: "Not provided",
    item: "Cold Coffee",
    items: [],
    amount: 160,
    createdAt: "Sample order",
    status: "Completed",
    source: "sample"
  },
  {
    id: "ORD-104",
    customer: "Ananya",
    phone: "Not provided",
    item: "Chocolate Cake",
    items: [],
    amount: 220,
    createdAt: "Sample order",
    status: "New",
    source: "sample"
  }
];

function getCustomerRecords(orders) {
  const customerMap = new Map();

  orders.forEach((order) => {
    const name = order.customer || "Customer";
    const phone = order.phone || "Not provided";

    const key =
      phone !== "Not provided"
        ? phone
        : name.toLowerCase();

    if (!customerMap.has(key)) {
      customerMap.set(key, {
        key,
        name,
        phone,
        totalOrders: 0,
        totalSpent: 0,
        orderHistory: []
      });
    }

    const customer = customerMap.get(key);

    customer.totalOrders += 1;
    customer.totalSpent += Number(order.amount) || 0;
    customer.orderHistory.push(order);
  });

  return Array.from(customerMap.values()).sort(
    (a, b) => b.totalOrders - a.totalOrders
  );
}

const navigation = [
  { name: "Overview", icon: LayoutDashboard },
  { name: "Orders", icon: ShoppingBag },
  { name: "Menu", icon: Utensils },
  { name: "Customers", icon: Users },
  { name: "Bookings", icon: CalendarDays },
  { name: "Reports", icon: BarChart3 }
];

function AdminDashboard() {
  const handleLogout = async () => {
  const { error } = await supabase.auth.signOut();

  if (error) {
    console.error("Logout failed:", error.message);
    return;
  }

  window.location.href = "/login";
};
  const [activePage, setActivePage] = useState("Overview");

  const [orders, setOrders] = useState(initialOrders);
  const [ordersLoading, setOrdersLoading] = useState(true);
  const [ordersMessage, setOrdersMessage] = useState("");

  const [orderStatusFilter, setOrderStatusFilter] = useState("All");
  const [selectedOrderId, setSelectedOrderId] = useState(null);

  const [bookings, setBookings] = useState([]);
  const [bookingsLoading, setBookingsLoading] = useState(true);
  const [bookingsMessage, setBookingsMessage] = useState("");

  const [menuItems, setMenuItems] = useState([]);
  const [menuLoading, setMenuLoading] = useState(true);

  const [searchTerm, setSearchTerm] = useState("");
  const [bookingStatusFilter, setBookingStatusFilter] = useState("All");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [selectedCustomer, setSelectedCustomer] = useState(null);

  const [editingItem, setEditingItem] = useState(null);

  const [menuForm, setMenuForm] = useState({
    name: "",
    category: "Coffee",
    price: "",
    description: ""
  });

  const [menuMessage, setMenuMessage] = useState("");

  const [reportStartDate, setReportStartDate] = useState("");
  const [reportEndDate, setReportEndDate] = useState("");

  // Notification state
  const [notifications, setNotifications] = useState([]);
  const [notificationsOpen, setNotificationsOpen] = useState(false);

  useEffect(() => {
    loadMenuItems();
    loadOrders();
    loadBookings();
  }, []);

  // Supabase Realtime order notifications
  useEffect(() => {
    if (!BUSINESS_ID) return;

    console.log("DigiServe Realtime effect started");

    const channel = supabase
      .channel(`orders-${BUSINESS_ID}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "orders",
          filter: `business_id=eq.${BUSINESS_ID}`
        },
        (payload) => {
          console.log("NEW ORDER EVENT RECEIVED:", payload);

          const newOrder = payload.new;

          if (!newOrder?.id) return;

          const notification = {
            id: newOrder.id,
            orderId: `DC-${newOrder.id.slice(-6).toUpperCase()}`,
            customer: newOrder.customer_name || "New customer",
            amount: Number(newOrder.total_amount) || 0,
            createdAt: newOrder.created_at,
            read: false
          };

          console.log("NOTIFICATION CREATED:", notification);

          setNotifications((current) => {
            if (current.some((item) => item.id === notification.id)) {
              return current;
            }

            return [notification, ...current].slice(0, 30);
          });

          loadOrders();
        }
      )
      .subscribe((status, error) => {
        console.log("Realtime status:", status);

        if (error) {
          console.error("Realtime error:", error);
        }

        if (status === "CHANNEL_ERROR") {
          console.error("Supabase Realtime channel error.");
        }

        if (status === "TIMED_OUT") {
          console.error("Supabase Realtime connection timed out.");
        }
      });

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  async function loadMenuItems() {
    if (!BUSINESS_ID) {
      setMenuMessage(
        "Business ID is missing. Add VITE_DIGISERVE_BUSINESS_ID to .env.local."
      );
      setMenuLoading(false);
      return;
    }

    setMenuLoading(true);

    const { data, error } = await supabase
      .from("menu_items")
      .select("id, name, description, price, category, is_available")
      .eq("business_id", BUSINESS_ID)
      .order("created_at", { ascending: true });

    if (error) {
      console.error("Unable to load menu items:", error);
      setMenuMessage(`Unable to load menu: ${error.message}`);
      setMenuLoading(false);
      return;
    }

    setMenuItems((data || []).map(mapDatabaseMenuItem));
    setMenuLoading(false);
  }

  async function loadOrders() {
    if (!BUSINESS_ID) {
      setOrdersMessage(
        "Business ID is missing. Check your .env.local file."
      );
      setOrders(initialOrders);
      setOrdersLoading(false);
      return;
    }

    setOrdersLoading(true);
    setOrdersMessage("");

    const { data: orderRows, error: orderError } = await supabase
      .from("orders")
      .select(
        "id, business_id, customer_name, phone, total_amount, status, created_at"
      )
      .eq("business_id", BUSINESS_ID)
      .order("created_at", { ascending: false });

    if (orderError) {
      console.error("Unable to load orders:", orderError);
      setOrdersMessage(`Unable to load orders: ${orderError.message}`);
      setOrders(initialOrders);
      setOrdersLoading(false);
      return;
    }

    const orderIds = (orderRows || []).map((order) => order.id);
    let orderItems = [];

    if (orderIds.length > 0) {
      const { data, error: itemsError } = await supabase
        .from("order_items")
        .select(
          "id, order_id, menu_item_id, item_name, quantity, unit_price"
        )
        .eq("business_id", BUSINESS_ID)
        .in("order_id", orderIds);

      if (itemsError) {
        console.error("Unable to load order items:", itemsError);
        setOrdersMessage(
          `Unable to load order items: ${itemsError.message}`
        );
        setOrders(initialOrders);
        setOrdersLoading(false);
        return;
      }

      orderItems = data || [];
    }

    const itemsByOrder = {};

    orderItems.forEach((item) => {
      if (!itemsByOrder[item.order_id]) {
        itemsByOrder[item.order_id] = [];
      }

      itemsByOrder[item.order_id].push({
        name: item.item_name,
        quantity: Number(item.quantity),
        price: Number(item.unit_price)
      });
    });

    const databaseOrders = (orderRows || []).map((order) => {
      const items = itemsByOrder[order.id] || [];

      return {
        id: `DC-${order.id.slice(-6).toUpperCase()}`,
        dbId: order.id,
        customer: order.customer_name,
        phone: order.phone,
        items,
        item: items
          .map((item) => `${item.name} x${item.quantity}`)
          .join(", "),
        amount: Number(order.total_amount),
        status: order.status,
        createdAt: order.created_at,
        createdAtDisplay: order.created_at
          ? new Date(order.created_at).toLocaleString("en-IN")
          : "Date unavailable",
        source: "customer"
      };
    });

    setOrders([...databaseOrders, ...initialOrders]);
    setOrdersLoading(false);
  }

  async function loadBookings() {
    if (!BUSINESS_ID) {
      setBookingsMessage(
        "Business ID is missing. Check your .env.local file."
      );
      setBookings([]);
      setBookingsLoading(false);
      return;
    }

    setBookingsLoading(true);
    setBookingsMessage("");

    const { data, error } = await supabase
      .from("bookings")
      .select(
        "id, business_id, customer_name, phone, booking_date, booking_time, guests, status, created_at"
      )
      .eq("business_id", BUSINESS_ID)
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Unable to load bookings:", error);
      setBookingsMessage(`Unable to load bookings: ${error.message}`);
      setBookings([]);
      setBookingsLoading(false);
      return;
    }

    setBookings((data || []).map(mapDatabaseBooking));
    setBookingsLoading(false);
  }

  // Notification actions
  const unreadNotificationCount = notifications.filter(
    (notification) => !notification.read
  ).length;

  function markAllNotificationsRead() {
    setNotifications((current) =>
      current.map((notification) => ({
        ...notification,
        read: true
      }))
    );
  }

  function openNotification(notification) {
    setNotifications((current) =>
      current.map((item) =>
        item.id === notification.id
          ? { ...item, read: true }
          : item
      )
    );

    setNotificationsOpen(false);
    setActivePage("Orders");
    setOrderStatusFilter("All");
    setSearchTerm(notification.orderId);
  }

  const realCustomerOrders = orders.filter(
    (order) => order.source !== "sample"
  );

  const customerRecords = getCustomerRecords(realCustomerOrders);

  // Today's sales summary
  const today = new Date();

  const todayKey = [
    today.getFullYear(),
    String(today.getMonth() + 1).padStart(2, "0"),
    String(today.getDate()).padStart(2, "0")
  ].join("-");

  const todaysOrders = realCustomerOrders.filter((order) => {
    const date = new Date(order.createdAt);

    if (Number.isNaN(date.getTime())) return false;

    const orderDate = [
      date.getFullYear(),
      String(date.getMonth() + 1).padStart(2, "0"),
      String(date.getDate()).padStart(2, "0")
    ].join("-");

    return orderDate === todayKey;
  });

  const todaysCompletedOrders = todaysOrders.filter(
    (order) => order.status === "Completed"
  );

  const todaysPendingOrders = todaysOrders.filter(
    (order) =>
      order.status === "New" ||
      order.status === "Preparing"
  );

  const todaysSales = todaysCompletedOrders.reduce(
    (total, order) => total + Number(order.amount || 0),
    0
  );

  const reportOrders = realCustomerOrders.filter((order) => {
    const orderDate = new Date(order.createdAt);

    if (Number.isNaN(orderDate.getTime())) return false;

    const date = [
      orderDate.getFullYear(),
      String(orderDate.getMonth() + 1).padStart(2, "0"),
      String(orderDate.getDate()).padStart(2, "0")
    ].join("-");

    if (reportStartDate && date < reportStartDate) return false;
    if (reportEndDate && date > reportEndDate) return false;

    return true;
  });

  const reportRevenue = reportOrders.reduce(
    (sum, order) => sum + Number(order.amount || 0),
    0
  );

  const averageOrderValue = reportOrders.length
    ? Math.round(reportRevenue / reportOrders.length)
    : 0;

  const dailyRevenueMap = {};

  reportOrders.forEach((order) => {
    const date = new Date(order.createdAt);

    const key = [
      date.getFullYear(),
      String(date.getMonth() + 1).padStart(2, "0"),
      String(date.getDate()).padStart(2, "0")
    ].join("-");

    dailyRevenueMap[key] =
      (dailyRevenueMap[key] || 0) + Number(order.amount || 0);
  });

  const dailyRevenueData = Object.entries(dailyRevenueMap)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, revenue]) => ({
      date: date.slice(5),
      revenue
    }));

  const monthlyRevenueMap = {};

  reportOrders.forEach((order) => {
    const date = new Date(order.createdAt);
    const key = `${date.getFullYear()}-${String(
      date.getMonth() + 1
    ).padStart(2, "0")}`;

    monthlyRevenueMap[key] =
      (monthlyRevenueMap[key] || 0) + Number(order.amount || 0);
  });

  const monthlyRevenueData = Object.entries(monthlyRevenueMap)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([month, revenue]) => ({
      month,
      revenue
    }));

  const orderStatusData = [
    "New",
    "Preparing",
    "Completed",
    "Cancelled"
  ]
    .map((status) => ({
      name: status,
      value: reportOrders.filter((order) => order.status === status).length
    }))
    .filter((item) => item.value > 0);

  const bookingStatusData = [
    "Pending",
    "Confirmed",
    "Rejected"
  ]
    .map((status) => ({
      name: status,
      value: bookings.filter((booking) => booking.status === status).length
    }))
    .filter((item) => item.value > 0);

  const popularItemsMap = {};

  reportOrders.forEach((order) => {
    if (!Array.isArray(order.items)) return;

    order.items.forEach((item) => {
      const name = item.name || item.title || "Unknown item";
      const quantity = Number(item.quantity) || 1;

      popularItemsMap[name] =
        (popularItemsMap[name] || 0) + quantity;
    });
  });

  const popularItemsData = Object.entries(popularItemsMap)
    .map(([name, quantity]) => ({ name, quantity }))
    .sort((a, b) => b.quantity - a.quantity)
    .slice(0, 5);

  const filteredOrders = orders.filter((order) => {
    const matchesSearch =
      `${order.id} ${order.customer} ${order.phone} ${order.item}`
        .toLowerCase()
        .includes(searchTerm.toLowerCase());

    const matchesStatus =
      orderStatusFilter === "All" ||
      order.status === orderStatusFilter;

    return matchesSearch && matchesStatus;
  });

  const selectedOrder = orders.find(
    (order) => order.id === selectedOrderId
  );

  const filteredCustomers = customerRecords.filter((customer) =>
    `${customer.name} ${customer.phone}`
      .toLowerCase()
      .includes(searchTerm.toLowerCase())
  );

  const filteredBookings = bookings.filter((booking) => {
    const matchesSearch =
      `${booking.id} ${booking.customer} ${booking.phone}`
        .toLowerCase()
        .includes(searchTerm.toLowerCase());

    const matchesStatus =
      bookingStatusFilter === "All" ||
      booking.status === bookingStatusFilter;

    return matchesSearch && matchesStatus;
  });

  async function refreshOrders() {
    setSelectedCustomer(null);
    setSelectedOrderId(null);
    await loadOrders();
  }

  async function updateOrder(id, status) {
    const selected = orders.find((order) => order.id === id);
    if (!selected) return;

    const allowedStatuses = [
      "New",
      "Preparing",
      "Completed",
      "Cancelled"
    ];

    if (!allowedStatuses.includes(status)) return;

    if (selected.source === "sample") {
      setOrders((current) =>
        current.map((order) =>
          order.id === id ? { ...order, status } : order
        )
      );
      return;
    }

    setOrdersMessage("");

    const { error } = await supabase
      .from("orders")
      .update({ status })
      .eq("id", selected.dbId)
      .eq("business_id", BUSINESS_ID);

    if (error) {
      console.error("Unable to update order status:", error);
      setOrdersMessage(`Unable to update order: ${error.message}`);
      return;
    }

    setOrders((current) =>
      current.map((order) =>
        order.id === id ? { ...order, status } : order
      )
    );
  }

  async function refreshBookings() {
    await loadBookings();
  }

  async function updateBookingStatus(id, status) {
    const selectedBooking = bookings.find(
      (booking) => booking.id === id
    );

    if (!selectedBooking || !selectedBooking.dbId) return;

    const allowedStatuses = ["Pending", "Confirmed", "Rejected"];
    if (!allowedStatuses.includes(status)) return;

    setBookingsMessage("");

    const { error } = await supabase
      .from("bookings")
      .update({ status })
      .eq("id", selectedBooking.dbId)
      .eq("business_id", BUSINESS_ID);

    if (error) {
      console.error("Unable to update booking status:", error);
      setBookingsMessage(`Unable to update booking: ${error.message}`);
      return;
    }

    setBookings((current) =>
      current.map((booking) =>
        booking.id === id ? { ...booking, status } : booking
      )
    );
  }

  async function saveMenuItem() {
    const name = menuForm.name.trim();
    const category = menuForm.category.trim();
    const price = Number(menuForm.price);
    const description = menuForm.description.trim();

    if (!name || !category || !Number.isFinite(price) || price <= 0) {
      setMenuMessage("Enter a valid item name, category, and price.");
      return;
    }

    if (!BUSINESS_ID) {
      setMenuMessage("Business ID is missing. Check your .env.local file.");
      return;
    }

    setMenuMessage("Saving menu item...");

    let result;

    if (editingItem !== null) {
      result = await supabase
        .from("menu_items")
        .update({ name, category, price, description })
        .eq("id", editingItem)
        .eq("business_id", BUSINESS_ID)
        .select(
          "id, name, description, price, category, is_available"
        )
        .single();
    } else {
      result = await supabase
        .from("menu_items")
        .insert({
          business_id: BUSINESS_ID,
          name,
          category,
          price,
          description,
          is_available: true
        })
        .select(
          "id, name, description, price, category, is_available"
        )
        .single();
    }

    if (result.error) {
      console.error("Unable to save menu item:", result.error);
      setMenuMessage(`Unable to save menu item: ${result.error.message}`);
      return;
    }

    const savedItem = mapDatabaseMenuItem(result.data);

    setMenuItems((current) => {
      if (editingItem !== null) {
        return current.map((item) =>
          item.id === editingItem ? savedItem : item
        );
      }

      return [...current, savedItem];
    });

    setMenuMessage("Menu item saved successfully.");
    resetMenuForm();
  }

  function resetMenuForm() {
    setEditingItem(null);
    setMenuForm({
      name: "",
      category: "Coffee",
      price: "",
      description: ""
    });
  }

  function startEditing(item) {
    setEditingItem(item.id);
    setMenuForm({
      name: item.name,
      category: item.category,
      price: String(item.price),
      description: item.description || ""
    });
    setMenuMessage("");
  }

  async function submitMenuForm(event) {
    event.preventDefault();
    await saveMenuItem();
  }

  async function deleteMenuItem(id) {
    const item = menuItems.find((entry) => entry.id === id);
    if (!item) return;

    if (!window.confirm(`Delete "${item.name}" from the menu?`)) {
      return;
    }

    const { error } = await supabase
      .from("menu_items")
      .delete()
      .eq("id", id)
      .eq("business_id", BUSINESS_ID);

    if (error) {
      console.error("Unable to delete menu item:", error);
      setMenuMessage(`Unable to delete menu item: ${error.message}`);
      return;
    }

    setMenuItems((current) =>
      current.filter((entry) => entry.id !== id)
    );

    setMenuMessage("Menu item deleted successfully.");

    if (editingItem === id) resetMenuForm();
  }

  async function toggleAvailability(id) {
    const item = menuItems.find((entry) => entry.id === id);
    if (!item) return;

    const nextAvailability = item.available === false;

    const { data, error } = await supabase
      .from("menu_items")
      .update({ is_available: nextAvailability })
      .eq("id", id)
      .eq("business_id", BUSINESS_ID)
      .select(
        "id, name, description, price, category, is_available"
      )
      .single();

    if (error) {
      console.error("Unable to update item availability:", error);
      setMenuMessage(`Unable to update availability: ${error.message}`);
      return;
    }

    const updatedItem = mapDatabaseMenuItem(data);

    setMenuItems((current) =>
      current.map((entry) =>
        entry.id === id ? updatedItem : entry
      )
    );

    setMenuMessage("Menu availability updated.");
  }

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
              onChange={(event) => setSearchTerm(event.target.value)}
            />

            <select
              className="order-status-filter"
              value={orderStatusFilter}
              onChange={(event) =>
                setOrderStatusFilter(event.target.value)
              }
            >
              <option value="All">All Orders</option>
              <option value="New">New</option>
              <option value="Preparing">Preparing</option>
              <option value="Completed">Completed</option>
              <option value="Cancelled">Cancelled</option>
            </select>

            <button onClick={refreshOrders} disabled={ordersLoading}>
              <RefreshCw size={16} />
              Refresh Orders
            </button>
          </div>
        </div>

        {ordersLoading && (
          <p>Loading customer orders from Supabase...</p>
        )}

        {ordersMessage && (
          <p className="menu-message">{ordersMessage}</p>
        )}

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
                <th>Details</th>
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
                  <td>
                    {order.createdAtDisplay || order.createdAt}
                  </td>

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
                      disabled={
                        ordersLoading ||
                        (order.source !== "sample" && !order.dbId)
                      }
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

                  <td>
                    <button
                      className="order-details-button"
                      onClick={() => setSelectedOrderId(order.id)}
                    >
                      View Details
                    </button>
                  </td>
                </tr>
              ))}

              {!ordersLoading && filteredOrders.length === 0 && (
                <tr>
                  <td colSpan="9">No matching orders found.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  function renderCustomerProfile(customer) {
    return (
      <div className="admin-panel">
        <button
          className="customer-back-button"
          onClick={() => setSelectedCustomer(null)}
        >
          <ArrowLeft size={17} />
          Back to Customers
        </button>

        <div className="customer-profile-header">
          <div className="customer-avatar">
            <UserRound size={30} />
          </div>

          <div>
            <h2>{customer.name}</h2>
            <p>Customer Profile</p>
          </div>
        </div>

        <div className="customer-summary-grid">
          <div className="customer-summary-card">
            <ShoppingBag size={21} />
            <span>Total Orders</span>
            <h3>{customer.totalOrders}</h3>
          </div>

          <div className="customer-summary-card">
            <IndianRupee size={21} />
            <span>Total Spent</span>
            <h3>₹{customer.totalSpent}</h3>
          </div>

          <div className="customer-summary-card">
            <Users size={21} />
            <span>Phone Number</span>
            <h3 className="customer-phone-value">{customer.phone}</h3>
          </div>
        </div>

        <h3 className="customer-history-heading">Order History</h3>

        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Order ID</th>
                <th>Items</th>
                <th>Amount</th>
                <th>Date</th>
                <th>Status</th>
              </tr>
            </thead>

            <tbody>
              {customer.orderHistory.map((order) => (
                <tr key={order.id}>
                  <td>{order.id}</td>
                  <td>{order.item}</td>
                  <td>₹{order.amount}</td>
                  <td>
                    {order.createdAtDisplay || order.createdAt}
                  </td>
                  <td>
                    <span
                      className={`order-status ${order.status.toLowerCase()}`}
                    >
                      {order.status}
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

  function renderCustomers() {
    if (selectedCustomer) {
      const customer = customerRecords.find(
        (entry) => entry.key === selectedCustomer
      );

      if (customer) return renderCustomerProfile(customer);
    }

    return (
      <div className="admin-panel">
        <div className="panel-heading">
          <div>
            <h2>Customers</h2>
            <p>Manage café customers and their order history.</p>
          </div>

          <div className="order-actions">
            <input
              className="admin-search"
              placeholder="Search name or phone..."
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
            />

            <button onClick={refreshOrders} disabled={ordersLoading}>
              <RefreshCw size={16} />
              Refresh
            </button>
          </div>
        </div>

        {ordersLoading && <p>Loading customer records...</p>}

        {ordersMessage && (
          <p className="menu-message">{ordersMessage}</p>
        )}

        <div className="customer-overview">
          <div className="customer-summary-card">
            <Users size={21} />
            <span>Total Customers</span>
            <h3>{customerRecords.length}</h3>
          </div>

          <div className="customer-summary-card">
            <ShoppingBag size={21} />
            <span>Total Orders</span>
            <h3>{realCustomerOrders.length}</h3>
          </div>

          <div className="customer-summary-card">
            <IndianRupee size={21} />
            <span>Customer Spending</span>
            <h3>
              ₹{customerRecords.reduce(
                (sum, customer) => sum + customer.totalSpent,
                0
              )}
            </h3>
          </div>
        </div>

        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Customer Name</th>
                <th>Phone Number</th>
                <th>Total Orders</th>
                <th>Total Spent</th>
                <th>Customer Details</th>
              </tr>
            </thead>

            <tbody>
              {filteredCustomers.map((customer) => (
                <tr key={customer.key}>
                  <td><strong>{customer.name}</strong></td>
                  <td>{customer.phone}</td>
                  <td>{customer.totalOrders}</td>
                  <td>₹{customer.totalSpent}</td>
                  <td>
                    <button
                      className="customer-view-button"
                      onClick={() => setSelectedCustomer(customer.key)}
                    >
                      View Profile
                    </button>
                  </td>
                </tr>
              ))}

              {!ordersLoading && filteredCustomers.length === 0 && (
                <tr>
                  <td colSpan="5">No customers found.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  function renderMenu() {
    const categories = [
      ...new Set(menuItems.map((item) => item.category))
    ];

    return (
      <div className="admin-panel">
        <div className="panel-heading">
          <div>
            <h2>Menu Management</h2>
            <p>Add, edit, remove, and manage customer menu items.</p>
          </div>

          <div className="order-actions">
            <span className="menu-item-count">
              {menuItems.length} items
            </span>

            <button
              type="button"
              onClick={loadMenuItems}
              disabled={menuLoading}
            >
              <RefreshCw size={16} />
              Refresh Menu
            </button>
          </div>
        </div>

        {menuLoading && <p>Loading menu items from Supabase...</p>}

        <form className="menu-editor-form" onSubmit={submitMenuForm}>
          <h3>
            {editingItem !== null ? "Edit Menu Item" : "Add New Menu Item"}
          </h3>

          <div className="menu-form-grid">
            <label>
              Item Name
              <input
                value={menuForm.name}
                onChange={(event) =>
                  setMenuForm({ ...menuForm, name: event.target.value })
                }
                placeholder="Example: Masala Tea"
                required
              />
            </label>

            <label>
              Category
              <input
                list="menu-category-options"
                value={menuForm.category}
                onChange={(event) =>
                  setMenuForm({
                    ...menuForm,
                    category: event.target.value
                  })
                }
                placeholder="Example: Drinks"
                required
              />

              <datalist id="menu-category-options">
                {categories.map((category) => (
                  <option key={category} value={category} />
                ))}
              </datalist>
            </label>

            <label>
              Price (₹)
              <input
                type="number"
                min="1"
                step="1"
                value={menuForm.price}
                onChange={(event) =>
                  setMenuForm({ ...menuForm, price: event.target.value })
                }
                placeholder="Enter price"
                required
              />
            </label>

            <label className="menu-description-field">
              Description
              <textarea
                value={menuForm.description}
                onChange={(event) =>
                  setMenuForm({
                    ...menuForm,
                    description: event.target.value
                  })
                }
                placeholder="Describe the menu item"
                rows="3"
              />
            </label>
          </div>

          <div className="menu-form-actions">
            <button type="submit" className="menu-save-button">
              <Save size={16} />
              {editingItem !== null ? "Save Changes" : "Add Item"}
            </button>

            {editingItem !== null && (
              <button
                type="button"
                className="menu-cancel-button"
                onClick={resetMenuForm}
              >
                <X size={16} />
                Cancel Edit
              </button>
            )}
          </div>

          {menuMessage && (
            <p className="menu-message">{menuMessage}</p>
          )}
        </form>

        <div className="menu-manager-heading">
          <div>
            <h3>Current Menu</h3>
            <p>{categories.length} categories</p>
          </div>
        </div>

        <div className="menu-manager-list">
          {menuItems.map((item) => (
            <div className="menu-manager-row" key={item.id}>
              <div className="menu-manager-details">
                <div className="menu-manager-title">
                  <strong>{item.name}</strong>

                  <span
                    className={`menu-availability ${
                      item.available === false ? "unavailable" : ""
                    }`}
                  >
                    {item.available === false ? "Unavailable" : "Available"}
                  </span>
                </div>

                <span>{item.category} · ₹{item.price}</span>

                <p>{item.description || "No description added."}</p>
              </div>

              <div className="menu-manager-actions">
                <button
                  type="button"
                  className="menu-toggle-button"
                  onClick={() => toggleAvailability(item.id)}
                >
                  {item.available === false
                    ? "Make Available"
                    : "Mark Unavailable"}
                </button>

                <button
                  type="button"
                  className="menu-edit-button"
                  onClick={() => startEditing(item)}
                  aria-label={`Edit ${item.name}`}
                >
                  <Pencil size={16} />
                </button>

                <button
                  type="button"
                  className="menu-delete-button"
                  onClick={() => deleteMenuItem(item.id)}
                  aria-label={`Delete ${item.name}`}
                >
                  <Trash2 size={16} />
                </button>
              </div>
            </div>
          ))}

          {menuItems.length === 0 && (
            <p className="menu-empty-state">
              No menu items yet. Add your first item above.
            </p>
          )}
        </div>
      </div>
    );
  }

  function renderBookings() {
    const totalPending = bookings.filter(
      (booking) => booking.status === "Pending"
    ).length;

    const totalConfirmed = bookings.filter(
      (booking) => booking.status === "Confirmed"
    ).length;

    const totalRejected = bookings.filter(
      (booking) => booking.status === "Rejected"
    ).length;

    return (
      <div className="admin-panel">
        <div className="panel-heading">
          <div>
            <h2>Table Bookings</h2>
            <p>Review and manage customer reservation requests.</p>
          </div>

          <div className="order-actions">
            <input
              className="admin-search"
              placeholder="Search ID, name or phone..."
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
            />

            <button onClick={refreshBookings} disabled={bookingsLoading}>
              <RefreshCw size={16} />
              Refresh
            </button>
          </div>
        </div>

        {bookingsLoading && <p>Loading bookings from Supabase...</p>}

        {bookingsMessage && (
          <p className="menu-message">{bookingsMessage}</p>
        )}

        <div className="booking-summary-grid">
          <div className="booking-summary-card">
            <span>Total Bookings</span>
            <h3>{bookings.length}</h3>
          </div>

          <div className="booking-summary-card">
            <span>Pending</span>
            <h3>{totalPending}</h3>
          </div>

          <div className="booking-summary-card">
            <span>Confirmed</span>
            <h3>{totalConfirmed}</h3>
          </div>

          <div className="booking-summary-card">
            <span>Rejected</span>
            <h3>{totalRejected}</h3>
          </div>
        </div>

        <div className="booking-filter-row">
          <label htmlFor="booking-status-filter">Filter by status</label>

          <select
            id="booking-status-filter"
            value={bookingStatusFilter}
            onChange={(event) =>
              setBookingStatusFilter(event.target.value)
            }
          >
            <option value="All">All Bookings</option>
            <option value="Pending">Pending</option>
            <option value="Confirmed">Confirmed</option>
            <option value="Rejected">Rejected</option>
          </select>
        </div>

        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Booking ID</th>
                <th>Customer</th>
                <th>Phone</th>
                <th>Date</th>
                <th>Time</th>
                <th>Guests</th>
                <th>Status</th>
                <th>Update Booking</th>
              </tr>
            </thead>

            <tbody>
              {filteredBookings.map((booking) => (
                <tr key={booking.id}>
                  <td>{booking.id}</td>
                  <td>{booking.customer}</td>
                  <td>{booking.phone}</td>
                  <td>{booking.date}</td>
                  <td>{booking.time}</td>
                  <td>{booking.guests}</td>

                  <td>
                    <span
                      className={`order-status ${booking.status.toLowerCase()}`}
                    >
                      {booking.status}
                    </span>
                  </td>

                  <td>
                    <select
                      value={booking.status}
                      disabled={bookingsLoading || !booking.dbId}
                      onChange={(event) =>
                        updateBookingStatus(
                          booking.id,
                          event.target.value
                        )
                      }
                    >
                      <option value="Pending">Pending</option>
                      <option value="Confirmed">Confirmed</option>
                      <option value="Rejected">Rejected</option>
                    </select>
                  </td>
                </tr>
              ))}

              {!bookingsLoading && filteredBookings.length === 0 && (
                <tr>
                  <td colSpan="8">
                    No bookings found. Submit a booking from the customer menu.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  function renderReports() {
    const chartColors = [
      "#6366f1",
      "#0ea5e9",
      "#10b981",
      "#f59e0b"
    ];

    return (
      <div className="admin-panel reports-page">
        <div className="panel-heading">
          <div>
            <h2>Reports and Analytics</h2>
            <p>Review customer order performance and booking activity.</p>
          </div>

          <button
            onClick={() => {
              setReportStartDate("");
              setReportEndDate("");
            }}
          >
            Reset Dates
          </button>
        </div>

        <div className="report-date-filters">
          <label>
            Start Date
            <input
              type="date"
              value={reportStartDate}
              onChange={(event) => setReportStartDate(event.target.value)}
            />
          </label>

          <label>
            End Date
            <input
              type="date"
              min={reportStartDate || undefined}
              value={reportEndDate}
              onChange={(event) => setReportEndDate(event.target.value)}
            />
          </label>
        </div>

        <p className="report-data-note">
          Reports use customer orders only. Fictional sample orders are
          excluded. Orders with unavailable or invalid dates are excluded
          from date-based reports.
        </p>

        <div className="report-stat-grid">
          <div className="report-stat-card">
            <span>Total Revenue</span>
            <h3>₹{reportRevenue.toLocaleString("en-IN")}</h3>
          </div>

          <div className="report-stat-card">
            <span>Customer Orders</span>
            <h3>{reportOrders.length}</h3>
          </div>

          <div className="report-stat-card">
            <span>Average Order Value</span>
            <h3>₹{averageOrderValue.toLocaleString("en-IN")}</h3>
          </div>

          <div className="report-stat-card">
            <span>Total Bookings</span>
            <h3>{bookings.length}</h3>
          </div>
        </div>

        <div className="report-chart-grid">
          <div className="report-chart-card">
            <h3>Daily Revenue</h3>
            <p>Revenue grouped by order date.</p>

            {dailyRevenueData.length === 0 ? (
              <p className="report-empty">No dated customer orders available.</p>
            ) : (
              <ResponsiveContainer width="100%" height={280}>
                <BarChart data={dailyRevenueData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="date" />
                  <YAxis />
                  <Tooltip formatter={(value) => `₹${value}`} />
                  <Bar
                    dataKey="revenue"
                    fill="#6366f1"
                    radius={[5, 5, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>

          <div className="report-chart-card">
            <h3>Monthly Revenue</h3>
            <p>Revenue grouped by month.</p>

            {monthlyRevenueData.length === 0 ? (
              <p className="report-empty">No dated customer orders available.</p>
            ) : (
              <ResponsiveContainer width="100%" height={280}>
                <BarChart data={monthlyRevenueData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="month" />
                  <YAxis />
                  <Tooltip formatter={(value) => `₹${value}`} />
                  <Bar
                    dataKey="revenue"
                    fill="#0ea5e9"
                    radius={[5, 5, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>

          <div className="report-chart-card">
            <h3>Order Status</h3>
            <p>Customer order status distribution.</p>

            {orderStatusData.length === 0 ? (
              <p className="report-empty">No customer orders available.</p>
            ) : (
              <ResponsiveContainer width="100%" height={280}>
                <PieChart>
                  <Pie
                    data={orderStatusData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    outerRadius={90}
                    label
                  >
                    {orderStatusData.map((entry, index) => (
                      <Cell
                        key={entry.name}
                        fill={chartColors[index % chartColors.length]}
                      />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>

          <div className="report-chart-card">
            <h3>Booking Status</h3>
            <p>Current table booking requests.</p>

            {bookingStatusData.length === 0 ? (
              <p className="report-empty">No booking requests available.</p>
            ) : (
              <ResponsiveContainer width="100%" height={280}>
                <PieChart>
                  <Pie
                    data={bookingStatusData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    outerRadius={90}
                    label
                  >
                    {bookingStatusData.map((entry, index) => (
                      <Cell
                        key={entry.name}
                        fill={chartColors[index % chartColors.length]}
                      />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>

          <div className="report-chart-card report-popular-card">
            <h3>Popular Menu Items</h3>
            <p>Top five items by quantity ordered.</p>

            {popularItemsData.length === 0 ? (
              <p className="report-empty">
                Item-level data will appear after customer orders arrive.
              </p>
            ) : (
              <ResponsiveContainer width="100%" height={280}>
                <BarChart data={popularItemsData} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis type="number" />
                  <YAxis type="category" dataKey="name" width={110} />
                  <Tooltip />
                  <Bar
                    dataKey="quantity"
                    name="Quantity"
                    fill="#10b981"
                    radius={[0, 5, 5, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </div>
    );
  }

  function renderOverview() {
    const pendingBookings = bookings.filter(
      (booking) => booking.status === "Pending"
    ).length;

    return (
      <>
        {/* Today's sales summary */}
        <div className="admin-panel daily-sales-panel">
          <div className="panel-heading">
            <div>
              <h2>Today's Sales Summary</h2>
              <p>
                {today.toLocaleDateString("en-IN", {
                  weekday: "long",
                  day: "numeric",
                  month: "long",
                  year: "numeric"
                })}
              </p>
            </div>

            <TrendingUp size={23} />
          </div>

          <div className="daily-sales-grid">
            <div className="daily-sales-card">
              <span>Completed Sales</span>
              <h3>₹{todaysSales.toLocaleString("en-IN")}</h3>
            </div>

            <div className="daily-sales-card">
              <span>Total Orders</span>
              <h3>{todaysOrders.length}</h3>
            </div>

            <div className="daily-sales-card">
              <span>Completed Orders</span>
              <h3>{todaysCompletedOrders.length}</h3>
            </div>

            <div className="daily-sales-card">
              <span>Pending Orders</span>
              <h3>{todaysPendingOrders.length}</h3>
            </div>
          </div>
        </div>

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
                (total, order) => total + Number(order.amount || 0),
                0
              )}
            </h3>
            <small>Based on displayed orders</small>
          </div>

          <div className="admin-stat-card">
            <span><Users size={20} /></span>
            <p>Customers</p>
            <h3>{customerRecords.length}</h3>
            <small>From customer orders</small>
          </div>

          <div className="admin-stat-card">
            <span><CalendarDays size={20} /></span>
            <p>Bookings</p>
            <h3>{bookings.length}</h3>
            <small>{pendingBookings} pending requests</small>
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

          {ordersLoading && <p>Loading orders...</p>}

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

        <div className="admin-panel">
          <div className="panel-heading">
            <div>
              <h2>Recent Bookings</h2>
              <p>Latest table reservation requests.</p>
            </div>

            <button onClick={() => setActivePage("Bookings")}>
              View All Bookings
            </button>
          </div>

          {bookingsLoading && <p>Loading bookings...</p>}

          {!bookingsLoading && bookings.length === 0 ? (
            <p className="booking-empty-message">
              No table booking requests yet.
            </p>
          ) : (
            bookings.slice(0, 4).map((booking) => (
              <div className="admin-list-row" key={booking.id}>
                <div>
                  <strong>{booking.customer}</strong>
                  <span>
                    {booking.id} · {booking.date} · {booking.time}
                  </span>
                </div>

                <div className="admin-order-right">
                  <strong>{booking.guests} guests</strong>
                  <span
                    className={`order-status ${booking.status.toLowerCase()}`}
                  >
                    {booking.status}
                  </span>
                </div>
              </div>
            ))
          )}
        </div>
      </>
    );
  }

  function renderContent() {
    if (activePage === "Orders") return renderOrders();
    if (activePage === "Menu") return renderMenu();
    if (activePage === "Customers") return renderCustomers();
    if (activePage === "Bookings") return renderBookings();
    if (activePage === "Reports") return renderReports();

    return renderOverview();
  }

  return (
    <div className="admin-layout">
      <aside
        className={`admin-sidebar ${sidebarOpen ? "sidebar-open" : ""}`}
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
                className={activePage === item.name ? "active" : ""}
                onClick={() => {
                  setActivePage(item.name);
                  setSearchTerm("");
                  setOrderStatusFilter("All");
                  setSelectedOrderId(null);
                  setBookingStatusFilter("All");
                  setSelectedCustomer(null);
                  setSidebarOpen(false);
                  setMenuMessage("");
                  resetMenuForm();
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
            {/* Notification bell */}
            <div className="notification-wrapper">
              <button
                type="button"
                className="notification-button"
                onClick={() =>
                  setNotificationsOpen((current) => !current)
                }
                aria-label="Open notifications"
                aria-expanded={notificationsOpen}
              >
                <Bell size={20} />

                {unreadNotificationCount > 0 && (
                  <span className="notification-count">
                    {unreadNotificationCount > 99
                      ? "99+"
                      : unreadNotificationCount}
                  </span>
                )}
              </button>

              {notificationsOpen && (
                <div className="notification-dropdown">
                  <div className="notification-heading">
                    <div>
                      <h3>Notifications</h3>
                      <span>
                        {unreadNotificationCount} unread
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={markAllNotificationsRead}
                    >
                      Mark all read
                    </button>
                  </div>

                  {notifications.length === 0 ? (
                    <p className="notification-empty">
                      No new order notifications.
                    </p>
                  ) : (
                    <div className="notification-list">
                      {notifications.map((notification) => (
                        <button
                          type="button"
                          key={notification.id}
                          className={`notification-item ${
                            notification.read ? "read" : "unread"
                          }`}
                          onClick={() =>
                            openNotification(notification)
                          }
                        >
                          <div>
                            <strong>New order received</strong>

                            <p>
                              {notification.customer} placed an order.
                            </p>

                            <span>
                              {notification.orderId} · ₹
                              {notification.amount.toLocaleString("en-IN")}
                            </span>
                          </div>

                          {!notification.read && (
                            <span className="notification-dot" />
                          )}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            <span>DC</span>

            <button
              type="button"
              onClick={handleLogout}
              className="logout-button"
            >
              <LogOut size={18} />
              Logout
            </button>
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

          {selectedOrder && (
            <div
              className="order-modal-overlay"
              onClick={(event) => {
                if (event.target === event.currentTarget) {
                  setSelectedOrderId(null);
                }
              }}
            >
              <div
                className="order-details-modal"
                role="dialog"
                aria-modal="true"
                aria-labelledby="order-details-title"
              >
                <div className="order-modal-header">
                  <div>
                    <h2 id="order-details-title">Order Details</h2>
                    <p>{selectedOrder.id}</p>
                  </div>

                  <button
                    className="order-modal-close"
                    onClick={() => setSelectedOrderId(null)}
                    aria-label="Close order details"
                  >
                    <X size={21} />
                  </button>
                </div>

                <div className="order-customer-details">
                  <h3>Customer Information</h3>

                  <p>
                    <strong>Name:</strong> {selectedOrder.customer}
                  </p>

                  <p>
                    <strong>Phone:</strong> {selectedOrder.phone}
                  </p>

                  <p>
                    <strong>Date:</strong>{" "}
                    {selectedOrder.createdAtDisplay ||
                      selectedOrder.createdAt}
                  </p>

                  <p>
                    <strong>Status:</strong>{" "}
                    <span
                      className={`order-status ${selectedOrder.status.toLowerCase()}`}
                    >
                      {selectedOrder.status}
                    </span>
                  </p>
                </div>

                <div className="order-items-details">
                  <h3>Ordered Items</h3>

                  {selectedOrder.items?.length > 0 ? (
                    <div className="admin-table-wrap">
                      <table className="admin-table">
                        <thead>
                          <tr>
                            <th>Item</th>
                            <th>Quantity</th>
                            <th>Price</th>
                            <th>Subtotal</th>
                          </tr>
                        </thead>

                        <tbody>
                          {selectedOrder.items.map((item, index) => (
                            <tr key={`${item.name}-${index}`}>
                              <td>{item.name}</td>
                              <td>{item.quantity}</td>
                              <td>₹{item.price}</td>
                              <td>
                                ₹{item.quantity * item.price}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  ) : (
                    <p>
                      {selectedOrder.item ||
                        "No item details available."}
                    </p>
                  )}
                </div>

                <div className="order-modal-total">
                  <span>Total Amount</span>
                  <strong>
                    ₹{Number(selectedOrder.amount).toLocaleString("en-IN")}
                  </strong>
                </div>

                <button
                  className="order-modal-done"
                  onClick={() => setSelectedOrderId(null)}
                >
                  Close Details
                </button>
              </div>
            </div>
          )}

          <p className="admin-demo-note">
            Demo workspace. Sample orders are fictional.
            Customer orders, bookings, and menu items are stored in Supabase.
          </p>
        </section>
      </main>
    </div>
  );
}

export default AdminDashboard;