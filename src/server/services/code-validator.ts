import { transform } from 'esbuild';
import {
  ALLOWED_ELEMENTS,
  ALLOWED_CSS_PROPERTIES,
  BANNED_PATTERNS,
} from '../../templates/satori-constraints';

export interface ValidationResult {
  valid: boolean;
  errors: ValidationError[];
  fixedCode?: string;
}

export interface ValidationError {
  type: 'syntax' | 'banned_pattern' | 'disallowed_element' | 'disallowed_css' | 'missing_export';
  message: string;
  autoFixable: boolean;
}

export async function validateCode(code: string): Promise<ValidationResult> {
  const errors: ValidationError[] = [];

  // 1. Check for banned patterns
  for (const pattern of BANNED_PATTERNS) {
    if (code.includes(pattern)) {
      errors.push({
        type: 'banned_pattern',
        message: `Code contains banned pattern: "${pattern}"`,
        autoFixable: pattern === 'className',
      });
    }
  }

  // 2. Check for disallowed elements (simple regex check)
  const jsxTagRegex = /<(\w+)[\s>/]/g;
  let match;
  while ((match = jsxTagRegex.exec(code)) !== null) {
    const tag = match[1];
    // Skip component names (start with uppercase)
    if (tag[0] === tag[0].toUpperCase()) continue;
    if (!ALLOWED_ELEMENTS.has(tag)) {
      errors.push({
        type: 'disallowed_element',
        message: `Disallowed HTML element: <${tag}>`,
        autoFixable: false,
      });
    }
  }

  // 3. Check for disallowed CSS properties (look for them in style objects)
  const gridProps = ['gridTemplateColumns', 'gridTemplateRows', 'gridColumn', 'gridRow',
    'gridArea', 'gridGap', 'gridAutoFlow'];
  for (const prop of gridProps) {
    if (code.includes(prop)) {
      errors.push({
        type: 'disallowed_css',
        message: `Disallowed CSS property: ${prop} (CSS Grid is not supported)`,
        autoFixable: false,
      });
    }
  }

  if (code.includes('zIndex')) {
    errors.push({
      type: 'disallowed_css',
      message: 'Disallowed CSS property: zIndex',
      autoFixable: true,
    });
  }

  // 4. Check for export default
  if (!code.includes('export default') && !code.includes('exports.default')) {
    errors.push({
      type: 'missing_export',
      message: 'Code must have a default export',
      autoFixable: false,
    });
  }

  // 5. Syntax check via esbuild
  try {
    await transform(code, {
      loader: 'tsx',
      jsx: 'transform',
      jsxFactory: 'React.createElement',
      jsxFragment: 'React.Fragment',
      format: 'esm',
    });
  } catch (err) {
    errors.push({
      type: 'syntax',
      message: `Syntax error: ${err instanceof Error ? err.message : String(err)}`,
      autoFixable: false,
    });
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}

export function autoFixCode(code: string, errors: ValidationError[]): string {
  let fixed = code;

  for (const error of errors) {
    if (!error.autoFixable) continue;

    if (error.type === 'banned_pattern' && error.message.includes('className')) {
      // Remove className props
      fixed = fixed.replace(/\s+className="[^"]*"/g, '');
      fixed = fixed.replace(/\s+className=\{[^}]*\}/g, '');
    }

    if (error.type === 'disallowed_css' && error.message.includes('zIndex')) {
      // Remove zIndex properties from style objects
      fixed = fixed.replace(/,?\s*zIndex:\s*\d+/g, '');
    }
  }

  // Fix common display issues
  fixed = fixed.replace(/display:\s*['"]block['"]/g, "display: 'flex'");
  fixed = fixed.replace(/display:\s*['"]inline-block['"]/g, "display: 'flex'");
  fixed = fixed.replace(/display:\s*['"]inline['"]/g, "display: 'flex'");

  return fixed;
}
