const SUPERSCRIPTS: Readonly<Record<string, string>> = {
  '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹',
  '+': '⁺', '-': '⁻', '=': '⁼', '(': '⁽', ')': '⁾',
  a: 'ᵃ', b: 'ᵇ', c: 'ᶜ', d: 'ᵈ', e: 'ᵉ', f: 'ᶠ', g: 'ᵍ', h: 'ʰ', i: 'ⁱ', j: 'ʲ', k: 'ᵏ', l: 'ˡ',
  m: 'ᵐ', n: 'ⁿ', o: 'ᵒ', p: 'ᵖ', r: 'ʳ', s: 'ˢ', t: 'ᵗ', u: 'ᵘ', v: 'ᵛ', w: 'ʷ', x: 'ˣ', y: 'ʸ', z: 'ᶻ',
};

const SUBSCRIPTS: Readonly<Record<string, string>> = {
  '0': '₀', '1': '₁', '2': '₂', '3': '₃', '4': '₄', '5': '₅', '6': '₆', '7': '₇', '8': '₈', '9': '₉',
  '+': '₊', '-': '₋', '=': '₌', '(': '₍', ')': '₎',
  a: 'ₐ', e: 'ₑ', h: 'ₕ', i: 'ᵢ', j: 'ⱼ', k: 'ₖ', l: 'ₗ', m: 'ₘ', n: 'ₙ', o: 'ₒ', p: 'ₚ', r: 'ᵣ',
  s: 'ₛ', t: 'ₜ', u: 'ᵤ', v: 'ᵥ', x: 'ₓ',
};

const NUMBER_SETS: Readonly<Record<string, string>> = {
  R: 'ℝ', N: 'ℕ', Z: 'ℤ', Q: 'ℚ', C: 'ℂ',
};

const MATH_SYMBOLS: Readonly<Record<string, string>> = {
  '\\alpha': 'α', '\\beta': 'β', '\\theta': 'θ', '\\pi': 'π', '\\infty': '∞',
  '\\cdot': '·', '\\times': '×', '\\in': '∈', '\\to': '→', '\\leq': '≤', '\\geq': '≥',
};

function script(text: string, symbols: Readonly<Record<string, string>>): string | null {
  let result = '';
  for (const character of text) {
    const converted = symbols[character];
    if (!converted) return null;
    result += converted;
  }
  return result;
}

function formatFormula(formula: string): string {
  return formula
    .replace(/\\mathbb\s*\{([A-Z])\}/g, (_match, set: string) => NUMBER_SETS[set] ?? set)
    .replace(/(?<![\p{L}])([RNZQC])(?![\p{L}])/gu, (_match, set: string) => NUMBER_SETS[set])
    .replace(/\\(?:alpha|beta|theta|pi|infty|cdot|times|in|to|leq|geq)\b/g, command => MATH_SYMBOLS[command])
    .replace(/([\p{L}\p{N}])\s*\^\s*(?:\{([^{}]+)\}|([\p{L}\p{N}]))/gu,
      (match, base: string, grouped?: string, single?: string) => {
        const power = script(grouped ?? single ?? '', SUPERSCRIPTS);
        return power === null ? match : `${base}${power}`;
      })
    .replace(/([\p{L}\p{N}])\s*_\s*(?:\{([^{}]+)\}|([\p{L}\p{N}]))/gu,
      (match, base: string, grouped?: string, single?: string) => {
        const subscript = script(grouped ?? single ?? '', SUBSCRIPTS);
        return subscript === null ? match : `${base}${subscript}`;
      });
}

// shortcut: renders common inline notation only; use KaTeX if backend summaries need fractions or aligned formulas.
export function formatMathText(text: string): string {
  return text.replace(/\${1,2}([^$\n]+?)\${1,2}/g, (_match, formula: string) => formatFormula(formula));
}
