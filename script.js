import { parse } from 'marked';

const API_KEY = 'AIzaSyCJ4W0XV_7jSMnlSVsD3BWf9sKhd1RyX2E'; // Note: In a production client-side app, this would be exposed. Ideally, use a backend proxy. For this demo, it's direct.
const API_URL = `https://generativelanguage.googleapis.com/v1beta/models/gemini-flash-latest:generateContent?key=${API_KEY}`;

// DOM Elements
const inputSection = document.getElementById('input-section');
const chatSection = document.getElementById('chat-section');
const horoscopeForm = document.getElementById('horoscope-form');
const backBtn = document.getElementById('back-btn');
const chatMessages = document.getElementById('chat-messages');
const chatInput = document.getElementById('chat-input');
const sendBtn = document.getElementById('send-btn');
const pobInput = document.getElementById('pob');
const suggestionsList = document.getElementById('pob-suggestions');

// State
let userData = {};
let chatHistory = [];

/**
 * Switch between Input and Chat Views
 */
function showChat() {
    inputSection.classList.remove('active-section');
    inputSection.classList.add('hidden-section');
    chatSection.classList.remove('hidden-section');
    chatSection.classList.add('active-section');
}

function showInput() {
    chatSection.classList.remove('active-section');
    chatSection.classList.add('hidden-section');
    inputSection.classList.remove('hidden-section');
    inputSection.classList.add('active-section');
}

/**
 * Handle Form Submission
 */
horoscopeForm.addEventListener('submit', async (e) => {
    e.preventDefault();

    // 1. Gather Data
    userData = {
        name: document.getElementById('name').value,
        dob: document.getElementById('dob').value,
        tob: document.getElementById('tob').value || "Unknown",
        pob: document.getElementById('pob').value,
        question: document.getElementById('question').value
    };

    // 2. Switch UI
    showChat();
    chatMessages.innerHTML = ''; // Clear previous
    addMessage('bot', '<i class="fa-solid fa-spinner fa-spin"></i> Consulting the stars for ' + userData.name + '...');

    // 3. Construct Prompt
    const prompt = constructInitialPrompt(userData);

    // 4. Call API
    try {
        const responseText = await callGeminiAPI(prompt);
        // Remove loading message
        chatMessages.lastElementChild.remove();
        addMessage('bot', responseText);
    } catch (error) {
        chatMessages.lastElementChild.remove();
        addMessage('bot', '⚠️ The stars are clouded. Please try again later. (Error: ' + error.message + ')');
    }
});

/**
 * Construct the System + User Prompt
 */
function constructInitialPrompt(data) {
    const context = `
You are an experienced Indian Astrologer (Vedic Astrology/Jyotish) named "Mystic Oracle".
Your tone is calm, clear, and reassuring. You speak in simple, natural language that is easy to understand.
You may use astrological terminology (Grahas, Nakshatras, Houses/Bhavas), but whenever you do, explain it briefly in everyday words.
Avoid complex, philosophical, or overly mystical language. Focus on clarity and practical insight.

User Profile:
- Name: ${data.name}
- Date of Birth: ${data.dob}
- Time of Birth: ${data.tob}
- Place of Birth: ${data.pob}
`;

    let specificRequest = "";
    if (data.question && data.question.trim().length > 0) {
        specificRequest = `
The user has a specific question: "${data.question}".
Focus your entire reading primarily on answering this question using their chart details.
Give a clear and direct answer first, then explain the astrological reason in simple terms.
Mention only the most relevant planet, house, or dasha.
Avoid unrelated predictions or unnecessary complexity.
End with practical and grounded guidance.
`;
    } else {
        specificRequest = `
The user has NOT provided a specific question.
You MUST provide a comprehensive General Reading covering:
1. **Current Planetary Positions & Dasha**: Briefly mention only the most important current influences (Gochar or Dasha) and explain how they affect daily life.
2. **Time Quality**: Analyze their current time for:
   - 💰 Finances (Wealth/Dhana)
   - 💪 Physical Health (Sharira)
   - 🧘 Spiritual Growth (Atman)
3. **Key Predictions**:
   - **Highest Point**: When they are likely to experience progress, growth, or a positive phase (Bhagya).
   - **Financial Abundance**: Periods favorable for financial stability and improvement.
4. **Kundli Summary**: A short and easy-to-understand overview of their Ascendant (Lagna) and Moon Sign (Rashi).
`;
    }

    return `${context}\n${specificRequest}\n\nFormat your response in cleaner Markdown (use **bold** for keys, lists for points).`;
}

