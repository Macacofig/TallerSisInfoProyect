package com.unihub.backend.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Embeddable;

@Embeddable
public class HorarioMateriaBloque {

    @Column(name = "nombre_docente", nullable = false)
    private String nombreDocente;

    @Column(name = "dia", nullable = false)
    private int dia;

    @Column(name = "horas", nullable = false)
    private String horas;

    public HorarioMateriaBloque() {
    }

    public HorarioMateriaBloque(String nombreDocente, int dia, String horas) {
        this.nombreDocente = nombreDocente == null ? "" : nombreDocente.trim();
        this.dia = dia;
        this.horas = horas == null ? "" : horas.trim();
    }

    public String getNombreDocente() {
        return nombreDocente;
    }

    public int getDia() {
        return dia;
    }

    public String getHoras() {
        return horas;
    }
}
