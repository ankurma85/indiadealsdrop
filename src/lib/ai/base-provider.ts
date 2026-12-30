import { AIRequest, AIResponse, LLMProvider, ProviderStats, TaskCategory } from './types';

export abstract class BaseProvider implements LLMProvider {
    abstract readonly id: string;
    abstract readonly name: string;

    protected stats: ProviderStats = {
        totalRequests: 0,
        failedRequests: 0,
        isUnhealthy: false,
        isManuallyDisabled: false,
    };

    protected circuitBreakerLimit = 3;
    protected failureWindowMs = 5 * 60 * 1000; // 5 minutes
    protected cooldownMs = 10 * 60 * 1000; // 10 minutes
    protected failureTimestamps: number[] = [];
    protected errorPenalties: number = 0;
    protected apiKeys: string[] = [];
    protected currentKeyIndex = 0;

    protected supportedCategories: TaskCategory[] = ['text'];

    abstract generate(request: AIRequest): Promise<AIResponse>;

    public async testHealth(): Promise<boolean> {
        try {
            const hasKeys = this.apiKeys.length > 0 && this.apiKeys.some(k => k.trim() !== '');
            if (!hasKeys) return false;
            return true;
        } catch (e) {
            console.warn(`[${this.name}] Health test failed:`, e);
            return false;
        }
    }

    getStats(): ProviderStats {
        return this.stats;
    }

    public isConfigured(category?: TaskCategory): boolean {
        if (category && !this.supportedCategories.includes(category)) {
            return false;
        }

        const hasKeys = this.apiKeys.length > 0 && this.apiKeys.some(k => k.trim() !== '');
        if (!hasKeys) {
            console.warn(`[BaseProvider] ${this.name} NOT CONFIGURED: No valid API keys found.`);
            return false;
        }

        return true;
    }

    protected getApiKey(): string {
        if (this.apiKeys.length === 0) return '';
        const index = this.currentKeyIndex % this.apiKeys.length;
        return this.apiKeys[index]?.trim() || '';
    }

    protected rotateKey() {
        if (this.apiKeys.length > 1) {
            this.currentKeyIndex = (this.currentKeyIndex + 1) % this.apiKeys.length;
            console.info(`[AI Router] Rotated key for ${this.name} to index ${this.currentKeyIndex}`);
        }
    }

    isHealthy(): boolean {
        if (this.stats.isManuallyDisabled) return false;

        if (this.stats.isUnhealthy && this.stats.lastFailureAt) {
            const timeSinceFailure = Date.now() - this.stats.lastFailureAt.getTime();
            if (timeSinceFailure > this.cooldownMs) {
                console.info(`[AI Router] Provider ${this.name} cooldown expired. Marking as healthy.`);
                this.stats.isUnhealthy = false;
                this.failureTimestamps = [];
            }
        }
        return !this.stats.isUnhealthy;
    }

    protected recordSuccess() {
        this.stats.totalRequests++;
    }

    protected recordFailure(isTerminal: boolean = false) {
        this.stats.totalRequests++;
        this.stats.failedRequests++;
        this.stats.lastFailureAt = new Date();

        const now = Date.now();
        this.failureTimestamps.push(now);

        this.errorPenalties += isTerminal ? 10 : 5;

        this.failureTimestamps = this.failureTimestamps.filter(
            t => now - t < this.failureWindowMs
        );

        if (this.failureTimestamps.length >= this.circuitBreakerLimit) {
            console.error(`[AI Router] Circuit Breaker tripped for ${this.name}`);
            this.stats.isUnhealthy = true;
        }
    }

    public getErrorPenalty(): number {
        const now = Date.now();
        const recentFailures = this.failureTimestamps.filter(t => now - t < this.failureWindowMs);

        if (recentFailures.length === 0) {
            this.errorPenalties = 0;
        }

        return Math.min(this.errorPenalties, 50);
    }

    abstract getCostPerHourScale(): number;
    abstract getQualityScore(): number;
}
