
import { useCallback, useEffect, useState } from "react";
import api from "../services/api";

function UserManagement({ token }) {
  const [users, setUsers] = useState([]);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [updatingUser, setUpdatingUser] = useState(null);

  const headers = {
    Authorization: `Bearer ${token}`,
  };

  const fetchUsers = useCallback(async () => {
    try {
      setError("");

      const response = await api.get("/api/auth/users", {
        headers,
      });

      setUsers(response.data);
    } catch (err) {
      setError(
        err.response?.data?.detail || "Unable to load users."
      );
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  const changeRole = async (userId, newRole) => {
    const confirmed = window.confirm(
      `Are you sure you want to change this user's role to ${newRole}?`
    );

    if (!confirmed) return;

    try {
      setUpdatingUser(userId);
      setError("");
      setMessage("");

      await api.patch(
        `/api/auth/users/${userId}/role`,
        { role: newRole },
        { headers }
      );

      setMessage("User role updated successfully.");
      await fetchUsers();
    } catch (err) {
      setError(
        err.response?.data?.detail || "Unable to update user role."
      );
    } finally {
      setUpdatingUser(null);
    }
  };

  return (
    <section className="user-management">
      <h2>User Management</h2>
      <p>View registered users and manage their roles.</p>

      {error && <p className="error">{error}</p>}
      {message && <p className="success-message">{message}</p>}

      {loading ? (
        <p>Loading users...</p>
      ) : (
        <div className="table-container">
          <table>
            <thead>
              <tr>
                <th>ID</th>
                <th>Name</th>
                <th>Email</th>
                <th>Current Role</th>
                <th>Change Role</th>
              </tr>
            </thead>

            <tbody>
              {users.map((user) => (
                <tr key={user.id}>
                  <td>{user.id}</td>
                  <td>{user.full_name}</td>
                  <td>{user.email}</td>
                  <td>
                    <strong>{user.role.toUpperCase()}</strong>
                  </td>
                  <td>
                    <select
                      value={user.role}
                      disabled={updatingUser === user.id}
                      onChange={(e) =>
                        changeRole(user.id, e.target.value)
                      }
                    >
                      <option value="developer">Developer</option>
                      <option value="team_lead">Team Lead</option>
                      <option value="admin">Admin</option>
                    </select>

                    {updatingUser === user.id && (
                      <span> Updating...</span>
                    )}
                  </td>
                </tr>
              ))}

              {users.length === 0 && (
                <tr>
                  <td colSpan="5">No users found.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

export default UserManagement;
