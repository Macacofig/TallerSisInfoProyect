
package com.unihub.backend.dto.resumen;

import java.util.List;

public record ResumenMateriaResponse(
        int materiasPendientes,
        int materiasActualizadas,
        int materiasSinTextosValidos,
        int materiasConError,
        List<String> errores
) {
}
