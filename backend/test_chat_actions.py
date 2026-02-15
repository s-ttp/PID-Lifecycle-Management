import asyncio
import os
import json
from openai import AsyncOpenAI
from dotenv import load_dotenv

load_dotenv()

# Simplified version of the tools definition from chat_service.py for the test client
TOOLS = [
    {
        "type": "function",
        "function": {
            "name": "create_pid",
            "description": "Create a new Project Initiation Document (PID)",
            "parameters": {
                "type": "object",
                "properties": {
                    "title": {"type": "string"},
                    "department": {"type": "string"}
                },
                "required": ["title", "department"]
            }
        }
    }
]

async def main():
    api_key = os.getenv("KIMI_API_KEY")
    base_url = os.getenv("KIMI_BASE_URL")
    model = os.getenv("KIMI_MODEL")
    
    client = AsyncOpenAI(
        api_key=api_key,
        base_url=base_url,
    )
    
    print("Testing 'Create a valid PID for the IT department'...")
    try:
        response = await client.chat.completions.create(
            model=model,
            messages=[{"role": "user", "content": "Create a new PID called 'Cloud Migration' for the IT department"}],
            tools=TOOLS,
            tool_choice="auto"
        )
        
        msg = response.choices[0].message
        if msg.tool_calls:
            print(f"Success! LLM attempted to call tool: {msg.tool_calls[0].function.name}")
            print(f"Arguments: {msg.tool_calls[0].function.arguments}")
        else:
            print("Failed: LLM did not try to call a tool.")
            print("Response:", msg.content)
            
    except Exception as e:
        print(f"Error: {e}")

if __name__ == "__main__":
    asyncio.run(main())
