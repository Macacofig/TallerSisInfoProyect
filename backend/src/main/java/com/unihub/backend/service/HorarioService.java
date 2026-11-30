package com.unihub.backend.service;

import com.unihub.backend.ClassHelpers.Horario.HorarioTrabajo;
import com.unihub.backend.ClassHelpers.Horario.Oferta;
import com.unihub.backend.ClassHelpers.Horario.SolucionHorario;
import com.unihub.backend.dto.horario.HorarioFiltroRequest;
import com.unihub.backend.dto.horario.HorarioGeneracionRequest;
import com.unihub.backend.dto.horario.HorarioMateriaRequest;
import com.unihub.backend.dto.horario.HorarioNormalizacionResponse;
import com.unihub.backend.dto.horario.HorarioResponse1;
import com.unihub.backend.dto.horario.HorarioResponse2;
import com.unihub.backend.mapper.horario.HorarioMapper;
import com.unihub.backend.mapper.horario.MapeoGeneracion;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;
import org.springframework.stereotype.Service;

@Service
public class HorarioService {

    private record SesionHorario(
            Map<Long, List<Oferta>> ofertasPorMateria,
            MapeoGeneracion mapeo,
            List<HorarioMateriaRequest> materiasCrudas
    ) {
    }

    private final Map<String, SesionHorario> sesiones = new ConcurrentHashMap<>();
    private final HorarioMapper horarioMapper;
    private final HorarioGeneradorService horarioGeneradorService;

    public HorarioService() {
        this(new HorarioMapper(), new HorarioGeneradorService());
    }

    public HorarioService(HorarioMapper horarioMapper, HorarioGeneradorService horarioGeneradorService) {
        this.horarioMapper = horarioMapper;
        this.horarioGeneradorService = horarioGeneradorService;
    }

    public HorarioNormalizacionResponse normalizarEntradaCruda(List<HorarioMateriaRequest> materiasCrudas) {
        return normalizarEntradaCruda(materiasCrudas, null);
    }

    /**
     * Normaliza materias crudas. Si se recibe un sessionId existente, las materias
     * nuevas se acumulan a la sesión y se devuelve la lista completa con el mismo
     * sessionId. Si no, se crea una sesión nueva.
     */
    public HorarioNormalizacionResponse normalizarEntradaCruda(
            List<HorarioMateriaRequest> materiasCrudas,
            String sessionId
    ) {
        List<HorarioMateriaRequest> nuevas =
                materiasCrudas == null ? List.of() : List.copyOf(materiasCrudas);

        String idSesion;
        List<HorarioMateriaRequest> combinadas;

        if (sessionId != null && !sessionId.isBlank() && sesiones.containsKey(sessionId)) {
            idSesion = sessionId;
            combinadas = new ArrayList<>(sesiones.get(sessionId).materiasCrudas());
            Set<String> claves = new HashSet<>();
            for (HorarioMateriaRequest materia : combinadas) {
                claves.add(claveMateria(materia));
            }
            for (HorarioMateriaRequest materia : nuevas) {
                if (claves.add(claveMateria(materia))) {
                    combinadas.add(materia);
                }
            }
        } else {
            idSesion = UUID.randomUUID().toString();
            combinadas = nuevas;
        }

        MapeoGeneracion mapeo = horarioMapper.crearMapeo(combinadas);
        List<HorarioResponse1> salida = horarioMapper.toResponse1(combinadas, mapeo);
        List<HorarioTrabajo> trabajos = horarioMapper.toHorarioTrabajo(combinadas, mapeo);
        Map<Long, List<Oferta>> ofertasPorMateria = horarioMapper.agruparPorMateria(trabajos);

        sesiones.put(idSesion, new SesionHorario(ofertasPorMateria, mapeo, List.copyOf(combinadas)));
        return new HorarioNormalizacionResponse(idSesion, salida);
    }

    public List<HorarioResponse2> generarDesdeSession(HorarioGeneracionRequest request) {
        if (request == null || request.sessionId() == null || request.sessionId().isBlank()) {
            return List.of();
        }

        // La sesión se conserva para poder generar varias veces y seguir
        // acumulando materias con obtenerDatos.
        SesionHorario sesion = sesiones.get(request.sessionId());
        if (sesion == null) {
            return List.of();
        }

        HorarioFiltroRequest filtros = request.filtros() == null
                ? new HorarioFiltroRequest(null, null, null, null, false)
                : request.filtros();
        List<SolucionHorario> soluciones = horarioGeneradorService.generar(
                sesion.ofertasPorMateria(), filtros, sesion.mapeo());
        return horarioMapper.toResponse2(soluciones, sesion.mapeo());
    }

    private String claveMateria(HorarioMateriaRequest materia) {
        String sigla = materia.siglaMateria1() == null ? "" : materia.siglaMateria1();
        Integer paralelo = materia.paralelo1() == null ? 1 : materia.paralelo1();
        String docente = materia.horarios() == null || materia.horarios().isEmpty()
                ? ""
                : materia.horarios().getFirst().docenteNombre1();

        return normalizar(sigla) + "|" + paralelo + "|" + normalizar(docente);
    }

    private String normalizar(String valor) {
        return (valor == null ? "" : valor).trim().toLowerCase(Locale.ROOT);
    }
}
