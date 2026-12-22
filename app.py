"""AgroAid server: the AgroBot chat endpoint, plus the built React app.

    pip install -r requirements.txt
    set GEMINI_API_KEY=...        (PowerShell: $env:GEMINI_API_KEY = "...")
    python app.py

The website also works without this server: AgroBot then answers from its offline guide.
"""
import json
import os
import urllib.error
import urllib.request
from pathlib import Path

from flask import Flask, jsonify, request, send_from_directory
from werkzeug.exceptions import NotFound

DIST = Path(__file__).resolve().parent / "frontend" / "dist"
MODEL = os.environ.get("GEMINI_MODEL", "gemini-flash-latest")
URL = f"https://generativelanguage.googleapis.com/v1beta/models/{MODEL}:generateContent"
INSTRUCTIONS = (
    "You are AgroBot, a farming assistant for growers in India. Answer in the language of the question, "
    "in short plain sentences, at most 150 words. Start list items with '• ' and use no other formatting. "
    "Only answer farming questions. When you name a pesticide give the label dose and tell the grower to follow "
    "the label. If you are not sure, say so and suggest the local Krishi Vigyan Kendra or the Kisan Call Centre, 1800-180-1551."
)

app = Flask(__name__, static_folder=None)
app.config["MAX_CONTENT_LENGTH"] = 64 * 1024


def ask_gemini(key, message, history):
    turns = [
        {"role": "user" if turn.get("from") == "you" else "model", "parts": [{"text": str(turn.get("text", ""))[:2000]}]}
        for turn in history[-8:]
        if isinstance(turn, dict)
    ]
    body = {
        "systemInstruction": {"parts": [{"text": INSTRUCTIONS}]},
        "contents": [*turns, {"role": "user", "parts": [{"text": message}]}],
    }
    req = urllib.request.Request(
        URL,
        data=json.dumps(body).encode(),
        headers={"Content-Type": "application/json", "x-goog-api-key": key},
    )
    with urllib.request.urlopen(req, timeout=25) as res:
        data = json.load(res)
    parts = data["candidates"][0]["content"]["parts"]
    return "".join(part.get("text", "") for part in parts).replace("**", "").strip()


@app.post("/api/chat")
def chat():
    data = request.get_json(silent=True)
    message = data.get("message") if isinstance(data, dict) else None
    if not isinstance(message, str) or not message.strip():
        return jsonify(error="Send a message."), 400
    key = os.environ.get("GEMINI_API_KEY")
    if not key:
        return jsonify(error="GEMINI_API_KEY is not set."), 503
    history = data.get("history")
    try:
        reply = ask_gemini(key, message.strip()[:2000], history if isinstance(history, list) else [])
    except (urllib.error.URLError, TimeoutError, KeyError, IndexError, ValueError) as error:
        app.logger.warning("Gemini request failed: %s", error)
        return jsonify(error="The assistant is not available."), 502
    return jsonify(reply=reply)


@app.get("/")
@app.get("/<path:path>")
def site(path="index.html"):
    try:
        return send_from_directory(DIST, path)
    except NotFound:
        # /crop, /soil and the other pages are drawn by React; missing files stay a 404
        if "." in path.rsplit("/", 1)[-1] or path.startswith("api/"):
            raise
        return send_from_directory(DIST, "index.html")


if __name__ == "__main__":
    app.run(host="127.0.0.1", port=int(os.environ.get("PORT", 5500)))
