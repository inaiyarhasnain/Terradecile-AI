package com.terradecile.dto;

import java.util.List;

/** Small request/response objects used by the REST controllers. */
public final class Dtos {

    private Dtos() {
    }

    // ---------- Authentication ----------

    public record LoginRequest(String email, String password) {
    }

    public record RegisterRequest(String fullName, String email, String password, String role) {
    }

    public record AuthResponse(String token, String email, String fullName, String role) {
    }

    public record CurrentUserView(String email, String fullName, String role) {
    }

    public record RosterAssignmentRequest(String terrNbr) {
    }

    public record RosterAssignmentView(String repId, String repName, String terrNbr, String territoryName) {
    }

    // ---------- Territories and field force ----------

    /** status is OVERLOAD, BALANCED or UNDERLOAD, compared with the average workload. */
    public record TerritoryView(Long id, String terrNbr, String terrName, String regionName,
                                int activeDoctorTarget, int doctorCount, int zipCount,
                                String repId, String repName, String status) {
    }

    public record RepView(Long id, String repId, String name, String email, String terrNbr,
                          String terrName, String status, long nrx, long continueRx, long trx,
                          int rank) {
    }

    public record ZipView(String zipCode, String terrNbr, String terrName, int doctorCount,
                          double latitude, double longitude, String repId, String repName,
                          String topDrug, long trx) {
    }

    // ---------- Analytics ----------

    public record SummaryView(long totalTrx, long totalNrx, double nrxSharePct, int targetedHcps,
                              int territoryCount, double idealPerTerritory, double imbalancePct,
                              String imbalanceLabel, double trxTrendPct) {
    }

    public record ProductSeries(String drugName, List<Long> weeklyTrx, long totalTrx) {
    }

    public record WeeklyProducts(List<String> weeks, List<ProductSeries> products) {
    }

    // ---------- Sales CSV import ----------

    public record SalesImportErrorView(int rowNumber, String message) {
    }

    public record SalesImportView(Long id, String fileName, String status, int totalRows,
                                  int acceptedRows, int rejectedRows, String createdAt) {
    }

    public record SalesImportResult(SalesImportView importJob, List<SalesImportErrorView> errors) {
    }

    // ---------- Public landing page ----------

    /** Headline counts that are safe to show to visitors who are not signed in. */
    public record OverviewView(int territories, int zipCodes, int representatives, int targetedHcps,
                               int products, long totalTrx, int weeksOfData) {
    }

    // ---------- Auto-balance ----------

    public record BalanceResult(double beforeImbalancePct, double afterImbalancePct, int zipsMoved,
                                String message, List<TerritoryView> territories) {
    }
}
