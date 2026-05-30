from fastapi import FastAPI, HTTPException
from pydantic import BaseModel
from supersede import supersede_node
from legal_hold import place_legal_hold, release_legal_hold
from supabase_client import supabase_anon

app = FastAPI()

class SupersedeRequest(BaseModel):
    old_node_id: str
    new_content: str
    actor_id: str
    reason: str = None

@app.post("/supersede")
def api_supersede(req: SupersedeRequest):
    try:
        return supersede_node(req.old_node_id, req.new_content, req.actor_id, req.reason)
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

@app.post("/legal-hold/{node_id}")
def api_legal_hold(node_id: str, admin_id: str, reason: str):
    place_legal_hold(node_id, admin_id, reason)
    return {"status": "hold placed"}

@app.delete("/legal-hold/{node_id}")
def api_release_hold(node_id: str, admin_id: str):
    release_legal_hold(node_id, admin_id)
    return {"status": "hold released"}

@app.get("/revoke-test")
def revoke_test():
    try:
        supabase_anon.table("knowledge_nodes").update({"content": "test"}).eq("id", "N-M02").execute()
        return {"status": "FAIL", "message": "UPDATE succeeded – REVOKE not working"}
    except Exception as e:
        if "permission denied" in str(e):
            return {"status": "PASS", "message": "UPDATE correctly rejected"}
        else:
            return {"status": "ERROR", "message": str(e)}