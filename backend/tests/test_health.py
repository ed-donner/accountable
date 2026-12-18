from fastapi.testclient import TestClient

from backend.main import create_app


def test_health(engine):
    with TestClient(create_app(engine, load_sample_data=False, test_key="k")) as client:
        assert client.get("/api/health").json() == {"status": "ok"}


def test_the_api_describes_itself_to_no_one(anonymous_client):
    for path in ("/docs", "/redoc", "/openapi.json"):
        assert anonymous_client.get(path).status_code == 404
