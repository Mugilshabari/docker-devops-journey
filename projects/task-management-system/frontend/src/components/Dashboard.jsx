
import { useCallback, useEffect, useState } from "react";
import api from "../services/api";
import CreateTask from "./CreateTask";
import UserManagement from "./UserManagement";

function Dashboard({ token, onLogout }) {
  const [tasks, setTasks] = useState([]);
  const [currentUser, setCurrentUser] = useState(null);

  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [profileLoading, setProfileLoading] = useState(true);

  const [editingTask, setEditingTask] = useState(null);
  const [saving, setSaving] = useState(false);

  const role = currentUser?.role;
  const isAdmin = role === "admin";
  const isTeamLead = role === "team_lead";
  const isDeveloper = role === "developer";

  const canCreateTask = isAdmin || isTeamLead;
  const canManageUsers = isAdmin;

  const headers = {
    Authorization: `Bearer ${token}`,
  };

  // Fetch logged-in user's profile
  const fetchCurrentUser = useCallback(async () => {
    try {
      setProfileLoading(true);

      const response = await api.get("/api/auth/users/me", {
        headers,
      });

      setCurrentUser(response.data);
    } catch (err) {
      if (err.response?.status === 401) {
        onLogout();
        return;
      }

      setError(
        err.response?.data?.detail || "Unable to load user profile."
      );
    } finally {
      setProfileLoading(false);
    }
  }, [token, onLogout]);

  // Fetch tasks
  const fetchTasks = useCallback(async () => {
    try {
      setError("");

      const response = await api.get("/api/tasks", { headers });

      if (!Array.isArray(response.data)) {
        throw new Error("Invalid task response");
      }

      setTasks(response.data);
    } catch (err) {
      setError(
        err.response?.data?.detail || "Unable to load tasks."
      );
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    fetchCurrentUser();
    fetchTasks();
  }, [fetchCurrentUser, fetchTasks]);

  // Check whether the current user can edit a task
  const canEditTask = (task) => {
    if (isAdmin || isTeamLead) {
      return true;
    }

    if (isDeveloper) {
      return Number(task.assigned_to) === Number(currentUser?.id);
    }

    return false;
  };

  // Update task status
  const updateStatus = async (taskId, newStatus) => {
    try {
      setError("");

      await api.patch(
        `/api/tasks/${taskId}`,
        { status: newStatus },
        { headers }
      );

      await fetchTasks();
    } catch (err) {
      setError(
        err.response?.data?.detail || "Unable to update task status."
      );
    }
  };

  // Save edited task
  const saveTask = async (e) => {
    e.preventDefault();

    try {
      setSaving(true);
      setError("");

      await api.patch(
        `/api/tasks/${editingTask.id}`,
        {
          title: editingTask.title,
          description: editingTask.description,
          priority: editingTask.priority,
        },
        { headers }
      );

      setEditingTask(null);
      await fetchTasks();
    } catch (err) {
      setError(
        err.response?.data?.detail || "Unable to edit task."
      );
    } finally {
      setSaving(false);
    }
  };

  // Delete task - Admin only
  const deleteTask = async (taskId) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this task?"
    );

    if (!confirmed) return;

    try {
      setError("");

      await api.delete(`/api/tasks/${taskId}`, { headers });

      await fetchTasks();
    } catch (err) {
      setError(
        err.response?.data?.detail || "Unable to delete task."
      );
    }
  };

  const completed = tasks.filter(
    (task) => task.status === "completed"
  ).length;

  const pending = tasks.filter(
    (task) => task.status === "todo"
  ).length;

  const inProgress = tasks.filter(
    (task) => task.status === "in_progress"
  ).length;

  if (profileLoading) {
    return (
      <div className="dashboard">
        <p>Loading user profile...</p>
      </div>
    );
  }

  if (!currentUser) {
    return (
      <div className="dashboard">
        <p className="error">
          Unable to load your profile. Please sign in again.
        </p>
        <button onClick={onLogout}>Logout</button>
      </div>
    );
  }

  return (
    <div className="dashboard">
      <header className="dashboard-header">
        <h2>Task Management System</h2>
        <button onClick={onLogout}>Logout</button>
      </header>

      <main className="dashboard-content">
        <h1>Dashboard</h1>

        <div className="user-info">
          <p>Welcome, {currentUser.full_name}!</p>
          <p>
            Role: <strong>{currentUser.role.toUpperCase()}</strong>
          </p>
        </div>

        {error && <p className="error">{error}</p>}

        <div className="stats">
          <div className="stat-card">
            <h3>Total Tasks</h3>
            <h2>{tasks.length}</h2>
          </div>

          <div className="stat-card">
            <h3>Pending</h3>
            <h2>{pending}</h2>
          </div>

          <div className="stat-card">
            <h3>In Progress</h3>
            <h2>{inProgress}</h2>
          </div>

          <div className="stat-card">
            <h3>Completed</h3>
            <h2>{completed}</h2>
          </div>
        </div>

        {/* Admin and Team Lead can create tasks */}
        {canCreateTask && (
          <CreateTask
            token={token}
            onTaskCreated={fetchTasks}
          />
        )}

        {/* Admin can manage registered users */}
        {canManageUsers && (
          <UserManagement token={token} />
        )}

        <h2>Task List</h2>

        {loading ? (
          <p>Loading tasks...</p>
        ) : (
          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th>Task</th>
                  <th>Priority</th>
                  <th>Status</th>
                  <th>Update Status</th>
                  <th>Actions</th>
                </tr>
              </thead>

              <tbody>
                {tasks.map((task) => {
                  const editable = canEditTask(task);

                  return (
                    <tr key={task.id}>
                      <td>
                        <strong>{task.title}</strong>
                        <div className="task-description">
                          {task.description}
                        </div>
                      </td>

                      <td>
                        <span className={`priority ${task.priority}`}>
                          {task.priority}
                        </span>
                      </td>

                      <td>
                        <span className={`status ${task.status}`}>
                          {task.status.replace("_", " ")}
                        </span>
                      </td>

                      <td>
                        {editable ? (
                          <select
                            value={task.status}
                            onChange={(e) =>
                              updateStatus(task.id, e.target.value)
                            }
                          >
                            <option value="todo">Todo</option>
                            <option value="in_progress">In Progress</option>
                            <option value="completed">Completed</option>
                          </select>
                        ) : (
                          <span>View only</span>
                        )}
                      </td>

                      <td>
                        <div className="task-actions">
                          {editable && (
                            <button
                              className="edit-btn"
                              onClick={() =>
                                setEditingTask({ ...task })
                              }
                            >
                              Edit
                            </button>
                          )}

                          {isAdmin && (
                            <button
                              className="delete-btn"
                              onClick={() => deleteTask(task.id)}
                            >
                              Delete
                            </button>
                          )}

                          {!editable && !isAdmin && (
                            <span>No actions</span>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}

                {tasks.length === 0 && (
                  <tr>
                    <td colSpan="5">No tasks available.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}

        {/* Edit task modal */}
        {editingTask && (
          <div className="edit-modal">
            <div className="edit-form">
              <h2>Edit Task</h2>

              <form onSubmit={saveTask}>
                <label>Task Title</label>
                <input
                  type="text"
                  value={editingTask.title}
                  onChange={(e) =>
                    setEditingTask({
                      ...editingTask,
                      title: e.target.value,
                    })
                  }
                  minLength={3}
                  maxLength={200}
                  required
                />

                <label>Description</label>
                <textarea
                  value={editingTask.description || ""}
                  onChange={(e) =>
                    setEditingTask({
                      ...editingTask,
                      description: e.target.value,
                    })
                  }
                />

                <label>Priority</label>
                <select
                  value={editingTask.priority}
                  onChange={(e) =>
                    setEditingTask({
                      ...editingTask,
                      priority: e.target.value,
                    })
                  }
                >
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                  <option value="urgent">Urgent</option>
                </select>

                <div className="task-actions">
                  <button type="submit" disabled={saving}>
                    {saving ? "Saving..." : "Save Changes"}
                  </button>

                  <button
                    type="button"
                    className="cancel-btn"
                    onClick={() => setEditingTask(null)}
                  >
                    Cancel
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

export default Dashboard;
