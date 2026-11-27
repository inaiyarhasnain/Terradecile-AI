package com.terradecile.entity;

import jakarta.persistence.*;

/** A sales territory, for example "N1R1D1T01" = Manhattan. */
@Entity
@Table(name = "territories")
public class Territory {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    /** Business code: Nation 1, Region 1, District 1, Territory 01. */
    @Column(nullable = false, unique = true, length = 20)
    private String terrNbr;

    @Column(nullable = false)
    private String terrName;

    @Column(nullable = false)
    private String regionName;

    /** Number of doctors (HCPs) currently targeted in this territory. Kept in sync by auto-balance. */
    @Column(nullable = false)
    private int activeDoctorTarget;

    public Territory() {
    }

    public Territory(String terrNbr, String terrName, String regionName, int activeDoctorTarget) {
        this.terrNbr = terrNbr;
        this.terrName = terrName;
        this.regionName = regionName;
        this.activeDoctorTarget = activeDoctorTarget;
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public String getTerrNbr() { return terrNbr; }
    public void setTerrNbr(String terrNbr) { this.terrNbr = terrNbr; }

    public String getTerrName() { return terrName; }
    public void setTerrName(String terrName) { this.terrName = terrName; }

    public String getRegionName() { return regionName; }
    public void setRegionName(String regionName) { this.regionName = regionName; }

    public int getActiveDoctorTarget() { return activeDoctorTarget; }
    public void setActiveDoctorTarget(int activeDoctorTarget) { this.activeDoctorTarget = activeDoctorTarget; }
}
