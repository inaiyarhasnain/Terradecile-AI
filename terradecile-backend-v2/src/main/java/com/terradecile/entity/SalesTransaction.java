package com.terradecile.entity;

import jakarta.persistence.*;
import java.time.LocalDate;

/** Weekly prescription volume for one drug in one ZIP code. */
@Entity
@Table(name = "sales_transactions", indexes = {
        @Index(name = "idx_sales_sale_date", columnList = "sale_date"),
        @Index(name = "idx_sales_drug_date", columnList = "drug_name, sale_date"),
        @Index(name = "idx_sales_rep_id", columnList = "rep_id"),
        @Index(name = "idx_sales_zip_drug", columnList = "zip_code, drug_name"),
        @Index(name = "idx_sales_source_id", columnList = "source_transaction_id")
})
public class SalesTransaction {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 10)
    private String zipCode;

    @Column(nullable = false)
    private String drugName;

    /** New prescriptions. */
    @Column(nullable = false)
    private int nrxUnits;

    /** Refills / continuing prescriptions. */
    @Column(nullable = false)
    private int continueRxUnits;

    /** Total prescriptions = NRx + Continue Rx. */
    @Column(nullable = false)
    private int trxUnits;

    /** Monday of the sales week. */
    @Column(nullable = false)
    private LocalDate saleDate;

    /** Rep credited with the sale (SalesRep.repId). */
    @Column(nullable = false, length = 20)
    private String repId;

    /** Identifier from an imported CSV. Seeded demo rows do not have one. */
    @Column(name = "source_transaction_id", unique = true, length = 80)
    private String sourceTransactionId;

    public SalesTransaction() {
    }

    public SalesTransaction(String zipCode, String drugName, int nrxUnits, int continueRxUnits,
                            int trxUnits, LocalDate saleDate, String repId) {
        this.zipCode = zipCode;
        this.drugName = drugName;
        this.nrxUnits = nrxUnits;
        this.continueRxUnits = continueRxUnits;
        this.trxUnits = trxUnits;
        this.saleDate = saleDate;
        this.repId = repId;
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public String getZipCode() { return zipCode; }
    public void setZipCode(String zipCode) { this.zipCode = zipCode; }

    public String getDrugName() { return drugName; }
    public void setDrugName(String drugName) { this.drugName = drugName; }

    public int getNrxUnits() { return nrxUnits; }
    public void setNrxUnits(int nrxUnits) { this.nrxUnits = nrxUnits; }

    public int getContinueRxUnits() { return continueRxUnits; }
    public void setContinueRxUnits(int continueRxUnits) { this.continueRxUnits = continueRxUnits; }

    public int getTrxUnits() { return trxUnits; }
    public void setTrxUnits(int trxUnits) { this.trxUnits = trxUnits; }

    public LocalDate getSaleDate() { return saleDate; }
    public void setSaleDate(LocalDate saleDate) { this.saleDate = saleDate; }

    public String getRepId() { return repId; }
    public void setRepId(String repId) { this.repId = repId; }

    public String getSourceTransactionId() { return sourceTransactionId; }
    public void setSourceTransactionId(String sourceTransactionId) { this.sourceTransactionId = sourceTransactionId; }
}
