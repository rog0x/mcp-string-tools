export interface TemplateResult {
  template: string;
  rendered: string;
  variablesUsed: string[];
  variablesMissing: string[];
}

function getNestedValue(obj: Record<string, unknown>, path: string): unknown {
  const parts = path.split(".");
  let current: unknown = obj;
  for (const part of parts) {
    if (current === null || current === undefined || typeof current !== "object") {
      return undefined;
    }
    current = (current as Record<string, unknown>)[part];
  }
  return current;
}

function isTruthy(value: unknown): boolean {
  if (Array.isArray(value)) return value.length > 0;
  if (typeof value === "object" && value !== null) return Object.keys(value).length > 0;
  return Boolean(value);
}

function processConditionals(
  template: string,
  data: Record<string, unknown>
): string {
  // {{#if varName}}...content...{{/if}}
  // {{#if varName}}...content...{{#else}}...alt...{{/if}}
  const ifRegex = /\{\{#if\s+([^}]+)\}\}([\s\S]*?)\{\{\/if\}\}/g;

  let result = template;
  let prevResult = "";

  // Iterate until stable (handles nested conditionals)
  while (result !== prevResult) {
    prevResult = result;
    result = result.replace(ifRegex, (_match, varName: string, body: string) => {
      const trimmedVar = varName.trim();
      const value = getNestedValue(data, trimmedVar);

      const elseParts = body.split(/\{\{#else\}\}/);
      const trueBranch = elseParts[0];
      const falseBranch = elseParts.length > 1 ? elseParts[1] : "";

      return isTruthy(value) ? trueBranch : falseBranch;
    });
  }

  return result;
}

function processLoops(
  template: string,
  data: Record<string, unknown>
): string {
  // {{#each items}}...{{this}}...{{@index}}...{{/each}}
  const eachRegex = /\{\{#each\s+([^}]+)\}\}([\s\S]*?)\{\{\/each\}\}/g;

  let result = template;
  let prevResult = "";

  while (result !== prevResult) {
    prevResult = result;
    result = result.replace(eachRegex, (_match, varName: string, body: string) => {
      const trimmedVar = varName.trim();
      const value = getNestedValue(data, trimmedVar);

      if (!Array.isArray(value)) {
        return "";
      }

      return value
        .map((item: unknown, index: number) => {
          let rendered = body;
          // Replace {{this}} with current item
          rendered = rendered.replace(/\{\{this\}\}/g, String(item));
          // Replace {{@index}} with current index
          rendered = rendered.replace(/\{\{@index\}\}/g, String(index));

          // If item is object, allow {{this.prop}}
          if (typeof item === "object" && item !== null) {
            rendered = rendered.replace(
              /\{\{this\.([^}]+)\}\}/g,
              (_m: string, prop: string) => {
                const val = (item as Record<string, unknown>)[prop.trim()];
                return val !== undefined ? String(val) : "";
              }
            );
          }

          return rendered;
        })
        .join("");
    });
  }

  return result;
}

function processVariables(
  template: string,
  data: Record<string, unknown>
): { rendered: string; used: string[]; missing: string[] } {
  const used: string[] = [];
  const missing: string[] = [];

  const rendered = template.replace(
    /\{\{([^#/][^}]*)\}\}/g,
    (_match, varName: string) => {
      const trimmed = varName.trim();

      // Skip special variables
      if (trimmed === "this" || trimmed.startsWith("@") || trimmed.startsWith("this.")) {
        return _match;
      }

      const value = getNestedValue(data, trimmed);
      if (value !== undefined) {
        used.push(trimmed);
        return String(value);
      } else {
        missing.push(trimmed);
        return "";
      }
    }
  );

  return { rendered, used, missing };
}

export function renderTemplate(
  template: string,
  data: Record<string, unknown>
): TemplateResult {
  // Process in order: conditionals, loops, then variables
  let result = processConditionals(template, data);
  result = processLoops(result, data);
  const { rendered, used, missing } = processVariables(result, data);

  return {
    template,
    rendered,
    variablesUsed: [...new Set(used)],
    variablesMissing: [...new Set(missing)],
  };
}
