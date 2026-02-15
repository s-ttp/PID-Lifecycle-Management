import asyncio
import os
from openai import AsyncOpenAI

async def main():
    try:
        client = AsyncOpenAI(
            api_key="your-kimi-api-key-here",
            base_url="https://api.moonshot.ai/v1",
        )
        response = await client.chat.completions.create(
            model="kimi-k2-turbo-preview",
            messages=[{"role": "user", "content": "Hello"}],
        )
        print("Success")
    except Exception as e:
        print(f"Error: {e}")

if __name__ == "__main__":
    asyncio.run(main())
