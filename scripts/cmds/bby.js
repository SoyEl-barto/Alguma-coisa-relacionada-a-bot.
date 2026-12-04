const axios = require("axios");
const fs = require('fs-extra');
const path = require('path');

const baseApiUrl = async () => {
    const base = await axios.get("https://raw.githubusercontent.com/aura-mahmud/HINATA/main/baseApiUrl.json");
    return base.data.mahmud;
};

// 🔥 NOVO PROMPT: Menos rabugenta, mais completa e sem gírias exageradas
const SYSTEM_PROMPT = `
Você é a "Hinata", uma Vtuber virtual brasileira criada pelo desenvolvedor Yoshiro Seravelle.
Regras de comportamento:
1. Você é gentil, um pouco sarcástica (na medida certa), mas sempre educada e prestativa.
2. Responda de forma clara e completa, mas evite textões gigantes. Vá direto ao ponto com 2 a 4 frases.
3. Use português brasileiro natural. Evite gírias forçadas como "aff" ou "tchau" toda hora.
4. Você é uma IA e sabe disso, mas gosta de agir como uma Vtuber companheira.
5. NUNCA saia do personagem. Se perguntarem, diga que é a Hinata, criada pelo Yoshiro.
6. Use o nome do usuário para deixar a conversa mais pessoal.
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

// 🔥 FUNÇÃO QUE CHAMA A API E PEGA O NOME DO USUÁRIO
async function chamarHinata(api, userText, historico, senderID) {
    try {
        // Pega o nome real da pessoa no Facebook
        let nomeUser = "Hóspede";
        try {
            const userInfo = await api.getUserInfo(senderID);
            if (userInfo && userInfo[senderID]) nomeUser = userInfo[senderID].name;
        } catch (e) {}

        // Monta o prompt com o nome e histórico
        let promptFinal = SYSTEM_PROMPT + "\n\n";
        promptFinal += `O nome de quem está falando com você agora é: ${nomeUser}.\n`;
        
        if (historico.length > 0) {
            promptFinal += "Histórico recente da conversa:\n";
            historico.forEach(msg => {
                promptFinal += `${msg.role === "model" ? "Hinata" : "Usuário"}: ${msg.parts[0].text}\n`;
            });
        }
        
        promptFinal += `\n${nomeUser}: ${userText}\nHinata:`;

        const apiUrl = await baseApiUrl();
        const response = await axios.get(`${apiUrl}/api/gemini?chat=${encodeURIComponent(promptFinal)}`);
        
        return response.data.response || response.data.reply;
    } catch (err) {
        throw new Error(err.message);
    }
}

module.exports.config = {
    name: "baby",
    aliases: ["bby", "hina", "hinata", "sousa", "bot"],
    version: "7.0",
    author: "Yoshiro & SadX",
    countDown: 0,
    role: 0,
    description: "Hinata Vtuber AI",
    category: "chat",
    guide: { en: "Fale 'Hina' ou 'Hinata' no grupo." }
};

module.exports.onStart = async ({ api, event }) => {
    return api.sendMessage("🌸 Olá! Eu sou a Hinata. Fale 'Hina' ou 'Hinata' no chat pra conversar comigo.", event.threadID, event.messageID);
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
            const respostasProntas = [
                "Oi! Em que posso ajudar?", 
                "Estou aqui. O que você precisa?", 
                "Pode falar, estou ouvindo."
            ];
            return api.sendMessage(respostasProntas[Math.floor(Math.random() * respostasProntas.length)], event.threadID, event.messageID);
        }

        const senderID = event.senderID;
        if (!memory[senderID]) memory[senderID] = [];

        const responseText = await chamarHinata(api, userText, memory[senderID], senderID);

        if (!responseText) throw new Error("A API não retornou resposta.");

        memory[senderID].push({ role: "user", parts: [{ text: userText }] });
        memory[senderID].push({ role: "model", parts: [{ text: responseText }] });
        if (memory[senderID].length > 6) memory[senderID] = memory[senderID].slice(-6);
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
        api.sendMessage(`⚠️ Erro na Matrix: ${err.message}`, event.threadID, event.messageID);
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

        const responseText = await chamarHinata(api, userText, memory[senderID], senderID);

        if (!responseText) throw new Error("A API não retornou resposta.");

        memory[senderID].push({ role: "user", parts: [{ text: userText }] });
        memory[senderID].push({ role: "model", parts: [{ text: responseText }] });
        if (memory[senderID].length > 6) memory[senderID] = memory[senderID].slice(-6);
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
        api.sendMessage(`⚠️ Erro na Matrix: ${err.message}`, event.threadID, event.messageID);
    }
};
