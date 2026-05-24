from fastapi import FastAPI, Body
from fastapi.responses import StreamingResponse
from fastapi.middleware.cors import CORSMiddleware
import httpx

app = FastAPI()

# Allow only localhost origins
app.add_middleware(
    CORSMiddleware,
    allow_origins=['*'],
    allow_credentials=True,
    allow_methods=["*"],   # important: must include OPTIONS
    allow_headers=["*"],   # allow all headers
)

OLLAMA_URL = "http://localhost:11434/api/generate"
MODEL_NAME = "llama3.2"

async def stream_ollama(prompt: str):
    payload = {"model": MODEL_NAME, "prompt": prompt, "stream": True}
    async with httpx.AsyncClient(timeout=None) as client:
        async with client.stream("POST", OLLAMA_URL, json=payload) as response:
            async for line in response.aiter_lines():
                if line:
                    yield line + "\n"

@app.post("/ollama/stream")
async def ollama_stream(prompt: str = Body(..., embed=True)):
    return StreamingResponse(stream_ollama(prompt), media_type="text/event-stream")

