
import { useState } from "react";
import Login from "./components/Login";
import Register from "./components/Register";
import Dashboard from "./components/Dashboard";
import "./App.css";

function App() {
  const [token, setToken] = useState(localStorage.getItem("token"));
  const [showRegister, setShowRegister] = useState(false);
  const [registeredEmail, setRegisteredEmail] = useState("");

  const handleLogin = (newToken) => {
    localStorage.setItem("token", newToken);
    setToken(newToken);
  };

  const handleLogout = () => {
    localStorage.removeItem("token");
    setToken(null);
  };

  const handleRegister = (email) => {
    setRegisteredEmail(email);
    setShowRegister(false);
  };

  if (token) {
    return <Dashboard token={token} onLogout={handleLogout} />;
  }

  return (
    <div className="auth-page">
      {showRegister ? (
        <>
          <Register onRegister={handleRegister} />
          <p className="auth-switch">
            Already have an account?{" "}
            <button onClick={() => setShowRegister(false)}>
              Sign In
            </button>
          </p>
        </>
      ) : (
        <>
          <Login
            onLogin={handleLogin}
            initialEmail={registeredEmail}
          />
          <p className="auth-switch">
            Don't have an account?{" "}
            <button onClick={() => setShowRegister(true)}>
              Sign Up
            </button>
          </p>
        </>
      )}
    </div>
  );
}

export default App;
