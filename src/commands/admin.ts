import { SlashCommandBuilder, ChatInputCommandInteraction, PermissionFlagsBits, TextChannel, Message } from 'discord.js';
import { backfillLog } from '../db';
import { ProfileService } from '../services/profile';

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
        )
        .addSubcommand(subcommand =>
            subcommand
                .setName('run-auto-tag-all')
                .setDescription('서버의 모든 유저에 대해 자동 태그 작업을 실행합니다 (오래 걸릴 수 있음)')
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
        } else if (interaction.options.getSubcommand() === 'run-auto-tag-all') {
            await interaction.deferReply({ ephemeral: true });

            if (!interaction.guild) {
                await interaction.editReply("이 명령어는 서버 내에서만 실행할 수 있습니다.");
                return;
            }

            try {
                await interaction.editReply("서버 멤버를 가져오는 중...");
                const members = await interaction.guild.members.fetch();
                const totalMembers = members.size;
                let processedCount = 0;
                let updatedCount = 0;
                let skippedCount = 0;

                await interaction.editReply(`총 ${totalMembers}명의 유저를 찾았습니다. 분석을 시작합니다...`);

                for (const [id, member] of members) {
                    if (member.user.bot) continue;

                    try {
                        // Using false for manualTrigger to reduce spamming logs/warnings for skipped users
                        // Wait a bit to avoid rate limits? (simple delay)

                        const result = await ProfileService.autoTagUser(id, member.user.username, false);

                        if (result.success) {
                            updatedCount++;
                        } else {
                            skippedCount++;
                        }

                        // Console log for detailed tracking
                        console.log(`[AutoTag] Processed: ${member.user.username} (${id}) | Success: ${result.success}`);

                    } catch (err) {
                        console.error(`Failed to auto-tag user ${id}:`, err);
                    }

                    processedCount++;

                    // Update progress every 10 users
                    if (processedCount % 10 === 0) {
                        await interaction.editReply(`진행 중... (${processedCount}/${totalMembers}) | 업데이트됨: ${updatedCount}`);
                    }

                    // Simple rate limit protection: 1 sec delay between calls
                    await new Promise(resolve => setTimeout(resolve, 1000));
                }

                await interaction.editReply(`✅ 모든 작업 완료! 총 ${processedCount}명 처리, **${updatedCount}명 프로필 업데이트됨**.`);

            } catch (error) {
                console.error("Error in run-auto-tag-all:", error);
                await interaction.editReply("작업 수행 중 오류가 발생했습니다.");
            }
        }
    },
};
