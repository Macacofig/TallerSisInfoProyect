import { formatMathText } from './math-text';

describe('formatMathText', () => {
  it('renders number sets and generic superscripts from inline math', () => {
    expect(formatMathText('Vectores en $R^n$ y $\\mathbb{Q}^{m+1}$.'))
      .toBe('Vectores en ℝⁿ y ℚᵐ⁺¹.');
  });

  it('renders grouped subscripts and leaves unsupported notation readable', () => {
    expect(formatMathText('Términos $x_{i+1}$ y $\\frac{a}{b}$.'))
      .toBe('Términos xᵢ₊₁ y \\frac{a}{b}.');
  });

  it('preserves ordinary text that is not delimited as math', () => {
    expect(formatMathText('Variable R^n sin delimitadores.'))
      .toBe('Variable R^n sin delimitadores.');
  });
});