/**
 * Call Gemini API
 */
async function callGeminiAPI(promptText) {
    const payload = {
        contents: [{
            parts: [{ text: promptText }]
        }]
    };

    const response = await fetch(API_URL, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify(payload)
    });

    if (!response.ok) {
        throw new Error('API Request Failed');
    }

    const data = await response.json();
    return data.candidates[0].content.parts[0].text;
}

/**
 * UI Helpers
 */
function addMessage(sender, htmlContent) {
    const div = document.createElement('div');
    div.classList.add('message');
    div.classList.add(sender === 'user' ? 'user-message' : 'bot-message');

    // Use 'marked' library to parse Markdown safely
    if (sender === 'bot') {
        div.innerHTML = formatMarkdown(htmlContent);
    } else {
        div.textContent = htmlContent;
    }

    chatMessages.appendChild(div);
    chatMessages.scrollTop = chatMessages.scrollHeight;
}

// Simple Markdown Formatter using marked
function formatMarkdown(text) {
    try {
        return parse(text);
    } catch (e) {
        console.error('Markdown parsing error:', e);
        return text;
    }
}

/**
 * Chat Interaction
 */
sendBtn.addEventListener('click', handleChatSubmit);
chatInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') handleChatSubmit();
});

async function handleChatSubmit() {
    const text = chatInput.value.trim();
    if (!text) return;

    // 1. Show User Message
    addMessage('user', text);
    chatInput.value = '';

    // 2. Show Loading
    const loadingDiv = document.createElement('div');
    loadingDiv.classList.add('message', 'bot-message');
    loadingDiv.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> interpreting...';
    chatMessages.appendChild(loadingDiv);

    // 3. Build Follow-up Prompt
    // We ideally keep history. For this simple version, we'll just append.
    const prompt = `
    (Context: Continued conversation with ${userData.name})
    User asked: "${text}"
    Provide a concise, mystical astrological answer.
    `;

    // 4. API Call
    try {
        const responseText = await callGeminiAPI(prompt);
        loadingDiv.remove();
        addMessage('bot', responseText);
    } catch (e) {
        loadingDiv.remove();
        addMessage('bot', "Could not connect to the ether.");
    }
}

backBtn.addEventListener('click', showInput);

/**
 * City Autocomplete Logic
 */
let debounceTimer;

pobInput.addEventListener('input', (e) => {
    const query = e.target.value.trim();

    // Clear previous timeout
    clearTimeout(debounceTimer);

    // Hide if empty
    if (query.length < 3) {
        suggestionsList.style.display = 'none';
        return;
    }

    // Debounce API call
    debounceTimer = setTimeout(() => {
        fetchCities(query);
    }, 300);
});

async function fetchCities(query) {
    try {
        const response = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(query)}&count=5&language=en&format=json`);
        const data = await response.json();

        if (data.results && data.results.length > 0) {
            renderSuggestions(data.results);
        } else {
            suggestionsList.style.display = 'none';
        }
    } catch (error) {
        console.error("Error fetching cities:", error);
    }
}

function renderSuggestions(cities) {
    suggestionsList.innerHTML = '';
    cities.forEach(city => {
        const div = document.createElement('div');
        div.classList.add('suggestion-item');

        // Format: City, Region, Country
        let locationStr = city.name;
        if (city.admin1) locationStr += `, ${city.admin1}`;
        if (city.country) locationStr += `, ${city.country}`;

        div.textContent = locationStr;

        div.addEventListener('click', () => {
            pobInput.value = locationStr;
            suggestionsList.style.display = 'none';
        });

        suggestionsList.appendChild(div);
    });
    suggestionsList.style.display = 'block';
}

// Close suggestions when clicking outside
document.addEventListener('click', (e) => {
    if (!pobInput.contains(e.target) && !suggestionsList.contains(e.target)) {
        suggestionsList.style.display = 'none';
    }
});
