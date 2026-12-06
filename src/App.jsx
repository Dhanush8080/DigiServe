import SetPassword from "./pages/SetPassword";
import SuperAdminDashboard from "./pages/SuperAdminDashboard";
import SuperAdminLogin from "./pages/SuperAdminLogin";
import SuperAdminProtectedRoute from "./components/SuperAdminProtectedRoute";
import ProtectedRoute from "./components/ProtectedRoute";
import AdminLogin from "./pages/AdminLogin";
import CustomerMenu from "./pages/CustomerMenu";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import AdminDashboard from "./pages/AdminDashboard";
import {
  ArrowRight,
  Code2,
  Globe,
  Workflow,
  Database,
  ShoppingBag,
  CalendarDays,
  BarChart3,
  CheckCircle2,
  Menu,
  Monitor,
  Smartphone,
  Settings,
  Zap
} from "lucide-react";

import "./App.css";

const services = [
  {
    icon: Globe,
    title: "Business Websites",
    description:
      "Professional, mobile-friendly websites that help customers discover your business and contact you."
  },
  {
    icon: Code2,
    title: "Custom Software",
    description:
      "Software designed around your business operations, customers and everyday requirements."
  },
  {
    icon: Workflow,
    title: "Business Automation",
    description:
      "Automate repetitive tasks, notifications, customer enquiries and business workflows."
  },
  {
    icon: Database,
    title: "Data Management",
    description:
      "Organize customer records, orders, bookings and business information in one place."
  }
];

const features = [
  "Custom-built business solutions",
  "Mobile-friendly interfaces",
  "Simple management dashboards",
  "Automation for repetitive tasks",
  "Ongoing technical support"
];

const packages = [
  {
    name: "Digital Starter",
    price: "₹2,499",
    description: "For businesses starting their digital journey.",
    features: [
      "Business website",
      "Mobile-friendly design",
      "Contact information",
      "Basic enquiry form"
    ]
  },
  {
    name: "Business Automation",
    price: "₹4,999",
    description: "For businesses ready to organize daily work.",
    popular: true,
    features: [
      "Everything in Starter",
      "Custom dashboard",
      "Customer enquiry management",
      "Basic email notifications",
      "Database integration"
    ]
  },
  {
    name: "Custom Management",
    price: "₹8,999",
    description: "For businesses needing custom management tools.",
    features: [
      "Custom business dashboard",
      "Order or booking management",
      "Reports and analytics",
      "Workflow automation",
      "Custom feature planning"
    ]
  }
];

