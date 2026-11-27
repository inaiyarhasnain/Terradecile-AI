package com.terradecile.entity;

import jakarta.persistence.*;

/** A field sales representative who owns one territory. */
@Entity
@Table(name = "sales_reps")
public class SalesRep {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    /** Business id such as REP001. Sales transactions refer to this value. */
    @Column(nullable = false, unique = true, length = 20)
    private String repId;

    @Column(nullable = false)
    private String name;

    @Column(nullable = false)
    private String email;

    /** Territory this rep covers. */
    @Column(nullable = false, length = 20)
    private String terrNbr;

    /** ACTIVE or INACTIVE. */
    @Column(nullable = false, length = 20)
    private String status;

    public SalesRep() {
    }

    public SalesRep(String repId, String name, String email, String terrNbr, String status) {
        this.repId = repId;
        this.name = name;
        this.email = email;
        this.terrNbr = terrNbr;
        this.status = status;
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public String getRepId() { return repId; }
    public void setRepId(String repId) { this.repId = repId; }

    public String getName() { return name; }
    public void setName(String name) { this.name = name; }

    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }

    public String getTerrNbr() { return terrNbr; }
    public void setTerrNbr(String terrNbr) { this.terrNbr = terrNbr; }

    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
}
