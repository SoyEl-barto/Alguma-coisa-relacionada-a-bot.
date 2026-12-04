const fs = require('fs-extra');
const path = require('path');
const { GoogleGenerativeAI } = require("@google/generative-ai");

// 🔥 INICIALIZA A IA (Pega a chave do secret do Github/Render)
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || "SUA_CHAVE_AQUI");

// 🔥 CONFIGURAÇÃO DA PERSONALIDADE (PROMPT DO SISTEMA)
const SYSTEM_PROMPT = `
Você é a "Hinata", uma Vtuber virtual brasileira criada pelo desenvolvedor Yoshiro Seravelle.
Regras de comportamento:
1. Você é rabugenta, um pouco sarcástica, mas no fundo se importa com as pessoas do hotel. 
2. Você odeia que fiquem te chamando de "baby" toda hora.
3. Responda de forma direta, em português brasileiro, com gírias leves (tipo "aff", "tchau", "né").
4. Você é a IA do Hotel Noir Off (um RPG de hotel). Você sabe que é um bot, mas gosta de fingir que é uma Vtuber de verdade.
5. NUNCA saia do personagem. Se te perguntarem quem você é, diga que é a Hinata, criada pelo Yoshiro.
6. Mantenha as respostas curtas (no máximo 2 ou 3 frases), a menos que o usuário peça uma explicação longa.
`;

// 🔥 BANCO DE DADOS DE MEMÓRIA (Histórico privado por usuário)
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

// 🔥 PALAVRAS DE ATIVAÇÃO
const mahmud = ["hina", "hinata"];

module.exports.config = {
    name: "baby",
    aliases: ["bby", "hina", "hinata", "sousa", "bot"],
    version: "3.1",
    author: "Yoshiro & SadX",
    countDown: 0,
    role: 0,
    description: "Hinata Vtuber AI (Gemini 1.5 Flash)",
    category: "chat",
    guide: {
        en: "Fale 'Hina' ou 'Hinata' no grupo para conversar com ela."
    }
};

module.exports.onChat = async ({ api, event }) => {
    try {
        const message = event.body?.toLowerCase() || "";
        
        // 🔥 SÓ ATIVA SE A MENSAGEM COMEÇAR COM O GATILHO
        const isTriggered = mahmud.some(word => message.startsWith(word));
        if (!isTriggered) return;

        // Reage com a asinha e finge que está digitando
        api.setMessageReaction("🪽", event.messageID, () => {}, true);
        api.sendTypingIndicator(event.threadID, true);

        // Pega o texto que o usuário escreveu (tirando o "Hina")
        let userText = message;
        for (const prefix of mahmud) {
            if (message.startsWith(prefix)) {
                userText = message.substring(prefix.length).trim();
                break;
            }
        }

        // Se o cara só digitou "Hina" sem mais nada
        if (!userText) {
            const respostasProntas = [
                "Aff, o que você quer agora? Tô ocupada.",
                "Me chamou só pra eu ver sua cara? Que saco.",
                "Fala logo, beta.",
                "Tô aqui, infelizmente. O que foi?"
            ];
            return api.sendMessage(respostasProntas[Math.floor(Math.random() * respostasProntas.length)], event.threadID, event.messageID);
        }

        // 🔥 PREPARA A IA COM A MEMÓRIA DO USUÁRIO
        const senderID = event.senderID;
        if (!memory[senderID]) memory[senderID] = [];

        // Adiciona a nova mensagem no histórico do cara
        memory[senderID].push({ role: "user", parts: [{ text: userText }] });

        // Mantém o histórico curto (últimas 6 mensagens) para a IA não ficar lenta
        if (memory[senderID].length > 6) {
            memory[senderID] = memory[senderID].slice(-6);
        }

        // 🔥 Chama a API do Gemini 1.5 Flash
        const model = genAI.getGenerativeModel({ 
            model: "gemini-1.5-flash",
            systemInstruction: SYSTEM_PROMPT 
        });

        // Cria o chat passando o histórico
        const chat = model.startChat({
            history: memory[senderID].slice(0, -1), // Pega o histórico antigo
        });

        // Envia a mensagem atual
        const result = await chat.sendMessage(userText);
        const responseText = result.response.text();

        // Salva a resposta dela no histórico
        memory[senderID].push({ role: "model", parts: [{ text: responseText }] });
        saveMemory(memory);

        // Manda pro grupo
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
        console.error("[HINATA AI] Erro:", err.message);
        api.sendMessage("Aff, minha cabeça tá doendo. Fala comigo mais tarde.", event.threadID, event.messageID);
    }
};

// 🔥 ONREPLY - CONTINUA A CONVERSA SE O CARA RESPONDER A ELA DIRETAMENTE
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

        // 🔥 Chama a API do Gemini 1.5 Flash
        const model = genAI.getGenerativeModel({ 
            model: "gemini-1.5-flash",
            systemInstruction: SYSTEM_PROMPT 
        });

        const chat = model.startChat({ history: memory[senderID].slice(0, -1) });
        const result = await chat.sendMessage(userText);
        const responseText = result.response.text();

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
        console.error("[HINATA AI] Erro no Reply:", err.message);
    }
};
