import { getUser, getUserRecentLogs, updateUser } from '../db';
import { AIService } from './ai';

export interface AutoTagResult {
    success: boolean;
    newTags: string[];
    message: string;
}

export class ProfileService {
    static async autoTagUser(userId: string, username: string, manualTrigger: boolean = true, days: number = 30): Promise<AutoTagResult> {
        try {
            // 1. Get current user data
            const user = await getUser(userId);
            const currentRole = user?.role || '';
            const currentInterests = user?.interests || '';

            // 2. Fetch recent logs
            const logs = await getUserRecentLogs(userId, days);

            // Validation: Check message count
            // If manual trigger, we warn. If background/bulk, maybe we just skip silently or return "skipped"?
            // For now, consistent behavior: failure if not enough messages.
            const minMessages = manualTrigger ? 5 : 5;
            if (logs.length < minMessages) {
                return {
                    success: false,
                    newTags: [],
                    message: "분석할 최근 메시지가 충분하지 않습니다. 대화를 좀 더 나눠보세요!"
                };
            }

            const messages = logs.map(l => l.content);

            // 3. Ask AI
            const suggestions = await AIService.suggestInterests(messages, currentInterests);

            if (suggestions.length === 0) {
                return {
                    success: false,
                    newTags: [],
                    message: "최근 메시지를 분석했지만 새로운 관심사를 찾지 못했습니다."
                };
            }

            // 4. Merge and Update
            const existingList = currentInterests.split(',').map(s => s.trim()).filter(s => s.length > 0);
            const newTags = suggestions.filter(s => !existingList.includes(s));

            if (newTags.length === 0) {
                return {
                    success: false,
                    newTags: [],
                    message: "관심사 주제를 찾았지만, 이미 프로필에 등록되어 있습니다!"
                };
            }

            const updatedInterests = [...existingList, ...newTags].join(', ');

            await updateUser(userId, username, currentRole, updatedInterests);

            return {
                success: true,
                newTags: newTags,
                message: `✅ 프로필이 업데이트되었습니다! 추가됨: **${newTags.join(', ')}**`
            };

        } catch (error) {
            console.error(`Error in autoTagUser for ${userId}:`, error);
            return {
                success: false,
                newTags: [],
                message: "프로필을 분석하는 동안 문제가 발생했습니다."
            };
        }
    }
}
