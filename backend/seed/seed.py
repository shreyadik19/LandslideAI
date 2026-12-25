"""Idempotent development seed data.

All prediction, weather, report and alert rows created here are sample data.
Run from backend/: python -m seed.seed
"""

import secrets
from datetime import date, datetime, time, timedelta, timezone
from decimal import Decimal

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.config import settings
from app.database import SessionLocal
from app.models import Alert, CitizenReport, Location, RiskPrediction, User, WeatherData
from app.security import hash_password

LOCATIONS = [
    ("Gangtok", "Sikkim", 27.3389, 88.6065, 1650),
    ("Kohima", "Nagaland", 25.6751, 94.1086, 1444),
    ("Aizawl", "Mizoram", 23.7271, 92.7176, 1132),
    ("Imphal", "Manipur", 24.8170, 93.9368, 786),
    ("Shillong", "Meghalaya", 25.5788, 91.8933, 1496),
    ("Itanagar", "Arunachal Pradesh", 27.0844, 93.6053, 440),
    ("Agartala", "Tripura", 23.8315, 91.2868, 12),
    ("Guwahati", "Assam", 26.1445, 91.7362, 55),
    ("Tawang", "Arunachal Pradesh", 27.5861, 91.8594, 3048),
    ("Cherrapunji", "Meghalaya", 25.3000, 91.7000, 1484),
    ("Dibrugarh", "Assam", 27.4728, 94.9120, 108),
    ("Lunglei", "Mizoram", 22.8870, 92.7360, 722),
    ("Namchi", "Sikkim", 27.1667, 88.3500, 1315),
    ("Ukhrul", "Manipur", 25.0480, 94.3580, 1662),
]

# location name, rainfall_mm, soil_moisture_pct, slope_deg, history, probability, category
PREDICTIONS = [
    ("Gangtok", 180.5, 78.0, 28.0, 3, 0.78, "High"),
    ("Kohima", 95.0, 62.0, 22.0, 2, 0.45, "Moderate"),
    ("Aizawl", 260.0, 88.0, 35.0, 5, 0.93, "Critical"),
    ("Imphal", 42.0, 48.0, 8.0, 0, 0.15, "Low"),
    ("Shillong", 210.0, 85.0, 30.0, 4, 0.82, "High"),
    ("Itanagar", 120.0, 65.0, 18.0, 1, 0.38, "Moderate"),
    ("Agartala", 55.0, 55.0, 5.0, 0, 0.10, "Low"),
    ("Tawang", 175.0, 80.0, 38.0, 3, 0.90, "Critical"),
]

WEATHER_LOCATION_NAMES = ["Gangtok", "Kohima", "Aizawl", "Imphal", "Shillong", "Guwahati"]

REPORTS = [
    ("Road blockage", 27.3310, 88.6120, "Fallen trees and mud across the road after overnight rain.", "High", "Pending"),
    ("Slope crack", 23.7300, 92.7200, "Long crack visible on a cut slope above the main road.", "Medium", "Under Review"),
    ("Mudflow", 25.5820, 91.8960, "Small mudflow reached the roadside; no injuries reported.", "High", "Verified"),
    ("Retaining wall damage", 25.6800, 94.1100, "Retaining wall bulging near a residential lane.", "Medium", "Pending"),
    ("Debris on road", 27.0900, 93.6100, "Rocks and debris partially blocking one lane.", "Low", "Rejected"),
]

ALERTS = [
    (
        "Aizawl",
        "Critical",
        "Heavy rainfall and steep slopes indicate elevated landslide risk.",
        "Avoid travel on hilly roads. Follow district administration advisories.",
        "Active",
    ),
    (
        "Gangtok",
        "High",
        "Sustained rainfall has increased slope instability.",
        "Avoid unstable slopes and report new cracks to local authorities.",
        "Acknowledged",
    ),
    (
        "Tawang",
        "Critical",
        "High elevation and intense rainfall raise landslide risk.",
        "Keep away from steep road cuts until conditions improve.",
        "Active",
    ),
    (
        "Shillong",
        "High",
        "Saturated soil on steep slopes may trigger minor slides.",
        "Drive carefully and avoid freshly cut slopes.",
        "Resolved",
    ),
]


def _now() -> datetime:
    return datetime.now(timezone.utc)


def _seed_users(db: Session) -> tuple[User, User]:
    admin_password = settings.seed_admin_password
    demo_password = settings.seed_demo_password

    admin = db.scalar(select(User).where(User.username == "admin"))
    if admin is None:
        generated_admin = not admin_password
        if generated_admin:
            admin_password = secrets.token_hex(8)
        admin = User(
            full_name="System Administrator",
            email="admin@landslideai.local",
            username="admin",
            password_hash=hash_password(admin_password),
            role="admin",
            is_active=True,
        )
        db.add(admin)
        db.flush()
        print("Created admin user: admin")
        if generated_admin:
            print(f"  Generated admin password: {admin_password}")
    else:
        print("Admin user already exists; left unchanged.")

    demo = db.scalar(select(User).where(User.username == "demo"))
    if demo is None:
        generated_demo = not demo_password
        if generated_demo:
            demo_password = secrets.token_hex(8)
        demo = User(
            full_name="Demo User",
            email="demo@landslideai.local",
            username="demo",
            password_hash=hash_password(demo_password),
            role="user",
            is_active=True,
        )
        db.add(demo)
        db.flush()
        print("Created demo user: demo")
        if generated_demo:
            print(f"  Generated demo password: {demo_password}")
    else:
        print("Demo user already exists; left unchanged.")

    return admin, demo


