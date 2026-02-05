const express = require('express');
const cors = require('cors');
const { GoogleGenerativeAI } = require('@google/generative-ai');
require('dotenv').config();

const app = express();
app.use(cors());
app.use(express.json({ limit: '10mb' }));

const PORT = 3000;
const API_KEY = process.env.GEMINI_API_KEY;

if (!API_KEY) {
    console.error("ERROR: GEMINI_API_KEY is not set in .env");
}

const genAI = new GoogleGenerativeAI(API_KEY);
const model = genAI.getGenerativeModel({
    model: "gemini-flash-latest",
    systemInstruction: "You are a helpful study assistant. Your goal is to answer questions based on the provided note context AND the conversation history. If the context is empty, rely on previous messages or your general knowledge."
});

// Store chat sessions in memory (Note: In a real serverless env like Vercel, 
// memory is not persistent across requests. For full persistence, you need a database.
// However, for this 'beta' proxy running locally or on a single instance, this works.)
const chatSessions = {};

app.post('/api/chat', async (req, res) => {
    try {
        const { message, history, sessionId, mode, image } = req.body;

        console.log(`[Proxy] Request: Mode=${mode} Session=${sessionId} MsgLen=${message?.length}`);

        let textResponse = "";

        if (mode === 'single') {
            // Single/Stateless request
            let prompt = message;
            if (image) {
                const imagePart = {
                    inlineData: {
                        data: image,
                        mimeType: "image/png",
                    },
                };
                const result = await model.generateContent([prompt, imagePart]);
                textResponse = result.response.text();
            } else {
                const result = await model.generateContent(prompt);
                textResponse = result.response.text();
            }

        } else {
            // Chat Mode
            // Note: We are reconstructing the chat session each time from the client's history 
            // OR we can try to maintain state if specific to this simple proxy.
            // To be stateless-friendly (Vercel), we should probably accept the FULL history 
            // from the client if we wanted true serverless. 
            // BUT, since we are moving logic FROM Electron, let's keep it simple:
            // The Electron app actually manages the persistence (saving to disk). 
            // So the Electron app should send the history it wants us to use, OR 
            // we just treat this as a "dumb" pass-through and Electron holds the truth.

            // Let's check how main.js was doing it: It was loading history from disk.
            // Ideally, the proxy shouldn't access the user's disk.
            // For this implementation, we will instantiate a new ChatSession 
            // with the history provided in the request.

            const chat = model.startChat({
                history: history || []
            });

            const result = await chat.sendMessage(message);
            textResponse = result.response.text();
        }

        res.json({ text: textResponse });

    } catch (error) {
        console.error("Proxy Error:", error);
        res.status(500).json({ error: error.message });
    }
});

app.get('/', (req, res) => {
    res.send('FloatBook Proxy is Running');
});

app.listen(PORT, () => {
    console.log(`Proxy server running on http://localhost:${PORT}`);
});

module.exports = app;
