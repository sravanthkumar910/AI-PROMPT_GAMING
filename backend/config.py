import os

# backend folder path
BACKEND_DIR = os.path.dirname(os.path.abspath(__file__))

# project root folder path
ROOT_DIR = os.path.dirname(BACKEND_DIR)

# path to pickle stored in root directory
PICKLE_PATH = os.path.join(ROOT_DIR, "prompt_game_embeddings.pkl")
