export type MateriaArea =
  | 'CIENCIAS_BASICAS'
  | 'ING_SOFTWARE'
  | 'IA'
  | 'SISTEMAS_INFO'
  | 'HARDWARE_REDES'
  | 'OPTATIVA'
  | 'GENERICA';

export interface MateriaTree {
  sigla: string;
  nombre: string;
  carrera?: string;
  creditos: number;
  area: MateriaArea;
  semestreReferencia: number;
  prerrequisitos: string[];
}
