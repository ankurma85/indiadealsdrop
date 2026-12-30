import { GoogleGenAI } from '@google/genai';
import { BaseProvider } from '../base-provider';
import { AIRequest, AIResponse, TaskCategory } from '../types';

export class GeminiProvider extends BaseProvider {
    readonly id = 'gemini';
    readonly name = 'Google Gemini';
    private modelPenalties: Map<string, number> = new Map();

    constructor() {
        super();
        const rawKeys = process.env.GEMINI_API_KEY || '';
        this.apiKeys = rawKeys.split(',').map(k => k.trim()).filter(Boolean);
    }

    async generate(request: AIRequest): Promise<AIResponse> {
        const start = Date.now();
        const quality = request.quality || 'balanced';
        
        const modelChains: Record<string, string[]> = {
            'creative': [
                'gemini-1.5-flash',
                'gemini-1.5-pro',
                'gemini-2.0-flash'
            ],
            'balanced': [
                'gemini-1.5-flash',
                'gemini-2.0-flash',
                'gemini-1.5-pro'
            ],
            'fast': [
                'gemini-2.0-flash-lite',
                'gemini-1.5-flash',
                'gemini-2.0-flash'
            ]
        };

        let chain = modelChains[quality] || modelChains['balanced'];
        chain = [...chain].sort((a, b) => (this.modelPenalties.get(a) || 0) - (this.modelPenalties.get(b) || 0));

        let lastError: any;

        for (const modelName of chain) {
            try {
                console.info(`[Gemini] Attempting ${modelName} for ${request.taskCategory} task`);
                
                const client = new GoogleGenAI({ apiKey: this.getApiKey(), apiVersion: 'v1beta' });
                const response = await client.models.generateContent({
                    model: modelName,
                    contents: request.prompt,
                    config: {
                        temperature: 0.1, // Low temp for categorization
                        responseMimeType: 'application/json',
                    }
                });

                const latency = Date.now() - start;
                this.recordSuccess();
                
                const currentPenalty = this.modelPenalties.get(modelName) || 0;
                if (currentPenalty > 0) {
                    this.modelPenalties.set(modelName, Math.max(0, currentPenalty - 1));
                }

                return {
                    text: response.text || '',
                    usage: {
                        promptTokens: response.usageMetadata?.promptTokenCount || 0,
                        completionTokens: response.usageMetadata?.candidatesTokenCount || 0,
                        totalTokens: response.usageMetadata?.totalTokenCount || 0,
                    },
                    model: modelName,
                    provider: this.id,
                    latency
                };
            } catch (error: any) {
                lastError = error;
                console.warn(`[Gemini] ${modelName} failed (${error.message || error.status}). Applying penalty and trying next...`);
                
                const currentPenalty = this.modelPenalties.get(modelName) || 0;
                this.modelPenalties.set(modelName, currentPenalty + 5);
                
                this.recordFailure(false);
                continue;
            }
        }

        this.recordFailure();
        throw lastError || new Error(`Gemini failed to generate response using chain: ${chain.join(' -> ')}`);
    }

    getCostPerHourScale(): number {
        return 1;
    }

    getQualityScore(): number {
        return 7;
    }
}
