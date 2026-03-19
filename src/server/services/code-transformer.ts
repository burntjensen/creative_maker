import { transform } from 'esbuild';
import vm from 'node:vm';
import React from 'react';

export interface TransformResult {
  success: true;
  element: React.ReactNode;
  transpiledCode: string;
}

export interface TransformError {
  success: false;
  error: string;
}

export type TransformOutput = TransformResult | TransformError;

export interface TranspileResult {
  success: true;
  transpiledCode: string;
}

export interface TranspileError {
  success: false;
  error: string;
}

export type TranspileOutput = TranspileResult | TranspileError;

// Cache for transpiled template code to avoid repeated esbuild calls
const transpileCache = new Map<string, TranspileOutput>();

/**
 * Transpile TSX template code to JS (cached by code content).
 * This is the expensive step that should only happen once per unique template.
 */
export async function transpileTemplate(code: string): Promise<TranspileOutput> {
  const cached = transpileCache.get(code);
  if (cached) return cached;

  try {
    let processedCode = code;

    // Handle "export default function Ad" -> "function Ad"
    processedCode = processedCode.replace(
      /export\s+default\s+function\s+(\w+)/,
      'function $1'
    );

    // Handle "export default function(" -> "var __Component__ = function("
    processedCode = processedCode.replace(
      /export\s+default\s+function\s*\(/,
      'var __Component__ = function('
    );

    // Find the component name
    const funcMatch = processedCode.match(/function\s+(\w+)\s*\(\s*\{/);
    const componentName = funcMatch ? funcMatch[1] : '__Component__';

    // Append assignment at end
    if (componentName !== '__Component__') {
      processedCode += `\nvar __Component__ = ${componentName};`;
    }

    // Transpile TSX → JS using esbuild
    const transpiled = await transform(processedCode, {
      loader: 'tsx',
      jsx: 'transform',
      jsxFactory: 'React.createElement',
      jsxFragment: 'React.Fragment',
      format: 'cjs',
      target: 'es2022',
    });

    const result: TranspileResult = {
      success: true,
      transpiledCode: transpiled.code,
    };
    transpileCache.set(code, result);
    return result;
  } catch (err) {
    const result: TranspileError = {
      success: false,
      error: err instanceof Error ? err.message : String(err),
    };
    transpileCache.set(code, result);
    return result;
  }
}

/**
 * Instantiate a pre-transpiled component with given dimensions and props.
 * Use this when you have already transpiled the template via transpileTemplate().
 */
export function instantiateElement(
  transpiledCode: string,
  width: number,
  height: number,
  props: Record<string, unknown> = {}
): TransformOutput {
  try {
    const sandbox = {
      React: {
        createElement: React.createElement,
        Fragment: React.Fragment,
      },
      console: { log: () => {}, warn: () => {}, error: () => {} },
      __Component__: null as any,
    };

    const context = vm.createContext(sandbox);

    const wrappedCode = `
      try {
        ${transpiledCode}
      } catch (e) {
        throw new Error('Component execution error: ' + e.message);
      }
    `;

    vm.runInContext(wrappedCode, context, { timeout: 5000 });

    const Component = sandbox.__Component__;
    if (typeof Component !== 'function') {
      return {
        success: false,
        error: 'Generated code did not produce a callable component function',
      };
    }

    const element = Component({ width, height, ...props });

    if (!element) {
      return {
        success: false,
        error: 'Component returned null or undefined',
      };
    }

    return {
      success: true,
      element,
      transpiledCode,
    };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : String(err),
    };
  }
}

/**
 * Full transform: transpile + instantiate in one call.
 * For repeated rendering of the same template, prefer transpileTemplate() + instantiateElement().
 */
export async function transformToElement(
  code: string,
  width: number,
  height: number,
  props: Record<string, unknown> = {}
): Promise<TransformOutput> {
  const transpiled = await transpileTemplate(code);
  if (!transpiled.success) {
    return transpiled;
  }
  return instantiateElement(transpiled.transpiledCode, width, height, props);
}
