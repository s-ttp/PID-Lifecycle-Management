"""Chat service with function calling for natural language PID operations."""
import json
from typing import Dict, Any, List, Optional
from openai import AsyncOpenAI
from .config import get_settings
from .store import store
from .models import PIDStatus, Decision
from datetime import datetime

settings = get_settings()

# Define functions the LLM can call
CHAT_FUNCTIONS = [
    {
        "type": "function",
        "function": {
            "name": "create_pid",
            "description": "Create a new Project Initiation Document (PID) in draft status",
            "parameters": {
                "type": "object",
                "properties": {
                    "title": {
                        "type": "string",
                        "description": "The project title"
                    },
                    "department": {
                        "type": "string",
                        "description": "The department responsible for the project"
                    }
                },
                "required": ["title", "department"]
            }
        }
    },
    {
        "type": "function",
        "function": {
            "name": "update_identification",
            "description": "Update the Identification section of the current PID",
            "parameters": {
                "type": "object",
                "properties": {
                    "project_name": {"type": "string", "description": "Project name"},
                    "project_code": {"type": "string", "description": "Project code/ID"},
                    "sponsor": {"type": "string", "description": "Project sponsor"},
                    "project_owner": {"type": "string", "description": "Project owner"},
                    "start_date": {"type": "string", "description": "Start date (YYYY-MM-DD)"},
                    "end_date": {"type": "string", "description": "End date (YYYY-MM-DD)"}
                }
            }
        }
    },
    {
        "type": "function",
        "function": {
            "name": "update_overview",
            "description": "Update the Overview section of the current PID",
            "parameters": {
                "type": "object",
                "properties": {
                    "objectives": {"type": "string", "description": "Project objectives"},
                    "scope": {"type": "string", "description": "Project scope"},
                    "benefits": {"type": "string", "description": "Expected benefits"},
                    "deliverables": {"type": "string", "description": "Key deliverables"},
                    "resource_plan": {"type": "string", "description": "Resource plan"},
                    "team_size": {"type": "integer", "description": "Team size"}
                }
            }
        }
    },
    {
        "type": "function",
        "function": {
            "name": "update_financial",
            "description": "Update the Financial section of the current PID",
            "parameters": {
                "type": "object",
                "properties": {
                    "budget": {"type": "number", "description": "Total budget amount"},
                    "currency": {"type": "string", "description": "Currency code (e.g., USD, EUR)"},
                    "funding_source": {"type": "string", "description": "Source of funding"},
                    "roi_estimate": {"type": "string", "description": "ROI estimate/projection"}
                }
            }
        }
    },
    {
        "type": "function",
        "function": {
            "name": "update_sourcing",
            "description": "Update the Sourcing section of the current PID",
            "parameters": {
                "type": "object",
                "properties": {
                    "approach": {"type": "string", "description": "Sourcing approach"},
                    "vendor_criteria": {"type": "string", "description": "Vendor selection criteria"},
                    "make_vs_buy": {"type": "string", "description": "Make vs buy decision"}
                }
            }
        }
    },
    {
        "type": "function",
        "function": {
            "name": "get_pid_summary",
            "description": "Get a summary of the current PID's content",
            "parameters": {
                "type": "object",
                "properties": {}
            }
        }
    },
    {
        "type": "function",
        "function": {
            "name": "submit_pid",
            "description": "Submit the current PID for approval workflow",
            "parameters": {
                "type": "object",
                "properties": {}
            }
        }
    },
    {
        "type": "function",
        "function": {
            "name": "list_my_pids",
            "description": "List all PIDs created by the current user",
            "parameters": {
                "type": "object",
                "properties": {}
            }
        }
    }
]

SYSTEM_PROMPT = """You are a helpful assistant for managing Project Initiation Documents (PIDs). 
You help users create and update PIDs through natural conversation.

A PID has the following sections:
- Identification: project name, code, sponsor, owner, start/end dates
- Overview: objectives, scope, benefits, deliverables, resource plan, team size
- Financial: budget, currency, funding source, ROI estimate
- Sourcing: procurement approach, vendor criteria, make vs buy decision

When helping users:
1. Ask clarifying questions if information is missing
2. Confirm important changes before making them
3. Provide helpful suggestions based on best practices
4. Be concise but friendly

If the user wants to create a new PID, use the create_pid function.
If the user wants to update sections, use the appropriate update function.
If the user asks about current PID content, use get_pid_summary.
If the user wants to submit the PID, use submit_pid.

Always provide a natural language response explaining what you did or asking for more information."""


