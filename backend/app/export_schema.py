"""Écrit le schéma OpenAPI sur la sortie standard, sans démarrer le serveur."""

import json

from .config import load_settings
from .main import create_app

if __name__ == "__main__":
    print(json.dumps(create_app(load_settings()).openapi(), ensure_ascii=False))
