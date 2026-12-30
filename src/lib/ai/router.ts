import { AIRequest, AIResponse, LLMProvider } from './types';
import { GeminiProvider } from './providers/gemini';

class AIRouter {
    private providers: LLMProvider[] = [];
    private rateLimitSuspensions: Map<string, number> = new Map();

    constructor() {
        this.providers = [
            new GeminiProvider()
        ];
    }

    async routeRequest(request: AIRequest): Promise<AIResponse> {
        const attemptedProviders = new Set<string>();
        const allErrors: { provider: string; error: string }[] = [];

        // For simplicity, we just filter active providers.
        const now = Date.now();
        const activeProviders = this.providers.filter(p => {
            const suspendedUntil = this.rateLimitSuspensions.get(p.id) || 0;
            if (suspendedUntil > now) {
                console.info(`[AI Router] Skipping ${p.name} (Rate Limited)`);
                return false;
            }
            return p.isConfigured(request.taskCategory) && p.isHealthy() && !attemptedProviders.has(p.id);
        });

        const sorted = this.sortProviders(activeProviders, request);

        for (const provider of sorted) {
            try {
                console.info(`[AI Router] Routing task to ${provider.name}`);
                const response = await provider.generate(request);
                return response;
            } catch (error: any) {
                if (error.message.includes('429') || error.message.toLowerCase().includes('quota')) {
                    console.error(`[AI Router] ${provider.name} reported Rate Limit. Suspending for 3 minutes.`);
                    this.rateLimitSuspensions.set(provider.id, Date.now() + 3 * 60 * 1000);
                }

                console.warn(`[AI Router] ${provider.name} failed: ${error.message}.`);
                allErrors.push({ provider: provider.name, error: error.message });
                attemptedProviders.add(provider.id);
                continue;
            }
        }

        const errorSummary = allErrors.map(e => `${e.provider}: ${e.error}`).join(' | ');
        throw new Error(`AI Routing failed: All providers exhausted. Details: [${errorSummary}]`);
    }

    private sortProviders(providers: LLMProvider[], request: AIRequest): LLMProvider[] {
        const quality = request.quality || 'balanced';

        return [...providers].sort((a, b) => {
            const costA = a.getCostPerHourScale();
            const costB = b.getCostPerHourScale();
            const qualA = a.getQualityScore();
            const qualB = b.getQualityScore();

            const penaltyA = (a as any).getErrorPenalty ? (a as any).getErrorPenalty() : 0;
            const penaltyB = (b as any).getErrorPenalty ? (b as any).getErrorPenalty() : 0;

            if (quality === 'fast') {
                return ((costA + penaltyA) - (costB + penaltyB)) || (qualB - qualA);
            }
            if (quality === 'creative') {
                return ((qualB - penaltyB) - (qualA - penaltyA)) || (costA - costB);
            }

            const scoreA = (qualA * 2) - costA - penaltyA;
            const scoreB = (qualB * 2) - costB - penaltyB;
            return scoreB - scoreA;
        });
    }
}

export const aiRouter = new AIRouter();
