const { getPrefix } = global.utils;
const { commands, aliases } = global.GoatBot;

const categoriesStyle = {
    "info": { icon: "🌐", name: "Informações" },
    "rpg": { icon: "🎲", name: "Hotel & RPG" },
    "game": { icon: "🎮", name: "Jogos" },
    "admin": { icon: "👑", name: "Administração" },
    "economy": { icon: "💰", name: "Economia" },
    "config": { icon: "⚙️", name: "Configurações" },
    "tools": { icon: "🛠️", name: "Ferramentas" },
    "uncategorized": { icon: "📦", name: "Outros" }
};

module.exports = {
    config: {
        name: "ajuda",
        aliases: ["help", "menu"],
        version: "5.0",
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

        // ─── MENU GERAL (COMPACTO) ───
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

            // Cabeçalho
            let msg = `┍───────────────────┐\n`;
            msg += `│𝐇𝐈𝐍𝐀𝐓𝐀 𝐁𝐎𝐓 𝐌𝐄𝐍𝐔🌸🤍🍒│\n`;
            msg += `│       𝑷𝑹𝑬𝑭𝑰𝑿: [ ${prefix} ]               │\n`;
            msg += `┗───────────────────┛\n\n`;

            const sortedCats = Object.keys(categorized).sort();

            // Loop das categorias
            for (const cat of sortedCats) {
                const style = categoriesStyle[cat] || categoriesStyle["uncategorized"];
                const names = categorized[cat].sort();
                
                msg += `╭───────────────\n`;
                // Junta todos os comandos da categoria em uma linha separada por vírgula
                msg += `│  ${style.icon} **${style.name}:**\n`;
                msg += `│  ${names.join(", ")}\n`;
                msg += `╰───────────────\n\n`;
            }

            msg += `💡 *Digite \`${prefix}ajuda [comando]\` para detalhes.*\n`;
            msg += `🌟 *Hinata Bot © 2026*`;

            const helpMsg = await message.reply(msg);
            setTimeout(() => message.unsend(helpMsg.messageID), 120000);
        } 
        
        // ─── DETALHES DE UM COMANDO ───
        else {
            const commandName = args[0].toLowerCase();
            const command = commands.get(commandName) || commands.get(aliases.get(commandName));

            if (!command) {
                return message.reply(`❌ | O comando **"${commandName}"** não existe.\n💡 *Use \`${prefix}ajuda\` para ver a lista.*`);
            }

            const config = command.config;
            const roles = ["Todos os Usuários", "Admin do Grupo", "Admin do Bot", "Desenvolvedor", "VIP"];
            const roleText = roles[config.role] || "Desconhecido";
            
            const desc = config.description?.pt || config.description?.en || config.longDescription?.pt || "Sem descrição.";
            const guide = config.guide?.pt || config.guide?.en || "";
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