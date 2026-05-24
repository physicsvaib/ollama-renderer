from fastapi.testclient import TestClient
from main import app

def test_ollama_endpoint_exists():
    client = TestClient(app)
    res = client.post("/ollama", json={"prompt": "Hello"})
    assert res.status_code == 200
