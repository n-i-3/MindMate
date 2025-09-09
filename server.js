// server.js
const express = require('express');
const axios = require('axios');
const cors = require('cors');
const path = require('path');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname)));

// --- API Endpoint for ALL Gemini Calls ---
app.post('/api/gemini', async (req, res) => {
    // UPDATED: Destructure all possible inputs from the request
    const { message, history, systemInstruction: customInstruction } = req.body;
    const apiKey = process.env.GEMINI_API_KEY;

    if (!apiKey) {
        console.error('ERROR: GEMINI_API_KEY is not set in the .env file.');
        return res.status(500).json({ error: 'Server configuration error: API key is missing.' });
    }
    if (!message) {
        return res.status(400).json({ error: 'Message is required in the request.' });
    }

    const API_URL = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-05-20:generateContent?key=${apiKey}`;

    // UPDATED: Use the custom instruction if provided, otherwise use the default chatbot persona.
    const systemInstruction = {
        parts: [{
            text: customInstruction || "You are MindMate, a compassionate and supportive AI companion for students. Your role is to provide a safe, non-judgmental space for them to express their feelings. Offer empathetic listening, gentle guidance, and positive coping mechanisms. Do not provide medical advice. Keep your responses concise, warm, and encouraging."
        }]
    };
    
    // Format history if it exists
    const contents = history 
      ? [...history.map(item => ({ role: item.sender === 'ai' ? 'model' : 'user', parts: [{ text: item.text }] })), { role: "user", parts: [{ text: message }] }]
      : [{ role: "user", parts: [{ text: message }] }];

    const payload = {
        contents: contents,
        systemInstruction: systemInstruction,
        generationConfig: {
            temperature: 0.8,
            topP: 1,
            maxOutputTokens: 2048,
        },
    };

    try {
        const response = await axios.post(API_URL, payload);
        const text = response.data.candidates[0]?.content?.parts[0]?.text;
        
        if (text) {
            res.json({ reply: text });
        } else {
            console.error('API returned an empty response:', response.data);
            res.status(500).json({ error: 'Failed to get a valid response from the AI.' });
        }
    } catch (error) {
        console.error('--- GEMINI API ERROR ---');
        if (error.response) {
            console.error('Status:', error.response.status);
            console.error('Data:', JSON.stringify(error.response.data, null, 2));
        } else {
            console.error('Error Message:', error.message);
        }
        console.error('--------------------------');
        res.status(500).json({ error: 'Failed to communicate with the AI service.' });
    }
});

app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, 'index.html'));
});

app.listen(PORT, () => {
    console.log(`✅ Server is running. Open your browser and go to http://localhost:${PORT}`);
});