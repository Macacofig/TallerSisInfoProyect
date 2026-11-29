package com.unihub.backend.entity;

import jakarta.persistence.CollectionTable;
import jakarta.persistence.Column;
import jakarta.persistence.ElementCollection;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.OrderColumn;
import jakarta.persistence.Table;

import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "horarios_materia")
public class HorariosMateria {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "id_materia", nullable = false)
    private Long idMateria;

    @Column(name = "sigla", nullable = false)
    private String sigla;

    @Column(name = "paralelo", nullable = false)
    private Integer paralelo;

    @Column(name = "nombre_materia", nullable = false)
    private String nombreMateria;

    @ElementCollection(fetch = FetchType.EAGER)
    @CollectionTable(
            name = "horarios_materia_bloque",
            joinColumns = @JoinColumn(name = "id_horario_materia")
    )
    @OrderColumn(name = "posicion")
    private List<HorarioMateriaBloque> horarios = new ArrayList<>();

    public HorariosMateria() {
    }

    public HorariosMateria(
            Long idMateria,
            String sigla,
            Integer paralelo,
            String nombreMateria,
            List<HorarioMateriaBloque> horarios
    ) {
        this.idMateria = idMateria;
        this.sigla = sigla == null ? "" : sigla.trim();
        this.paralelo = paralelo == null ? 1 : paralelo;
        this.nombreMateria = nombreMateria == null ? "" : nombreMateria.trim();
        this.horarios = horarios == null ? new ArrayList<>() : new ArrayList<>(horarios);
    }

    public Long getId() {
        return id;
    }

    public Long getIdMateria() {
        return idMateria;
    }

    public String getSigla() {
        return sigla;
    }

    public Integer getParalelo() {
        return paralelo;
    }

    public String getNombreMateria() {
        return nombreMateria;
    }

    public List<HorarioMateriaBloque> getHorarios() {
        return horarios == null ? List.of() : List.copyOf(horarios);
    }
}
