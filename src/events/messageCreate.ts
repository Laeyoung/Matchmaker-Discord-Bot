import { Message, Events } from 'discord.js';
import { logMessage, updateChannel, getUser } from '../db';

export async function handleMessageCreate(message: Message) {
    if (message.author.bot) return;
    if (!message.guild) return; // Ignore DMs

    // 1. Update Channel Data
    await updateChannel(message.channelId, message.guild.id, (message.channel as any).name || 'Unknown Channel');

    // 2. Log Message
    try {
        await logMessage(
            message.guild.id,
            message.channelId,
            message.author.id,
            message.author.username,
            message.content,
            message.id
        );
        // console.log(`Logged message from ${message.author.username} in ${message.channelId}`);
    } catch (error) {
        console.error('Error logging message:', error);
    }
}
