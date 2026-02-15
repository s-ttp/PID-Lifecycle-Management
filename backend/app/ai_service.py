"""AI Service for Kimi K2 integration."""
from openai import AsyncOpenAI
from typing import Dict, Any, List, Optional
from .config import get_settings

settings = get_settings()


class AIService:
    """Service for AI-powered features using Kimi K2."""
    
    def __init__(self):
        self.enabled = settings.ai_enabled
        self.api_key = settings.kimi_api_key
        self.base_url = settings.kimi_base_url
        self.model = settings.kimi_model
        
        if self.enabled and self.api_key:
            self.client = AsyncOpenAI(
                api_key=self.api_key,
                base_url=self.base_url,
            )
        else:
            self.client = None
    
    async def _call_api(self, messages: List[Dict[str, str]], temperature: float = 0.6) -> Optional[str]:
        """Make API call to Kimi K2."""
        if not self.enabled or not self.client:
            return None
        
        try:
            completion = await self.client.chat.completions.create(
                model=self.model,
                messages=messages,
                temperature=temperature,
            )
            return completion.choices[0].message.content
        except Exception as e:
            print(f"AI API error: {e}")
            return None
    
    async def generate_draft(self, section: str, brief: str, context: Optional[Dict[str, Any]] = None) -> Dict[str, Any]:
        """Generate draft content for a PID section."""
        if not self.enabled:
            return {"success": False, "error": "AI features are disabled"}
        
        section_prompts = {
            "identification": "project identification details including project name, code, sponsor, owner, and key dates",
            "overview": "project overview including objectives, scope, expected benefits, key deliverables, and success criteria",
            "financial": "financial details including budget breakdown, cost categories, funding sources, and ROI projections",
            "sourcing": "sourcing strategy including procurement approach, vendor selection criteria, and make-vs-buy analysis",
        }
        
        section_desc = section_prompts.get(section, f"{section} section content")
        
        context_str = ""
        if context:
            context_str = f"\n\nExisting project context:\n{context}"
        
        messages = [
            {
                "role": "system",
                "content": """You are a professional project management assistant helping to draft Project Initiation Documents (PIDs). 
Generate professional, enterprise-grade content that is clear, concise, and follows best practices.
Output your response as structured JSON that can be directly used in a form."""
            },
            {
                "role": "user",
                "content": f"""Based on this brief, generate {section_desc}:

Brief: {brief}{context_str}

Generate a JSON object with appropriate fields for this section. Be specific and professional."""
            }
        ]
        
        result = await self._call_api(messages, temperature=0.7)
        if result:
            return {"success": True, "content": result}
        return {"success": False, "error": "Failed to generate content"}
    
    async def check_completeness(self, sections: Dict[str, Dict[str, Any]]) -> Dict[str, Any]:
        """Check PID sections for completeness and consistency."""
        if not self.enabled:
            return {"success": False, "error": "AI features are disabled"}
        
        messages = [
            {
                "role": "system",
                "content": """You are a quality assurance specialist reviewing Project Initiation Documents.
Analyze the provided PID sections and identify issues related to:
1. Missing required information
2. Inconsistencies between sections
3. Unclear or vague descriptions
4. Potential risks or concerns

Rate each issue as: low, medium, or high severity.
Output as JSON array of issues."""
            },
            {
                "role": "user",
                "content": f"""Review these PID sections for completeness and consistency:

{sections}

Return a JSON array of issues with format:
[{{"severity": "low|medium|high", "section": "section_name", "field": "field_name", "issue": "description", "recommendation": "how to fix"}}]"""
            }
        ]
        
        result = await self._call_api(messages, temperature=0.3)
        if result:
            return {"success": True, "content": result}
        return {"success": False, "error": "Failed to check completeness"}
    
    async def generate_summary(self, pid: Dict[str, Any]) -> Dict[str, Any]:
        """Generate an executive summary for approvers."""
        if not self.enabled:
            return {"success": False, "error": "AI features are disabled"}
        
        messages = [
            {
                "role": "system",
                "content": """You are an executive briefing specialist. Create a concise, decision-focused summary for senior approvers.
The summary should be scannable and highlight key decision factors."""
            },
            {
                "role": "user",
                "content": f"""Create a 1-page executive summary for this PID:

Title: {pid.get('title')}
Department: {pid.get('department')}
Sections: {pid.get('sections', {})}

Include:
1. Project Objective (2-3 sentences)
2. Scope Summary
3. Financial Overview (key numbers)
4. Expected Benefits
5. Top 3 Risks
6. Decision Requested
7. Recommendation"""
            }
        ]
        
        result = await self._call_api(messages, temperature=0.5)
        if result:
            return {"success": True, "content": result}
        return {"success": False, "error": "Failed to generate summary"}
    
    async def summarize_changes(self, current: Dict[str, Any], previous: Dict[str, Any], section: str) -> Dict[str, Any]:
        """Summarize changes between two versions of a section."""
        if not self.enabled:
            return {"success": False, "error": "AI features are disabled"}
        
        messages = [
            {
                "role": "system",
                "content": """You are a document comparison specialist. Summarize changes between two versions of a document section.
Focus on substantive changes, not formatting. Be concise but complete."""
            },
            {
                "role": "user",
                "content": f"""Compare these two versions of the {section} section and summarize what changed:

Previous version:
{previous}

Current version:
{current}

List the key changes in bullet points."""
            }
        ]
        
        result = await self._call_api(messages, temperature=0.3)
        if result:
            return {"success": True, "content": result}
        return {"success": False, "error": "Failed to summarize changes"}


ai_service = AIService()
