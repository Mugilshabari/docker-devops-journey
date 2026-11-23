
// ==========================================
// IT SUPPORT TICKET MANAGEMENT SYSTEM
// Frontend connected to Flask + PostgreSQL
// ==========================================

const API_BASE_URL = "/api";

let tickets = [];
let selectedTicketId = null;

// ==========================================
// HTML ELEMENTS
// ==========================================

const ticketModal = document.getElementById("ticketModal");
const detailsModal = document.getElementById("detailsModal");

const createTicketBtn = document.getElementById("createTicketBtn");
const closeModal = document.getElementById("closeModal");
const cancelTicket = document.getElementById("cancelTicket");

const closeDetails = document.getElementById("closeDetails");

const ticketForm = document.getElementById("ticketForm");
const ticketTable = document.getElementById("ticketTable");
const searchInput = document.getElementById("searchTicket");

const saveStatus = document.getElementById("saveStatus");
const deleteTicketBtn = document.getElementById("deleteTicket");

// ==========================================
// API HELPER
// ==========================================

async function apiRequest(endpoint, options = {}) {
    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
        ...options,
        headers: {
            "Content-Type": "application/json",
            ...options.headers
        }
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
        throw new Error(data.error || data.message || `Request failed: ${response.status}`);
    }

    return data;
}

// ==========================================
// LOAD TICKETS FROM DATABASE
// ==========================================

async function loadTickets() {
    try {
        ticketTable.innerHTML = `
            <tr>
                <td colspan="6" style="text-align:center;">
                    Loading tickets...
                </td>
            </tr>
        `;

        const data = await apiRequest("/tickets");

        // Supports either an array or { tickets: [...] }
        tickets = Array.isArray(data) ? data : (data.tickets || []);

        renderTickets();
        updateStatistics();

    } catch (error) {
        console.error("Error loading tickets:", error);

        ticketTable.innerHTML = `
            <tr>
                <td colspan="6" style="text-align:center;">
                    Unable to load tickets. Check whether Flask is running.
                </td>
            </tr>
        `;

        alert("Could not load tickets: " + error.message);
    }
}

// ==========================================
// HELPER FUNCTION
// ==========================================

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[character]);
}

// ==========================================
// CREATE TICKET MODAL
// ==========================================

createTicketBtn.addEventListener("click", function () {
    ticketModal.classList.add("show");
});

function closeTicketModal() {
    ticketModal.classList.remove("show");
    ticketForm.reset();
}

closeModal.addEventListener("click", closeTicketModal);
cancelTicket.addEventListener("click", closeTicketModal);

// ==========================================
// CREATE NEW TICKET IN DATABASE
// ==========================================

ticketForm.addEventListener("submit", async function (event) {
    event.preventDefault();

    const newTicket = {
        subject: document.getElementById("subject").value.trim(),
        description: document.getElementById("description").value.trim(),
        category: document.getElementById("category").value,
        priority: document.getElementById("priority").value,
        department: document.getElementById("department").value
    };

    if (
        !newTicket.subject ||
        !newTicket.description ||
        !newTicket.category ||
        !newTicket.priority ||
        !newTicket.department
    ) {
        alert("Please complete all required fields.");
        return;
    }

    try {
        await apiRequest("/tickets", {
            method: "POST",
            body: JSON.stringify(newTicket)
        });

        await loadTickets();
        closeTicketModal();

        alert("Ticket created successfully!");

    } catch (error) {
        console.error("Error creating ticket:", error);
        alert("Could not create ticket: " + error.message);
    }
});

// ==========================================
// DISPLAY TICKETS
// ==========================================

function renderTickets() {
    const searchValue = searchInput.value.toLowerCase();

    const filteredTickets = tickets.filter(ticket => {
        return (
            ticket.subject.toLowerCase().includes(searchValue) ||
            ticket.department.toLowerCase().includes(searchValue) ||
            ticket.category.toLowerCase().includes(searchValue) ||
            ticket.priority.toLowerCase().includes(searchValue) ||
            ticket.status.toLowerCase().includes(searchValue) ||
            `tkt-${String(ticket.id).padStart(3, "0")}`.includes(searchValue)
        );
    });

    if (filteredTickets.length === 0) {
        ticketTable.innerHTML = `
            <tr>
                <td colspan="6" style="text-align:center;">
                    No tickets found.
                </td>
            </tr>
        `;
        return;
    }

    ticketTable.innerHTML = filteredTickets.map(ticket => {
        const ticketId = `TKT-${String(ticket.id).padStart(3, "0")}`;
        const priorityClass = ticket.priority.toLowerCase();
        const statusClass = ticket.status.toLowerCase().replace(" ", "-");

        return `
            <tr>
                <td>#${ticketId}</td>
                <td>${escapeHTML(ticket.subject)}</td>
                <td>${escapeHTML(ticket.department)}</td>

                <td>
                    <span class="priority ${priorityClass}">
                        ${escapeHTML(ticket.priority)}
                    </span>
                </td>

                <td>
                    <span class="status ${statusClass}">
                        ${escapeHTML(ticket.status)}
                    </span>
                </td>

                <td>
                    <div class="action-buttons">
                        <button
                            class="view-btn"
                            data-action="view"
                            data-id="${ticket.id}"
                        >
                            View
                        </button>
                    </div>
                </td>
            </tr>
        `;
    }).join("");
}