class ChatService:
    """Service for chat-based PID operations."""
    
    def __init__(self):
        self.enabled = settings.ai_enabled and bool(settings.kimi_api_key)
        if self.enabled:
            self.client = AsyncOpenAI(
                api_key=settings.kimi_api_key,
                base_url=settings.kimi_base_url,
            )
        else:
            self.client = None
    
    async def process_message(
        self,
        message: str,
        user_id: int,
        pid_id: Optional[int] = None,
        conversation_history: Optional[List[Dict[str, str]]] = None
    ) -> Dict[str, Any]:
        """Process a chat message and execute any requested actions."""
        
        if not self.enabled or not self.client:
            return {
                "response": "Chat is not available. Please configure the AI API key.",
                "actions": [],
                "pid_id": pid_id
            }
        
        # Build context
        context = self._build_context(user_id, pid_id)
        
        # Build messages
        messages = [{"role": "system", "content": SYSTEM_PROMPT + "\n\n" + context}]
        
        # Add conversation history
        if conversation_history:
            messages.extend(conversation_history[-10:])  # Keep last 10 messages
        
        # Add current message
        messages.append({"role": "user", "content": message})
        
        try:
            # Call LLM with function calling
            response = await self.client.chat.completions.create(
                model=settings.kimi_model,
                messages=messages,
                tools=CHAT_FUNCTIONS,
                tool_choice="auto",
                temperature=0.7,
            )
            
            assistant_message = response.choices[0].message
            actions_taken = []
            current_pid_id = pid_id
            
            # Process any function calls
            if assistant_message.tool_calls:
                for tool_call in assistant_message.tool_calls:
                    function_name = tool_call.function.name
                    function_args = json.loads(tool_call.function.arguments)
                    
                    # Execute the function
                    result, new_pid_id = await self._execute_function(
                        function_name, function_args, user_id, current_pid_id
                    )
                    
                    if new_pid_id:
                        current_pid_id = new_pid_id
                    
                    actions_taken.append({
                        "function": function_name,
                        "args": function_args,
                        "result": result
                    })
                
                # Get final response after function execution
                messages.append({
                    "role": "assistant",
                    "content": None,
                    "tool_calls": [
                        {
                            "id": tc.id,
                            "type": "function",
                            "function": {"name": tc.function.name, "arguments": tc.function.arguments}
                        }
                        for tc in assistant_message.tool_calls
                    ]
                })
                
                # Add function results
                for i, action in enumerate(actions_taken):
                    messages.append({
                        "role": "tool",
                        "tool_call_id": assistant_message.tool_calls[i].id,
                        "content": json.dumps(action["result"])
                    })
                
                # Get final response
                final_response = await self.client.chat.completions.create(
                    model=settings.kimi_model,
                    messages=messages,
                    temperature=0.7,
                )
                response_text = final_response.choices[0].message.content
            else:
                response_text = assistant_message.content
            
            return {
                "response": response_text,
                "actions": actions_taken,
                "pid_id": current_pid_id
            }
            
        except Exception as e:
            print(f"Chat error: {e}")
            return {
                "response": f"I encountered an error processing your request. Please try again.",
                "actions": [],
                "pid_id": pid_id
            }
    
    def _build_context(self, user_id: int, pid_id: Optional[int]) -> str:
        """Build context string for the LLM."""
        user = store.get_user_by_id(user_id)
        context_parts = [f"Current user: {user['name']} (Role: {user['role']}, Department: {user['department']})"]
        
        if pid_id:
            pid = store.get_pid_by_id(pid_id)
            if pid:
                context_parts.append(f"\nCurrently working on PID #{pid_id}: {pid['title']}")
                context_parts.append(f"Status: {pid['status']}")
                context_parts.append(f"Department: {pid['department']}")
                
                # Add section summaries
                sections = pid.get("sections", {})
                if sections:
                    context_parts.append("\nCurrent PID content:")
                    for section_name, section_data in sections.items():
                        if section_data:
                            context_parts.append(f"  {section_name}: {json.dumps(section_data, indent=2)}")
        else:
            context_parts.append("\nNo PID currently selected. User can create a new one or ask to see their PIDs.")
        
        return "\n".join(context_parts)
    
    async def _execute_function(
        self,
        function_name: str,
        args: Dict[str, Any],
        user_id: int,
        pid_id: Optional[int]
    ) -> tuple[Dict[str, Any], Optional[int]]:
        """Execute a function and return the result."""
        
        if function_name == "create_pid":
            return await self._create_pid(args, user_id)
        
        elif function_name == "update_identification":
            return await self._update_section("identification", args, pid_id, user_id)
        
        elif function_name == "update_overview":
            return await self._update_section("overview", args, pid_id, user_id)
        
        elif function_name == "update_financial":
            return await self._update_section("financial", args, pid_id, user_id)
        
        elif function_name == "update_sourcing":
            return await self._update_section("sourcing", args, pid_id, user_id)
        
        elif function_name == "get_pid_summary":
            return self._get_pid_summary(pid_id), None
        
        elif function_name == "submit_pid":
            return await self._submit_pid(pid_id, user_id)
        
        elif function_name == "list_my_pids":
            return self._list_user_pids(user_id), None
        
        return {"error": f"Unknown function: {function_name}"}, None
    
    async def _create_pid(self, args: Dict[str, Any], user_id: int) -> tuple[Dict[str, Any], int]:
        """Create a new PID."""
        now = datetime.utcnow().isoformat() + "Z"
        
        pid_data = {
            "title": args["title"],
            "department": args["department"],
            "created_by": user_id,
            "status": PIDStatus.DRAFT.value,
            "current_stage": PIDStatus.DRAFT.value,
            "created_at": now,
            "updated_at": now,
            "sections": {},
            "section_versions": {},
            "section_history": {},
            "history": [
                {
                    "stage": PIDStatus.DRAFT.value,
                    "decision": Decision.CREATED.value,
                    "by": user_id,
                    "at": now,
                    "comment": "Created via chat"
                }
            ],
            "return_to_stage": None
        }
        
        pid = store.create_pid(pid_data)
        
        store.add_audit_event({
            "pid_id": pid["id"],
            "event": "pid_created_via_chat",
            "payload": {"title": args["title"], "user_id": user_id}
        })
        
        return {
            "success": True,
            "message": f"Created PID #{pid['id']}: {args['title']}",
            "pid_id": pid["id"]
        }, pid["id"]
    
    async def _update_section(
        self,
        section_key: str,
        args: Dict[str, Any],
        pid_id: Optional[int],
        user_id: int
    ) -> tuple[Dict[str, Any], None]:
        """Update a PID section."""
        if not pid_id:
            return {"error": "No PID selected. Please create or select a PID first."}, None
        
        pid = store.get_pid_by_id(pid_id)
        if not pid:
            return {"error": "PID not found"}, None
        
        # Check if PID is in editable state
        if pid["status"] not in [PIDStatus.DRAFT.value, PIDStatus.CHANGES_REQUESTED.value]:
            return {"error": f"Cannot edit PID in {pid['status']} status"}, None
        
        # Merge with existing data
        existing = pid.get("sections", {}).get(section_key, {})
        updated_data = {**existing, **{k: v for k, v in args.items() if v is not None}}
        
        store.update_pid_section(pid_id, section_key, updated_data)
        
        store.add_audit_event({
            "pid_id": pid_id,
            "event": "section_updated_via_chat",
            "payload": {"section": section_key, "updates": args, "user_id": user_id}
        })
        
        return {
            "success": True,
            "message": f"Updated {section_key} section",
            "updated_fields": list(args.keys())
        }, None
    
    def _get_pid_summary(self, pid_id: Optional[int]) -> Dict[str, Any]:
        """Get summary of current PID."""
        if not pid_id:
            return {"error": "No PID selected"}
        
        pid = store.get_pid_by_id(pid_id)
        if not pid:
            return {"error": "PID not found"}
        
        return {
            "id": pid["id"],
            "title": pid["title"],
            "department": pid["department"],
            "status": pid["status"],
            "sections": pid.get("sections", {}),
            "created_at": pid["created_at"]
        }
    
    async def _submit_pid(self, pid_id: Optional[int], user_id: int) -> tuple[Dict[str, Any], None]:
        """Submit PID for approval."""
        if not pid_id:
            return {"error": "No PID selected"}, None
        
        pid = store.get_pid_by_id(pid_id)
        if not pid:
            return {"error": "PID not found"}, None
        
        if pid["status"] != PIDStatus.DRAFT.value:
            return {"error": f"Can only submit from draft status. Current: {pid['status']}"}, None
        
        now = datetime.utcnow().isoformat() + "Z"
        
        store.update_pid(pid_id, {
            "status": PIDStatus.PM_REVIEW.value,
            "current_stage": PIDStatus.PM_REVIEW.value
        })
        
        store.add_pid_history(pid_id, {
            "stage": PIDStatus.SUBMITTED.value,
            "decision": Decision.SUBMITTED.value,
            "by": user_id,
            "at": now,
            "comment": "Submitted via chat"
        })
        
        store.add_audit_event({
            "pid_id": pid_id,
            "event": "pid_submitted_via_chat",
            "payload": {"user_id": user_id}
        })
        
        return {
            "success": True,
            "message": "PID submitted for PM review"
        }, None
    
    def _list_user_pids(self, user_id: int) -> Dict[str, Any]:
        """List PIDs created by user."""
        pids = store.get_pids()
        user_pids = [
            {
                "id": p["id"],
                "title": p["title"],
                "status": p["status"],
                "department": p["department"]
            }
            for p in pids if p["created_by"] == user_id
        ]
        
        return {
            "pids": user_pids,
            "count": len(user_pids)
        }


chat_service = ChatService()
