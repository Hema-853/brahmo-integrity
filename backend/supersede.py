from supabase_client import supabase_anon
from datetime import datetime

def supersede_node(old_node_id: str, new_content: str, actor_id: str, reason: str = None):
    # 1. Get old node
    old = supabase_anon.table("knowledge_nodes").select("*").eq("id", old_node_id).single().execute()
    if not old.data:
        raise Exception("Node not found")
    if old.data["status"] == "LEGAL_HOLD":
        raise Exception("Cannot supersede a node under legal hold")
    
    # 2. New node ID
    new_id = f"N-{datetime.now().strftime('%Y%m%d%H%M%S')}"
    
    # 3. Insert new node
    new_node = {
        "id": new_id,
        "org_id": old.data["org_id"],
        "type": old.data["type"],
        "title": old.data["title"],
        "content": new_content,
        "importance": old.data["importance"],
        "status": "ACTIVE",
        "department": old.data["department"],
        "compliance_tags": old.data["compliance_tags"],
        "created_by": actor_id,
        "created_at": datetime.now().isoformat(),
    }
    supabase_anon.table("knowledge_nodes").insert(new_node).execute()
    
    # 4. Mark old as SUPERSEDED (allowed column-level update)
    supabase_anon.table("knowledge_nodes").update({
        "status": "SUPERSEDED",
        "superseded_by": new_id
    }).eq("id", old_node_id).execute()
    
    # 5. Audit log with full snapshots
    supabase_anon.table("audit_log").insert({
        "node_id": old_node_id,
        "action": "SUPERSEDE",
        "old_value": old.data["content"],
        "new_value": new_content,
        "actor_id": actor_id,
        "actor_role": "HOD",
        "org_id": old.data["org_id"],
        "reason": reason,
        "timestamp": datetime.now().isoformat()
    }).execute()
    
    return {"new_node_id": new_id, "old_node_id": old_node_id}