// ==========================================
// VIEW TICKET DETAILS
// ==========================================

ticketTable.addEventListener("click", function (event) {
    const viewButton = event.target.closest('[data-action="view"]');

    if (!viewButton) return;

    const ticketId = Number(viewButton.dataset.id);

    const ticket = tickets.find(item => item.id === ticketId);

    if (!ticket) return;

    selectedTicketId = ticketId;

    document.getElementById("detailTicketId").textContent =
        `Ticket ID: TKT-${String(ticket.id).padStart(3, "0")}`;

    document.getElementById("detailSubject").textContent =
        ticket.subject;

    document.getElementById("detailDescription").textContent =
        ticket.description;

    document.getElementById("detailCategory").textContent =
        ticket.category;

    document.getElementById("detailDepartment").textContent =
        ticket.department;

    document.getElementById("detailPriority").textContent =
        ticket.priority;

    document.getElementById("detailStatus").textContent =
        ticket.status;

    document.getElementById("updateStatus").value =
        ticket.status;

    detailsModal.classList.add("show");
});

// ==========================================
// CLOSE DETAILS MODAL
// ==========================================

function closeDetailsModal() {
    detailsModal.classList.remove("show");
    selectedTicketId = null;
}

closeDetails.addEventListener("click", closeDetailsModal);

// ==========================================
// UPDATE TICKET STATUS IN DATABASE
// ==========================================

saveStatus.addEventListener("click", async function () {
    if (selectedTicketId === null) return;

    const newStatus = document.getElementById("updateStatus").value;

    try {
        await apiRequest(`/tickets/${selectedTicketId}`, {
            method: "PUT",
            body: JSON.stringify({
                status: newStatus
            })
        });

        await loadTickets();
        closeDetailsModal();

        alert("Ticket status updated successfully!");

    } catch (error) {
        console.error("Error updating ticket:", error);
        alert("Could not update ticket: " + error.message);
    }
});

// ==========================================
// DELETE TICKET FROM DATABASE
// ==========================================

deleteTicketBtn.addEventListener("click", async function () {
    if (selectedTicketId === null) return;

    const confirmed = confirm(
        "Are you sure you want to delete this ticket?"
    );

    if (!confirmed) return;

    try {
        await apiRequest(`/tickets/${selectedTicketId}`, {
            method: "DELETE"
        });

        await loadTickets();
        closeDetailsModal();

        alert("Ticket deleted successfully!");

    } catch (error) {
        console.error("Error deleting ticket:", error);
        alert("Could not delete ticket: " + error.message);
    }
});

// ==========================================
// UPDATE DASHBOARD STATISTICS
// ==========================================

function updateStatistics() {
    const total = tickets.length;

    const open = tickets.filter(
        ticket => ticket.status === "Open"
    ).length;

    const inProgress = tickets.filter(
        ticket => ticket.status === "In Progress"
    ).length;

    const resolved = tickets.filter(
        ticket => ticket.status === "Resolved"
    ).length;

    document.getElementById("totalTickets").textContent = total;
    document.getElementById("openTickets").textContent = open;
    document.getElementById("progressTickets").textContent = inProgress;
    document.getElementById("resolvedTickets").textContent = resolved;
}

// ==========================================
// SEARCH TICKETS
// ==========================================

searchInput.addEventListener("input", renderTickets);

// ==========================================
// CLOSE MODALS WHEN CLICKING OUTSIDE
// ==========================================

ticketModal.addEventListener("click", function (event) {
    if (event.target === ticketModal) {
        closeTicketModal();
    }
});

detailsModal.addEventListener("click", function (event) {
    if (event.target === detailsModal) {
        closeDetailsModal();
    }
});

// ==========================================
// INITIALIZE APPLICATION
// ==========================================

loadTickets();
