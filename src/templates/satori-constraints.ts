// Satori-compatible CSS properties and element whitelist
// Reference: https://github.com/vercel/satori#css

export const ALLOWED_ELEMENTS = new Set([
  'div', 'span', 'p', 'img', 'svg', 'path', 'circle', 'rect',
  'line', 'polyline', 'polygon', 'text', 'g', 'defs',
  'clipPath', 'mask', 'linearGradient', 'radialGradient', 'stop',
]);

export const ALLOWED_CSS_PROPERTIES = new Set([
  // Display & Flexbox
  'display',
  'flexDirection', 'flexWrap', 'justifyContent', 'alignItems', 'alignContent',
  'alignSelf', 'flex', 'flexGrow', 'flexShrink', 'flexBasis',
  'gap', 'rowGap', 'columnGap',

  // Box model
  'width', 'height', 'minWidth', 'minHeight', 'maxWidth', 'maxHeight',
  'padding', 'paddingTop', 'paddingRight', 'paddingBottom', 'paddingLeft',
  'margin', 'marginTop', 'marginRight', 'marginBottom', 'marginLeft',

  // Position
  'position', 'top', 'right', 'bottom', 'left',

  // Visual
  'backgroundColor', 'backgroundImage',
  'border', 'borderWidth', 'borderStyle', 'borderColor', 'borderRadius',
  'borderTop', 'borderRight', 'borderBottom', 'borderLeft',
  'borderTopWidth', 'borderRightWidth', 'borderBottomWidth', 'borderLeftWidth',
  'borderTopStyle', 'borderRightStyle', 'borderBottomStyle', 'borderLeftStyle',
  'borderTopColor', 'borderRightColor', 'borderBottomColor', 'borderLeftColor',
  'borderTopLeftRadius', 'borderTopRightRadius',
  'borderBottomLeftRadius', 'borderBottomRightRadius',
  'opacity', 'overflow',
  'boxShadow',
  'transform', 'transformOrigin',

  // Text
  'color', 'fontFamily', 'fontSize', 'fontWeight', 'fontStyle',
  'textAlign', 'letterSpacing', 'lineHeight', 'textDecoration',
  'textTransform', 'whiteSpace', 'textShadow', 'lineClamp',
  'textOverflow', 'wordBreak',

  // Image
  'objectFit', 'objectPosition',
]);

export const BANNED_CSS_PROPERTIES = new Set([
  'grid', 'gridTemplateColumns', 'gridTemplateRows', 'gridColumn', 'gridRow',
  'gridArea', 'gridGap', 'gridAutoFlow', 'gridAutoColumns', 'gridAutoRows',
  'zIndex',
  'animation', 'animationName', 'animationDuration', 'transition',
  'transitionProperty', 'transitionDuration',
  'content',
  'cursor', 'pointerEvents', 'userSelect',
  'filter', 'backdropFilter',
  'clipPath', 'mask',
]);

export const BANNED_PATTERNS = [
  'useState', 'useEffect', 'useRef', 'useCallback', 'useMemo', 'useContext',
  'useReducer', 'useLayoutEffect',
  'dangerouslySetInnerHTML',
  'className',
  'require(', 'import(',
];

// System prompt constraints formatted for Claude
export function getSatoriConstraintsPrompt(): string {
  return `
CRITICAL RENDERING CONSTRAINTS — Your code MUST follow these rules:

1. LAYOUT: Only flexbox is supported. Use display: 'flex' everywhere.
   NO CSS Grid. NO display: 'block', 'inline-block', or 'table'.
   Every container div must have display: 'flex'.

2. STYLES: All styles must be inline JavaScript objects (React style prop).
   NO className, NO CSS-in-JS, NO <style> tags, NO external CSS.

3. ELEMENTS: Only these HTML elements are allowed:
   ${[...ALLOWED_ELEMENTS].join(', ')}

4. CSS PROPERTIES SUPPORTED:
   - Flexbox: display, flexDirection, flexWrap, justifyContent, alignItems,
     alignSelf, flex, flexGrow, flexShrink, flexBasis, gap, rowGap, columnGap
   - Box model: width, height, minWidth, minHeight, maxWidth, maxHeight,
     padding, paddingTop/Right/Bottom/Left, margin, marginTop/Right/Bottom/Left
   - Position: position (absolute/relative), top, right, bottom, left
   - Visual: backgroundColor, backgroundImage (linear-gradient only),
     border, borderWidth, borderStyle, borderColor, borderRadius,
     borderTop/Right/Bottom/Left, opacity, overflow ('hidden' only),
     boxShadow, transform (2D only), transformOrigin
   - Text: color, fontFamily, fontSize, fontWeight, fontStyle,
     textAlign, letterSpacing, lineHeight, textDecoration,
     textTransform, whiteSpace, textShadow, lineClamp
   - Other: objectFit (for img)

5. NOT SUPPORTED (DO NOT USE):
   - CSS Grid (grid, gridTemplateColumns, etc.)
   - z-index
   - 3D transforms
   - calc()
   - CSS variables
   - overflow: 'scroll' or 'auto'
   - animation, transition
   - :hover, :focus, or any pseudo-selectors
   - content property
   - filter, backdropFilter

6. OUTPUT FORMAT: Return ONLY a single default-exported function component.
   It must accept a single prop: { width: number, height: number }.
   It must return JSX. NO useState, useEffect, or any hooks.
   NO dangerouslySetInnerHTML.

7. IMAGES: Use the img element with src as an absolute URL or base64 data URI.
   Always specify width and height on every img element.

8. The component must adapt its layout based on the width and height props.
   Use conditional logic (ternary operators) to adjust fontSize, flexDirection,
   padding, etc. based on the aspect ratio and dimensions.
`.trim();
}
