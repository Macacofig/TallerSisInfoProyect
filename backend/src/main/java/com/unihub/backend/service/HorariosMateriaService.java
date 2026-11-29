package com.unihub.backend.service;

import com.unihub.backend.dto.horario.HorarioMateriaRequest;
import com.unihub.backend.dto.horario.HorariosMateriaCargaRequest;
import com.unihub.backend.dto.horario.HorariosMateriaResponse;
import com.unihub.backend.entity.HorariosMateria;
import com.unihub.backend.entity.Materia;
import com.unihub.backend.exception.BadRequestException;
import com.unihub.backend.exception.ResourceNotFoundException;
import com.unihub.backend.mapper.horario.HorariosMateriaMapper;
import com.unihub.backend.repository.HorariosMateriaRepository;
import com.unihub.backend.repository.MateriaRepository;
import org.springframework.stereotype.Service;

import java.util.Comparator;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Set;

@Service
public class HorariosMateriaService {

    private final HorariosMateriaRepository horariosMateriaRepository;
    private final MateriaRepository materiaRepository;
    private final MateriaCursableService materiaCursableService;
    private final HorariosMateriaMapper mapper;

    public HorariosMateriaService(
            HorariosMateriaRepository horariosMateriaRepository,
            MateriaRepository materiaRepository,
            MateriaCursableService materiaCursableService,
            HorariosMateriaMapper mapper
    ) {
        this.horariosMateriaRepository = horariosMateriaRepository;
        this.materiaRepository = materiaRepository;
        this.materiaCursableService = materiaCursableService;
        this.mapper = mapper;
    }

    public HorariosMateriaResponse guardar(HorariosMateriaCargaRequest request) {
        Long idMateria = resolverIdMateria(request);
        HorariosMateria guardada = horariosMateriaRepository.save(mapper.toEntity(request, idMateria));
        return mapper.toResponse(guardada);
    }

    public List<HorariosMateriaResponse> listar() {
        return horariosMateriaRepository.findAll().stream()
                .sorted(Comparator.comparing(HorariosMateria::getIdMateria)
                        .thenComparing(HorariosMateria::getParalelo))
                .map(mapper::toResponse)
                .toList();
    }

    public List<HorarioMateriaRequest> obtenerHorariosCrudos(
            String carreraTotal,
            Long idEstudiante
    ) {
        List<Materia> cursables = materiaCursableService.obtenerMateriasCursables(carreraTotal, idEstudiante);
        Set<Long> ids = new HashSet<>();
        for (Materia materia : cursables) {
            if (materia != null && materia.getId() != null) {
                ids.add(materia.getId());
            }
        }

        if (ids.isEmpty()) {
            return List.of();
        }

        return horariosMateriaRepository.findAllByIdMateriaIn(ids).stream()
                .sorted(Comparator.comparing(HorariosMateria::getIdMateria)
                        .thenComparing(HorariosMateria::getParalelo)
                        .thenComparing(HorariosMateria::getId,
                                Comparator.nullsLast(Comparator.naturalOrder())))
                .map(mapper::toHorarioMateriaRequest)
                .toList();
    }

    private Long resolverIdMateria(HorariosMateriaCargaRequest request) {
        if (request.idMateria() != null) {
            if (materiaRepository.findById(request.idMateria()).isEmpty()) {
                throw new ResourceNotFoundException("Materia no encontrada");
            }
            return request.idMateria();
        }

        String sigla = request.sigla() == null ? "" : normalizar(request.sigla());
        return materiaRepository.findAll().stream()
                .filter(materia -> materia.getCodigo() != null)
                .filter(materia -> normalizar(materia.getCodigo()).equals(sigla))
                .map(Materia::getId)
                .findFirst()
                .orElseThrow(() -> new BadRequestException(
                        "No se encontró la materia con la sigla indicada"));
    }

    private String normalizar(String valor) {
        return valor.trim().replaceAll("\\s+", " ").toLowerCase(Locale.ROOT);
    }
}
