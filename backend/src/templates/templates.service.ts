import { ForbiddenException, Injectable, NotFoundException } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";

export type TemplateCreateInput = {
  roleMode: "sales" | "marketing";
  name: string;
  templateText: string;
};

@Injectable()
export class TemplatesService {
  constructor(private readonly prisma: PrismaService) {}

  async listTemplates(args: { userId: string; roleMode?: "sales" | "marketing" }) {
    const roleMode = args.roleMode;
    const whereCustom = {
      userId: args.userId,
      ...(roleMode ? { roleMode } : {}),
    };

    const whereBuiltin = {
      userId: null,
      ...(roleMode ? { roleMode } : {}),
    };

    const [custom, builtin] = await Promise.all([
      this.prisma.promptTemplate.findMany({
        where: whereCustom,
        orderBy: [{ name: "asc" }, { version: "desc" }],
      }),
      this.prisma.promptTemplate.findMany({
        where: whereBuiltin,
        orderBy: [{ name: "asc" }, { version: "desc" }],
      }),
    ]);

    return { builtin, custom };
  }

  async getTemplateById(args: { templateId: string; userId: string }) {
    const template = await this.prisma.promptTemplate.findUnique({
      where: { id: args.templateId },
    });

    if (!template) throw new NotFoundException("Template not found");

    // Built-in templates are readable by anyone with a subscription; custom templates require ownership.
    if (template.userId && template.userId !== args.userId) {
      throw new ForbiddenException("Not allowed to access this template");
    }

    return template;
  }

  async createOrVersionTemplate(args: { userId: string } & TemplateCreateInput) {
    const { userId, roleMode, name, templateText } = args;

    // Create a new version (never overwrite) for auditability + rollback.
    const latest = await this.prisma.promptTemplate.findFirst({
      where: { userId, roleMode, name },
      orderBy: { version: "desc" },
      select: { version: true },
    });

    const nextVersion = (latest?.version ?? 0) + 1;

    return this.prisma.promptTemplate.create({
      data: {
        userId,
        roleMode,
        name,
        templateText,
        version: nextVersion,
      },
    });
  }

  async deleteTemplate(args: { templateId: string; userId: string }) {
    const template = await this.prisma.promptTemplate.findUnique({
      where: { id: args.templateId },
      select: { id: true, userId: true },
    });

    if (!template) throw new NotFoundException("Template not found");
    if (!template.userId || template.userId !== args.userId) throw new ForbiddenException("Not allowed");

    await this.prisma.promptTemplate.delete({ where: { id: template.id } });
    return { deleted: true };
  }
}

