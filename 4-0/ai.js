document.addEventListener("DOMContentLoaded", () => {
  const menuContainer = document.getElementById("menuContainer");
  const menuBtn = document.getElementById("menuBtn");
  const chatMessages = document.getElementById("chatMessages");
  const chatForm = document.getElementById("chatForm");
  const userInput = document.getElementById("userInput");
  const clearChatBtn = document.getElementById("clearChatBtn");
  const chips = document.querySelectorAll(".bwc-chip");
  const lastReplyIndex = {};

  if (menuBtn && menuContainer) {
    menuBtn.addEventListener("click", () => {
      menuContainer.classList.toggle("open");
    });
  }

  const knowledgeBase = [
    {
      id: "greeting",
      keywords: ["yo", "hi", "hello", "hey", "sup", "wassup", "howdy", "greetings"],
      exactWord: true,
      replies: [
        { text: "Yo! Welcome to BloxdWorldCode AI. What kind of World Code or Bloxd.io command are we building today?" },
        { text: "Hey there, builder! Ready to write some clean Bloxd.io scripts? Ask me about teleports, items, events, or custom chat commands!" },
        { text: "Hello! BloxdWorldCode AI 4.0V is online and ready. Drop a keyword like 'teleport', 'give item', or 'onPlayerJoin' to get started." },
        { text: "Wassup! Need a quick Code Block snippet or a full World Code script for your Bloxd lobby? Just tell me what you want!" }
      ]
    },
    {
      id: "thanks",
      keywords: ["thanks", "thank you", "thx", "ty", "tysm", "appreciate"],
      exactWord: false,
      replies: [
        { text: "You're very welcome! Let me know if you need another Bloxd.io script or command." },
        { text: "No problem at all! Have fun building your world—ask anytime if you run into a bug." },
        { text: "Anytime! Glad that helped. Want to add another feature to your world?" },
        { text: "You got it! Good luck with your Bloxd.io lobby, and come back whenever you need more code." }
      ]
    },
    {
      id: "teleport",
      keywords: ["teleport", "tp", "position", "setposition", "warp", "spawn"],
      exactWord: false,
      replies: [
        {
          text: "Here is a clean Code Block snippet to teleport the player who triggers it to X: 0, Y: 25, Z: 0:",
          code: "api.setPosition(myId, 0, 25, 0);\napi.sendMessage(myId, \"Teleported!\", { color: \"#9cd1ad\" });"
        },
        {
          text: "You can warp players anywhere using api.setPosition! Swap the numbers for your lobby coordinates:",
          code: "const target = [10, 30, -15];\napi.setPosition(myId, target, target, target);"
        },
        {
          text: "Want to teleport everyone in the lobby at once? Loop through api.getPlayerIds() like this:",
          code: "for (const id of api.getPlayerIds()) {\n  api.setPosition(id, 0, 25, 0);\n}"
        }
      ]
    },
    {
      id: "giveitem",
      keywords: ["give", "item", "sword", "diamond", "kit", "inventory", "weapon", "giveitem"],
      exactWord: false,
      replies: [
        {
          text: "Use api.giveItem to hand items directly to a player. You can even add a custom display name:",
          code: "api.giveItem(myId, \"Diamond Sword\", 1, { customDisplayName: \"BWC Blade\" });"
        },
        {
          text: "Here is a starter PvP kit script you can drop into a Code Block:",
          code: "api.clearInventory(myId);\napi.giveItem(myId, \"Iron Sword\", 1);\napi.giveItem(myId, \"Apple\", 5);\napi.giveItem(myId, \"Dirt\", 32);"
        },
        {
          text: "Want a shop check before giving an item? Combine api.hasItem with api.removeItemName:",
          code: "if (api.hasItem(myId, \"Gold Coin\")) {\n  api.removeItemName(myId, \"Gold Coin\", 1);\n  api.giveItem(myId, \"Diamond\", 1);\n} else {\n  api.sendMessage(myId, \"You need 1 Gold Coin!\");\n}"
        }
      ]
    },
    {
      id: "chatcommand",
      keywords: ["command", "chat", "onplayerchat", "!spawn", "prefix", "!help"],
      exactWord: false,
      replies: [
        {
          text: "Paste this into your World Code tab to create custom !spawn and !hub chat commands:",
          code: "onPlayerChat = (playerId, msg) => {\n  if (msg === \"!spawn\") {\n    api.setPosition(playerId, 0, 20, 0);\n    api.sendMessage(playerId, \"Returned to spawn!\");\n    return false;\n  }\n};"
        },
        {
          text: "Here is a multi-command World Code handler with !heal and !kit:",
          code: "onPlayerChat = (playerId, msg) => {\n  if (msg === \"!heal\") {\n    api.setHealth(playerId, 100);\n    return false;\n  }\n  if (msg === \"!kit\") {\n    api.giveItem(playerId, \"Stone Sword\", 1);\n    return false;\n  }\n};"
        }
      ]
    },
    {
      id: "kill",
      keywords: ["kill", "coin", "reward", "pvp", "death", "streak"],
      exactWord: false,
      replies: [
        {
          text: "Use the onPlayerKillOtherPlayer callback in World Code to reward the winner with coins:",
          code: "onPlayerKillOtherPlayer = (killerId, victimId) => {\n  api.giveItem(killerId, \"Gold Coin\", 1);\n  const killerName = api.getEntityName(killerId);\n  api.broadcastMessage(killerName + \" earned a Gold Coin!\");\n};"
        },
        {
          text: "Here is a PvP reward script that heals the killer and gives them a Diamond on every elimination:",
          code: "onPlayerKillOtherPlayer = (killerId, victimId) => {\n  api.setHealth(killerId, 100);\n  api.giveItem(killerId, \"Diamond\", 1);\n};"
        }
      ]
    },
    {
      id: "effect",
      keywords: ["effect", "speed", "jump", "boost", "fast", "potion", "applyeffect"],
      exactWord: false,
      replies: [
        {
          text: "Use api.applyEffect with duration in milliseconds (10000 = 10 seconds):",
          code: "api.applyEffect(myId, \"Speed\", 10000, { inbuiltLevel: 2 });"
        },
        {
          text: "Want super jump + speed for an obby or parkour map? Stack two effects like this:",
          code: "api.applyEffect(myId, \"Speed\", 15000, { inbuiltLevel: 2 });\napi.applyEffect(myId, \"Jump Boost\", 15000, { inbuiltLevel: 2 });"
        }
      ]
    },
    {
      id: "block",
      keywords: ["block", "setblock", "fill", "rect", "build", "air", "remove block"],
      exactWord: false,
      replies: [
        {
          text: "You can place or delete a single block relative to the Code Block using thisPos:",
          code: "api.setBlock(thisPos, thisPos + 2, thisPos, \"Block of Emerald\");"
        },
        {
          text: "To fill or clear an entire 3D zone at once, use api.setBlockRect with two corner positions:",
          code: "api.setBlockRect(,, \"Glass\");"
        }
      ]
    },
    {
      id: "join",
      keywords: ["join", "welcome", "onplayerjoin", "lobby", "enter"],
      exactWord: false,
      replies: [
        {
          text: "Put this in World Code to greet every player as soon as they join your lobby:",
          code: "onPlayerJoin = (playerId) => {\n  const name = api.getEntityName(playerId);\n  api.sendMessage(playerId, \"Welcome to the world, \" + name + \"!\", { color: \"#9cd1ad\" });\n};"
        },
        {
          text: "Here is an onPlayerJoin setup that announces the join to everyone and gives a starter item:",
          code: "onPlayerJoin = (playerId) => {\n  api.broadcastMessage(api.getEntityName(playerId) + \" joined the game!\");\n  api.giveItem(playerId, \"Compass\", 1);\n};"
        }
      ]
    },
    {
      id: "timer",
      keywords: ["timer", "tick", "loop", "second", "countdown", "broadcast"],
      exactWord: false,
      replies: [
        {
          text: "Bloxd World Code runs tick() 20 times per second. Multiply seconds by 20 to build a clean timer:",
          code: "let ticks = 0;\ntick = () => {\n  ticks++;\n  if (ticks % 600 === 0) {\n    api.broadcastMessage(\"30 seconds passed!\", { color: \"#9cd1ad\" });\n  }\n};"
        }
      ]
    },
    {
      id: "bwc",
      keywords: ["bwc", "bloxdworldcode", "4.0", "who are you", "creator", "shahadah"],
      exactWord: false,
      replies: [
        { text: "I'm BloxdWorldCode AI (4.0V Edition), built for BloxdWorldCode by Shahadah Studios Elite! Ask me for any Bloxd.io World Code or API help." },
        { text: "I'm your BloxdWorldCode 4.0V assistant! Check out /api.html for the full API reference or ask me to generate a script right here." }
      ]
    }
  ];

  const fallbackReplies = [
    {
      text: "I didn't catch a specific API keyword there, so here is a starter World Code template you can customize:",
      code: "onPlayerJoin = (playerId) => {\n  api.sendMessage(playerId, \"Welcome! Type !spawn anytime.\");\n};"
    },
    {
      text: "Try asking me about 'teleport', 'give item', 'custom chat command', 'kill reward', 'speed effect', or 'setBlock'! You can also browse every method on /api.html."
    },
    {
      text: "Not quite sure which Bloxd script you need yet! Mention keywords like 'kit', 'timer', 'welcome', or 'tp' and I'll generate the code for you."
    }
  ];

  function pickFreshReply(key, list) {
    if (list.length === 1) return list;
    let idx = Math.floor(Math.random() * list.length);
    if (lastReplyIndex[key] === idx) {
      idx = (idx + 1) % list.length;
    }
    lastReplyIndex[key] = idx;
    return list[idx];
  }

  function findResponse(rawText) {
    const clean = rawText.toLowerCase().trim();
    const words = clean.replace(/[^a-z0-9!_\s]/g, "").split(/\s+/);

    for (const entry of knowledgeBase) {
      const matched = entry.keywords.some((kw) => {
        if (entry.exactWord) {
          return words.includes(kw);
        }
        return clean.includes(kw);
      });
      if (matched) {
        return pickFreshReply(entry.id, entry.replies);
      }
    }
    return pickFreshReply("fallback", fallbackReplies);
  }

  function appendMessage(sender, text, codeSnippet) {
    const wrapper = document.createElement("div");
    wrapper.className = `bwc-msg ${sender}`;


const label = document.createElement("span"); 
label.className = "bwc-msg-sender"; 
label.textContent = sender === "user" ? "You" : "BloxdWorldCode AI";
const bubble = document.createElement("div"); 
bubble.className = "bwc-bubble";
const p = document.createElement("p"); 
p.textContent = text; 
bubble.appendChild(p);
if (codeSnippet) { 
const codeWrap = document.createElement("div"); 
codeWrap.className = "bwc-code-wrap";
const codeHead = document.createElement("div"); 
codeHead.className = "bwc-code-head";
const lang = document.createElement("span"); 
lang.textContent = "Bloxd World Code";
const copyBtn = document.createElement("button"); 
copyBtn.type = "button"; 
copyBtn.className = "bwc-copy-code"; 
copyBtn.textContent = "Copy"; 
copyBtn.addEventListener("click", () => { 
navigator.clipboard.writeText(codeSnippet).then(() => { 
copyBtn.textContent = "Copied!"; 
setTimeout(() => { 
copyBtn.textContent = "Copy"; 
}, 1500); 
}); 
});
codeHead.appendChild(lang); 
codeHead.appendChild(copyBtn);
const pre = document.createElement("pre"); 
const code = document.createElement("code"); 
code.textContent = codeSnippet; 
pre.appendChild(code);
codeWrap.appendChild(codeHead); 
codeWrap.appendChild(pre); 
bubble.appendChild(codeWrap); 
}
wrapper.appendChild(label); 
wrapper.appendChild(bubble); 
chatMessages.appendChild(wrapper); 
chatMessages.scrollTop = chatMessages.scrollHeight; 
}
function handleSend(text) { 
const trimmed = text.trim(); 
if (!trimmed) return;
appendMessage("user", trimmed); 
userInput.value = "";
const typingDiv = document.createElement("div"); 
typingDiv.className = "bwc-msg ai"; 
typingDiv.innerHTML = <span class="bwc-msg-sender">BloxdWorldCode AI</span><div class="bwc-bubble bwc-typing">Thinking...</div>; 
chatMessages.appendChild(typingDiv); 
chatMessages.scrollTop = chatMessages.scrollHeight;
setTimeout(() => { 
typingDiv.remove(); 
const reply = findResponse(trimmed); 
appendMessage("ai", reply.text, reply.code || null); 
}, 320); 
}
chatForm.addEventListener("submit", (e) => { 
e.preventDefault(); 
handleSend(userInput.value); 
});
chips.forEach((chip) => { 
chip.addEventListener("click", () => { 
handleSend(chip.getAttribute("data-prompt")); 
}); 
});
clearChatBtn.addEventListener("click", () => { 
chatMessages.innerHTML = ""; 
appendMessage("ai", "Chat cleared! Say Yo or ask for any Bloxd.io World Code snippet."); 
});
appendMessage("ai", "Yo! Welcome to BloxdWorldCode AI 4.0V. Ask me for World Code scripts, Code Block snippets, or say Hi!"); 
});
