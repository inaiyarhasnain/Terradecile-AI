package com.terradecile.config;

import java.util.List;

/** The fixed demo data set: New York / New Jersey metro territories and ZIP codes. */
public final class SeedData {

    private SeedData() {
    }

    public record TerritorySeed(String terrNbr, String terrName, String regionName) {
    }

    public record RepSeed(String repId, String name, String email, String terrNbr) {
    }

    /** originalTerrNbr is the starting (deliberately unbalanced) alignment. */
    public record ZipSeed(String zipCode, String originalTerrNbr, int doctorCount, double latitude, double longitude) {
    }

    public static final List<TerritorySeed> TERRITORIES = List.of(
            new TerritorySeed("N1R1D1T01", "Manhattan", "New York Metro"),
            new TerritorySeed("N1R1D1T02", "Brooklyn", "New York Metro"),
            new TerritorySeed("N1R1D1T03", "Queens", "New York Metro"),
            new TerritorySeed("N1R1D2T04", "Jersey City", "New Jersey"),
            new TerritorySeed("N1R1D2T05", "Newark", "New Jersey"));

    public static final List<RepSeed> REPS = List.of(
            new RepSeed("REP001", "Rahul Sharma", "rahul.sharma@pharma.com", "N1R1D1T01"),
            new RepSeed("REP002", "Priya Nair", "priya.nair@pharma.com", "N1R1D1T02"),
            new RepSeed("REP003", "Daniel Brooks", "daniel.brooks@pharma.com", "N1R1D1T03"),
            new RepSeed("REP004", "Aisha Khan", "aisha.khan@pharma.com", "N1R1D2T04"),
            new RepSeed("REP005", "Michael Chen", "michael.chen@pharma.com", "N1R1D2T05"));

    /** 12 ZIP codes with real coordinates. Doctor counts add up to 1,916. */
    public static final List<ZipSeed> ZIPS = List.of(
            new ZipSeed("10001", "N1R1D1T01", 173, 40.7506, -73.9972),
            new ZipSeed("10016", "N1R1D1T01", 141, 40.7459, -73.9780),
            new ZipSeed("10065", "N1R1D1T01", 156, 40.7646, -73.9632),
            new ZipSeed("11201", "N1R1D1T02", 107, 40.6940, -73.9904),
            new ZipSeed("11215", "N1R1D1T02", 135, 40.6609, -73.9857),
            new ZipSeed("11226", "N1R1D1T02", 179, 40.6464, -73.9566),
            new ZipSeed("11101", "N1R1D1T03", 223, 40.7447, -73.9407),
            new ZipSeed("11375", "N1R1D1T03", 197, 40.7204, -73.8448),
            new ZipSeed("07302", "N1R1D2T04", 118, 40.7219, -74.0447),
            new ZipSeed("07306", "N1R1D2T04", 222, 40.7316, -74.0643),
            new ZipSeed("07102", "N1R1D2T05", 151, 40.7357, -74.1724),
            new ZipSeed("07104", "N1R1D2T05", 114, 40.7677, -74.1668));

    public static final List<String> DRUGS = List.of("Cardiozen", "Glucara", "Immunexa", "Respira");

    /** Totals the seeded sales data adds up to. */
    public static final int TOTAL_TRX = 297_821;
    public static final int TOTAL_NRX = 97_736;
}
