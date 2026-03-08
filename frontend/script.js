const API_BASE = "https://ai-prompt-game-deployment-214093758404.asia-south1.run.app"; // Backend URL

let currentHint = "";
let lastQuestionData = null;

// -------------------------------------------------------
// LOAD DOMAINS ON PAGE START
// -------------------------------------------------------
window.onload = async function () {
    try {
        let response = await fetch(`${API_BASE}/domains`);
        let domains = await response.json();

        let domainSelect = document.getElementById("domainSelect");
        domainSelect.innerHTML = "";

        domains.forEach(d => {
            let opt = document.createElement("option");
            opt.value = d;
            opt.textContent = d;
            domainSelect.appendChild(opt);
        });

        await loadSubdomains();
    } catch (err) {
        console.error("Error loading domains:", err);
        alert("Cannot load domains — check backend.");
    }
};

// -------------------------------------------------------
// LOAD SUBDOMAINS WHEN DOMAIN CHANGES
// -------------------------------------------------------
document.getElementById("domainSelect").addEventListener("change", loadSubdomains);

async function loadSubdomains() {
    let domain = document.getElementById("domainSelect").value;

    let response = await fetch(`${API_BASE}/subdomains`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ domain })
    });

    let subdomains = await response.json();

    let subdomainSelect = document.getElementById("subdomainSelect");
    subdomainSelect.innerHTML = "";

    subdomains.forEach(s => {
        let opt = document.createElement("option");
        opt.value = s;
        opt.textContent = s;
        subdomainSelect.appendChild(opt);
    });

    await loadLevels();
}

// -------------------------------------------------------
// LOAD LEVELS WHEN SUBDOMAIN CHANGES
// -------------------------------------------------------
document.getElementById("subdomainSelect").addEventListener("change", loadLevels);

async function loadLevels() {
    let reqBody = {
        domain: document.getElementById("domainSelect").value,
        subdomain: document.getElementById("subdomainSelect").value
    };

    let response = await fetch(`${API_BASE}/levels`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(reqBody)
    });

    let levels = await response.json();

    let levelSelect = document.getElementById("levelSelect");
    levelSelect.innerHTML = "";

    levels.forEach(level => {
        let opt = document.createElement("option");
        opt.value = level;
        opt.textContent = level;
        levelSelect.appendChild(opt);
    });
}

// -------------------------------------------------------
// LOAD QUESTION
// -------------------------------------------------------
async function loadQuestion() {
    let reqBody = {
        domain: document.getElementById("domainSelect").value,
        subdomain: document.getElementById("subdomainSelect").value,
        level: document.getElementById("levelSelect").value
    };

    try {
        let response = await fetch(`${API_BASE}/question`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(reqBody)
        });

        if (!response.ok) {
            throw new Error(`Server returned ${response.status}`);
        }

        lastQuestionData = await response.json();
        console.log("Question received:", lastQuestionData);

        // Show question and store hint & ideal values
        document.getElementById("questionText").textContent = lastQuestionData.question || "No question returned";
        currentHint = lastQuestionData.hint || "";
        // Ensure ideal fields exist
        if (!lastQuestionData.ideal_embedding) {
            console.warn("Question response missing ideal_embedding:", lastQuestionData);
        }
        if (!lastQuestionData.ideal_answer && !lastQuestionData.ideal_prompt) {
            console.warn("Question response missing ideal_answer/ideal_prompt:", lastQuestionData);
        }

        // Support both keys if backend used 'ideal_prompt' previously
        if (!lastQuestionData.ideal_answer && lastQuestionData.ideal_prompt) {
            lastQuestionData.ideal_answer = lastQuestionData.ideal_prompt;
        }

        document.getElementById("hintBox").textContent = "";
        document.getElementById("ragOutput").textContent = "";
        document.getElementById("scoreOutput").textContent = "";

    } catch (err) {
        console.error("Error loading question:", err);
        alert("Error loading question. Check backend logs.");
    }
}

// -------------------------------------------------------
// SHOW HINT
// -------------------------------------------------------
function showHint() {
    document.getElementById("hintBox").textContent = currentHint || "No hint available.";
}

