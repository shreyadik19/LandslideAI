from datetime import datetime
from decimal import Decimal
from typing import Optional

from sqlalchemy import (
    CheckConstraint,
    DateTime,
    ForeignKey,
    Numeric,
    String,
    Text,
    func,
    text,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


class CitizenReport(Base):
    __tablename__ = "citizen_reports"
    __table_args__ = (
        CheckConstraint("severity IN ('Low', 'Medium', 'High')", name="ck_citizen_reports_severity"),
        CheckConstraint(
            "status IN ('Pending', 'Under Review', 'Verified', 'Rejected')",
            name="ck_citizen_reports_status",
        ),
        CheckConstraint("latitude BETWEEN -90 AND 90", name="ck_citizen_reports_latitude"),
        CheckConstraint("longitude BETWEEN -180 AND 180", name="ck_citizen_reports_longitude"),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    incident_type: Mapped[str] = mapped_column(String(80), nullable=False)
    latitude: Mapped[Decimal] = mapped_column(Numeric(9, 6), nullable=False)
    longitude: Mapped[Decimal] = mapped_column(Numeric(9, 6), nullable=False)
    description: Mapped[str] = mapped_column(Text, nullable=False)
    severity: Mapped[str] = mapped_column(String(10), nullable=False)
    image_path: Mapped[Optional[str]] = mapped_column(String(255))
    status: Mapped[str] = mapped_column(
        String(20), nullable=False, server_default=text("'Pending'"), index=True
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now()
    )

    user: Mapped["User"] = relationship(back_populates="reports")
