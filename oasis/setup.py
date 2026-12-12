"""Create or update the Chosen teammates and their room in Oasis.

Safe to run again: a teammate that already exists is updated, not duplicated.

    python3 oasis/setup.py            # create or update everything
    python3 oasis/setup.py --check    # only show what exists
"""
import json
import sys
from pathlib import Path

from oasis import HERE, IDS_FILE, api_path, call

ROOM_NAME = "Chosen: Agency"
REPO = HERE.parent

# name -> (role shown in Oasis, short description, file with the standing instructions)
TEAMMATES = {
    "Scout": ("Researcher", "Reports where the brand wins and loses in the Arena.", HERE / "agents/scout.md"),
    "Strategist": ("Growth strategist", "Proposes the fix the Arena proved.", HERE / "agents/strategist.md"),
    "Ledger": ("Finance analyst", "Checks a fix's cost per extra sale against the cap.", HERE / "agents/ledger.md"),
    "Counsel": ("Legal reviewer", "Checks a fix's wording and promises against advertising rules.", REPO / "counsel/SKILL.md"),
}


def main():
    check_only = "--check" in sys.argv
    org = call("GET", "/me/organization")
    org_id = org["org_id"]
    print(f"Workspace: {org.get('org_name')} (plan: {org.get('plan')})")

    existing = {a["name"]: a for a in call("GET", api_path("organizations", org_id, "agents"))}
    agent_ids = {}
    for name, (role, description, prompt_file) in TEAMMATES.items():
        body = {
            "name": name,
            "agent_role": role,
            "description": description,
            "system_prompt": Path(prompt_file).read_text(),
            "response_style": "direct",
        }
        if name in existing:
            agent_ids[name] = existing[name]["agent_id"]
            if not check_only:
                call("PUT", api_path("agents", agent_ids[name]), body)
            print(f"  {name}: {'exists' if check_only else 'updated'}")
        elif check_only:
            print(f"  {name}: missing")
        else:
            agent_ids[name] = call("POST", api_path("organizations", org_id, "agents"), body)["agent_id"]
            print(f"  {name}: created")

    rooms = {r["name"]: r for r in call("GET", api_path("organizations", org_id, "rooms"))}
    if ROOM_NAME in rooms:
        room_id = rooms[ROOM_NAME]["id"]
        print(f"  Room '{ROOM_NAME}': exists")
    elif check_only:
        room_id = None
        print(f"  Room '{ROOM_NAME}': missing")
    else:
        room = call(
            "POST",
            api_path("organizations", org_id, "rooms"),
            {"name": ROOM_NAME, "description": "Scout, Strategist, Ledger and Counsel review each fix before a human approves it.",
             "agent_participants": list(agent_ids.values()), "visibility": "private"},
        )
        room_id = room["id"]
        print(f"  Room '{ROOM_NAME}': created")

    if not check_only:
        IDS_FILE.write_text(json.dumps({"org_id": org_id, "room_id": room_id, "agents": agent_ids}, indent=2))
        print(f"Saved IDs to {IDS_FILE.relative_to(REPO)} (git-ignored)")


if __name__ == "__main__":
    main()
