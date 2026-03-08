# from fastapi import FastAPI
# from fastapi.middleware.cors import CORSMiddleware
# from pydantic import BaseModel
# from rag_engine import get_question, fake_embedding, score_user_prompt
# from config import PICKLE_PATH
# import pickle
# import pandas as pd
# import random


# # ------------------------------
# # Load DataFrame on startup
# # ------------------------------
# print("Loading dataset from:", PICKLE_PATH)

# with open(PICKLE_PATH, "rb") as f:
#     df = pickle.load(f)

# # Convert numpy arrays → lists (FastAPI JSON-safe)
# df["embeddings"] = df["embeddings"].apply(lambda x: x.tolist())


# # ------------------------------
# # FastAPI App
# # ------------------------------
# app = FastAPI(title="AI Prompt Writing Game Backend", version="1.0")

# # Enable CORS
# app.add_middleware(
#     CORSMiddleware,
#     allow_origins=[
#         "http://127.0.0.1:5500",
#         "http://localhost:5500",
#         "*"
#     ],
#     allow_credentials=True,
#     allow_methods=["*"],
#     allow_headers=["*"],
# )


# # ------------------------------
# # Request Model
# # ------------------------------
# class PromptRequest(BaseModel):
#     domain: str
#     subdomain: str = None
#     level: str = None
#     user_prompt: str = None
#     ideal_embedding: list = None       # comes from frontend
#     ideal_answer: str = None           # comes from frontend


# # ------------------------------
# # ENDPOINTS
# # ------------------------------

# @app.get("/domains")
# def api_domains():
#     return sorted(df["Domain"].unique().tolist())


# @app.post("/subdomains")
# def api_subdomains(req: PromptRequest):
#     filtered = df[df["Domain"].str.lower() == req.domain.lower()]
#     return sorted(filtered["Subdomain"].unique().tolist())


# @app.post("/levels")
# def api_levels(req: PromptRequest):
#     filtered = df[
#         (df["Domain"].str.lower() == req.domain.lower()) &
#         (df["Subdomain"].str.lower() == req.subdomain.lower())
#     ]
#     return sorted(filtered["Level"].unique().tolist())


# # ------------------------------
# # Get Question Endpoint
# # ------------------------------
# @app.post("/question")
# def api_question(req: PromptRequest):
#     return get_question(req.domain, req.subdomain, req.level)


# # ------------------------------
# # GENERATE REWARDS
# # ------------------------------
# def generate_reward(score: float):
#     """Generate appreciation rewards for scores above 5.0"""
#     if score < 5.0:
#         return None
    
#     rewards = [
#         {"type": "badge", "name": "🏆 Excellence Badge", "message": "Outstanding prompt! You've achieved excellence!"},
#         {"type": "badge", "name": "⭐ Star Performer", "message": "Fantastic work! You're a star!"},
#         {"type": "badge", "name": "🎯 Perfect Aim", "message": "Bullseye! Your prompt hit the target!"},
#         {"type": "achievement", "name": "🔥 On Fire", "message": "You're on fire! Keep up the momentum!"},
#         {"type": "achievement", "name": "💪 Master Prompt Writer", "message": "You're becoming a prompt writing master!"},
#         {"type": "achievement", "name": "🚀 Soaring High", "message": "Your skills are soaring to new heights!"},
#         {"type": "bonus", "name": "✨ Bonus Points", "message": "You've unlocked bonus points! +50 XP", "xp": 50},
#         {"type": "bonus", "name": "💎 Rare Drop", "message": "Rare drop obtained! +100 XP", "xp": 100},
#     ]
    
#     return random.choice(rewards)


# # ------------------------------
# # SCORE Endpoint
# # ------------------------------
# @app.post("/score")
# def api_score(req: PromptRequest):

#     # Generate fake embedding for now
#     user_emb = fake_embedding(req.user_prompt)

#     # Score similarity
#     score = score_user_prompt(user_emb, req.ideal_embedding)
    
#     # Generate reward if score is above 5.0
#     reward = generate_reward(score)

#     return {
#         "rag_prompt": req.ideal_answer,   # FIXED
#         "score": score,
#         "reward": reward
#     }


# # # ------------------------------
# # # Manual run (optional)
# # # ------------------------------
# # if __name__ == "__main__":
# #     import uvicorn
# #     uvicorn.run(app, host="127.0.0.1", port=8000, reload=True)


# @app.get("/")
# def root():
#     return {"status": "Prompt Game backend running"}

# # Example API
# @app.post("/generate")
# def generate_prompt(data: dict):
#     return {"result": "ok"}

# if __name__ == "__main__":
#     import uvicorn
#     port = int(os.environ.get("PORT", 8080))
#     uvicorn.run(app, host="0.0.0.0", port=port)




from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from rag_engine import (
    get_question,
    get_real_embedding,
    score_user_prompt,
    get_domains,
    get_subdomains,
    get_levels
)
import random
import os

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

class PromptRequest(BaseModel):
    domain: str | None = None
    subdomain: str | None = None
    level: str | None = None
    user_prompt: str | None = None
    ideal_embedding: list | None = None
    ideal_answer: str | None = None

@app.get("/")
def root():
    return {"status": "Prompt Game backend running"}

@app.get("/domains")
def api_domains():
    return get_domains()

@app.post("/subdomains")
def api_subdomains(req: PromptRequest):
    return get_subdomains(req.domain)

@app.post("/levels")
def api_levels(req: PromptRequest):
    return get_levels(req.domain, req.subdomain)

@app.post("/question")
def api_question(req: PromptRequest):
    return get_question(req.domain, req.subdomain, req.level)

@app.post("/score")
def api_score(req: PromptRequest):
    user_emb = get_real_embedding(req.user_prompt)
    score = score_user_prompt(user_emb, req.ideal_embedding, req.user_prompt) 
    return {
        "score": score,
        "rag_prompt": req.ideal_answer if score > 0 else "Invalid or irrelevant prompt."
    }

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)