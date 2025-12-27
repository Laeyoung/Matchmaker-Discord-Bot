
import { GemBack, GeminiBackError } from 'gemback';

// Mock gemback properly
const mockGenerate = jest.fn();
jest.mock('gemback', () => {
    return {
        GemBack: jest.fn().mockImplementation(() => {
            return {
                generate: mockGenerate
            };
        }),
        GeminiBackError: class extends Error {
            code: string;
            allAttempts: any[];
            statusCode: number;
            constructor(message: string, code: string, allAttempts: any[], statusCode: number) {
                super(message);
                this.code = code;
                this.allAttempts = allAttempts;
                this.statusCode = statusCode;
            }
        }
    };
});

import { AIService, QuotaExceededError } from './ai';

describe('AIService', () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    describe('summarizeChat', () => {
        it('should summarize messages successfully', async () => {
            const messages = ['Hello', 'World'];
            mockGenerate.mockResolvedValue({ text: 'Summary text' });

            const result = await AIService.summarizeChat(messages);
            expect(result).toBe('Summary text');
            expect(mockGenerate).toHaveBeenCalledWith(expect.stringContaining('Summarize the following conversation'));
        });

        it('should return default message on empty input', async () => {
            const result = await AIService.summarizeChat([]);
            expect(result).toBe('No messages to summarize.');
            expect(mockGenerate).not.toHaveBeenCalled();
        });

        it('should handle quota exceeded error', async () => {
            const messages = ['Hello'];
            // Mock GeminiBackError behavior
            const error = new GeminiBackError('Quota exceeded', 'ALL_MODELS_FAILED', [], 429);
            mockGenerate.mockRejectedValue(error);

            await expect(AIService.summarizeChat(messages)).rejects.toThrow(QuotaExceededError);
        });

        it('should handle general errors gracefully', async () => {
            const messages = ['Hello'];
            mockGenerate.mockRejectedValue(new Error('Random error'));

            const result = await AIService.summarizeChat(messages);
            expect(result).toBe('요약을 생성하는데 실패했습니다.');
        });
    });

    describe('matchPeople', () => {
        it('should return matched user IDs', async () => {
            const query = 'coding';
            const profiles = [{ id: '1', role: 'dev', interests: 'coding' }];
            mockGenerate.mockResolvedValue({ text: '["1"]' });

            const result = await AIService.matchPeople(query, profiles);
            expect(result).toEqual(['1']);
        });

        it('should handle empty profiles', async () => {
            const result = await AIService.matchPeople('query', []);
            expect(result).toEqual([]);
            expect(mockGenerate).not.toHaveBeenCalled();
        });

        it('should handle JSON parsing error gracefully', async () => {
            const query = 'coding';
            const profiles = [{ id: '1', role: 'dev', interests: 'coding' }];
            mockGenerate.mockResolvedValue({ text: 'Invalid JSON' });

            const result = await AIService.matchPeople(query, profiles);
            expect(result).toEqual([]);
        });
    });

    describe('suggestInterests', () => {
        it('should return suggested interests', async () => {
            const messages = ['I love hiking'];
            const currentInterests = 'coding';
            mockGenerate.mockResolvedValue({ text: '["Hiking"]' });

            const result = await AIService.suggestInterests(messages, currentInterests);
            expect(result).toEqual(['Hiking']);
        });

         it('should return empty array on empty messages', async () => {
            const result = await AIService.suggestInterests([], 'none');
            expect(result).toEqual([]);
        });
    });

    describe('matchSimilarUsers', () => {
        it('should return similar user IDs', async () => {
            const target = { role: 'dev', interests: 'ts' };
            const candidates = [{ id: '2', username: 'bob', role: 'dev', interests: 'js' }];
            mockGenerate.mockResolvedValue({ text: '["2"]' });

            const result = await AIService.matchSimilarUsers(target, candidates);
            expect(result).toEqual(['2']);
        });

         it('should return empty array if no candidates', async () => {
             const target = { role: 'dev', interests: 'ts' };
            const result = await AIService.matchSimilarUsers(target, []);
            expect(result).toEqual([]);
        });
    });
});
