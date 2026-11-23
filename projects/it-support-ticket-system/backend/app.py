
import os
from pathlib import Path

import psycopg2
from psycopg2.extras import RealDictCursor
from flask import Flask, jsonify, request
from flask_cors import CORS
from dotenv import load_dotenv
import socket


# Load environment variables from project root
BASE_DIR = Path(__file__).resolve().parent.parent
load_dotenv(BASE_DIR / ".env")


# Initialize Flask
app = Flask(__name__)
CORS(app)


# PostgreSQL configuration
DB_CONFIG = {
    "host": os.getenv("DB_HOST", "localhost"),
    "port": os.getenv("DB_PORT", "5433"),
    "database": os.getenv("POSTGRES_DB"),
    "user": os.getenv("POSTGRES_USER"),
    "password": os.getenv("POSTGRES_PASSWORD"),
}


# Database connection
def get_db_connection():
    return psycopg2.connect(
        **DB_CONFIG,
        cursor_factory=RealDictCursor
    )


# Health check
@app.route("/api/health", methods=["GET"])
def health_check():
    try:
        conn = get_db_connection()
        conn.close()

        return jsonify({
            "status": "healthy",
            "database": "connected"
        }), 200

    except psycopg2.Error:
        app.logger.exception("Database health check failed")

        return jsonify({
            "status": "unhealthy",
            "database": "disconnected"
        }), 503


# Instance identification for load balancing
@app.route("/api/instance", methods=["GET"])
def instance_info():
    return jsonify({
        "message": "Request handled by Flask backend",
        "hostname": socket.gethostname()
    }), 200

# Get all tickets
@app.route("/api/tickets", methods=["GET"])
def get_tickets():
    try:
        conn = get_db_connection()

        with conn:
            with conn.cursor() as cursor:
                cursor.execute("""
                    SELECT
                        id,
                        subject,
                        description,
                        category,
                        priority,
                        department,
                        status,
                        created_at
                    FROM tickets
                    ORDER BY created_at DESC, id DESC
                """)

                tickets = cursor.fetchall()

        conn.close()

        return jsonify(tickets), 200

    except psycopg2.Error:
        app.logger.exception("Failed to retrieve tickets")
        return jsonify({"error": "Unable to retrieve tickets"}), 500


# Get individual ticket
@app.route("/api/tickets/<int:ticket_id>", methods=["GET"])
def get_ticket(ticket_id):
    try:
        conn = get_db_connection()

        with conn:
            with conn.cursor() as cursor:
                cursor.execute("""
                    SELECT *
                    FROM tickets
                    WHERE id = %s
                """, (ticket_id,))

                ticket = cursor.fetchone()

        conn.close()

        if ticket is None:
            return jsonify({"error": "Ticket not found"}), 404

        return jsonify(ticket), 200

    except psycopg2.Error:
        app.logger.exception("Failed to retrieve ticket")
        return jsonify({"error": "Unable to retrieve ticket"}), 500


# Create ticket
@app.route("/api/tickets", methods=["POST"])
def create_ticket():

    data = request.get_json(silent=True)

    if not isinstance(data, dict):
        return jsonify({"error": "A JSON object is required"}), 400

    required_fields = [
        "subject",
        "description",
        "category",
        "priority",
        "department"
    ]

    for field in required_fields:
        if not isinstance(data.get(field), str) or not data[field].strip():
            return jsonify({
                "error": f"{field} is required"
            }), 400

    if data["priority"] not in ["Low", "Medium", "High", "Critical"]:
        return jsonify({"error": "Invalid priority"}), 400

    if len(data["subject"]) > 150:
        return jsonify({"error": "Subject is too long"}), 400

    if len(data["description"]) > 2000:
        return jsonify({"error": "Description is too long"}), 400

    try:
        conn = get_db_connection()

        with conn:
            with conn.cursor() as cursor:
                cursor.execute("""
                    INSERT INTO tickets
                    (
                        subject,
                        description,
                        category,
                        priority,
                        department,
                        status
                    )
                    VALUES (%s, %s, %s, %s, %s, 'Open')
                    RETURNING *
                """, (
                    data["subject"].strip(),
                    data["description"].strip(),
                    data["category"],
                    data["priority"],
                    data["department"]
                ))

                new_ticket = cursor.fetchone()

        conn.close()

        return jsonify({
            "message": "Ticket created successfully",
            "ticket": new_ticket
        }), 201

    except psycopg2.Error:
        app.logger.exception("Failed to create ticket")
        return jsonify({"error": "Unable to create ticket"}), 500


