# AI Prompt Writing Game - Prompt Guild

A React-based gamified prompt writing platform with backend integration using FastAPI.

## Setup Instructions

### Prerequisites
- Node.js (v16+)
- Python 3.8+
- npm or yarn

### Installation

1. **Install Frontend Dependencies**
```bash
npm install
```

2. **Build the Frontend (Optional)**
```bash
npm run build
```

### Running the Application

**Terminal 1 - Start the Backend:**
```bash
cd backend
pip install -r requirements.txt
uvicorn app:app --reload
```

**Terminal 2 - Start the Frontend Dev Server:**
```bash
npm run dev
```

Then open `http://localhost:5173` in your browser.

## Features

✨ **Gamified Prompt Writing**
- Domain/Subdomain/Level selection
- Real-time prompt scoring
- XP and token rewards
- Level progression system

🏆 **Reward System**
- Random appreciation rewards for scores > 5.0
- Achievement badges and bonuses
- XP progression tracking
- Token economy

📊 **Game Interface**
- Futuristic dark UI with Tailwind CSS
- Smooth animations with Framer Motion
- Real-time feedback and scoring
- Prompt history tracking

🎯 **Backend Integration**
- FastAPI-based REST API
- Vector embeddings for scoring
- RAG pipeline integration
- CORS enabled for frontend communication

## Architecture

### Frontend (React + Vite)
- **Components**: Single-file `App.jsx` with full functionality
- **Styling**: Tailwind CSS with dark theme
- **Animations**: Framer Motion for smooth transitions
- **Icons**: Lucide React

### Backend (FastAPI)
- **Endpoints**:
  - `GET /domains` - List all domains
  - `POST /subdomains` - Get subdomains for domain
  - `POST /levels` - Get levels for subdomain
  - `POST /question` - Load a question
  - `POST /score` - Score user prompt and generate rewards

## Environment Variables

Create a `.env` file in the root if needed for customization:
```
VITE_API_BASE=http://127.0.0.1:8000
```

## Technologies Used

- **React 18** - UI framework
- **Vite** - Build tool
- **Tailwind CSS** - Styling
- **Framer Motion** - Animations
- **Lucide React** - Icons
- **FastAPI** - Backend framework

## Customization

### Adjust Scoring Logic
Modify the scoring calculations in `src/App.jsx` in the `submitPrompt` function.

### Change Reward Thresholds
Edit reward logic in `backend/app.py` in the `generate_reward` function.

### Customize UI
All styling uses Tailwind utility classes in `src/App.jsx`. Colors are customizable in `tailwind.config.js`.

## Troubleshooting

**Backend Connection Issues:**
- Ensure backend is running on port 8000
- Check CORS configuration in `backend/app.py`
- Verify all required columns in the dataset pickle file

**Styling Issues:**
- Clear node_modules and reinstall if Tailwind isn't loading
- Run `npm run build` to verify CSS generation

## License

ISC
