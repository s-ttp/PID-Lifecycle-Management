import asyncio
import os
from openai import AsyncOpenAI
from dotenv import load_dotenv

load_dotenv()

async def main():
    api_key = os.getenv("KIMI_API_KEY")
    base_url = os.getenv("KIMI_BASE_URL")
    model = os.getenv("KIMI_MODEL")
    
    print(f"Testing with API Key: {api_key[:5]}...{api_key[-5:] if api_key else 'None'}")
    
    try:
        client = AsyncOpenAI(
            api_key=api_key,
            base_url=base_url,
        )
        response = await client.chat.completions.create(
            model=model,
            messages=[{"role": "user", "content": "Hello! Are you working?"}],
        )
        print("Success! Response:", response.choices[0].message.content)
    except Exception as e:
        print(f"Error: {e}")

if __name__ == "__main__":
    asyncio.run(main())
