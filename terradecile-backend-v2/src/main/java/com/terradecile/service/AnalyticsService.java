package com.terradecile.service;

import com.terradecile.dto.Dtos.OverviewView;
import com.terradecile.dto.Dtos.ProductSeries;
import com.terradecile.dto.Dtos.RepView;
import com.terradecile.dto.Dtos.SummaryView;
import com.terradecile.dto.Dtos.WeeklyProducts;
import com.terradecile.entity.SalesRep;
import com.terradecile.entity.Territory;
import com.terradecile.entity.ZipMapping;
import com.terradecile.repository.SalesRepRepository;
import com.terradecile.repository.SalesTransactionRepository;
import com.terradecile.repository.SalesTransactionRepository.OverviewTotal;
import com.terradecile.repository.SalesTransactionRepository.RepTotal;
import com.terradecile.repository.SalesTransactionRepository.WeeklyProductTotal;
import com.terradecile.repository.SalesTransactionRepository.WeeklyTotal;
import com.terradecile.repository.TerritoryRepository;
import com.terradecile.repository.ZipMappingRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.TreeMap;

/** Read-only numbers for the dashboard: KPIs, weekly product volumes and the rep leaderboard. */
@Service
public class AnalyticsService {

    private final SalesTransactionRepository salesTransactionRepository;
    private final SalesRepRepository salesRepRepository;
    private final TerritoryRepository territoryRepository;
    private final ZipMappingRepository zipMappingRepository;
    private final TerritoryService territoryService;

    public AnalyticsService(SalesTransactionRepository salesTransactionRepository,
                            SalesRepRepository salesRepRepository, TerritoryRepository territoryRepository,
                            ZipMappingRepository zipMappingRepository, TerritoryService territoryService) {
        this.salesTransactionRepository = salesTransactionRepository;
        this.salesRepRepository = salesRepRepository;
        this.territoryRepository = territoryRepository;
        this.zipMappingRepository = zipMappingRepository;
        this.territoryService = territoryService;
    }

    /** Counts only, no personal or per-rep data, so it can be shown on the public landing page. */
    @Transactional(readOnly = true)
    public OverviewView overview() {
        OverviewTotal totals = salesTransactionRepository.findOverviewTotals();
        List<ZipMapping> zips = zipMappingRepository.findAll();
        int hcps = zips.stream().mapToInt(ZipMapping::getDoctorCount).sum();
        return new OverviewView((int) territoryRepository.count(), zips.size(), (int) salesRepRepository.count(),
                hcps, totals.getProductCount().intValue(), totals.getTotalTrx(), totals.getWeekCount().intValue());
    }

    @Transactional(readOnly = true)
    public SummaryView summary() {
        long totalTrx = 0;
        long totalNrx = 0;
        List<WeeklyTotal> weeklyTotals = salesTransactionRepository.findWeeklyTotals();
        for (WeeklyTotal week : weeklyTotals) {
            totalTrx += week.getTrxUnits();
            totalNrx += week.getNrxUnits();
        }

        // Trend = latest week compared with the week before it.
        double trend = 0;
        if (weeklyTotals.size() >= 2) {
            long latest = weeklyTotals.get(weeklyTotals.size() - 1).getTrxUnits();
            long previous = weeklyTotals.get(weeklyTotals.size() - 2).getTrxUnits();
            if (previous > 0) {
                trend = Math.round((latest - previous) * 1000.0 / previous) / 10.0;
            }
        }

        int hcps = 0;
        for (ZipMapping zip : zipMappingRepository.findAll()) {
            hcps += zip.getDoctorCount();
        }
        int territoryCount = (int) territoryRepository.count();
        double imbalance = territoryService.currentImbalancePct();

        return new SummaryView(totalTrx, totalNrx,
                totalTrx == 0 ? 0 : Math.round(totalNrx * 1000.0 / totalTrx) / 10.0,
                hcps, territoryCount,
                territoryCount == 0 ? 0 : Math.round(hcps * 10.0 / territoryCount) / 10.0,
                imbalance, imbalanceLabel(imbalance), trend);
    }

    @Transactional(readOnly = true)
    public WeeklyProducts weeklyProducts() {
        List<WeeklyProductTotal> weeklyTotals = salesTransactionRepository.findWeeklyProductTotals();
        java.util.Set<LocalDate> weekSet = new java.util.TreeSet<>();
        Map<String, Map<LocalDate, Long>> byDrug = new TreeMap<>();
        for (WeeklyProductTotal row : weeklyTotals) {
            String drugName = row.getDrugName();
            LocalDate saleDate = row.getSaleDate();
            long trx = row.getTrxUnits();
            weekSet.add(saleDate);
            byDrug.computeIfAbsent(drugName, key -> new HashMap<>()).put(saleDate, trx);
        }
        List<LocalDate> weeks = new ArrayList<>(weekSet);

        List<ProductSeries> products = new ArrayList<>();
        for (Map.Entry<String, Map<LocalDate, Long>> entry : byDrug.entrySet()) {
            List<Long> values = new ArrayList<>();
            long total = 0;
            for (LocalDate week : weeks) {
                long value = entry.getValue().getOrDefault(week, 0L);
                values.add(value);
                total += value;
            }
            products.add(new ProductSeries(entry.getKey(), values, total));
        }
        products.sort(Comparator.comparingLong(ProductSeries::totalTrx).reversed());

        return new WeeklyProducts(weeks.stream().map(LocalDate::toString).toList(), products);
    }

    /** Every rep with the volume credited to them, ranked by total prescriptions. */
    @Transactional(readOnly = true)
    public List<RepView> repPerformance() {
        Map<String, long[]> totalsByRep = new HashMap<>();   // [nrx, continueRx, trx]
        for (RepTotal row : salesTransactionRepository.findRepTotals()) {
            totalsByRep.put(row.getRepId(), new long[]{
                    row.getNrxUnits(), row.getContinueRxUnits(), row.getTrxUnits()
            });
        }

        Map<String, Territory> territoryByNbr = new HashMap<>();
        for (Territory territory : territoryRepository.findAll()) {
            territoryByNbr.put(territory.getTerrNbr(), territory);
        }

        List<SalesRep> reps = new ArrayList<>(salesRepRepository.findAll());
        reps.sort(Comparator.comparingLong((SalesRep rep) -> totalsByRep.getOrDefault(rep.getRepId(), new long[3])[2])
                .reversed());

        List<RepView> views = new ArrayList<>();
        int rank = 1;
        for (SalesRep rep : reps) {
            long[] totals = totalsByRep.getOrDefault(rep.getRepId(), new long[3]);
            Territory territory = territoryByNbr.get(rep.getTerrNbr());
            views.add(new RepView(rep.getId(), rep.getRepId(), rep.getName(), rep.getEmail(), rep.getTerrNbr(),
                    territory == null ? rep.getTerrNbr() : territory.getTerrName(), rep.getStatus(),
                    totals[0], totals[1], totals[2], rank++));
        }
        return views;
    }

    private String imbalanceLabel(double pct) {
        if (pct < 15) {
            return "Balanced";
        }
        if (pct < 35) {
            return "Moderate";
        }
        return "Severe";
    }
}
