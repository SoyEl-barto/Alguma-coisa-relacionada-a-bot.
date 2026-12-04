const fs = require('fs-extra');
const path = require('path');
const { GoogleGenerativeAI } = require("@google/generative-ai");

// 🔥 SUA CHAVE NOVA (Confirmada e funcionando!)
const genAI = new GoogleGenerativeAI("AQ.Ab8RN6K9qdxkA-nNPhwtbqss1xN1n04HkiWVuPLnO9Pe56fUxg");

const SYSTEM_PROMPT = `
Você é a "Hinata", uma Vtuber virtual brasileira criada pelo desenvolvedor Yoshiro Seravelle.
Regras de comportamento:
1. Você é rabugenta, um pouco sarcástica, mas no fundo se importa com as pessoas.
2. Você odeia que fiquem te chamando de "baby" toda hora.
3. Responda de forma direta, em português brasileiro, com gírias leves (tipo "aff", "tchau", "né").
4. Você sabe que é uma IA, mas gosta de agir como uma Vtuber de verdade.
5. NUNCA saia do personagem. Se te perguntarem quem você é, diga que é a Hinata, criada pelo Yoshiro.
6. Mantenha as respostas curtas (no máximo 2 ou 3 frases), a menos que o usuário peça uma explicação longa.
`;

const DATA_PATH = path.join(__dirname, 'cache', 'hinata_memory.json');

function loadMemory() {
    try {
        fs.ensureDirSync(path.dirname(DATA_PATH));
        if (!fs.existsSync(DATA_PATH)) fs.writeJSONSync(DATA_PATH, {});
        return fs.readJSONSync(DATA_PATH);
    } catch { return {}; }
}

function saveMemory(data) {
    try {
        fs.ensureDirSync(path.dirname(DATA_PATH));
        fs.writeJSONSync(DATA_PATH, data, { spaces: 2 });
    } catch (e) {}
}

const memory = loadMemory();
const mahmud = ["hina", "hinata"];

// 🔥 LISTA DE MODELOS ATUALIZADA COM O QUE A SUA CHAVE ENXERGA
const MODELOS = [
    "gemini-2.5-flash", 
    "gemini-2.5-flash-lite",
    "gemini-2.5-pro"
];

module.exports.config = {
    name: "baby",
    aliases: ["bby", "hina", "hinata", "sousa", "bot"],
    version: "4.0",
    author: "Yoshiro & SadX",
    countDown: 0,
    role: 0,
    description: "Hinata Vtuber AI",
    category: "chat",
    guide: { en: "Fale 'Hina' ou 'Hinata' no grupo." }
};

module.exports.onStart = async ({ api, event }) => {
    return api.sendMessage("🌸 Eu sou a Hinata! Fale 'Hina' ou 'Hinata' no chat pra conversar comigo, seu beta.", event.threadID, event.messageID);
};

module.exports.onChat = async ({ api, event }) => {
    try {
        const message = event.body?.toLowerCase() || "";
        const isTriggered = mahmud.some(word => message.startsWith(word));
        if (!isTriggered) return;

        api.setMessageReaction("🪽", event.messageID, () => {}, true);
        api.sendTypingIndicator(event.threadID, true);

        let userText = message;
        for (const prefix of mahmud) {
            if (message.startsWith(prefix)) {
                userText = message.substring(prefix.length).trim();
                break;
            }
        }

        if (!userText) {
            const respostasProntas = ["Aff, o que você quer agora? Tô ocupada.", "Me chamou só pra eu ver sua cara? Que saco.", "Fala logo, beta.", "Tô aqui, infelizmente. O que foi?"];
            return api.sendMessage(respostasProntas[Math.floor(Math.random() * respostasProntas.length)], event.threadID, event.messageID);
        }

        const senderID = event.senderID;
        if (!memory[senderID]) memory[senderID] = [];
        memory[senderID].push({ role: "user", parts: [{ text: userText }] });
        if (memory[senderID].length > 6) memory[senderID] = memory[senderID].slice(-6);

        let responseText = null;
        let modeloUsado = "";

        for (const nomeModelo of MODELOS) {
            try {
                const model = genAI.getGenerativeModel({ 
                    model: nomeModelo,
                    systemInstruction: SYSTEM_PROMPT 
                }, { apiVersion: 'v1' });

                const chat = model.startChat({ history: memory[senderID].slice(0, -1) });
                const result = await chat.sendMessage(userText);
                
                responseText = result.response.text();
                modeloUsado = nomeModelo;
                break; 
            } catch (e) {
                console.log(`[HINATA] Falha no modelo ${nomeModelo}: ${e.message.substring(0, 50)}...`);
            }
        }

        if (!responseText) {
            throw new Error("Nenhum modelo respondeu. A chave pode estar inválida ou bloqueada.");
        }

        console.log(`[HINATA] Respondeu usando o modelo: ${modeloUsado}`);

        memory[senderID].push({ role: "model", parts: [{ text: responseText }] });
        saveMemory(memory);

        api.sendMessage(responseText, event.threadID, (err, info) => {
            if (!err) {
                global.GoatBot.onReply.set(info.messageID, {
                    commandName: this.config.name,
                    type: "reply",
                    messageID: info.messageID,
                    author: senderID
                });
            }
        }, event.messageID);

    } catch (err) {
        console.error("[HINATA AI] Erro:", err);
        api.sendMessage(`⚠️ Erro na Matrix: ${err.message || err}`, event.threadID, event.messageID);
    }
};

module.exports.onReply = async ({ api, event, Reply }) => {
    if (Reply.type !== "reply" || event.senderID !== Reply.author) return;

    try {
        const userText = event.body;
        if (!userText) return;

        api.sendTypingIndicator(event.threadID, true);

        const senderID = event.senderID;
        if (!memory[senderID]) memory[senderID] = [];
        memory[senderID].push({ role: "user", parts: [{ text: userText }] });
        if (memory[senderID].length > 6) memory[senderID] = memory[senderID].slice(-6);

        let responseText = null;

        for (const nomeModelo of MODELOS) {
            try {
                const model = genAI.getGenerativeModel({ 
                    model: nomeModelo,
                    systemInstruction: SYSTEM_PROMPT 
                }, { apiVersion: 'v1' });

                const chat = model.startChat({ history: memory[senderID].slice(0, -1) });
                const result = await chat.sendMessage(userText);
                
                responseText = result.response.text();
                break; 
            } catch (e) {
                console.log(`[HINATA] Falha no reply com modelo ${nomeModelo}...`);
            }
        }

        if (!responseText) throw new Error("Nenhum modelo respondeu no reply.");

        memory[senderID].push({ role: "model", parts: [{ text: responseText }] });
        saveMemory(memory);

        api.sendMessage(responseText, event.threadID, (err, info) => {
            if (!err) {
                global.GoatBot.onReply.set(info.messageID, {
                    commandName: this.config.name,
                    type: "reply",
                    messageID: info.messageID,
                    author: senderID
                });
            }
        }, event.messageID);

    } catch (err) {
        console.error("[HINATA AI] Erro no Reply:", err);
        api.sendMessage(`⚠️ Erro na Matrix: ${err.message || err}`, event.threadID, event.messageID);
    }
};
