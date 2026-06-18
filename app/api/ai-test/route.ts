import { confirmAiProvider } from "@/lib/ai/generate";
import {
  AiProviderConfigurationError,
  getPublicAiProviderStatus
} from "@/lib/ai/provider";

export const runtime = "nodejs";

export async function GET() {
  try {
    const result = await confirmAiProvider();
    const status = getPublicAiProviderStatus();

    return Response.json({
      ok: true,
      provider: status.provider,
      model: status.model,
      text: result.text
    });
  } catch (error) {
    if (error instanceof AiProviderConfigurationError) {
      return Response.json(
        {
          ok: false,
          ...getPublicAiProviderStatus(),
          error: "AI provider is not configured."
        },
        { status: 500 }
      );
    }

    console.error("AI provider test failed", error);

    return Response.json(
      {
        ok: false,
        ...getPublicAiProviderStatus(),
        error: "AI provider test failed."
      },
      { status: 500 }
    );
  }
}
