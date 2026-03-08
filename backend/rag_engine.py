# import numpy as np
# import pandas as pd
# from sklearn.metrics.pairwise import cosine_similarity
# import pickle
# import os


# # ---------------------------------------
# # LOAD DATAFRAME + EMBEDDINGS FROM PKL
# # ---------------------------------------

# ROOT_PATH = os.path.dirname(os.path.dirname(__file__))  # project root
# PKL_PATH = os.path.join(ROOT_PATH, "prompt_game_embeddings.pkl")

# print("Loading dataset from:", PKL_PATH)

# with open(PKL_PATH, "rb") as f:
#     data = pickle.load(f)

# # Convert embeddings column to numpy arrays
# data["embeddings"] = data["embeddings"].apply(lambda x: np.array(x))

# # Detect actual embedding vector dimension
# EMBED_DIM = data["embeddings"].iloc[0].shape[0]


# # ---------------------------------------
# # FAKE EMBEDDING (TEMPORARY)
# # ---------------------------------------
# def fake_embedding(prompt: str):
#     """
#     TEMPORARY simplified fake embedding model.
#     Now matches dataset embedding dimensions.
#     """
#     np.random.seed(len(prompt))
#     return np.random.randn(EMBED_DIM)


# # ---------------------------------------
# # SCORE USER PROMPT SIMILARITY
# # ---------------------------------------
# def score_user_prompt(user_embedding, ideal_embedding):
#     user_vec = np.array(user_embedding).reshape(1, -1)
#     ideal_vec = np.array(ideal_embedding).reshape(1, -1)

#     similarity = cosine_similarity(user_vec, ideal_vec)[0][0]

#     normalized = ((similarity + 1) / 2) * 10
#     return round(normalized, 2)


# # ---------------------------------------
# # GET QUESTION BASED ON DOMAIN + SUBDOMAIN + LEVEL
# # ---------------------------------------
# def get_question(domain, subdomain, level):
#     df_filtered = data[
#         (data["Domain"].str.lower() == domain.lower()) &
#         (data["Subdomain"].str.lower() == subdomain.lower()) &
#         (data["Level"].str.lower() == level.lower())
#     ]

#     if df_filtered.empty:
#         return {"error": "No question found for this selection."}

#     row = df_filtered.sample(1).iloc[0]

#     return {
#         "question": row["Question"],
#         "hint": row["Hint"],
#         "ideal_embedding": row["embeddings"].tolist(),
#         "ideal_answer": row["Ideal Prompt Answer"]
#     }



import numpy as np
import pandas as pd
from sklearn.metrics.pairwise import cosine_similarity
from sentence_transformers import SentenceTransformer
import pickle
import os

# 1. Initialize Real AI Model
# This model ensures that 'A cat' is similar to 'Feline', while 'asdfg' is 0.
model = SentenceTransformer('all-MiniLM-L6-v2')

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
PKL_PATH = os.path.join(BASE_DIR, "prompt_game_embeddings.pkl")

_data = None

# ---------------------------------------
# LAZY LOAD DATA (VERY IMPORTANT)
# ---------------------------------------
def load_data():
    """Returns ONLY the dataframe to prevent unpacking errors."""
    global _data
    if _data is None:
        if not os.path.exists(PKL_PATH):
            raise FileNotFoundError(f"PKL file not found at {PKL_PATH}")
        with open(PKL_PATH, "rb") as f:
            _data = pickle.load(f)

        _data["embeddings"] = _data["embeddings"].apply(lambda x: np.array(x))
    return _data

def get_real_embedding(prompt: str):
    """Generates a real semantic vector."""
    if not prompt or len(prompt.strip()) < 3:
        return np.zeros(384)
    return model.encode(prompt)

def score_user_prompt(user_embedding, ideal_embedding, user_prompt):
    """Calculates similarity and applies 0-score guardrails."""
    # Guardrail: Check for gibberish
    words = user_prompt.split()
    if len(words) < 2 or any(len(word) > 20 for word in words):
        return 0.0

    user_vec = np.array(user_embedding).reshape(1, -1)
    ideal_vec = np.array(ideal_embedding).reshape(1, -1)

    # Calculate Cosine Similarity
    similarity = cosine_similarity(user_vec, ideal_vec)[0][0]
    
    # Domain Guardrail: If similarity is lower than 30%, it's unrelated noise
    if similarity < 0.30:
        return 0.0

    return round(float(similarity * 10), 2)

# ---------------------------------------
# GET QUESTION
# ---------------------------------------
def get_question(domain, subdomain, level):
    data = load_data()
    df_filtered = data[
        (data["Domain"].str.lower() == domain.lower()) &
        (data["Subdomain"].str.lower() == subdomain.lower()) &
        (data["Level"].str.lower() == level.lower())
    ]
    if df_filtered.empty:
        return {"error": "No data found"}
    
    row = df_filtered.sample(1).iloc[0]
    return {
        "question": row["Question"],
        "hint": row["Hint"],
        "ideal_embedding": row["embeddings"].tolist(),
        "ideal_answer": row.get("Ideal Prompt Answer") or row.get("ideal_prompt") or "N/A"
    }


def get_domains():
    data = load_data() # Corrected: No extra variables
    return sorted(data["Domain"].unique().tolist())

def get_subdomains(domain):
    if not domain: return []
    data = load_data()
    filtered = data[data["Domain"].str.lower() == domain.lower()]
    return sorted(filtered["Subdomain"].unique().tolist())

def get_levels(domain, subdomain):
    if not domain or not subdomain: return []
    data = load_data()
    filtered = data[
        (data["Domain"].str.lower() == domain.lower()) &
        (data["Subdomain"].str.lower() == subdomain.lower())
    ]
    return sorted(filtered["Level"].unique().tolist())
