const mineflayer = require('mineflayer');
const { pathfinder, Movements } = require('mineflayer-pathfinder');
const { MineGPT } = require('minegpt');
const { collectBlock, buildHouse, watchHunger } = require('./behaviors.js');

const BOT_COUNT = 5;
const HOST = 'localhost';
const PORT = 25565;

const botStates = {};

function spawnBot(username, isLeader = false) {
    const bot = mineflayer.createBot({
        host: HOST,
        port: PORT,
        username: username,
    });

    bot.loadPlugin(pathfinder);

    // It's important to bind MineGPT to the bot's context
    bot.minegpt = new MineGPT(bot);

    bot.on('login', () => {
        console.log(`${username} has connected.`);
        const mcData = require('minecraft-data')(bot.version);
        const defaultMove = new Movements(bot, mcData);
        bot.pathfinder.setMovements(defaultMove);
        botStates[username] = { isBusy: false };

        watchHunger(bot);

        if (isLeader) {
            setTimeout(() => {
                bot.minegpt.chat("We are a new civilization. Our first goal is to survive and build. Announce this to the others and tell them our first task is to each collect 20 oak logs.");
            }, 5000);
        }
    });

    bot.on('chat', async (chatUsername, message) => {
        if (chatUsername === bot.username || (botStates[username] && botStates[username].isBusy)) return;

        if (isLeader) {
            if (message.includes("task is complete")) {
                bot.minegpt.chat("Excellent. Now that we have wood, our next task is to build a communal house.");
            }
        } else {
            // Bots listen for commands from the leader
            if (chatUsername === 'CivilianBot1' && message.startsWith(bot.username)) {
                botStates[username].isBusy = true;
                const command = message.substring(bot.username.length + 1).trim();
                bot.chat(`Understood. I will ${command}.`);
                await bot.minegpt.chat(command); // Let MineGPT interpret and execute
                bot.chat("Leader, my task is complete.");
                botStates[username].isBusy = false;
            }
        }
    });

    bot.on('error', (err) => console.log(`${username} encountered an error:`, err));
    bot.on('end', () => console.log(`${username} has disconnected.`));

    return bot;
}

spawnBot('CivilianBot1', true);
for (let i = 2; i <= BOT_COUNT; i++) {
    spawnBot(`CivilianBot${i}`);
}

console.log(`Spawning ${BOT_COUNT} bots...`);
