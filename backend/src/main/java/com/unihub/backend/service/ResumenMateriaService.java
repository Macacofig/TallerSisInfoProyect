
package com.unihub.backend.service;

import com.unihub.backend.common.LogHelper;
import com.unihub.backend.dto.resumen.ResumenMateriaResponse;
import com.unihub.backend.dto.resumen.ResumenMateriasResponse;
import com.unihub.backend.entity.CalificacionMateria;
import com.unihub.backend.entity.ResumenMateria;
import com.unihub.backend.repository.CalificacionMateriaRepository;
import com.unihub.backend.repository.ResumenMateriaRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Service
public class ResumenMateriaService {

    private final ResumenMateriaRepository resumenRepository;
    private final CalificacionMateriaRepository calificacionRepository;
    private final GeminiService geminiService;

    public ResumenMateriaService(
            ResumenMateriaRepository resumenRepository,
            CalificacionMateriaRepository calificacionRepository,
            GeminiService geminiService
    ) {
        this.resumenRepository = resumenRepository;
        this.calificacionRepository = calificacionRepository;
        this.geminiService = geminiService;
    }

    public ResumenMateriaResponse actualizarResumenes() {

        // 1. Obtener materias pendientes
        List<ResumenMateria> pendientes =
                resumenRepository
                        .findByEstadoNuevaActualizacionCalificacionTrue();

        if (pendientes.isEmpty()) {
            return new ResumenMateriaResponse(
                    0, 0, 0, 0, List.of()
            );
        }

        // 2. Obtener IDs de las materias pendientes
        List<Long> idsMaterias = pendientes.stream()
                .map(r -> r.getMateria().getId())
                .toList();

        // 3. Recuperar todos los textos válidos en una consulta
        List<CalificacionMateria> calificaciones =
                calificacionRepository
                        .findTextosValidosPorMaterias(idsMaterias);

        // 4. Agrupar los textos por materia
        Map<Long, List<String>> textosPorMateria =
                calificaciones.stream()
                        .collect(Collectors.groupingBy(
                                c -> c.getMateria().getId(),
                                HashMap::new,
                                Collectors.mapping(
                                        CalificacionMateria::getPrerequisitosText,
                                        Collectors.toList()
                                )
                        ));

        int actualizadas = 0;
        int sinTextosValidos = 0;
        int conError = 0;

        List<String> errores = new ArrayList<>();

        // 5. Procesar cada materia
        for (ResumenMateria resumen : pendientes) {

            Long materiaId = resumen.getMateria().getId();
            String nombreMateria = resumen.getMateria().getNombre();

            List<String> textos =
                    textosPorMateria.getOrDefault(
                            materiaId,
                            List.of()
                    );

            try {

                // 6. Si no existen textos válidos, finalizar
                if (textos.isEmpty()) {

                    resumen.marcarProcesadoSinCambios();
                    resumenRepository.save(resumen);

                    sinTextosValidos++;

                    continue;
                }

                // 7. Enviar información a Gemini
                String nuevoResumen =
                        geminiService.actualizarResumen(
                                nombreMateria,
                                resumen.getResumen(),
                                textos
                        );

                // 8. Guardar el resumen actualizado
                resumen.actualizarResumen(nuevoResumen);

                resumenRepository.save(resumen);

                actualizadas++;

                LogHelper.info(
                        ResumenMateriaService.class,
                        "Resumen actualizado correctamente para: "
                                + nombreMateria
                );

            } catch (Exception e) {

                // Si falla Gemini, la materia continúa pendiente
                conError++;

                String detalle =
                        "Materia " + nombreMateria
                                + ": " + e.getMessage();

                errores.add(detalle);

                LogHelper.error(
                        ResumenMateriaService.class,
                        "Error al actualizar resumen de "
                                + nombreMateria,
                        e
                );
            }
        }

        // 9. Devolver resultados del procesamiento
        return new ResumenMateriaResponse(
                pendientes.size(),
                actualizadas,
                sinTextosValidos,
                conError,
                errores
        );
    }

    @Transactional(readOnly = true)
    public List<ResumenMateriasResponse> obtenerTodosLosResumenes() {

        return resumenRepository.findAllByOrderByMateria_IdAsc()
            .stream()
            .map(resumen -> new ResumenMateriasResponse(
                resumen.getMateria().getId(),
                resumen.getResumen(),
                resumen.getEstadoNuevaActualizacionCalificacion()
            ))
            .toList();
    }
}
