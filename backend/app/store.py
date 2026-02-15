"""JSON file storage for the PID application."""
import json
import os
from pathlib import Path
from typing import List, Dict, Any, Optional
from datetime import datetime
import threading

DATA_DIR = Path(__file__).parent.parent / "data"


class JSONStore:
    """Thread-safe JSON file storage."""
    
    def __init__(self):
        self._lock = threading.Lock()
        self._ensure_data_dir()
    
    def _ensure_data_dir(self):
        """Create data directory if it doesn't exist."""
        DATA_DIR.mkdir(exist_ok=True)
    
    def _read_file(self, filename: str) -> List[Dict[str, Any]]:
        """Read JSON file and return list of records."""
        filepath = DATA_DIR / filename
        if not filepath.exists():
            return []
        with open(filepath, "r") as f:
            return json.load(f)
    
    def _write_file(self, filename: str, data: List[Dict[str, Any]]):
        """Write list of records to JSON file."""
        filepath = DATA_DIR / filename
        with open(filepath, "w") as f:
            json.dump(data, f, indent=2, default=str)
    
    # User operations
    def get_users(self) -> List[Dict[str, Any]]:
        """Get all users."""
        with self._lock:
            return self._read_file("users.json")
    
    def get_user_by_id(self, user_id: int) -> Optional[Dict[str, Any]]:
        """Get user by ID."""
        users = self.get_users()
        for user in users:
            if user["id"] == user_id:
                return user
        return None
    
    def get_user_by_email(self, email: str) -> Optional[Dict[str, Any]]:
        """Get user by email."""
        users = self.get_users()
        for user in users:
            if user["email"] == email:
                return user
        return None
    
    def get_user_by_role(self, role: str) -> Optional[Dict[str, Any]]:
        """Get first user with given role."""
        users = self.get_users()
        for user in users:
            if user["role"] == role:
                return user
        return None
    
    # PID operations
    def get_pids(self) -> List[Dict[str, Any]]:
        """Get all PIDs."""
        with self._lock:
            return self._read_file("pids.json")
    
    def get_pid_by_id(self, pid_id: int) -> Optional[Dict[str, Any]]:
        """Get PID by ID."""
        pids = self.get_pids()
        for pid in pids:
            if pid["id"] == pid_id:
                return pid
        return None
    
    def create_pid(self, pid_data: Dict[str, Any]) -> Dict[str, Any]:
        """Create new PID."""
        with self._lock:
            pids = self._read_file("pids.json")
            # Generate new ID
            max_id = max([p["id"] for p in pids], default=0)
            pid_data["id"] = max_id + 1
            pids.append(pid_data)
            self._write_file("pids.json", pids)
            return pid_data
    
    def update_pid(self, pid_id: int, updates: Dict[str, Any]) -> Optional[Dict[str, Any]]:
        """Update PID by ID."""
        with self._lock:
            pids = self._read_file("pids.json")
            for i, pid in enumerate(pids):
                if pid["id"] == pid_id:
                    pids[i].update(updates)
                    pids[i]["updated_at"] = datetime.utcnow().isoformat() + "Z"
                    self._write_file("pids.json", pids)
                    return pids[i]
            return None
    
    def add_pid_history(self, pid_id: int, entry: Dict[str, Any]) -> bool:
        """Add history entry to PID."""
        with self._lock:
            pids = self._read_file("pids.json")
            for i, pid in enumerate(pids):
                if pid["id"] == pid_id:
                    if "history" not in pids[i]:
                        pids[i]["history"] = []
                    pids[i]["history"].append(entry)
                    pids[i]["updated_at"] = datetime.utcnow().isoformat() + "Z"
                    self._write_file("pids.json", pids)
                    return True
            return False
    
    def update_pid_section(self, pid_id: int, section_key: str, data: Dict[str, Any]) -> bool:
        """Update a specific section of a PID."""
        with self._lock:
            pids = self._read_file("pids.json")
            for i, pid in enumerate(pids):
                if pid["id"] == pid_id:
                    if "sections" not in pids[i]:
                        pids[i]["sections"] = {}
                    if "section_versions" not in pids[i]:
                        pids[i]["section_versions"] = {}
                    
                    # Store previous version for diff
                    if "section_history" not in pids[i]:
                        pids[i]["section_history"] = {}
                    if section_key not in pids[i]["section_history"]:
                        pids[i]["section_history"][section_key] = []
                    
                    # Save current version to history before updating
                    if section_key in pids[i]["sections"]:
                        pids[i]["section_history"][section_key].append({
                            "version": pids[i]["section_versions"].get(section_key, 0),
                            "data": pids[i]["sections"][section_key],
                            "at": datetime.utcnow().isoformat() + "Z"
                        })
                    
                    pids[i]["sections"][section_key] = data
                    pids[i]["section_versions"][section_key] = pids[i]["section_versions"].get(section_key, 0) + 1
                    pids[i]["updated_at"] = datetime.utcnow().isoformat() + "Z"
                    self._write_file("pids.json", pids)
                    return True
            return False
    
    # Audit operations
    def add_audit_event(self, event: Dict[str, Any]):
        """Add audit event."""
        with self._lock:
            events = self._read_file("audit.json")
            max_id = max([e["id"] for e in events], default=0)
            event["id"] = max_id + 1
            event["at"] = datetime.utcnow().isoformat() + "Z"
            events.append(event)
            self._write_file("audit.json", events)
    
    def get_audit_events(self, pid_id: Optional[int] = None) -> List[Dict[str, Any]]:
        """Get audit events, optionally filtered by PID ID."""
        with self._lock:
            events = self._read_file("audit.json")
            if pid_id:
                events = [e for e in events if e.get("pid_id") == pid_id]
            return events


# Global store instance
store = JSONStore()
