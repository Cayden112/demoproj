import { Body, Controller, Delete, Get, Param, Post, Query, Req } from "@nestjs/common";
import { AuthService } from "../auth/auth.service";
import { TemplatesService } from "./templates.service";

@Controller()
export class TemplatesController {
  constructor(
    private readonly auth: AuthService,
    private readonly templates: TemplatesService
  ) {}

  @Get("templates")
  async list(
    @Req() req: any,
    @Query("roleMode") roleMode?: "sales" | "marketing"
  ) {
    const me = await this.auth.getMe(req.headers);
    return this.templates.listTemplates({ userId: me.id, roleMode });
  }

  @Get("templates/:templateId")
  async getOne(@Req() req: any, @Param("templateId") templateId: string) {
    const me = await this.auth.getMe(req.headers);
    return this.templates.getTemplateById({ templateId, userId: me.id });
  }

  @Post("templates")
  async create(
    @Req() req: any,
    @Body()
    body: { roleMode: "sales" | "marketing"; name: string; templateText: string }
  ) {
    const me = await this.auth.getMe(req.headers);
    return this.templates.createOrVersionTemplate({
      userId: me.id,
      roleMode: body.roleMode,
      name: body.name,
      templateText: body.templateText,
    });
  }

  @Delete("templates/:templateId")
  async remove(@Req() req: any, @Param("templateId") templateId: string) {
    const me = await this.auth.getMe(req.headers);
    return this.templates.deleteTemplate({ templateId, userId: me.id });
  }
}

