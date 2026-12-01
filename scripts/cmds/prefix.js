const fs = require("fs-extra");
const { utils } = global;

module.exports = {
    config: {
        name: "prefix",
        version: "1.5",
        author: "SadX (edit)",
        countDown: 5,
        role: 0,
        description: { pt: "Muda o prefixo do bot no grupo ou global" },
        category: "config",
        guide: {
            pt: "   {pn} <novo prefixo>: muda no grupo"
                + "\n   Exemplo: {pn} #"
                + "\n\n   {pn} <novo prefixo> -g: muda global (só admin)"
                + "\n   Exemplo: {pn} # -g"
                + "\n\n   {pn} reset: volta ao padrão"
        }
    },

    langs: {
        pt: {
            reset: "✅ Prefixo resetado para o padrão: **%1**",
            onlyAdmin: "❌ Apenas administradores podem mudar o prefixo global!",
            confirmGlobal: "⚠️ **CONFIRMAÇÃO GLOBAL**\nReaja a esta mensagem para mudar o prefixo do sistema global para: %1",
            confirmThisThread: "⚠️ **CONFIRMAÇÃO LOCAL**\nReaja a esta mensagem para mudar o prefixo do grupo para: %1",
            successGlobal: "✅ Prefixo global alterado com sucesso para: **%1**",
            successThisThread: "✅ Prefixo do grupo alterado com sucesso para: **%1**",
            
            // 🔥 AQUI ESTÁ O VISUAL DO /prefix
            menu: `𝐻𝑖𝑛𝑎𝑡𝑎 𝑝𝑟𝑒𝑓𝑖𝑥 & 𝑖𝑛𝑓𝑜\n\n`
                + `📤𝑷𝒓𝒆𝒇𝒊𝒙𝒐 𝒅𝒐 𝒈𝒓𝒖𝒑𝒐: %2\n`
                + `🌐𝑷𝒓𝒆𝒇𝒊𝒙𝒐 𝒈𝒍𝒐𝒃𝒂𝒍: %1\n\n`
                + `𝐈𝐧𝐟𝐨𝐬 ⓘ\n\n`
                + `𝘼𝙙𝙢𝙞𝙣 𝙗𝙤𝙩: 𝒀𝒐𝒔𝒉𝒊𝒓𝒐 / 𝑺𝒉𝒊𝒓𝒐\n`
                + `𝘗𝘢𝘳𝘢 𝘢𝘫𝘶𝘥𝘢: facebook.com/soy.el.shiro\n\n`
                + `𝐻𝑖𝑛𝑎𝑡𝑎 𝑏𝑜𝑡 ® 2026 - 2027`
        }
    },

    onStart: async function ({ message, role, args, commandName, event, threadsData, getLang }) {
        // Se não mandar argumento, mostra o menu de ajuda do comando
        if (!args[0]) {
            return message.SyntaxError();
        }

        // Resetar para o padrão global
        if (args[0].toLowerCase() === 'reset') {
            await threadsData.set(event.threadID, null, "data.prefix");
            return message.reply(getLang("reset", global.GoatBot.config.prefix));
        }

        const newPrefix = args[0];
        const formSet = {
            commandName,
            author: event.senderID,
            newPrefix
        };

        // Verifica se é global (-g) e se é admin
        if (args[1] === "-g") {
            if (role < 2) return message.reply(getLang("onlyAdmin"));
            formSet.setGlobal = true;
        } else {
            formSet.setGlobal = false;
        }

        // Envia a mensagem de confirmação e espera a reação
        const confirmMsg = args[1] === "-g" 
            ? getLang("confirmGlobal", newPrefix) 
            : getLang("confirmThisThread", newPrefix);

        return message.reply(confirmMsg, (err, info) => {
            if (err) return;
            formSet.messageID = info.messageID;
            global.GoatBot.onReaction.set(info.messageID, formSet);
        });
    },

    onReaction: async function ({ message, threadsData, event, Reaction, getLang }) {
        const { author, newPrefix, setGlobal } = Reaction;
        
        // Só o autor da mensagem pode confirmar
        if (event.userID !== author) return;
        
        if (setGlobal) {
            global.GoatBot.config.prefix = newPrefix;
            fs.writeFileSync(global.client.dirConfig, JSON.stringify(global.GoatBot.config, null, 2));
            return message.reply(getLang("successGlobal", newPrefix));
        }
        else {
            await threadsData.set(event.threadID, newPrefix, "data.prefix");
            return message.reply(getLang("successThisThread", newPrefix));
        }
    },

    onChat: async function ({ event, message, getLang }) {
        // Se a pessoa digitar apenas "prefix" (ou "prefixo") no chat, mostra o menu
        if (event.body && (event.body.toLowerCase() === "prefix" || event.body.toLowerCase() === "prefixo")) {
            return message.reply(getLang("menu", global.GoatBot.config.prefix, utils.getPrefix(event.threadID)));
        }
    }
};