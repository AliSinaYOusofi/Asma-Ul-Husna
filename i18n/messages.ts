import { isStructurallySame, parse, TYPE, type MessageFormatElement } from "@formatjs/icu-messageformat-parser";
import type { AbstractIntlMessages as Messages } from "next-intl";

function isCatalog(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

const visibleText = /[^\s\p{Default_Ignorable_Code_Point}]/u;

function hasContent(nodes: MessageFormatElement[]) {
  return nodes.some(node => node.type !== TYPE.literal || visibleText.test(node.value));
}

// Allow locale-specific plural categories while preserving how values are rendered.
function renderShape(elements: MessageFormatElement[]) {
  const shape = new Set<string>();
  function visit(nodes: MessageFormatElement[], parent = "") {
    for (const node of nodes) {
      if (node.type === TYPE.literal || node.type === TYPE.pound) continue;
      if (node.type === TYPE.tag) {
        shape.add(JSON.stringify([parent, node.value, hasContent(node.children)]));
        visit(node.children, node.value);
      } else {
        const format = node.type === TYPE.plural ? [node.pluralType, node.offset]
          : node.type === TYPE.number && node.style;
        shape.add(JSON.stringify([node.type, node.value, format]));
        if (node.type === TYPE.select || node.type === TYPE.plural) {
          for (const { value } of Object.values(node.options)) {
            if (!hasContent(value)) shape.add(JSON.stringify(["empty", node.type, node.value]));
            visit(value, parent);
          }
        }
      }
    }
  }
  visit(elements);
  return JSON.stringify([...shape].sort());
}

function isUsableMessage(source: string, value: unknown): value is string {
  if (typeof value !== "string" || !visibleText.test(value)) return false;
  if (!/[{<]/.test(source) && !/[{<]/.test(value)) return true;
  try {
    const original = parse(source), candidate = parse(value);
    return isStructurallySame(original, candidate).success && renderShape(original) === renderShape(candidate);
  } catch {
    return false;
  }
}

export function withMessageFallback(fallback: Messages, translations: unknown): Messages {
  if (!isCatalog(translations)) return fallback;
  return Object.fromEntries(Object.entries(fallback).map(([key, source]) => {
    if (!Object.hasOwn(translations, key)) return [key, source];
    const value = translations[key];
    if (typeof source === "string") {
      return [key, isUsableMessage(source, value) ? value : source];
    }
    return [key, withMessageFallback(source, value)];
  }));
}
