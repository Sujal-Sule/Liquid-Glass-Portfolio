import { NodeSDK } from '@opentelemetry/sdk-node';
import { LangfuseSpanProcessor } from '@langfuse/otel';
import {
  propagateAttributes,
  startActiveObservation,
  startObservation,
  type LangfuseGeneration,
} from '@langfuse/tracing';

export type GuardTraceStatus = 'allowed' | 'blocked-prefilter' | 'rate-limited' | 'error';

interface LangfuseSingleton {
  processor: LangfuseSpanProcessor;
  sdk: NodeSDK;
}

let singleton: LangfuseSingleton | null | undefined;

function getLangfuseSingleton(): LangfuseSingleton | null {
  if (singleton !== undefined) return singleton;

  const publicKey = process.env.LANGFUSE_PUBLIC_KEY?.trim();
  const secretKey = process.env.LANGFUSE_SECRET_KEY?.trim();
  if (!publicKey || !secretKey) {
    singleton = null;
    return null;
  }

  const baseUrl = process.env.LANGFUSE_BASE_URL?.trim() || 'https://cloud.langfuse.com';
  const processor = new LangfuseSpanProcessor({
    publicKey,
    secretKey,
    baseUrl,
    flushAt: 1,
    flushInterval: 1,
    environment: process.env.VERCEL_ENV?.trim() || process.env.NODE_ENV || 'development',
  });

  const sdk = new NodeSDK({
    spanProcessors: [processor],
  });
  sdk.start();

  singleton = { processor, sdk };
  return singleton;
}

export interface AgentGenerationHandle {
  endSuccess: (params: {
    output: unknown;
    usageMetadata?: {
      promptTokenCount?: number;
      candidatesTokenCount?: number;
      totalTokenCount?: number;
    } | null;
  }) => void;
  endError: (error: unknown) => void;
}

export interface AgentTraceScope {
  setOutput: (output: unknown, metadata?: Record<string, unknown>) => void;
  startGeneration: (params: {
    name?: string;
    model: string;
    input: unknown;
    modelParameters?: Record<string, string | number>;
  }) => AgentGenerationHandle;
}

const NOOP_GENERATION: AgentGenerationHandle = {
  endSuccess: () => {},
  endError: () => {},
};

export async function runWithLangfuseAgentTrace<T>(
  params: {
    message: string;
    mode: 'ask' | 'jd';
    hashedIp: string;
    guardStatus: GuardTraceStatus;
    metadata?: Record<string, unknown>;
  },
  fn: (traceScope: AgentTraceScope) => Promise<T>,
): Promise<T> {
  const lf = getLangfuseSingleton();
  if (!lf) {
    return fn({
      setOutput: () => {},
      startGeneration: () => NOOP_GENERATION,
    });
  }

  return propagateAttributes(
    {
      userId: params.hashedIp,
      traceName: 'sujal-ai-chat',
      tags: [params.mode, params.guardStatus],
      metadata: {
        mode: params.mode,
        guardStatus: params.guardStatus,
      },
    },
    () =>
      startActiveObservation('sujal-ai-chat', async (rootSpan) => {
        rootSpan.update({
          input: {
            message: params.message,
            mode: params.mode,
          },
          metadata: {
            mode: params.mode,
            guardStatus: params.guardStatus,
            ...(params.metadata ?? {}),
          },
        });

        const scope: AgentTraceScope = {
          setOutput: (output, metadata) => {
            rootSpan.update({
              output,
              metadata: {
                mode: params.mode,
                guardStatus: params.guardStatus,
                ...(params.metadata ?? {}),
                ...(metadata ?? {}),
              },
            });
          },
          startGeneration: (genParams) => {
            const generation: LangfuseGeneration = startObservation(
              genParams.name ?? 'gemini-generate',
              {
                model: genParams.model,
                input: genParams.input,
                modelParameters: genParams.modelParameters,
              },
              { asType: 'generation' },
            );

            let ended = false;
            return {
              endSuccess: ({ output, usageMetadata }) => {
                if (ended) return;
                ended = true;
                const usageDetails: Record<string, number> = {};
                if (typeof usageMetadata?.promptTokenCount === 'number') {
                  usageDetails.input = usageMetadata.promptTokenCount;
                }
                if (typeof usageMetadata?.candidatesTokenCount === 'number') {
                  usageDetails.output = usageMetadata.candidatesTokenCount;
                }
                if (typeof usageMetadata?.totalTokenCount === 'number') {
                  usageDetails.total = usageMetadata.totalTokenCount;
                }

                generation.update({
                  output,
                  ...(Object.keys(usageDetails).length > 0 ? { usageDetails } : {}),
                });
                generation.end();
              },
              endError: (error) => {
                if (ended) return;
                ended = true;
                const msg = error instanceof Error ? error.message : String(error);
                generation.update({
                  level: 'ERROR',
                  statusMessage: msg,
                  output: { error: msg },
                });
                generation.end();
              },
            };
          },
        };

        try {
          return await fn(scope);
        } catch (error) {
          const msg = error instanceof Error ? error.message : String(error);
          rootSpan.update({
            level: 'ERROR',
            statusMessage: msg,
            metadata: { mode: params.mode, guardStatus: 'error' },
          });
          throw error;
        }
      }),
  );
}

export async function flushLangfuse(): Promise<void> {
  const lf = getLangfuseSingleton();
  if (!lf) return;
  try {
    await lf.processor.forceFlush();
  } catch (err) {
    console.error('[langfuse] forceFlush failed:', err);
  }
}
