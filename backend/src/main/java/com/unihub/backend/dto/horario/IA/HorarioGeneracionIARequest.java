package com.unihub.backend.dto.horario;

import java.util.List;

public record HorarioGeneracionIARequest(
        List<HorarioResponse1> materias,
        HorarioFiltroRequest filtros
) {}