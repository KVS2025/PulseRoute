import unittest
from datetime import datetime, timedelta, timezone

from app.matching import rank_hospitals
from app.models import Hospital, HospitalResource


def make_hospital(hospital_id, speciality, resource_count, hours_old=1, verified=True):
    updated = datetime.now(timezone.utc) - timedelta(hours=hours_old)
    return Hospital(
        id=hospital_id,
        name=hospital_id,
        address="Mumbai",
        ward="Test",
        latitude=19.05,
        longitude=72.84,
        emergency_department=True,
        operating_status="operational",
        specialities=f"{speciality},General Emergency",
        general_emergency_verified=verified,
        readiness=90,
        confidence=90,
        updated_at=updated,
        resources=[
            HospitalResource(name="Cardiac unit", available=resource_count, operational=resource_count > 0, updated_at=updated),
            HospitalResource(name="ICU bed", available=resource_count, operational=resource_count > 0, updated_at=updated),
        ],
    )


class MatchingTests(unittest.TestCase):
    def test_cardiology_excludes_confirmed_unavailable_resource(self):
        ready = make_hospital("ready", "Cardiology", 1)
        full = make_hospital("full", "Cardiology", 0)
        result = rank_hospitals([full, ready], 19.05, 72.84, "Cardiology")
        by_id = {item["hospital_id"]: item for item in result}
        self.assertTrue(by_id["ready"]["eligible"])
        self.assertFalse(by_id["full"]["eligible"])
        self.assertTrue(any("No icu bed" in warning for warning in by_id["full"]["warnings"]))

    def test_unknown_prefers_verified_general_emergency(self):
        unverified = make_hospital("unverified", "Cardiology", 1, verified=False)
        verified = make_hospital("verified", "Cardiology", 1, verified=True)
        result = rank_hospitals(
            [unverified, verified], 19.05, 72.84, "Not Sure / Unknown"
        )
        self.assertEqual(result[0]["hospital_id"], "verified")
        self.assertTrue(result[0]["eligible"])
        self.assertFalse(result[1]["eligible"])

    def test_stale_data_requires_verification(self):
        stale = make_hospital("stale", "Cardiology", 1, hours_old=30)
        result = rank_hospitals([stale], 19.05, 72.84, "Cardiology")
        self.assertEqual(result[0]["status"], "verification_required")
        self.assertTrue(any("older than 24 hours" in item for item in result[0]["warnings"]))

    def test_missing_mandatory_resource_is_not_assumed_available(self):
        hospital = make_hospital("missing", "Cardiology", 1)
        hospital.resources = [
            resource for resource in hospital.resources if resource.name != "ICU bed"
        ]
        result = rank_hospitals([hospital], 19.05, 72.84, "Cardiology")
        self.assertFalse(result[0]["eligible"])
        self.assertEqual(result[0]["status"], "verification_required")
        self.assertIn("ICU bed availability not reported", result[0]["warnings"])


if __name__ == "__main__":
    unittest.main()
