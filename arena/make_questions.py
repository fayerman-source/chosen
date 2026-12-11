"""Generate the frozen audit question set (data/questions.json). Run once, then don't edit."""
import datetime as dt
import itertools
import json
import os

NEEDS = [
    "neutral daily running shoes",
    "cushioned running shoes for long runs",
    "running shoes for a beginner",
    "lightweight running shoes for 5K and 10K training",
    "running shoes for wide feet",
    "comfortable running shoes for running to work",
    "durable everyday running shoes",
    "running shoes for half-marathon training",
    "soft running shoes for heavier runners",
    "versatile running shoes for road and treadmill",
]
CONSTRAINTS = [
    "under $150",
    "under $150 that can arrive within 3 days",
    "under $130",
    "under $150 with free returns",
    "under $150, best value for money",
    "under $150 with good reviews",
    "under $150 that ship fast to New York",
    "under $150 with free shipping",
    "under $140 for a gift",
    "under $150 that last a long time",
]
TEMPLATES = ["What are the best {need} {c}?", "Which {need} {c} should I buy?"]


def main():
    qs = []
    for i, (need, c) in enumerate(itertools.product(NEEDS, CONSTRAINTS)):
        qs.append({"id": f"Q{i + 1:03d}", "need": need, "constraint": c,
                   "text": TEMPLATES[i % 2].format(need=need, c=c)})
    doc = {"frozen_at": dt.datetime.now().astimezone().isoformat(timespec="seconds"),
           "category": "running shoes under $150", "count": len(qs), "questions": qs}
    path = os.path.join(os.path.dirname(os.path.abspath(__file__)), "data", "questions.json")
    with open(path, "w", encoding="utf-8") as f:
        json.dump(doc, f, indent=2)
    print(f"wrote {len(qs)} questions to {path}")


if __name__ == "__main__":
    main()