# Update ticket
@app.route("/api/tickets/<int:ticket_id>", methods=["PUT"])
def update_ticket(ticket_id):

    data = request.get_json(silent=True)

    if not isinstance(data, dict):
        return jsonify({"error": "A JSON object is required"}), 400

    allowed_fields = {
        "subject",
        "description",
        "category",
        "priority",
        "department",
        "status"
    }

    updates = {
        key: value
        for key, value in data.items()
        if key in allowed_fields
    }

    if not updates:
        return jsonify({"error": "No valid fields provided"}), 400

    for key, value in updates.items():
        if not isinstance(value, str) or not value.strip():
            return jsonify({"error": f"Invalid value for {key}"}), 400

    if "priority" in updates and updates["priority"] not in [
        "Low", "Medium", "High", "Critical"
    ]:
        return jsonify({"error": "Invalid priority"}), 400

    if "status" in updates and updates["status"] not in [
        "Open", "In Progress", "Resolved", "Closed"
    ]:
        return jsonify({"error": "Invalid status"}), 400

    if "subject" in updates and len(updates["subject"]) > 150:
        return jsonify({"error": "Subject is too long"}), 400

    if "description" in updates and len(updates["description"]) > 2000:
        return jsonify({"error": "Description is too long"}), 400

    updates = {
        key: value.strip()
        for key, value in updates.items()
    }

    try:
        conn = get_db_connection()

        with conn:
            with conn.cursor() as cursor:

                fields = list(updates.keys())

                assignments = ", ".join(
                    f"{field} = %s" for field in fields
                )

                values = list(updates.values())
                values.append(ticket_id)

                cursor.execute(
                    f"""
                    UPDATE tickets
                    SET {assignments}
                    WHERE id = %s
                    RETURNING *
                    """,
                    values
                )

                updated_ticket = cursor.fetchone()

        conn.close()

        if updated_ticket is None:
            return jsonify({"error": "Ticket not found"}), 404

        return jsonify({
            "message": "Ticket updated successfully",
            "ticket": updated_ticket
        }), 200

    except psycopg2.Error:
        app.logger.exception("Failed to update ticket")
        return jsonify({"error": "Unable to update ticket"}), 500


# Delete ticket
@app.route("/api/tickets/<int:ticket_id>", methods=["DELETE"])
def delete_ticket(ticket_id):

    try:
        conn = get_db_connection()

        with conn:
            with conn.cursor() as cursor:
                cursor.execute("""
                    DELETE FROM tickets
                    WHERE id = %s
                    RETURNING id
                """, (ticket_id,))

                deleted_ticket = cursor.fetchone()

        conn.close()

        if deleted_ticket is None:
            return jsonify({"error": "Ticket not found"}), 404

        return jsonify({
            "message": "Ticket deleted successfully"
        }), 200

    except psycopg2.Error:
        app.logger.exception("Failed to delete ticket")
        return jsonify({"error": "Unable to delete ticket"}), 500


# Get all technicians
@app.route("/api/technicians", methods=["GET"])
def get_technicians():

    try:
        conn = get_db_connection()

        with conn:
            with conn.cursor() as cursor:
                cursor.execute("""
                    SELECT *
                    FROM technicians
                    ORDER BY id
                """)

                technicians = cursor.fetchall()

        conn.close()

        return jsonify(technicians), 200

    except psycopg2.Error:
        app.logger.exception("Failed to retrieve technicians")
        return jsonify({"error": "Unable to retrieve technicians"}), 500


# Start application
if __name__ == "__main__":
    app.run(
        host="0.0.0.0",
        port=5000,
        debug=True
    )
