from decimal import Decimal

MEASUREMENT_MAX_AGE_HOURS = 24

SOIL_MOISTURE_LOW = Decimal("38")
TEMPERATURE_MIN = Decimal("18")
TEMPERATURE_MAX = Decimal("28")
HUMIDITY_MIN = Decimal("50")
HUMIDITY_MAX = Decimal("85")
VPD_MIN = Decimal("0.4")
VPD_MAX = Decimal("1.2")
CO2_MIN = Decimal("400")
CO2_MAX = Decimal("1200")
ENERGY_PEAK_HIGH_KWH = Decimal("20")

OPEN_RECOMMENDATION_STATUSES = ("pending", "approved", "postponed")

ALLOWED_STATUS_TRANSITIONS: dict[str, tuple[str, ...]] = {
    "pending": ("approved", "postponed", "rejected", "expired"),
    "postponed": ("pending", "approved", "rejected", "expired"),
    "approved": ("applied", "rejected", "expired"),
    "applied": (),
    "rejected": (),
    "expired": (),
}

RULE_ENERGY_PEAK_SHIFT = "rule:energy_peak_shift"
RULE_IRRIGATION_LOW_MOISTURE = "rule:irrigation_low_moisture"
RULE_CLIMATE_TEMPERATURE = "rule:climate_temperature"
RULE_CLIMATE_HUMIDITY = "rule:climate_humidity"
RULE_CLIMATE_VPD = "rule:climate_vpd"
RULE_CO2_INSPECT = "rule:co2_inspect"
