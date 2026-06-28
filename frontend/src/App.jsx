import { useEffect, useState } from "react";
import "./App.css";

const API_URL = "http://localhost:5001";

function App() {
  const [page, setPage] = useState("login");
  const [token, setToken] = useState(localStorage.getItem("ticketToken") || "");
  const [user, setUser] = useState(
    JSON.parse(localStorage.getItem("ticketUser")) || null
  );

  const [message, setMessage] = useState("");
  const [tickets, setTickets] = useState([]);

  const [registerForm, setRegisterForm] = useState({
    name: "",
    email: "",
    password: "",
    role: "user",
  });

  const [loginForm, setLoginForm] = useState({
    email: "",
    password: "",
  });

  const [ticketForm, setTicketForm] = useState({
    title: "",
    description: "",
    category: "",
  });

  useEffect(() => {
    if (token && user) {
      setPage("dashboard");
      fetchTickets();
    }
  }, [token, user]);

  function authHeaders() {
    return {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    };
  }

  function handleRegisterChange(e) {
    setRegisterForm({
      ...registerForm,
      [e.target.name]: e.target.value,
    });
  }

  function handleLoginChange(e) {
    setLoginForm({
      ...loginForm,
      [e.target.name]: e.target.value,
    });
  }

  function handleTicketChange(e) {
    setTicketForm({
      ...ticketForm,
      [e.target.name]: e.target.value,
    });
  }

  async function registerUser(e) {
    e.preventDefault();

    const res = await fetch(`${API_URL}/register`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(registerForm),
    });

    const data = await res.json();
    setMessage(data.message);

    if (res.ok) {
      setRegisterForm({
        name: "",
        email: "",
        password: "",
        role: "user",
      });

      setPage("login");
    }
  }

  async function loginUser(e) {
    e.preventDefault();

    const res = await fetch(`${API_URL}/login`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(loginForm),
    });

    const data = await res.json();
    setMessage(data.message);

    if (res.ok) {
      localStorage.setItem("ticketToken", data.token);
      localStorage.setItem("ticketUser", JSON.stringify(data.user));

      setToken(data.token);
      setUser(data.user);

      setLoginForm({
        email: "",
        password: "",
      });

      setPage("dashboard");
    }
  }

  function logoutUser() {
    localStorage.removeItem("ticketToken");
    localStorage.removeItem("ticketUser");

    setToken("");
    setUser(null);
    setTickets([]);
    setPage("login");
  }

  async function fetchTickets() {
    const savedToken = localStorage.getItem("ticketToken");
    const savedUser = JSON.parse(localStorage.getItem("ticketUser"));

    const endpoint =
      savedUser?.role === "admin" ? `${API_URL}/tickets` : `${API_URL}/tickets/my`;

    const res = await fetch(endpoint, {
      headers: {
        Authorization: `Bearer ${savedToken}`,
      },
    });

    const data = await res.json();

    if (res.ok) {
      setTickets(data);
    }
  }

  async function createTicket(e) {
    e.preventDefault();

    const res = await fetch(`${API_URL}/tickets`, {
      method: "POST",
      headers: authHeaders(),
      body: JSON.stringify(ticketForm),
    });

    const data = await res.json();
    setMessage(data.message);

    if (res.ok) {
      setTicketForm({
        title: "",
        description: "",
        category: "",
      });

      fetchTickets();
    }
  }

  async function updateTicket(id, field, value) {
    await fetch(`${API_URL}/tickets/${id}`, {
      method: "PATCH",
      headers: authHeaders(),
      body: JSON.stringify({
        [field]: value,
      }),
    });

    fetchTickets();
  }

  async function deleteTicket(id) {
    await fetch(`${API_URL}/tickets/${id}`, {
      method: "DELETE",
      headers: authHeaders(),
    });

    fetchTickets();
  }

  if (page === "register") {
    return (
      <div className="auth-page">
        <div className="auth-card">
          <h1>Create Account</h1>
          <p>Create user or admin account</p>

          <form onSubmit={registerUser}>
            <input
              type="text"
              name="name"
              placeholder="Your name"
              value={registerForm.name}
              onChange={handleRegisterChange}
            />

            <input
              type="email"
              name="email"
              placeholder="Email"
              value={registerForm.email}
              onChange={handleRegisterChange}
            />

            <input
              type="password"
              name="password"
              placeholder="Password"
              value={registerForm.password}
              onChange={handleRegisterChange}
            />

            <select
              name="role"
              value={registerForm.role}
              onChange={handleRegisterChange}
            >
              <option value="user">User</option>
              <option value="admin">Admin</option>
            </select>

            <button type="submit">Register</button>
          </form>

          {message && <p className="message">{message}</p>}

          <p>
            Already have account?{" "}
            <button className="link-btn" onClick={() => setPage("login")}>
              Login
            </button>
          </p>
        </div>
      </div>
    );
  }

  if (page === "login") {
    return (
      <div className="auth-page">
        <div className="auth-card">
          <h1>Support Ticket App</h1>
          <p>Login to manage tickets</p>

          <form onSubmit={loginUser}>
            <input
              type="email"
              name="email"
              placeholder="Email"
              value={loginForm.email}
              onChange={handleLoginChange}
            />

            <input
              type="password"
              name="password"
              placeholder="Password"
              value={loginForm.password}
              onChange={handleLoginChange}
            />

            <button type="submit">Login</button>
          </form>

          {message && <p className="message">{message}</p>}

          <p>
            New user?{" "}
            <button className="link-btn" onClick={() => setPage("register")}>
              Create account
            </button>
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="dashboard-page">
      <header className="header">
        <div>
          <h1>Support Ticket Dashboard</h1>
          <p>
            Welcome, {user?.name} | Role: <strong>{user?.role}</strong>
          </p>
        </div>

        <button onClick={logoutUser}>Logout</button>
      </header>

      <section className="stats-grid">
        <div className="stat-card">
          <h3>Total Tickets</h3>
          <p>{tickets.length}</p>
        </div>

        <div className="stat-card">
          <h3>Open</h3>
          <p>{tickets.filter((ticket) => ticket.status === "open").length}</p>
        </div>

        <div className="stat-card">
          <h3>Closed</h3>
          <p>{tickets.filter((ticket) => ticket.status === "closed").length}</p>
        </div>
      </section>

      {user?.role !== "admin" && (
        <section className="card create-card">
          <h2>Create Ticket</h2>

          <form onSubmit={createTicket}>
            <input
              type="text"
              name="title"
              placeholder="Ticket title"
              value={ticketForm.title}
              onChange={handleTicketChange}
            />

            <textarea
              name="description"
              placeholder="Describe your problem"
              value={ticketForm.description}
              onChange={handleTicketChange}
            ></textarea>

            <select
              name="category"
              value={ticketForm.category}
              onChange={handleTicketChange}
            >
              <option value="">Select category</option>
              <option value="billing">Billing</option>
              <option value="technical">Technical</option>
              <option value="account">Account</option>
              <option value="other">Other</option>
            </select>

            <button type="submit">Create Ticket</button>
          </form>

          {message && <p className="message">{message}</p>}
        </section>
      )}

      <section className="card ticket-list">
        <h2>{user?.role === "admin" ? "All Tickets" : "My Tickets"}</h2>

        {tickets.length === 0 ? (
          <p>No tickets found.</p>
        ) : (
          tickets.map((ticket) => (
            <div key={ticket.id} className="ticket-card">
              <div>
                <h3>{ticket.title}</h3>
                <p>{ticket.description}</p>

                <p>
                  <strong>Category:</strong> {ticket.category}
                </p>

                <p>
                  <strong>Status:</strong>{" "}
                  <span className={`badge ${ticket.status}`}>
                    {ticket.status}
                  </span>
                </p>

                <p>
                  <strong>Priority:</strong>{" "}
                  <span className={`badge ${ticket.priority}`}>
                    {ticket.priority}
                  </span>
                </p>

                {user?.role === "admin" && (
                  <p>
                    <strong>User:</strong> {ticket.user_name} ({ticket.user_email})
                  </p>
                )}
              </div>

              <div className="ticket-actions">
                {user?.role === "admin" && (
                  <>
                    <select
                      value={ticket.status}
                      onChange={(e) =>
                        updateTicket(ticket.id, "status", e.target.value)
                      }
                    >
                      <option value="open">Open</option>
                      <option value="pending">Pending</option>
                      <option value="closed">Closed</option>
                    </select>

                    <select
                      value={ticket.priority}
                      onChange={(e) =>
                        updateTicket(ticket.id, "priority", e.target.value)
                      }
                    >
                      <option value="low">Low</option>
                      <option value="medium">Medium</option>
                      <option value="high">High</option>
                    </select>
                  </>
                )}

                <button
                  className="delete-btn"
                  onClick={() => deleteTicket(ticket.id)}
                >
                  Delete
                </button>
              </div>
            </div>
          ))
        )}
      </section>
    </div>
  );
}

export default App;