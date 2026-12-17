export interface ResumenMateria {
  materiaId: number;
  resumen: string | null;
  estadoNuevaActualizacionCalificacion?: boolean;
}

export interface ResumenMateriaActualizacionResponse {
  materiasPendientes: number;
  materiasActualizadas: number;
  materiasSinTextosValidos: number;
  materiasConError: number;
  errores: string[];
}
