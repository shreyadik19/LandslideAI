from datetime import datetime
from decimal import Decimal
from typing import Optional

from sqlalchemy import (
    Boolean,
    CheckConstraint,
    DateTime,
    ForeignKey,
    Index,
    Integer,
    Numeric,
    String,
    func,
    text,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


class RiskPrediction(Base):
    __tablename__ = "risk_predictions"
    __table_args__ = (
        CheckConstraint(
            "risk_category IN ('Low', 'Moderate', 'High', 'Critical')",
            name="ck_risk_predictions_category",
        ),
        CheckConstraint(
            "probability IS NULL OR (probability >= 0 AND probability <= 1)",
            name="ck_risk_predictions_probability",
        ),
        CheckConstraint(
            "slope_deg IS NULL OR (slope_deg >= 0 AND slope_deg <= 90)",
            name="ck_risk_predictions_slope",
        ),
        Index("ix_risk_predictions_location_predicted", "location_id", "predicted_at"),
        Index("ix_risk_predictions_predicted_at", "predicted_at"),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    location_id: Mapped[int] = mapped_column(
        ForeignKey("locations.id", ondelete="CASCADE"), nullable=False, index=True
    )
    rainfall_mm: Mapped[Optional[Decimal]] = mapped_column(Numeric(8, 2))
    soil_moisture: Mapped[Optional[Decimal]] = mapped_column(Numeric(6, 2))
    slope_deg: Mapped[Optional[Decimal]] = mapped_column(Numeric(5, 2))
    elevation_m: Mapped[Optional[Decimal]] = mapped_column(Numeric(8, 2))
    landslide_history: Mapped[Optional[int]] = mapped_column(Integer)
    rainfall_soil_index: Mapped[Optional[Decimal]] = mapped_column(Numeric(10, 3))
    steep_slope_flag: Mapped[bool] = mapped_column(
        Boolean, nullable=False, server_default=text("false")
    )
    heavy_rainfall_flag: Mapped[bool] = mapped_column(
        Boolean, nullable=False, server_default=text("false")
    )
    probability: Mapped[Optional[Decimal]] = mapped_column(Numeric(5, 4))
    risk_category: Mapped[str] = mapped_column(String(20), nullable=False)
    model_version: Mapped[str] = mapped_column(String(50), nullable=False)
    is_sample: Mapped[bool] = mapped_column(
        Boolean, nullable=False, server_default=text("false")
    )
    predicted_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now()
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now()
    )

    location: Mapped["Location"] = relationship(back_populates="predictions")
