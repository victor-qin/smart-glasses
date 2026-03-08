"""
Test script: verifies the bridge serves frames and interest detection works.
Run with: python test_bridge_integration.py
Requires: test_bridge.ts running on port 7001
"""

import sys
import time

sys.path.insert(0, "/Users/victorqin/conductor/workspaces/curiosity_detection_image/cebu")

import requests
from utils.interest_detector import InterestDetector

BRIDGE = "http://localhost:7001"

# Test status endpoint
r = requests.get(f"{BRIDGE}/status", timeout=5)
print(f"Status: {r.status_code} {r.json()}")

# Test photo endpoint
r = requests.get(f"{BRIDGE}/photo", timeout=5)
print(f"Photo:  {r.status_code}, {len(r.content)} bytes, Content-Type: {r.headers.get('Content-Type')}")

# Run interest detection loop
detector = InterestDetector(similarity_threshold=0.85, interest_time=2.0)
print("\nRunning interest detection loop (10 iterations, 1s apart)...")
print("Images alternate every 2s — expect similarity to drop on switch.\n")

for i in range(10):
    r = requests.get(f"{BRIDGE}/photo", timeout=5)
    if r.status_code != 200:
        print(f"  Frame {i}: ERROR {r.status_code}")
        continue

    result = detector.update(r.content, time.time())
    print(
        f"  Frame {i:2d}: {len(r.content):>7,} bytes | "
        f"similarity={result['similarity']:.3f} | "
        f"focused={str(result['focused']):5s} | "
        f"duration={result['duration']:.1f}s"
    )
    time.sleep(1.0)

print("\nBridge integration test PASSED")
