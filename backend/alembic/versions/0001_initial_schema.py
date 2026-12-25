"""initial schema: users, locations, predictions, weather, reports, alerts

Revision ID: 0001
Revises:
Create Date: 2026-10-29
"""

from alembic import op
import sqlalchemy as sa

revision = "0001"
down_revision = None
branch_labels = None
depends_on = None

NE_STATES = (
    "Arunachal Pradesh",
    "Assam",
    "Manipur",
    "Meghalaya",
    "Mizoram",
    "Nagaland",
    "Sikkim",
    "Tripura",
)
STATE_SQL = ", ".join(f"'{state}'" for state in NE_STATES)


def upgrade() -> None:
    op.create_table(
        "users",
        sa.Column("id", sa.Integer(), primary_key=True, nullable=False),
        sa.Column("full_name", sa.String(length=120), nullable=False),
        sa.Column("email", sa.String(length=255), nullable=False),
        sa.Column("username", sa.String(length=50), nullable=False),
        sa.Column("password_hash", sa.String(length=255), nullable=False),
        sa.Column("role", sa.String(length=20), server_default=sa.text("'user'"), nullable=False),
        sa.Column("is_active", sa.Boolean(), server_default=sa.text("true"), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.text("CURRENT_TIMESTAMP"), nullable=False),
        sa.CheckConstraint("role IN ('user', 'admin')", name="ck_users_role"),
    )
    op.create_index("ix_users_email", "users", ["email"], unique=True)
    op.create_index("ix_users_username", "users", ["username"], unique=True)

    op.create_table(
        "locations",
        sa.Column("id", sa.Integer(), primary_key=True, nullable=False),
        sa.Column("name", sa.String(length=120), nullable=False),
        sa.Column("state", sa.String(length=50), nullable=False),
        sa.Column("latitude", sa.Numeric(precision=9, scale=6), nullable=False),
        sa.Column("longitude", sa.Numeric(precision=9, scale=6), nullable=False),
        sa.Column("elevation_m", sa.Numeric(precision=8, scale=2), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.text("CURRENT_TIMESTAMP"), nullable=False),
        sa.CheckConstraint(f"state IN ({STATE_SQL})", name="ck_locations_state"),
        sa.CheckConstraint("latitude BETWEEN -90 AND 90", name="ck_locations_latitude"),
        sa.CheckConstraint("longitude BETWEEN -180 AND 180", name="ck_locations_longitude"),
        sa.UniqueConstraint("name", "state", name="uq_locations_name_state"),
    )

    op.create_table(
        "risk_predictions",
        sa.Column("id", sa.Integer(), primary_key=True, nullable=False),
        sa.Column("location_id", sa.Integer(), nullable=False),
        sa.Column("rainfall_mm", sa.Numeric(precision=8, scale=2), nullable=True),
        sa.Column("soil_moisture", sa.Numeric(precision=6, scale=2), nullable=True),
        sa.Column("slope_deg", sa.Numeric(precision=5, scale=2), nullable=True),
        sa.Column("elevation_m", sa.Numeric(precision=8, scale=2), nullable=True),
        sa.Column("landslide_history", sa.Integer(), nullable=True),
        sa.Column("rainfall_soil_index", sa.Numeric(precision=10, scale=3), nullable=True),
        sa.Column("steep_slope_flag", sa.Boolean(), server_default=sa.text("false"), nullable=False),
        sa.Column("heavy_rainfall_flag", sa.Boolean(), server_default=sa.text("false"), nullable=False),
        sa.Column("probability", sa.Numeric(precision=5, scale=4), nullable=True),
        sa.Column("risk_category", sa.String(length=20), nullable=False),
        sa.Column("model_version", sa.String(length=50), nullable=False),
        sa.Column("is_sample", sa.Boolean(), server_default=sa.text("false"), nullable=False),
        sa.Column("predicted_at", sa.DateTime(timezone=True), server_default=sa.text("CURRENT_TIMESTAMP"), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.text("CURRENT_TIMESTAMP"), nullable=False),
        sa.CheckConstraint(
            "risk_category IN ('Low', 'Moderate', 'High', 'Critical')",
            name="ck_risk_predictions_category",
        ),
        sa.CheckConstraint(
            "probability IS NULL OR (probability >= 0 AND probability <= 1)",
            name="ck_risk_predictions_probability",
        ),
        sa.CheckConstraint(
            "slope_deg IS NULL OR (slope_deg >= 0 AND slope_deg <= 90)",
            name="ck_risk_predictions_slope",
        ),
        sa.ForeignKeyConstraint(["location_id"], ["locations.id"], ondelete="CASCADE"),
    )
    op.create_index("ix_risk_predictions_location_id", "risk_predictions", ["location_id"])
    op.create_index(
        "ix_risk_predictions_location_predicted",
        "risk_predictions",
        ["location_id", "predicted_at"],
    )
    op.create_index("ix_risk_predictions_predicted_at", "risk_predictions", ["predicted_at"])

    op.create_table(
        "weather_data",
        sa.Column("id", sa.Integer(), primary_key=True, nullable=False),
        sa.Column("location_id", sa.Integer(), nullable=False),
        sa.Column("rainfall_mm", sa.Numeric(precision=8, scale=2), nullable=True),
        sa.Column("temperature_c", sa.Numeric(precision=5, scale=2), nullable=True),
        sa.Column("humidity_pct", sa.Numeric(precision=5, scale=2), nullable=True),
        sa.Column("source", sa.String(length=120), nullable=False),
        sa.Column("is_simulated", sa.Boolean(), server_default=sa.text("true"), nullable=False),
        sa.Column("recorded_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.text("CURRENT_TIMESTAMP"), nullable=False),
        sa.CheckConstraint(
            "humidity_pct IS NULL OR (humidity_pct >= 0 AND humidity_pct <= 100)",
            name="ck_weather_data_humidity",
        ),
        sa.ForeignKeyConstraint(["location_id"], ["locations.id"], ondelete="CASCADE"),
    )
    op.create_index("ix_weather_data_location_id", "weather_data", ["location_id"])

    op.create_table(
        "citizen_reports",
        sa.Column("id", sa.Integer(), primary_key=True, nullable=False),
        sa.Column("user_id", sa.Integer(), nullable=False),
        sa.Column("incident_type", sa.String(length=80), nullable=False),
        sa.Column("latitude", sa.Numeric(precision=9, scale=6), nullable=False),
        sa.Column("longitude", sa.Numeric(precision=9, scale=6), nullable=False),
        sa.Column("description", sa.Text(), nullable=False),
        sa.Column("severity", sa.String(length=10), nullable=False),
        sa.Column("image_path", sa.String(length=255), nullable=True),
        sa.Column("status", sa.String(length=20), server_default=sa.text("'Pending'"), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.text("CURRENT_TIMESTAMP"), nullable=False),
        sa.CheckConstraint(
            "severity IN ('Low', 'Medium', 'High')",
            name="ck_citizen_reports_severity",
        ),
        sa.CheckConstraint(
            "status IN ('Pending', 'Under Review', 'Verified', 'Rejected')",
            name="ck_citizen_reports_status",
        ),
        sa.CheckConstraint("latitude BETWEEN -90 AND 90", name="ck_citizen_reports_latitude"),
        sa.CheckConstraint("longitude BETWEEN -180 AND 180", name="ck_citizen_reports_longitude"),
        sa.ForeignKeyConstraint(["user_id"], ["users.id"], ondelete="CASCADE"),
    )
    op.create_index("ix_citizen_reports_user_id", "citizen_reports", ["user_id"])
    op.create_index("ix_citizen_reports_status", "citizen_reports", ["status"])

    op.create_table(
        "alerts",
        sa.Column("id", sa.Integer(), primary_key=True, nullable=False),
        sa.Column("location_id", sa.Integer(), nullable=True),
        sa.Column("risk_level", sa.String(length=20), nullable=False),
        sa.Column("message", sa.Text(), nullable=False),
        sa.Column("recommended_action", sa.Text(), nullable=False),
        sa.Column("status", sa.String(length=20), server_default=sa.text("'Active'"), nullable=False),
        sa.Column("is_sample", sa.Boolean(), server_default=sa.text("false"), nullable=False),
        sa.Column("issued_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.text("CURRENT_TIMESTAMP"), nullable=False),
        sa.CheckConstraint(
            "risk_level IN ('Low', 'Moderate', 'High', 'Critical')",
            name="ck_alerts_risk_level",
        ),
        sa.CheckConstraint(
            "status IN ('Active', 'Acknowledged', 'Resolved')",
            name="ck_alerts_status",
        ),
        sa.ForeignKeyConstraint(["location_id"], ["locations.id"], ondelete="SET NULL"),
    )
    op.create_index("ix_alerts_location_id", "alerts", ["location_id"])
    op.create_index("ix_alerts_status", "alerts", ["status"])


def downgrade() -> None:
    op.drop_index("ix_alerts_status", table_name="alerts")
    op.drop_index("ix_alerts_location_id", table_name="alerts")
    op.drop_table("alerts")

    op.drop_index("ix_citizen_reports_status", table_name="citizen_reports")
    op.drop_index("ix_citizen_reports_user_id", table_name="citizen_reports")
    op.drop_table("citizen_reports")

    op.drop_index("ix_weather_data_location_id", table_name="weather_data")
    op.drop_table("weather_data")

    op.drop_index("ix_risk_predictions_predicted_at", table_name="risk_predictions")
    op.drop_index("ix_risk_predictions_location_predicted", table_name="risk_predictions")
    op.drop_index("ix_risk_predictions_location_id", table_name="risk_predictions")
    op.drop_table("risk_predictions")

    op.drop_table("locations")

    op.drop_index("ix_users_username", table_name="users")
    op.drop_index("ix_users_email", table_name="users")
    op.drop_table("users")
