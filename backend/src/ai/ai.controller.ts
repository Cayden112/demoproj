import { Body, Controller, Get, Post, Query, Req } from "@nestjs/common";
import { AiService } from "./ai.service";

@Controller()
export class AiController {
  constructor(private readonly ai: AiService) {}

  @Post("ai/chat")
  async chat(@Req() req: any, @Body() body: { roleMode: "sales" | "marketing"; prompt: string }) {
    return this.ai.chat(req.headers, body);
  }

  @Post("workflows/run")
  async runWorkflow(
    @Req() req: any,
    @Body()
    body: { templateId: string; inputs: Record<string, string>; userRequest?: string }
  ) {
    return this.ai.runWorkflow(req.headers, body);
  }

  @Get("workflows/runs")
  async listWorkflowRuns(@Req() req: any, @Query("limit") limit?: string) {
    return this.ai.listWorkflowRuns(req.headers, { limit: limit ? Number(limit) : undefined });
  }
}

