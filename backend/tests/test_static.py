import pytest
from fastapi.testclient import TestClient

from backend.main import create_app
from backend.tests.tokens import TEST_KEY


@pytest.fixture
def web(engine, tmp_path):
    """The app serving a small built frontend."""
    dist = tmp_path / "dist"
    (dist / "assets").mkdir(parents=True)
    (dist / "index.html").write_text("<html>the app</html>")
    (dist / "assets" / "app.js").write_text("console.log('app')")
    (tmp_path / "secret.txt").write_text("not for the web")
    app = create_app(engine, load_sample_data=False, test_key=TEST_KEY, static_dir=dist)
    with TestClient(app) as client:
        yield client


def test_the_root_and_any_page_address_return_the_app(web):
    for path in ("/", "/deals/3", "/organizations"):
        response = web.get(path)
        assert response.status_code == 200
        assert response.text == "<html>the app</html>"


def test_a_built_file_returns_itself(web):
    response = web.get("/assets/app.js")
    assert response.text == "console.log('app')"


def test_an_unknown_api_path_is_a_json_404_not_the_page(web):
    for path in ("/api/nothing", "/api"):
        response = web.get(path)
        assert response.status_code == 404
        assert response.json()["detail"] == "Not found."
        assert response.json()["code"] == "no_such_path"


def test_it_cannot_read_outside_the_built_folder(web):
    assert web.get("/../secret.txt").text == "<html>the app</html>"
    assert web.get("/%2e%2e/secret.txt").text == "<html>the app</html>"


def test_health_and_the_api_still_work_beside_it(web):
    assert web.get("/api/health").json() == {"status": "ok"}
    assert web.get("/api/organizations").status_code == 401


def test_without_a_built_frontend_there_is_no_page(client):
    assert client.get("/").status_code == 404
