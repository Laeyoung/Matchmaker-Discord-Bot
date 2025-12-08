import { SlashCommandBuilder, ChatInputCommandInteraction, PermissionFlagsBits, TextChannel, Message } from 'discord.js';
import { backfillLog } from '../db';

module.exports = {
    data: new SlashCommandBuilder()
        .setName('admin')
        .setDescription('관리자 전용 명령어입니다')
        .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
        .addSubcommand(subcommand =>
            subcommand
                .setName('backfill')
                .setDescription('최근 채팅 기록을 데이터베이스에 채워넣습니다')
                .addIntegerOption(option =>
                    option.setName('days')
                        .setDescription('가져올 기간 (일 단위, 기본값 7, 최대 30)')
                        .setMinValue(1)
                        .setMaxValue(30)
                        .setRequired(false)
                )
        ),
    async execute(interaction: ChatInputCommandInteraction) {
        if (interaction.options.getSubcommand() === 'backfill') {
            await interaction.deferReply({ ephemeral: true });

            const days = interaction.options.getInteger('days') || 7;
            const channel = interaction.channel;

            if (!channel || !(channel instanceof TextChannel)) {
                await interaction.editReply("텍스트 채널에서만 사용할 수 있습니다.");
                return;
            }

            const startDate = new Date();
            startDate.setDate(startDate.getDate() - days);

            let backfilledCount = 0;
            let lastId: string | undefined;
            let hasMore = true;

            try {
                await interaction.editReply(`최근 ${days}일간의 대화를 가져오는 중입니다...`);

                while (hasMore) {
                    const options: { limit: number; before?: string } = { limit: 100 };
                    if (lastId) {
                        options.before = lastId;
                    }

                    const messages = await channel.messages.fetch(options);
                    if (messages.size === 0) {
                        hasMore = false;
                        break;
                    }

                    for (const msg of messages.values()) {
                        // Stop if we went back further than start date
                        if (msg.createdTimestamp < startDate.getTime()) {
                            hasMore = false;
                            // Don't break immediately here if we want to process the rest of the batch which *might* be mixed order? 
                            // Discord fetch guarantees chronological order (newest first).
                            // So if we hit a message older than start date, all subsequent messages in this batch (and next fetches) are also older.
                            // BUT, let's process this one if it's within range, otherwise logic below handles it? NO, we just stop "fetching" more, 
                            // but we still need to decide if THIS message should be skipped.
                            // Actually, loop continues for the batch.
                            continue;
                        }

                        // Skip bot messages
                        if (msg.author.bot) continue;

                        // Check if message is within range (redundant with the break condition above but good for safety)
                        if (msg.createdAt >= startDate) {
                            await backfillLog(
                                msg.guildId || '',
                                msg.channelId,
                                msg.author.id,
                                msg.author.username,
                                msg.content,
                                msg.createdAt
                            );
                            backfilledCount++;
                        }
                    }

                    lastId = messages.last()?.id;

                    // Optimization: If the oldest message in this batch is already older than startDate, stop fetching.
                    if (messages.last()!.createdTimestamp < startDate.getTime()) {
                        hasMore = false;
                    }
                }

                await interaction.editReply(`✅ 완료! 최근 ${days}일간의 메시지 ${backfilledCount}개를 저장했습니다.`);

            } catch (error) {
                console.error("Error in backfill:", error);
                await interaction.editReply("대화 기록을 가져오는 중 오류가 발생했습니다.");
            }
        }
    },
};