// -------------------------------------------------------
// SUBMIT USER PROMPT (FIXED VERSION)
// -------------------------------------------------------
async function submitPrompt() {
    let userPrompt = document.getElementById("userPrompt").value.trim();

    if (!userPrompt) {
        alert("Please write your prompt first.");
        return;
    }

    if (!lastQuestionData) {
        alert("Please start the game and load a question first.");
        return;
    }

    // Grab the ideal embedding and answer from the loaded question
    // Use ideal_embedding (backend key) and ideal_answer (backend key)
    let idealEmbedding = lastQuestionData.ideal_embedding || lastQuestionData.embedding;
    let idealAnswer = lastQuestionData.ideal_answer || lastQuestionData.ideal_prompt || lastQuestionData["Ideal Prompt Answer"];

    if (!idealEmbedding) {
        alert("Question does not include an embedding. Cannot score.");
        console.error("Missing idealEmbedding in lastQuestionData:", lastQuestionData);
        return;
    }

    // Build request body exactly matching backend PromptRequest
    let reqBody = {
        domain: document.getElementById("domainSelect").value,
        subdomain: document.getElementById("subdomainSelect").value,
        level: document.getElementById("levelSelect").value,
        user_prompt: userPrompt,
        ideal_embedding: idealEmbedding,
        ideal_answer: idealAnswer
    };

    console.log("Submitting score request:", reqBody);

    try {
        let response = await fetch(`${API_BASE}/score`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(reqBody)
        });

        if (!response.ok) {
            // show backend response text for easier debugging
            let txt = await response.text();
            console.error("Score endpoint error:", response.status, txt);
            throw new Error("Server error while scoring: " + response.status);
        }

        let data = await response.json();

        document.getElementById("ragOutput").textContent = data.rag_prompt || "";
        document.getElementById("scoreOutput").textContent = data.score ?? "";
        
        // Display reward if score is above 5.0
        if (data.reward) {
            displayReward(data.reward, data.score);
        }

    } catch (err) {
        console.error("Submit prompt error:", err);
        alert("Error scoring prompt. Check backend logs.");
    }
}

// -------------------------------------------------------
// DISPLAY REWARD ANIMATION
// -------------------------------------------------------
function displayReward(reward, score) {
    // Create reward container
    const rewardContainer = document.createElement("div");
    rewardContainer.className = "reward-container";
    rewardContainer.id = "reward-popup";
    
    // Build HTML based on reward type
    let htmlContent = `
        <div class="reward-content">
            <div class="reward-header">${reward.name}</div>
            <div class="reward-message">${reward.message}</div>
            <div class="reward-score">Score: ${score.toFixed(2)}/10</div>
    `;
    
    if (reward.xp) {
        htmlContent += `<div class="reward-xp">+${reward.xp} XP</div>`;
    }
    
    htmlContent += `</div>`;
    rewardContainer.innerHTML = htmlContent;
    
    // Add to page
    document.body.appendChild(rewardContainer);
    
    // Add animation class
    setTimeout(() => {
        rewardContainer.classList.add("show");
    }, 10);
    
    // Auto-remove after 4 seconds
    setTimeout(() => {
        rewardContainer.classList.remove("show");
        setTimeout(() => {
            rewardContainer.remove();
        }, 500);
    }, 4000);
}

// -------------------------------------------------------
// CONFETTI EFFECT (BONUS)
// -------------------------------------------------------
function createConfetti() {
    const confettiCount = 30;
    const colors = ['#FF6B6B', '#4ECDC4', '#45B7D1', '#FFA07A', '#FFD700', '#98D8C8'];
    
    for (let i = 0; i < confettiCount; i++) {
        const confetti = document.createElement('div');
        confetti.className = 'confetti';
        confetti.style.left = Math.random() * 100 + '%';
        confetti.style.backgroundColor = colors[Math.floor(Math.random() * colors.length)];
        confetti.style.delay = Math.random() * 0.3 + 's';
        document.body.appendChild(confetti);
        
        setTimeout(() => confetti.remove(), 2500);
    }
}
