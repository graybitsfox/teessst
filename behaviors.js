const { Vec3 } = require('vec3');

// --- Inventory Management ---

function hasItem(bot, itemName) {
    return bot.inventory.items().some(item => item.name.includes(itemName));
}

async function equipItem(bot, itemName) {
    if (!hasItem(bot, itemName)) return false;
    const item = bot.inventory.items().find(item => item.name.includes(itemName));
    if (item) {
        await bot.equip(item, 'hand');
        return true;
    }
    return false;
}

// --- Basic Actions ---

async function collectBlock(bot, blockName, count = 1) {
    const mcData = require('minecraft-data')(bot.version);
    const blockType = mcData.blocksByName[blockName];
    if (!blockType) {
        bot.chat(`I don't know what ${blockName} is.`);
        return;
    }

    const blocks = bot.findBlocks({
        matching: blockType.id,
        maxDistance: 64,
        count: count,
    });

    if (blocks.length === 0) {
        bot.chat(`I can't find any ${blockName}.`);
        return;
    }

    for (const blockPosition of blocks) {
        const block = bot.blockAt(blockPosition);
        try {
            await bot.pathfinder.goto(block.position);
            await bot.dig(block);
        } catch (e) {
            console.log(`Error collecting ${blockName}:`, e);
        }
    }
    bot.chat(`I have collected ${count} ${blockName}.`);
}


async function placeBlock(bot, position, blockName) {
    const referenceBlock = bot.blockAt(position.offset(0, -1, 0));
    if (!referenceBlock) return;

    const item = bot.inventory.items().find(it => it.name.includes(blockName));
    if (item) {
        await bot.equip(item, 'hand');
        await bot.placeBlock(referenceBlock, new Vec3(0, 1, 0));
    }
}


// --- Behaviors ---

async function buildHouse(bot) {
    if (!hasItem(bot, 'log')) {
        bot.chat("I need wood to build a house.");
        await collectBlock(bot, 'oak_log', 20);
    }

    bot.chat("I will build a house.");
    const size = 5;
    const height = 3;
    const anchor = bot.entity.position.floored().offset(1, 0, 1);

    for (let y = 0; y < height; y++) {
        for (let x = 0; x < size; x++) {
            for (let z = 0; z < size; z++) {
                if (x === 0 || x === size - 1 || z === 0 || z === size - 1) {
                    await placeBlock(bot, anchor.offset(x, y, z), 'oak_log');
                }
            }
        }
    }
    bot.chat('I have finished building a house.');
}


function watchHunger(bot) {
    setInterval(() => {
        if (bot.food < 18) {
            eat(bot);
        }
    }, 10000);
}

async function eat(bot) {
    const food = bot.inventory.items().find(item => item.foodPoints > 0);
    if (food) {
        await bot.equip(food, 'hand');
        await bot.consume();
        bot.chat("I ate some food.");
    } else {
        bot.chat("I'm hungry, but I have no food.");
    }
}

module.exports = {
    collectBlock,
    buildHouse,
    watchHunger,
};
