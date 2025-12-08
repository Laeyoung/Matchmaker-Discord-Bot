import { Interaction, MessageFlags } from 'discord.js';
import { commands } from '../index';

export async function handleInteractionCreate(interaction: Interaction) {
    if (!interaction.isChatInputCommand()) return;

    const command = commands.get(interaction.commandName);

    if (!command) {
        console.error(`No command matching ${interaction.commandName} was found.`);
        return;
    }

    try {
        await command.execute(interaction);
    } catch (error: any) {
        // If interaction is unknown (10062) or already acknowledged (40060), we can't reply.
        if (error.code === 10062 || error.code === 40060) {
            return;
        }
        console.error(error);

        if (interaction.replied || interaction.deferred) {
            await interaction.followUp({ content: 'There was an error while executing this command!', flags: MessageFlags.Ephemeral });
        } else {
            await interaction.reply({ content: 'There was an error while executing this command!', flags: MessageFlags.Ephemeral });
        }
    }
}