def _seed_locations(db: Session) -> dict[str, Location]:
    result: dict[str, Location] = {}
    for name, state, latitude, longitude, elevation in LOCATIONS:
        location = db.scalar(
            select(Location).where(Location.name == name, Location.state == state)
        )
        if location is None:
            location = Location(
                name=name,
                state=state,
                latitude=Decimal(str(latitude)),
                longitude=Decimal(str(longitude)),
                elevation_m=Decimal(str(elevation)),
            )
            db.add(location)
            db.flush()
        result[name] = location
    print(f"Locations available: {len(result)}")
    return result


def _seed_predictions(db: Session, locations: dict[str, Location]) -> None:
    base_time = _now()
    created = 0
    for index, (name, rainfall, soil, slope, history, probability, category) in enumerate(PREDICTIONS):
        location = locations[name]
        existing = db.scalar(
            select(RiskPrediction).where(
                RiskPrediction.location_id == location.id,
                RiskPrediction.model_version == "sample-rule-v0",
            )
        )
        if existing is not None:
            continue
        prediction = RiskPrediction(
            location_id=location.id,
            rainfall_mm=Decimal(str(rainfall)),
            soil_moisture=Decimal(str(soil)),
            slope_deg=Decimal(str(slope)),
            elevation_m=location.elevation_m,
            landslide_history=history,
            rainfall_soil_index=Decimal(str(round(rainfall * soil / 100.0, 3))),
            steep_slope_flag=slope >= 25,
            heavy_rainfall_flag=rainfall >= 150,
            probability=Decimal(str(probability)),
            risk_category=category,
            model_version="sample-rule-v0",
            is_sample=True,
            predicted_at=base_time - timedelta(days=index % 4, hours=index * 2),
        )
        db.add(prediction)
        created += 1
    print(f"Sample predictions created: {created}")


def _seed_weather(db: Session, locations: dict[str, Location]) -> None:
    today = _now().date()
    created = 0
    for location_index, name in enumerate(WEATHER_LOCATION_NAMES):
        location = locations[name]
        for day_offset in range(7):
            day = today - timedelta(days=day_offset)
            recorded_at = datetime.combine(day, time.min, tzinfo=timezone.utc)
            existing = db.scalar(
                select(WeatherData).where(
                    WeatherData.location_id == location.id,
                    WeatherData.recorded_at == recorded_at,
                )
            )
            if existing is not None:
                continue
            rainfall = round(12 + ((day_offset * 7 + location_index * 5) % 35) + location_index * 2.5, 2)
            temperature = round(24 - location_index * 0.8 + (day_offset % 4) * 0.6, 2)
            humidity = round(74 + ((day_offset * 3 + location_index * 4) % 18), 2)
            db.add(
                WeatherData(
                    location_id=location.id,
                    rainfall_mm=Decimal(str(rainfall)),
                    temperature_c=Decimal(str(temperature)),
                    humidity_pct=Decimal(str(humidity)),
                    source="Regional estimate",
                    is_simulated=True,
                    recorded_at=recorded_at,
                )
            )
            created += 1
    print(f"Simulated weather rows created: {created}")


def _seed_reports(db: Session, demo: User) -> None:
    created = 0
    for index, (incident, latitude, longitude, description, severity, status) in enumerate(REPORTS):
        existing = db.scalar(
            select(CitizenReport).where(
                CitizenReport.user_id == demo.id,
                CitizenReport.incident_type == incident,
                CitizenReport.description == description,
            )
        )
        if existing is not None:
            continue
        db.add(
            CitizenReport(
                user_id=demo.id,
                incident_type=incident,
                latitude=Decimal(str(latitude)),
                longitude=Decimal(str(longitude)),
                description=description,
                severity=severity,
                image_path=None,
                status=status,
            )
        )
        created += 1
    print(f"Sample citizen reports created: {created}")


def _seed_alerts(db: Session, locations: dict[str, Location]) -> None:
    base_time = _now()
    created = 0
    for index, (location_name, level, message, action, status) in enumerate(ALERTS):
        location = locations[location_name]
        existing = db.scalar(
            select(Alert).where(
                Alert.location_id == location.id,
                Alert.message == message,
            )
        )
        if existing is not None:
            continue
        db.add(
            Alert(
                location_id=location.id,
                risk_level=level,
                message=message,
                recommended_action=action,
                status=status,
                is_sample=True,
                issued_at=base_time - timedelta(hours=index * 6 + 2),
            )
        )
        created += 1
    print(f"Sample alerts created: {created}")


def main() -> None:
    print("Seeding LandslideAI development data (all records are sample data).")
    with SessionLocal() as db:
        admin, demo = _seed_users(db)
        locations = _seed_locations(db)
        _seed_predictions(db, locations)
        _seed_weather(db, locations)
        _seed_reports(db, demo)
        _seed_alerts(db, locations)
        db.commit()
    print("Seed complete.")


if __name__ == "__main__":
    main()
