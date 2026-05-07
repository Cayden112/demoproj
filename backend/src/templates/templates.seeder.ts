import { Injectable, Logger, OnModuleInit } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";

@Injectable()
export class TemplatesSeeder implements OnModuleInit {
  private readonly logger = new Logger(TemplatesSeeder.name);

  constructor(private readonly prisma: PrismaService) {}

  async onModuleInit() {
    // Built-in templates are stored with userId = NULL.
    await this.seedBuiltinTemplates();
  }

  private async seedBuiltinTemplates() {
    const builtin = [
      {
        roleMode: "sales" as const,
        name: "Sales Outreach Email",
        templateText:
          [
            "You are an expert sales outreach strategist.",
            "",
            "Create job-ready, high-converting outreach assets for the following context:",
            "",
            "Target job title: {{targetJobTitle}}",
            "Company: {{companyName}}",
            "Candidate/decision-maker summary: {{candidateProfileSummary}}",
            "Experience level: {{experienceLevel}}",
            "",
            "What are we selling? {{productOrService}}",
            "Key value props to highlight: {{valueProps}}",
            "",
            "User intent: {{userRequest}}",
            "",
            "Return STRICT JSON with this shape:",
            "{",
            '  "subject": string,',
            '  "emailBody": string,',
            '  "followUpSubject": string,',
            '  "followUpEmailBody": string,',
            '  "callToActionOptions": string[],',
            '  "personalizationNotes": string[]',
            "}",
          ].join("\n"),
      },
      {
        roleMode: "marketing" as const,
        name: "Marketing Campaign Plan",
        templateText:
          [
            "You are an expert marketing strategist.",
            "",
            "Build a job-ready campaign plan for the following context:",
            "",
            "Company: {{companyName}}",
            "Product or offer: {{productOrService}}",
            "Target audience: {{targetAudience}}",
            "Campaign goal: {{campaignGoal}}",
            "",
            "User intent: {{userRequest}}",
            "",
            "Return STRICT JSON with this shape:",
            "{",
            '  "campaignTheme": string,',
            '  "channels": string[],',
            '  "keyMessages": string[],',
            '  "weeklyPlan": { "week1": string[], "week2": string[], "week3": string[], "week4": string[] },',
            '  "examples": {',
            '    "landingPageHeadline": string,',
            '    "adCopyOptions": string[]',
            "  },",
            '  "measurementPlan": string[]',
            "}",
          ].join("\n"),
      },
    ];

    for (const tpl of builtin) {
      const existing = await this.prisma.promptTemplate.findFirst({
        where: {
          userId: null,
          roleMode: tpl.roleMode,
          name: tpl.name,
          version: 1,
        },
        select: { id: true },
      });

      if (existing) continue;

      await this.prisma.promptTemplate.create({
        data: {
          userId: null,
          roleMode: tpl.roleMode,
          name: tpl.name,
          templateText: tpl.templateText,
          version: 1,
        },
      });

      this.logger.log(`Seeded builtin template: ${tpl.roleMode} / ${tpl.name}`);
    }
  }
}

