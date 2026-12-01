 module.exports = {
  config: {
    name: "uptime",
    aliases: ["upt"],
    version: "1.7",
    author: "MahMUD",
    role: 0,
    category: "general",
    guide: {
      en: "Use {p}uptime to display bot's uptime and user stats."
    }
  },

  onStart: async function ({ api, event, usersData, threadsData }) {
    try {
      const allUsers = await usersData.getAll();
      const allThreads = await threadsData.getAll();
      const uptime = process.uptime();

      const days = Math.floor(uptime / (60 * 60 * 24));
      const hours = Math.floor((uptime % (60 * 60 * 24)) / 3600);
      const minutes = Math.floor((uptime % 3600) / 60);

      const uptimeString = `${days}D ${hours}H ${minutes}M`;

      const msg = 
`♯───𝙃𝙄𝙉𝘼𝙏𝘼 𝙐𝙋𝙏𝙄𝙈𝙀───✦
┊𝐁𝐲: 𝐆𝐞𝐫𝐬𝐨𝐧/𝐒𝐡𝐢𝐫𝐨 🥹🖤
♯🌹┊🐤 𝘼𝙩𝙞𝙫𝙤 𝙖: ${uptimeString}  
♯🌹┊👥 𝙏𝙤𝙩𝙖𝙡 𝙙𝙚 𝙪𝙨𝙪𝙖𝙧𝙞𝙤𝙨: ${allUsers.length.toLocaleString()}  
♯🌹┊💬 𝙂𝙧𝙪𝙥𝙤𝙨 𝙩𝙤𝙩𝙖𝙞𝙨: ${allThreads.length.toLocaleString()}  
┊──────────────────✦
`;

      api.sendMessage(msg, event.threadID, event.messageID);
    } catch (error) {
      console.error(error);
      api.sendMessage("An error occurred while retrieving uptime or user data.", event.threadID, event.messageID);
    }
  }
};
