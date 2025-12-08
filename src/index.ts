import { Client, GatewayIntentBits, Collection, Events } from 'discord.js';
import dotenv from 'dotenv';
import path from 'path';
import fs from 'fs';
import { handleMessageCreate } from './events/messageCreate';
import { handleInteractionCreate } from './events/interactionCreate';

dotenv.config();

const client = new Client({
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.MessageContent,
        GatewayIntentBits.GuildMembers,
    ],
});

// Command Collection
export const commands = new Collection<string, any>();

// Load Commands
const commandsPath = path.join(__dirname, 'commands');
// Check if folder exists before reading
if (fs.existsSync(commandsPath)) {
    const commandFiles = fs.readdirSync(commandsPath).filter(file => file.endsWith('.ts') || file.endsWith('.js'));

    for (const file of commandFiles) {
        const filePath = path.join(commandsPath, file);
        // We use import() in an async context or require()
        // For simplicity in this setup, we'll need to handle async import properly or use require
        // Using require for sync loading at startup
        const command = require(filePath);
        if ('data' in command && 'execute' in command) {
            commands.set(command.data.name, command);
        } else {
            console.warn(`[WARNING] The command at ${filePath} is missing a required "data" or "execute" property.`);
        }
    }
}

import { startAutoTaggingJob } from './jobs/auto_tagging';

client.once(Events.ClientReady, c => {
    console.log(`Ready! Logged in as ${c.user.tag}`);

    // Start Background Jobs
    startAutoTaggingJob(client);
});

client.on(Events.MessageCreate, handleMessageCreate);

// We need to implement interactionCreate to handle slash commands
client.on(Events.InteractionCreate, handleInteractionCreate);

client.login(process.env.DISCORD_TOKEN);
