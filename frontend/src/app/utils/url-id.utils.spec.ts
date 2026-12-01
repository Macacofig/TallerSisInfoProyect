import { codificarId, decodificarId } from './url-id.utils';

describe('url-id.utils', () => {
  it.each([1, 2, 25, 12345, 4294967295])(
    'codifica y decodifica el id %s sin perder información',
    (id) => {
      const token = codificarId(id);

      expect(token).not.toBe(String(id));
      expect(token).toMatch(/^x[0-9a-z]{1,7}$/);
      expect(decodificarId(token)).toBe(id);
    }
  );

  it('genera tokens distintos y sin relación visible entre ids consecutivos', () => {
    const tokens = [1, 2, 3, 4, 5].map((id) => codificarId(id));

    expect(new Set(tokens).size).toBe(tokens.length);
    expect(tokens).not.toContain('1');
    expect(tokens).not.toContain('2');
  });

  it('acepta enlaces antiguos con el id numérico', () => {
    expect(decodificarId('1')).toBe(1);
    expect(decodificarId(' 25 ')).toBe(25);
  });

  it.each([
    '',
    '   ',
    '0',
    '-1',
    'x',
    'x!',
    'm123',
    '1abc',
    'x00',
    'x12345678'
  ])('rechaza el valor inválido %j', (valor) => {
    expect(decodificarId(valor)).toBeNull();
  });

  it.each([0, -1, 1.5, Number.NaN, Number.POSITIVE_INFINITY, 4294967296])(
    'no codifica el id inválido %s',
    (id) => {
      expect(codificarId(id)).toBe('');
      expect(decodificarId(codificarId(id))).toBeNull();
    }
  );
});
