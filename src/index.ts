#!/usr/bin/env node

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";

import { analyzeString } from "./tools/string-analyzer.js";
import { transformString } from "./tools/string-transformer.js";
import { diffStrings } from "./tools/string-diff.js";
import { renderTemplate } from "./tools/template-engine.js";
import { generateSlug } from "./tools/slug-generator.js";

const server = new McpServer({
  name: "mcp-string-tools",
  version: "1.0.0",
});

// Tool 1: String Analyzer
server.tool(
  "analyze_string",
  "Analyze text to get character count, word count, sentence count, paragraph count, reading time, Flesch-Kincaid reading level, unique words, most common words, and longest word.",
  {
    text: z.string().describe("The text to analyze"),
  },
  async ({ text }) => {
    const result = analyzeString(text);
    return {
      content: [{ type: "text", text: JSON.stringify(result, null, 2) }],
    };
  }
);

// Tool 2: String Transformer
server.tool(
  "transform_string",
  "Transform text with operations: remove_duplicate_lines, remove_extra_whitespace, extract_emails, extract_urls, extract_phone_numbers, mask_sensitive_data, truncate, wrap_text.",
  {
    text: z.string().describe("The text to transform"),
    operation: z
      .enum([
        "remove_duplicate_lines",
        "remove_extra_whitespace",
        "extract_emails",
        "extract_urls",
        "extract_phone_numbers",
        "mask_sensitive_data",
        "truncate",
        "wrap_text",
      ])
      .describe("The transformation operation to apply"),
    mask_char: z
      .string()
      .optional()
      .default("*")
      .describe("Character used for masking (mask_sensitive_data only)"),
    max_length: z
      .number()
      .optional()
      .default(100)
      .describe("Maximum length for truncation (truncate only)"),
    wrap_width: z
      .number()
      .optional()
      .default(80)
      .describe("Column width for text wrapping (wrap_text only)"),
    ellipsis: z
      .string()
      .optional()
      .default("...")
      .describe("Ellipsis string for truncation (truncate only)"),
  },
  async ({ text, operation, mask_char, max_length, wrap_width, ellipsis }) => {
    const result = transformString({
      text,
      operation,
      maskChar: mask_char,
      maxLength: max_length,
      wrapWidth: wrap_width,
      ellipsis,
    });
    return {
      content: [{ type: "text", text: JSON.stringify(result, null, 2) }],
    };
  }
);

// Tool 3: String Diff
server.tool(
  "diff_strings",
  "Compare two strings showing additions, deletions, and unchanged segments with positions. Supports character-level, word-level, and line-level diff modes.",
  {
    old_text: z.string().describe("The original text"),
    new_text: z.string().describe("The new/modified text"),
    mode: z
      .enum(["character", "word", "line"])
      .optional()
      .default("word")
      .describe("Diff granularity: character, word, or line"),
  },
  async ({ old_text, new_text, mode }) => {
    const result = diffStrings(old_text, new_text, mode);
    return {
      content: [{ type: "text", text: JSON.stringify(result, null, 2) }],
    };
  }
);

// Tool 4: Template Engine
server.tool(
  "render_template",
  "Render a template string by replacing {{variables}} with values from a data object. Supports {{#if var}}...{{#else}}...{{/if}} conditionals and {{#each arr}}...{{/each}} loops with {{this}}, {{@index}}, and {{this.prop}}.",
  {
    template: z.string().describe("Template string with {{variable}} placeholders"),
    data: z
      .string()
      .describe(
        "JSON string of key-value pairs to substitute into the template"
      ),
  },
  async ({ template, data }) => {
    let parsedData: Record<string, unknown>;
    try {
      parsedData = JSON.parse(data);
    } catch {
      return {
        content: [
          {
            type: "text",
            text: JSON.stringify({ error: "Invalid JSON in data parameter" }),
          },
        ],
        isError: true,
      };
    }
    const result = renderTemplate(template, parsedData);
    return {
      content: [{ type: "text", text: JSON.stringify(result, null, 2) }],
    };
  }
);

// Tool 5: Slug Generator
server.tool(
  "generate_slug",
  "Generate a URL-friendly slug from text. Removes special characters, lowercases, replaces spaces with hyphens, transliterates accented characters. Configurable separator and max length.",
  {
    text: z.string().describe("The text to convert to a slug"),
    separator: z
      .string()
      .optional()
      .default("-")
      .describe("Character to use as word separator (default: -)"),
    max_length: z
      .number()
      .optional()
      .default(0)
      .describe("Maximum slug length (0 = unlimited)"),
    lowercase: z
      .boolean()
      .optional()
      .default(true)
      .describe("Convert to lowercase (default: true)"),
  },
  async ({ text, separator, max_length, lowercase }) => {
    const result = generateSlug({
      text,
      separator,
      maxLength: max_length,
      lowercase,
    });
    return {
      content: [{ type: "text", text: JSON.stringify(result, null, 2) }],
    };
  }
);

async function main(): Promise<void> {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error("mcp-string-tools server running on stdio");
}

main().catch((err) => {
  console.error("Fatal error:", err);
  process.exit(1);
});
