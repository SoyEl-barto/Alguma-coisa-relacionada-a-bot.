const { getPrefix } = global.utils;
const { commands, aliases } = global.GoatBot;

// 🎨 Estilo visual para cada categoria (usando os emojis do seu modelo)
const categoriesStyle = {
    "info": { icon: "🌐", name: "INFORMAÇÕES" },
    "rpg": { icon: "🎲", name: "HOTEL & RPG" },
    "game": { icon: "🎮", name: "JOGOS" },
    "admin": { icon: "👑", name: "ADMINISTRAÇÃO" },
    "economy": { icon: "💰", name: "ECONOMIA" },
    "config": { icon: "⚙️", name: "CONFIGURAÇÕES" },
    "tools": { icon: "🛠️", name: "FERRAMENTAS" },
    "uncategorized": { icon: "📦", name: "OUTROS" }
};

// 🌸 Emojis para enfeitar os comandos
const cmdEmojis = ["🌸", "🍒", "🤍", "🦋", "🌺", "🧸", "✨", "🍰"];

module.exports = {
    config: {
        name: "ajuda",
        aliases: ["help", "menu"],
        version: "4.0",
        author: "SadX",
        countDown: 5,
        role: 0,
        shortDescription: { pt: "Ver os comandos do bot" },
        longDescription: { pt: "Mostra todos os comandos disponíveis" },
        category: "info",
        guide: { pt: "{pn} [comando]" },
        priority: 1,
    },

    onStart: async function ({ message, args, event, threadsData, role }) {
        const { threadID } = event;
        const prefix = getPrefix(threadID);

        // ─── MENU GERAL ───
        if (args.length === 0) {
            const categorized = {};

            for (const [name, value] of commands) {
                if (value.config.role > 0 && role < value.config.role) continue;
                
                const cat = (value.config.category || "uncategorized").toLowerCase();
                categorized[cat] = categorized[cat] || [];
                if (!categorized[cat].includes(name)) {
                    categorized[cat].push(name);
                }
            }

            // Cabeçalho principal
            let msg = `┍───────────────────┐\n`;
            msg += `│𝗛𝗜𝗡𝗔𝗧𝗔 𝗕𝗢𝗧 𝗠𝗘𝗡𝗨 🌸🤍🍒 │\n`;
            msg += `│       𝑷𝑹𝑬𝑭𝑰𝑿: [ ${prefix} ]               │\n`;
            msg += `┗───────────────────┛\n\n`;

            const sortedCats = Object.keys(categorized).sort();

            // Loop das categorias
            for (const cat of sortedCats) {
                const style = categoriesStyle[cat] || categoriesStyle["uncategorized"];
                
                msg += `╭───────────────\n`;
                msg += `│           𝗖𝗮𝘁𝗲𝗴𝗼𝗿𝘆: ${style.icon} ${style.name}\n`;
                
                const names = categorized[cat].sort();
                let emojiIndex = 0;

                for (const name of names) {
                    const emoji = cmdEmojis[emojiIndex % cmdEmojis.length];
                    msg += `│ ${emoji} ${name}\n`;
                    emojiIndex++;
                }
                msg += `╰───────────────\n\n`;
            }

            msg += `🍒 𝗗𝗶𝗴𝗶𝘁𝗲 \`${prefix}𝗮𝗷𝘂𝗱𝗮 [comando]\` 𝗽𝗮𝗿𝗮 𝗱𝗲𝘁𝗮𝗹𝗵𝗲𝘀.\n`;
            msg += `𝗛𝗶𝗻𝗮𝘁𝗮 𝗯𝗼𝘁 © 2026-2027`;

            const helpMsg = await message.reply(msg);
            // Apaga o menu após 2 minutos para não poluir
            setTimeout(() => message.unsend(helpMsg.messageID), 3000);
        } 
        
        // ─── DETALHES DE UM COMANDO ESPECÍFICO ───
        else {
            const commandName = args[0].toLowerCase();
            const command = commands.get(commandName) || commands.get(aliases.get(commandName));

            if (!command) {
                return message.reply(`❌ | O comando "${commandName}" não existe.\n💡 *Use \`${prefix}ajuda\` para ver a lista.*`);
            }

            const config = command.config;
            
            // Formata as permissões (roles)
            const roles = ["Todos os Usuários", "Admin do Grupo", "Admin do Bot", "Desenvolvedor", "VIP"];
            const roleText = roles[config.role] || "Desconhecido";

            // Pega a descrição e o guia
            const desc = config.description?.pt || config.description?.en || config.longDescription?.pt || "Sem descrição.";
            const guide = config.guide?.pt || config.guide?.en || "";

            // Formata o guia trocando {pn} pelo prefixo
            const usage = guide
                .replace(/{pn}/g, prefix + config.name)
                .replace(/{p}/g, prefix)
                .replace(/{n}/g, config.name);

            const response = `
┍───────────────────┐
│𝐃𝐄𝐓𝐀𝐋𝐇𝐄𝐒 𝐃𝐎 𝐂𝐎𝐌𝐀𝐍𝐃𝐎🔍│
┗───────────────────┛

╭───────────────
│ 🌸 **Nome:** ${config.name}
│ 🍒 **Descrição:** ${desc}
│ 🤍 **Uso:** ${usage || `${prefix}${config.name}`}
│ 🦋 **Categoria:** ${config.category || "Outros"}
│ ✨ **Aliases:** ${config.aliases ? config.aliases.map(a => `\`${a}\``).join(", ") : "Nenhum"}
│ 🧸 **Autor:** ${config.author || "Desconhecido"}
│ 🍰 **Versão:** ${config.version || "1.0"}
│ 🌺 **Permissão:** ${roleText}
╰───────────────

💡 *Digite \`${prefix}ajuda\` para voltar ao menu.*
            `.trim();

            const helpMsg = await message.reply(response);
            setTimeout(() => message.unsend(helpMsg.messageID), 120000);
        }
    }
};