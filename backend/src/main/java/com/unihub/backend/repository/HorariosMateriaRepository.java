package com.unihub.backend.repository;

import com.unihub.backend.entity.HorariosMateria;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Collection;
import java.util.List;

public interface HorariosMateriaRepository extends JpaRepository<HorariosMateria, Long> {

    List<HorariosMateria> findAllByIdMateriaIn(Collection<Long> idsMateria);
}
