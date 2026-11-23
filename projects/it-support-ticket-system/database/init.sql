
-- =====================================
-- IT SUPPORT TICKET MANAGEMENT SYSTEM
-- DATABASE INITIALIZATION
-- =====================================

-- 1. Tickets table

CREATE TABLE IF NOT EXISTS tickets (
    id SERIAL PRIMARY KEY,
    subject VARCHAR(150) NOT NULL,
    description TEXT NOT NULL,
    category VARCHAR(50) NOT NULL,
    priority VARCHAR(20) NOT NULL,
    department VARCHAR(50) NOT NULL,
    status VARCHAR(30) NOT NULL DEFAULT 'Open',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT valid_priority
        CHECK (priority IN ('Low', 'Medium', 'High', 'Critical')),

    CONSTRAINT valid_status
        CHECK (status IN ('Open', 'In Progress', 'Resolved', 'Closed'))
);


-- 2. Technicians table

CREATE TABLE IF NOT EXISTS technicians (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(150) UNIQUE NOT NULL,
    specialization VARCHAR(100),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);


-- 3. Ticket assignments table

CREATE TABLE IF NOT EXISTS ticket_assignments (
    id SERIAL PRIMARY KEY,

    ticket_id INTEGER NOT NULL
        REFERENCES tickets(id) ON DELETE CASCADE,

    technician_id INTEGER NOT NULL
        REFERENCES technicians(id) ON DELETE CASCADE,

    assigned_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    UNIQUE(ticket_id)
);


-- 4. Insert sample technicians

INSERT INTO technicians (name, email, specialization)
VALUES
    ('Arun Kumar', 'arun@example.com', 'Hardware Support'),
    ('Priya Sharma', 'priya@example.com', 'Network Support'),
    ('Rahul Kumar', 'rahul@example.com', 'Software Support')
ON CONFLICT (email) DO NOTHING;


-- 5. Insert sample tickets

INSERT INTO tickets
(subject, description, category, priority, department, status)
VALUES
(
    'Laptop not starting',
    'The laptop does not start even after connecting the charger.',
    'Hardware',
    'High',
    'Finance',
    'Open'
),
(
    'Internet connectivity issue',
    'Internet connection is unstable in the HR department.',
    'Network',
    'Critical',
    'HR',
    'In Progress'
),
(
    'Software installation',
    'Required software installation request.',
    'Software',
    'Medium',
    'Accounts',
    'Resolved'
);
