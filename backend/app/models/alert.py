from datetime import datetime
from typing import Optional

from sqlalchemy import (
    Boolean,
    CheckConstraint,
    DateTime,
    ForeignKey,
    Index,
    String,
    Text,
    func,
    text,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


class Alert(Base):
    __tablename__ = "alerts"
    __table_args__ = (
        CheckConstraint(
            "risk_level IN ('Low', 'Moderate', 'High', 'Critical')",
            name="ck_alerts_risk_level",
        ),
        CheckConstraint(
            "status IN ('Active', 'Acknowledged', 'Resolved')",
            name="ck_alerts_status",
        ),
        Index("ix_alerts_status", "status"),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    location_id: Mapped[Optional[int]] = mapped_column(
        ForeignKey("locations.id", ondelete="SET NULL"), index=True
    )
    risk_level: Mapped[str] = mapped_column(String(20), nullable=False)
    message: Mapped[str] = mapped_column(Text, nullable=False)
    recommended_action: Mapped[str] = mapped_column(Text, nullable=False)
    status: Mapped[str] = mapped_column(
        String(20), nullable=False, server_default=text("'Active'")
    )
    is_sample: Mapped[bool] = mapped_column(
        Boolean, nullable=False, server_default=text("false")
    )
    issued_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now()
    )

    location: Mapped[Optional["Location"]] = relationship(back_populates="alerts")
