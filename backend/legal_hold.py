from supabase_client import supabase_admin
from datetime import datetime

def place_legal_hold(node_id: str, admin_id: str, reason: str):
    node = supabase_admin.table("knowledge_nodes").select("*").eq("id", node_id).single().execute()
    if not node.data:
        raise Exception("Node not found")
    
    current_content = node.data["content"]
    supabase_admin.table("knowledge_nodes").update({"status": "LEGAL_HOLD"}).eq("id", node_id).execute()
    
    supabase_admin.table("audit_log").insert({
        "node_id": node_id,
        "action": "LEGAL_HOLD",
        "old_value": current_content,
        "new_value": None,
        "actor_id": admin_id,
        "actor_role": "ADMIN",
        "org_id": node.data["org_id"],
        "reason": reason,
        "timestamp": datetime.now().isoformat()
    }).execute()

def release_legal_hold(node_id: str, admin_id: str):
    supabase_admin.table("knowledge_nodes").update({"status": "ACTIVE"}).eq("id", node_id).execute()
    supabase_admin.table("audit_log").insert({
        "node_id": node_id,
        "action": "LEGAL_RELEASE",
        "actor_id": admin_id,
        "actor_role": "ADMIN",
        "org_id": "supra",
        "reason": "Legal hold released",
        "timestamp": datetime.now().isoformat()
    }).execute()