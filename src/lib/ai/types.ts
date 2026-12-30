export type TaskCategory = 'text';
export type TaskQuality = 'fast' | 'balanced' | 'creative';

export interface AIUsage {
    promptTokens: number;
    completionTokens: number;
    totalTokens: number;
}

export interface AIResponse {
    text: string;
    usage: AIUsage;
    model: string;
    provider: string;
    latency: number; // ms
}

export interface AIRequest {
    taskCategory: TaskCategory;
    prompt: string;
    quality?: TaskQuality;
}

export interface ProviderStats {
    totalRequests: number;
    failedRequests: number;
    lastFailureAt?: Date;
    isUnhealthy: boolean;
    isManuallyDisabled: boolean;
}

export interface LLMProvider {
    readonly id: string;
    readonly name: string;
    generate(request: AIRequest): Promise<AIResponse>;
    getStats(): ProviderStats;
    testHealth(): Promise<boolean>;
    isHealthy(): boolean;
    isConfigured(category?: TaskCategory): boolean;
    getCostPerHourScale(): number;
    getQualityScore(): number;
}