function HomePage()  {
  return (
    <div className="app">
      <header className="navbar">
        <a className="brand" href="#home">
          <span className="brand-icon">D</span>
          <span>Digi<span>Serve</span></span>
        </a>

        <nav className="nav-links">
          <a href="#home">Home</a>
          <a href="#services">Services</a>
          <a href="#how-it-works">How it works</a>
          <a href="#demo">Demo</a>
          <a href="#pricing">Pricing</a>
        </nav>

        <a className="nav-button" href="#contact">
          Get started <ArrowRight size={16} />
        </a>

        <a className="mobile-menu" href="#services" aria-label="View services">
          <Menu size={24} />
        </a>
      </header>

      <main>
        <section className="hero section" id="home">
          <div className="hero-content">
            <div className="eyebrow">
              <span className="status-dot"></span>
              DIGITAL SOLUTIONS FOR SMALL BUSINESSES
            </div>

            <h1>
              Make your business
              <span> work smarter.</span>
            </h1>

            <p className="hero-description">
              DigiServe builds websites, custom software and automation
              systems to simplify your everyday business operations.
            </p>

            <div className="hero-actions">
              <a href="#services" className="primary-button">
                Explore services <ArrowRight size={18} />
              </a>
              <a href="#demo" className="secondary-button">
                View our demo
              </a>
            </div>

            <div className="hero-note">
              <CheckCircle2 size={17} />
              Solutions designed around your business
            </div>
          </div>

          <div className="hero-visual">
            <div className="dashboard-window">
              <div className="window-top">
                <div className="window-dots">
                  <i></i><i></i><i></i>
                </div>
                <span>Business Overview</span>
              </div>

              <div className="dashboard-body">
                <div className="dashboard-heading">
                  <div>
                    <small>YOUR BUSINESS DASHBOARD</small>
                    <h3>Overview</h3>
                  </div>
                  <span className="live-label">DEMO</span>
                </div>

                <div className="stats-grid">
                  <div className="stat-card">
                    <ShoppingBag size={19} />
                    <small>Orders</small>
                    <strong>128</strong>
                    <span>Sample data</span>
                  </div>
                  <div className="stat-card">
                    <CalendarDays size={19} />
                    <small>Bookings</small>
                    <strong>36</strong>
                    <span>Sample data</span>
                  </div>
                  <div className="stat-card">
                    <BarChart3 size={19} />
                    <small>Enquiries</small>
                    <strong>54</strong>
                    <span>Sample data</span>
                  </div>
                </div>

                <div className="activity-card">
                  <div className="activity-heading">
                    <strong>Recent activity</strong>
                    <span>Preview</span>
                  </div>
                  <div className="activity-row">
                    <span className="activity-icon blue"><ShoppingBag size={16}/></span>
                    <div><strong>New order</strong><small>Customer order received</small></div>
                    <span className="activity-status">New</span>
                  </div>
                  <div className="activity-row">
                    <span className="activity-icon green"><CalendarDays size={16}/></span>
                    <div><strong>New booking</strong><small>Booking request received</small></div>
                    <span className="activity-status">Pending</span>
                  </div>
                  <div className="activity-row">
                    <span className="activity-icon purple"><Settings size={16}/></span>
                    <div><strong>System update</strong><small>Dashboard preview</small></div>
                    <span className="activity-status">Demo</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="floating-card">
              <Zap size={19} />
              <div>
                <strong>Less manual work</strong>
                <small>More organized operations</small>
              </div>
            </div>
          </div>
        </section>

        <section className="trust-strip">
          <span>WE HELP SMALL BUSINESSES WITH</span>
          <div><Monitor size={17}/> Websites</div>
          <div><Code2 size={17}/> Software</div>
          <div><Workflow size={17}/> Automation</div>
          <div><Database size={17}/> Management</div>
        </section>

        <section className="section services-section" id="services">
          <div className="section-heading">
            <span className="section-label">OUR SERVICES</span>
            <h2>Digital tools for everyday business needs.</h2>
            <p>
              We create practical solutions to help you manage your work
              with greater clarity and less manual effort.
            </p>
          </div>

          <div className="services-grid">
            {services.map((service) => {
              const Icon = service.icon;

              return (
                <article className="service-card" key={service.title}>
                  <div className="service-icon"><Icon size={25}/></div>
                  <h3>{service.title}</h3>
                  <p>{service.description}</p>
                  <a href="#contact">
                    Discuss your project <ArrowRight size={16}/>
                  </a>
                </article>
              );
            })}
          </div>
        </section>

        <section className="why-section section" id="how-it-works">
          <div className="why-content">
            <span className="section-label">WHY DIGISERVE</span>
            <h2>Technology should make your work easier.</h2>
            <p>
              Every business works differently. We focus on understanding
              your process before developing a solution.
            </p>

            <div className="feature-list">
              {features.map((feature) => (
                <div className="feature-item" key={feature}>
                  <CheckCircle2 size={19}/>
                  <span>{feature}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="process-card">
            <div className="process-title">
              <span>OUR PROCESS</span>
              <Settings size={21}/>
            </div>

            <div className="process-step">
              <span className="step-number">01</span>
              <div><h3>Understand</h3><p>We learn about your business and its needs.</p></div>
            </div>
            <div className="process-step">
              <span className="step-number">02</span>
              <div><h3>Develop</h3><p>We build and test the agreed solution.</p></div>
            </div>
            <div className="process-step">
              <span className="step-number">03</span>
              <div><h3>Launch</h3><p>We deploy the system and guide your team.</p></div>
            </div>
            <div className="process-step">
              <span className="step-number">04</span>
              <div><h3>Support</h3><p>We provide support based on your plan.</p></div>
            </div>
          </div>
        </section>

        <section className="demo-section section" id="demo">
          <div className="demo-content">
            <span className="section-label">OUR FIRST DEMO</span>
            <h2>Meet DigiCafe Business Desk.</h2>
            <p>
              A sample business management system for a fictional café.
              It demonstrates how DigiServe handles orders, bookings,
              customers and daily operations.
            </p>
            <a href="#contact" className="primary-button">
              Ask about the demo <ArrowRight size={18}/>
            </a>
          </div>

          <div className="demo-preview">
            <div className="demo-sidebar">
              <div className="demo-logo">D</div>
              <span className="active"><BarChart3 size={18}/></span>
              <span><ShoppingBag size={18}/></span>
              <span><CalendarDays size={18}/></span>
              <span><Database size={18}/></span>
            </div>
            <div className="demo-main">
              <div className="demo-top">
                <div><small>DIGICAFE / DEMO</small><h3>Business Desk</h3></div>
                <span className="demo-avatar">DC</span>
              </div>
              <div className="demo-welcome">Welcome back!</div>
              <div className="demo-metrics">
                <div><small>Total orders</small><strong>128</strong></div>
                <div><small>Bookings</small><strong>36</strong></div>
              </div>
              <div className="demo-chart">
                <div className="chart-heading">Weekly activity <span>Sample data</span></div>
                <div className="chart-bars">
                  {[35, 55, 43, 78, 60, 90, 68].map((height, index) => (
                    <div className="chart-bar" key={index}>
                      <span style={{height: `${height}%`}}></span>
                    </div>
                  ))}
                </div>
                <div className="chart-days">
                  <span>M</span><span>T</span><span>W</span><span>T</span><span>F</span><span>S</span><span>S</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="section pricing-section" id="pricing">
          <div className="section-heading">
            <span className="section-label">SIMPLE STARTING PRICES</span>
            <h2>Choose a starting package.</h2>
            <p>
              Final prices depend on your requirements, features and project scope.
            </p>
          </div>

          <div className="pricing-grid">
            {packages.map((item) => (
              <article
                className={`price-card ${item.popular ? "featured-price" : ""}`}
                key={item.name}
              >
                {item.popular && <span className="popular-label">POPULAR</span>}
                <h3>{item.name}</h3>
                <p>{item.description}</p>
                <div className="price">{item.price}<small> / starting</small></div>
                <a href="#contact" className={item.popular ? "primary-button" : "secondary-button"}>
                  Discuss package <ArrowRight size={16}/>
                </a>
                <div className="price-divider"></div>
                <strong className="included-label">PACKAGE INCLUDES</strong>
                {item.features.map((feature) => (
                  <div className="price-feature" key={feature}>
                    <CheckCircle2 size={17}/>{feature}
                  </div>
                ))}
              </article>
            ))}
          </div>
          <p className="pricing-note">
            Monthly support, domain, hosting and third-party service costs are quoted separately.
          </p>
        </section>

        <section className="contact-section section" id="contact">
          <div>
            <span className="section-label">LET'S WORK TOGETHER</span>
            <h2>Have a business problem to solve?</h2>
            <p>
              Tell us what takes up your time. We will help plan a suitable
              digital solution.
            </p>
          </div>
          <div className="contact-placeholder">
            <Smartphone size={25}/>
            <strong>Contact details coming soon</strong>
            <span>Add your official business email and contact number before publishing this website.</span>
          </div>
        </section>
      </main>

      <footer className="footer">
        <a className="brand footer-brand" href="#home">
          <span className="brand-icon">D</span>
          <span>Digi<span>Serve</span></span>
        </a>
        <p>Digital systems for growing businesses.</p>
        <span className="copyright">© {new Date().getFullYear()} DigiServe. All rights reserved.</span>
      </footer>
    </div>
  );
}

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route
  path="/admin"
  element={
    <ProtectedRoute>
      <AdminDashboard />
    </ProtectedRoute>
  }
/>
        <Route path="/menu" element={<CustomerMenu />} />
        <Route path="/login" element={<AdminLogin />} />

        <Route
          path="/super-admin/login"
          element={<SuperAdminLogin />}
        />

        <Route
          path="/super-admin"
          element={
            <SuperAdminProtectedRoute>
              <SuperAdminDashboard />
            </SuperAdminProtectedRoute>
          }
        />
        <Route path="/set-password" element={<SetPassword />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;