from fastapi.testclient import TestClient
import os
import sys

# Ensure backend root in path
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

import main

client = TestClient(main.app)

# Test 1: Health check
r = client.get("/api/v1/health")
assert r.status_code == 200, f"Health check failed: {r.text}"
print("1. Health OK:", r.json())

# Test 2: Login as QA Auditor
r = client.post("/api/v1/auth/login", json={"username": "qa auditor", "password": "password123"})
assert r.status_code == 200, f"Login failed: {r.text}"
qa_token = r.json()["access_token"]
qa_user = r.json()["user"]
print(f"2. Logged in as: {qa_user['username']}, Role: {qa_user['role']}")
assert qa_user["role"] == "QA", "Role is not QA"

# Test 3: Standard Scan
img_path = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "dataset", "images", "train", "chips.jpeg"))
if os.path.exists(img_path):
    with open(img_path, "rb") as f:
        r_std = client.post(
            "/api/v1/scans/scan",
            headers={"Authorization": f"Bearer {qa_token}"},
            files={"file": ("chips.jpeg", f, "image/jpeg")},
        )
    print("3. Standard Scan Status:", r_std.status_code)
    assert r_std.status_code == 200
    std_data = r_std.json()
    print("   Standard Scan ID:", std_data["scan_id"], "Overall Status:", std_data["overall_status"])

    # Test 4: QA Deep Scan
    with open(img_path, "rb") as f:
        r_qa = client.post(
            "/api/v1/scans/qa-deep-scan",
            headers={"Authorization": f"Bearer {qa_token}"},
            files={"file": ("chips.jpeg", f, "image/jpeg")},
        )
    print("4. QA Deep Scan Status:", r_qa.status_code)
    assert r_qa.status_code == 200
    qa_data = r_qa.json()
    print("   QA Scan ID:", qa_data["scan_id"], "QA Score:", qa_data.get("qa_score"))
    print("   QA Details:", list(qa_data.get("qa_details", {}).keys()))
    print("   INS Additives:", qa_data.get("qa_details", {}).get("ins_additives"))
    print("   FSSAI License:", qa_data.get("qa_details", {}).get("fssai_license"))
    print("   Shelf Life:", qa_data.get("qa_details", {}).get("shelf_life"))

    # Test 5: Audit History
    r_hist = client.get("/api/v1/scans/history", headers={"Authorization": f"Bearer {qa_token}"})
    assert r_hist.status_code == 200
    history = r_hist.json()
    print(f"5. Audit History items count: {len(history)}")
    print("   Latest History Item:", history[0]["scan_id"], "Type:", history[0]["scan_type"])

print("\nALL BACKEND API TESTS PASSED SUCCESSFULLY!")
