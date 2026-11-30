package com.unihub.backend.mapper.horario;

import com.unihub.backend.dto.horario.HorarioBloqueRequest;
import com.unihub.backend.dto.horario.HorarioMateriaBloqueCargaRequest;
import com.unihub.backend.dto.horario.HorarioMateriaRequest;
import com.unihub.backend.dto.horario.HorarioMateriaBloqueCargaResponse;
import com.unihub.backend.dto.horario.HorariosMateriaCargaRequest;
import com.unihub.backend.dto.horario.HorariosMateriaResponse;
import com.unihub.backend.entity.HorarioMateriaBloque;
import com.unihub.backend.entity.HorariosMateria;
import org.springframework.stereotype.Component;

import java.util.List;

@Component
public class HorariosMateriaMapper {

    public HorariosMateria toEntity(HorariosMateriaCargaRequest request, Long idMateria) {
        List<HorarioMateriaBloque> bloques = request.horarios().stream()
                .map(this::toEntity)
                .toList();
        return new HorariosMateria(
                idMateria,
                request.sigla(),
                request.paralelo(),
                request.nombreMateria(),
                bloques
        );
    }

    public HorarioMateriaBloque toEntity(HorarioMateriaBloqueCargaRequest request) {
        return new HorarioMateriaBloque(
                request.nombreDocente(),
                request.dia(),
                request.horas()
        );
    }

    public HorariosMateriaResponse toResponse(HorariosMateria entidad) {
        return new HorariosMateriaResponse(
                entidad.getId(),
                entidad.getIdMateria(),
                entidad.getSigla(),
                entidad.getParalelo(),
                entidad.getNombreMateria(),
                entidad.getHorarios().stream()
                        .map(this::toResponse)
                        .toList()
        );
    }

    public HorarioMateriaRequest toHorarioMateriaRequest(HorariosMateria entidad) {
        List<HorarioBloqueRequest> bloques = entidad.getHorarios().stream()
                .map(bloque -> new HorarioBloqueRequest(
                        bloque.getNombreDocente(),
                        bloque.getDia(),
                        bloque.getHoras()
                ))
                .toList();

        return new HorarioMateriaRequest(
                entidad.getSigla(),
                entidad.getParalelo(),
                entidad.getNombreMateria(),
                bloques
        );
    }

    private HorarioMateriaBloqueCargaResponse toResponse(HorarioMateriaBloque bloque) {
        return new HorarioMateriaBloqueCargaResponse(
                bloque.getNombreDocente(),
                bloque.getDia(),
                bloque.getHoras()
        );
    }
}
