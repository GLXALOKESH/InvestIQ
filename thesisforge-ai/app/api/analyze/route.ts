import { NextRequest } from 'next/server';
import { runAnalysisPipeline } from '@/lib/agents/orchestrator';
import type { Market } from '@/types';

export const runtime = 'nodejs';
export const maxDuration = 60;

/**
 * POST /api/analyze
 * Accepts { ticker, market } and streams analysis pipeline via SSE.
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { ticker, market } = body as { ticker: string; market: Market };

    if (!ticker || !market) {
      return new Response(
        JSON.stringify({ error: 'Missing ticker or market' }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

    if (!['US', 'India'].includes(market)) {
      return new Response(
        JSON.stringify({ error: 'Market must be "US" or "India"' }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

    // Create a ReadableStream that pipes the orchestrator's SSE events
    const stream = new ReadableStream({
      async start(controller) {
        const encoder = new TextEncoder();

        try {
          for await (const event of runAnalysisPipeline(ticker, market)) {
            const sseData = `data: ${JSON.stringify(event)}\n\n`;
            controller.enqueue(encoder.encode(sseData));
          }
        } catch (error) {
          const errorEvent = {
            type: 'error',
            message: error instanceof Error ? error.message : 'Analysis failed',
            timestamp: Date.now(),
          };
          controller.enqueue(
            encoder.encode(`data: ${JSON.stringify(errorEvent)}\n\n`)
          );
        } finally {
          controller.close();
        }
      },
    });

    return new Response(stream, {
      headers: {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        Connection: 'keep-alive',
        'X-Accel-Buffering': 'no',
      },
    });
  } catch (error) {
    return new Response(
      JSON.stringify({
        error: error instanceof Error ? error.message : 'Internal server error',
      }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    );
  }
}
