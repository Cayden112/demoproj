import { BadRequestException, Injectable, Logger, NotFoundException } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { AuthService } from "../auth/auth.service";
import { LlmService } from "./llm.service";
import { RateLimitService } from "./rate-limit.service";

function renderTemplateVariables(templateText: string, variables: Record<string, string>) {
  // {{variableName}} -> variables[variableName]
  return templateText.replace(/{{\s*([a-zA-Z0-9_]+)\s*}}/g, (_, key: string) => {
    return variables[key] ?? "";
  });
}

@Injectable()
export class AiService {
  private readonly logger = new Logger(AiService.name);

  constructor(
    private readonly auth: AuthService,
    private readonly prisma: PrismaService,
    private readonly llm: LlmService,
    private readonly rateLimit: RateLimitService
  ) {}

  async chat(headers: Record<string, any>, input: { roleMode: "sales" | "marketing"; prompt: string }) {
    const me = await this.auth.getMe(headers);
    await this.rateLimit.enforce(`${me.id}:ai-chat`);

    const systemPrompt =
      input.roleMode === "sales"
        ? "You are an AI for Jobs assistant specialized in Sales. Help the user with job-ready outreach and sales skills. Respond with JSON in the requested format."
        : "You are an AI for Jobs assistant specialized in Marketing. Help the user with job-ready campaign planning and marketing skills. Respond with JSON in the requested format.";

    const userPrompt = [
      "User request:",
      input.prompt,
      "",
      "Return STRICT JSON with this shape:",
      '{ "message": string }',
    ].join("\n");

    const result = await this.llm.generateStructuredJson({
      systemPrompt,
      userPrompt,
    });

    return { message: String(result.message ?? "") };
  }

  async runWorkflow(
    headers: Record<string, any>,
    input: { templateId: string; inputs: Record<string, string>; userRequest?: string }
  ) {
    const me = await this.auth.getMe(headers);
    await this.rateLimit.enforce(`${me.id}:workflows-run`);

    if (!input.templateId) throw new BadRequestException("Missing templateId");

    const template = await this.prisma.promptTemplate.findUnique({
      where: { id: input.templateId },
    });

    if (!template) throw new NotFoundException("Template not found");
    if (template.userId && template.userId !== me.id) {
      throw new BadRequestException("Template not accessible");
    }

    const variables = {
      ...(input.inputs ?? {}),
      userRequest: input.userRequest ?? (input.inputs?.userRequest ?? ""),
    };

    const renderedTemplateText = renderTemplateVariables(template.templateText, variables);

    const systemPrompt = [
      "You are an AI for Jobs assistant.",
      "You MUST output valid JSON only. No markdown, no commentary.",
      "Follow the template instructions exactly.",
    ].join("\n");

    const userPrompt = [
      "Template instructions (may include placeholders already rendered):",
      renderedTemplateText,
      "",
      "Now produce the final output as STRICT JSON.",
    ].join("\n");

    const run = await this.prisma.workflowRun.create({
      data: {
        userId: me.id,
        templateId: template.id,
        inputPayload: {
          templateId: template.id,
          roleMode: template.roleMode,
          inputs: input.inputs ?? {},
          userRequest: variables.userRequest,
        },
        outputPayload: {},
        status: "queued",
      },
    });

    try {
      const outputPayload = await this.llm.generateStructuredJson({
        systemPrompt,
        userPrompt,
      });

      await this.prisma.workflowRun.update({
        where: { id: run.id },
        data: {
          outputPayload,
          status: "completed",
          errorMessage: null,
        },
      });

      return { result: outputPayload };
    } catch (e: any) {
      const msg = e?.message ? String(e.message) : "Workflow run failed";
      this.logger.warn(msg);

      await this.prisma.workflowRun.update({
        where: { id: run.id },
        data: {
          status: "failed",
          errorMessage: msg,
        },
      });

      throw new Error(msg);
    }
  }

  async listWorkflowRuns(
    headers: Record<string, any>,
    args: { limit?: number }
  ) {
    const me = await this.auth.getMe(headers);
    const limit = Math.max(1, Math.min(Number(args.limit ?? 20), 50));

    return this.prisma.workflowRun.findMany({
      where: { userId: me.id },
      orderBy: { createdAt: "desc" },
      take: limit,
      include: {
        template: {
          select: { id: true, name: true, roleMode: true },
        },
      },
    });
  }
}

