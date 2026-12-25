from datetime import datetime
from decimal import Decimal
from typing import Optional

from sqlalchemy import Boolean, CheckConstraint, DateTime, ForeignKey, Numeric, String, func, text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


class WeatherData(Base):
    __tablename__ = "weather_data"
    __table_args__ = (
        CheckConstraint(
            "humidity_pct IS NULL OR (humidity_pct >= 0 AND humidity_pct <= 100)",
            name="ck_weather_data_humidity",
        ),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    location_id: Mapped[int] = mapped_column(
        ForeignKey("locations.id", ondelete="CASCADE"), nullable=False, index=True
    )
    rainfall_mm: Mapped[Optional[Decimal]] = mapped_column(Numeric(8, 2))
    temperature_c: Mapped[Optional[Decimal]] = mapped_column(Numeric(5, 2))
    humidity_pct: Mapped[Optional[Decimal]] = mapped_column(Numeric(5, 2))
    source: Mapped[str] = mapped_column(String(120), nullable=False)
    is_simulated: Mapped[bool] = mapped_column(
        Boolean, nullable=False, server_default=text("true")
    )
    recorded_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now()
    )

    location: Mapped["Location"] = relationship(back_populates="weather_records")
