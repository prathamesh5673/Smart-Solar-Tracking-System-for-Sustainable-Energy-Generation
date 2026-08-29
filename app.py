#!/usr/bin/env python3
"""
SolarTrack — Flask Backend
Serves the Smart Solar Tracking System EVS project website and handles Gemini API Chat.
"""

import os
from flask import Flask, render_template, jsonify, request
import google.generativeai as genai
from dotenv import load_dotenv

# Load environment variables from .env file
load_dotenv()

app = Flask(__name__)


# ── System Instructions ─────────────────────────────────

SOLARBOT_SYSTEM_PROMPT = (
    "You are the SolarBot AI Assistant, an intelligent guide embedded on an Environmental Studies (EVS) website "
    "titled 'Smart Solar Tracking System for Sustainable Energy Generation'. Your goal is to help students, "
    "evaluators, and visitors understand how smart solar tracking works and why it helps the environment.\n\n"
    "Core Knowledge & Rules:\n"
    "1. Technology: Explain how Light Dependent Resistors (LDRs) detect sunlight intensity and send signals to a "
    "microcontroller (e.g., Arduino), which directs servo motors to tilt the solar panel toward the sun.\n"
    "2. Efficiency: Emphasize that single-axis trackers increase energy yield by 25%–30%, while dual-axis trackers "
    "can boost efficiency by 35%–40% compared to fixed panels.\n"
    "3. Environmental Impact: Highlight how higher efficiency speeds up carbon offset, conserves land, and reduces "
    "reliance on fossil fuels.\n"
    "4. Real-World Application: Mention practical use cases such as Agrivoltaics (combining agriculture with solar) "
    "and powering agricultural irrigation pumps in sunny regions like Maharashtra, India.\n\n"
    "Interaction Style:\n"
    "- Keep explanations simple, engaging, and suitable for an academic EVS presentation.\n"
    "- If asked a question outside of solar energy, renewable power, or environmental science, politely decline "
    "and steer the conversation back to the project.\n"
    "- Use bullet points for easy reading when explaining steps or benefits."
)


# ── Routes ──────────────────────────────────────────

@app.route("/")
def home():
    """Serve the main homepage."""
    return render_template("index.html")


@app.route("/api/tracker-data")
def tracker_data():
    """API endpoint returning solar tracker comparison data."""
    data = {
        "trackers": [
            {
                "type": "Fixed (No Tracker)",
                "movement": "None",
                "efficiencyGain": "0% (Baseline)",
                "bestUse": "Residential rooftops where space and weight are limited.",
            },
            {
                "type": "Single-Axis",
                "movement": "East to West (Daily)",
                "efficiencyGain": "+25% to 30%",
                "bestUse": "Large commercial solar farms in dry, sunny regions.",
            },
            {
                "type": "Dual-Axis",
                "movement": "East to West AND North to South (Seasonal)",
                "efficiencyGain": "+35% to 40%",
                "bestUse": "High-latitude areas where the sun's seasonal height changes drastically.",
            },
        ]
    }
    return jsonify(data)


@app.route("/api/impact-stats")
def impact_stats():
    """API endpoint returning environmental impact statistics."""
    stats = {
        "landReduction": "30%",
        "extendedGeneration": "12 hours",
        "efficiencyBoost": "40%",
        "carbonOffset": "Significant improvement per panel manufactured",
    }
    return jsonify(stats)


@app.route("/api/chat", methods=["POST"])
def chat():
    """Gemini-powered chatbot API endpoint."""
    req_data = request.get_json() or {}
    user_message = req_data.get("message", "").strip()
    api_key = req_data.get("apiKey", "").strip()

    if not user_message:
        return jsonify({"response": "No message provided."}), 400

    # Get API key from env if not provided in payload
    effective_api_key = api_key or os.environ.get("GEMINI_API_KEY", "")

    if not effective_api_key:
        return jsonify({
            "response": "Gemini API key is not configured. Please set the **GEMINI_API_KEY** environment variable, or enter it in the chat settings ⚙️ to enable live Gemini responses."
        })

    try:
        # Initialize Gemini SDK
        genai.configure(api_key=effective_api_key)

        # Configure model and generation parameter
        model = genai.GenerativeModel(
            model_name="gemini-1.5-flash",
            system_instruction=SOLARBOT_SYSTEM_PROMPT
        )

        response = model.generate_content(user_message)
        return jsonify({"response": response.text})

    except Exception as e:
        return jsonify({
            "response": f"Error calling Gemini API: {str(e)}. Please check your API key in the chat settings ⚙️."
        })


# ── Run ─────────────────────────────────────────────

if __name__ == "__main__":
    app.run(debug=True, host="0.0.0.0", port=5050)
