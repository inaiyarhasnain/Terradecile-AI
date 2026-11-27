package com.terradecile.service;

import com.terradecile.config.SeedData;
import com.terradecile.config.SeedData.ZipSeed;
import com.terradecile.dto.Dtos.BalanceResult;
import com.terradecile.dto.Dtos.RosterAssignmentRequest;
import com.terradecile.dto.Dtos.RosterAssignmentView;
import com.terradecile.dto.Dtos.TerritoryView;
import com.terradecile.dto.Dtos.ZipView;
import com.terradecile.entity.SalesRep;
import com.terradecile.entity.Territory;
import com.terradecile.entity.ZipMapping;
import com.terradecile.repository.SalesRepRepository;
import com.terradecile.repository.SalesTransactionRepository;
import com.terradecile.repository.SalesTransactionRepository.ZipProductTotal;
import com.terradecile.repository.TerritoryRepository;
import com.terradecile.repository.ZipMappingRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Random;

/** Territory reads plus the auto-balance algorithm. */
@Service
public class TerritoryService {

    /** A territory more than 15% above or below the average workload is flagged. */
    private static final double STATUS_THRESHOLD = 0.15;

    /** Weight of one kilometre of ZIP-to-centre distance against the workload gap in the balancing cost. */
    private static final double DISTANCE_WEIGHT = 1.0;

    private final TerritoryRepository territoryRepository;
    private final SalesRepRepository salesRepRepository;
    private final ZipMappingRepository zipMappingRepository;
    private final SalesTransactionRepository salesTransactionRepository;

    public TerritoryService(TerritoryRepository territoryRepository, SalesRepRepository salesRepRepository,
                            ZipMappingRepository zipMappingRepository,
                            SalesTransactionRepository salesTransactionRepository) {
        this.territoryRepository = territoryRepository;
        this.salesRepRepository = salesRepRepository;
        this.zipMappingRepository = zipMappingRepository;
        this.salesTransactionRepository = salesTransactionRepository;
    }

    // ------------------------------------------------------------------
    // Reads
    // ------------------------------------------------------------------

    @Transactional(readOnly = true)
    public List<TerritoryView> listTerritories() {
        List<Territory> territories = sortedTerritories();
        List<ZipMapping> zips = zipMappingRepository.findAll();

        Map<String, Integer> doctorsByTerritory = new HashMap<>();
        Map<String, Integer> zipsByTerritory = new HashMap<>();
        for (ZipMapping zip : zips) {
            doctorsByTerritory.merge(zip.getTerrNbr(), zip.getDoctorCount(), Integer::sum);
            zipsByTerritory.merge(zip.getTerrNbr(), 1, Integer::sum);
        }

        Map<String, SalesRep> repByTerritory = new HashMap<>();
        for (SalesRep rep : salesRepRepository.findAll()) {
            repByTerritory.put(rep.getTerrNbr(), rep);
        }

        int totalDoctors = doctorsByTerritory.values().stream().mapToInt(Integer::intValue).sum();
        double average = territories.isEmpty() ? 0 : (double) totalDoctors / territories.size();

        List<TerritoryView> views = new ArrayList<>();
        for (Territory territory : territories) {
            int doctors = doctorsByTerritory.getOrDefault(territory.getTerrNbr(), 0);
            SalesRep rep = repByTerritory.get(territory.getTerrNbr());
            views.add(new TerritoryView(territory.getId(), territory.getTerrNbr(), territory.getTerrName(),
                    territory.getRegionName(), territory.getActiveDoctorTarget(), doctors,
                    zipsByTerritory.getOrDefault(territory.getTerrNbr(), 0),
                    rep == null ? null : rep.getRepId(), rep == null ? "Unassigned" : rep.getName(),
                    statusFor(doctors, average)));
        }
        return views;
    }

    @Transactional
    public RosterAssignmentView assignRepresentative(String repId, RosterAssignmentRequest request) {
        if (repId == null || repId.isBlank()) {
            throw new IllegalArgumentException("Representative ID is required");
        }
        if (request == null || request.terrNbr() == null || request.terrNbr().isBlank()) {
            throw new IllegalArgumentException("Territory code is required");
        }

        String territoryCode = request.terrNbr().trim();
        Territory territory = territoryRepository.findByTerrNbr(territoryCode)
                .orElseThrow(() -> new IllegalArgumentException("Territory not found"));
        SalesRep representative = salesRepRepository.findByRepId(repId.trim())
                .orElseThrow(() -> new IllegalArgumentException("Representative not found"));
        if (salesRepRepository.existsByTerrNbrAndRepIdNot(territory.getTerrNbr(), representative.getRepId())) {
            throw new IllegalStateException("Territory already has a representative assigned");
        }

        representative.setTerrNbr(territory.getTerrNbr());
        salesRepRepository.save(representative);
        return new RosterAssignmentView(representative.getRepId(), representative.getName(),
                territory.getTerrNbr(), territory.getTerrName());
    }

    @Transactional(readOnly = true)
    public List<ZipView> listZips() {
        Map<String, Territory> territoryByNbr = new HashMap<>();
        for (Territory territory : territoryRepository.findAll()) {
            territoryByNbr.put(territory.getTerrNbr(), territory);
        }
        Map<String, SalesRep> repByTerritory = new HashMap<>();
        for (SalesRep rep : salesRepRepository.findAll()) {
            repByTerritory.put(rep.getTerrNbr(), rep);
        }

        // Total TRx per ZIP and per (ZIP, drug) to find each ZIP's top drug.
        Map<String, Long> trxByZip = new HashMap<>();
        Map<String, Map<String, Long>> trxByZipAndDrug = new HashMap<>();
        for (ZipProductTotal row : salesTransactionRepository.findZipProductTotals()) {
            String zipCode = row.getZipCode();
            String drugName = row.getDrugName();
            long trx = row.getTrxUnits();
            trxByZip.merge(zipCode, trx, Long::sum);
            trxByZipAndDrug.computeIfAbsent(zipCode, key -> new HashMap<>()).put(drugName, trx);
        }

        List<ZipView> views = new ArrayList<>();
        for (ZipMapping zip : zipMappingRepository.findAll()) {
            Territory territory = territoryByNbr.get(zip.getTerrNbr());
            SalesRep rep = repByTerritory.get(zip.getTerrNbr());
            String topDrug = trxByZipAndDrug.getOrDefault(zip.getZipCode(), Map.of()).entrySet().stream()
                    .max(Map.Entry.comparingByValue())
                    .map(Map.Entry::getKey)
                    .orElse("No sales");
            views.add(new ZipView(zip.getZipCode(), zip.getTerrNbr(),
                    territory == null ? zip.getTerrNbr() : territory.getTerrName(),
                    zip.getDoctorCount(), zip.getLatitude(), zip.getLongitude(),
                    rep == null ? null : rep.getRepId(), rep == null ? "Unassigned" : rep.getName(),
                    topDrug, trxByZip.getOrDefault(zip.getZipCode(), 0L)));
        }
        views.sort(Comparator.comparing(ZipView::zipCode));
        return views;
    }

    /** Workload imbalance: (busiest - quietest) / average, as a percentage. 0 means perfectly equal. */
    public double currentImbalancePct() {
        Map<String, Integer> doctorsByTerritory = new HashMap<>();
        for (Territory territory : territoryRepository.findAll()) {
            doctorsByTerritory.put(territory.getTerrNbr(), 0);
        }
        for (ZipMapping zip : zipMappingRepository.findAll()) {
            doctorsByTerritory.merge(zip.getTerrNbr(), zip.getDoctorCount(), Integer::sum);
        }
        return imbalancePct(doctorsByTerritory.values().stream().mapToInt(Integer::intValue).toArray());
    }

    static double imbalancePct(int[] loads) {
        if (loads.length == 0) {
            return 0;
        }
        int max = Integer.MIN_VALUE;
        int min = Integer.MAX_VALUE;
        long sum = 0;
        for (int load : loads) {
            max = Math.max(max, load);
            min = Math.min(min, load);
            sum += load;
        }
        double average = (double) sum / loads.length;
        return average == 0 ? 0 : round1((max - min) / average * 100.0);
    }

    private String statusFor(int doctors, double average) {
        if (average == 0) {
            return "BALANCED";
        }
        if (doctors > average * (1 + STATUS_THRESHOLD)) {
            return "OVERLOAD";
        }
        if (doctors < average * (1 - STATUS_THRESHOLD)) {
            return "UNDERLOAD";
        }
        return "BALANCED";
    }

    private List<Territory> sortedTerritories() {
        List<Territory> territories = territoryRepository.findAll();
        territories.sort(Comparator.comparing(Territory::getTerrNbr));
        return territories;
    }

    private static double round1(double value) {
        return Math.round(value * 10.0) / 10.0;
    }

    // ------------------------------------------------------------------
    // Auto-balance
    // ------------------------------------------------------------------

    /**
     * Re-assigns ZIP codes so every territory ends up with a similar number of doctors.
     *
     * Step 1 (geography): k-means clustering. Each ZIP joins the territory whose centre is closest,
     *                     and centres are recalculated until nothing changes.
     * Step 2 (workload):  local search from several starting points. It repeatedly applies the ZIP move or
     *                     two-ZIP swap that most reduces a cost made of (distance of each territory from the equal share)
     *                     plus a small distance penalty, so territories stay geographically compact.
     */
    @Transactional
    public BalanceResult autoBalance() {
        List<Territory> territories = sortedTerritories();
        List<ZipMapping> zips = zipMappingRepository.findAll();
        int k = territories.size();
        int n = zips.size();
        if (k < 2 || n < k) {
            throw new IllegalStateException("At least two territories and one ZIP code per territory are needed");
        }

        Map<String, Integer> indexByTerritory = new HashMap<>();
        for (int i = 0; i < k; i++) {
            indexByTerritory.put(territories.get(i).getTerrNbr(), i);
        }

        int[] original = new int[n];
        int[] assign = new int[n];
        int[] doctors = new int[n];
        double[] lat = new double[n];
        double[] lng = new double[n];
        for (int i = 0; i < n; i++) {
            ZipMapping zip = zips.get(i);
            original[i] = indexByTerritory.getOrDefault(zip.getTerrNbr(), 0);
            assign[i] = original[i];
            doctors[i] = zip.getDoctorCount();
            lat[i] = zip.getLatitude();
            lng[i] = zip.getLongitude();
        }

        double before = imbalancePct(loads(assign, doctors, k));

        clusterByLocation(assign, lat, lng, k);
        balanceWorkload(assign, original, doctors, lat, lng, k);

        int moved = 0;
        for (int i = 0; i < n; i++) {
            if (assign[i] != original[i]) {
                moved++;
            }
            zips.get(i).setTerrNbr(territories.get(assign[i]).getTerrNbr());
        }
        zipMappingRepository.saveAll(zips);

        int[] finalLoads = loads(assign, doctors, k);
        for (int i = 0; i < k; i++) {
            territories.get(i).setActiveDoctorTarget(finalLoads[i]);
        }
        territoryRepository.saveAll(territories);

        double after = imbalancePct(finalLoads);
        String message = moved == 0
                ? "Workloads were already as balanced as the ZIP codes allow."
                : moved + " ZIP code" + (moved == 1 ? "" : "s") + " reassigned. Imbalance reduced from "
                + before + "% to " + after + "%.";
        return new BalanceResult(before, after, moved, message, listTerritories());
    }

    /** Puts the demo data back to its original, unbalanced alignment. */
    @Transactional
    public BalanceResult resetAlignment() {
        double before = currentImbalancePct();
        Map<String, ZipSeed> seedByZip = new HashMap<>();
        for (ZipSeed seed : SeedData.ZIPS) {
            seedByZip.put(seed.zipCode(), seed);
        }
        int changed = 0;
        List<ZipMapping> zips = zipMappingRepository.findAll();
        for (ZipMapping zip : zips) {
            ZipSeed seed = seedByZip.get(zip.getZipCode());
            if (seed != null && !seed.originalTerrNbr().equals(zip.getTerrNbr())) {
                zip.setTerrNbr(seed.originalTerrNbr());
                changed++;
            }
        }
        zipMappingRepository.saveAll(zips);

        Map<String, Integer> doctorsByTerritory = new HashMap<>();
        for (ZipMapping zip : zips) {
            doctorsByTerritory.merge(zip.getTerrNbr(), zip.getDoctorCount(), Integer::sum);
        }
        List<Territory> territories = territoryRepository.findAll();
        for (Territory territory : territories) {
            territory.setActiveDoctorTarget(doctorsByTerritory.getOrDefault(territory.getTerrNbr(), 0));
        }
        territoryRepository.saveAll(territories);

        double after = currentImbalancePct();
        return new BalanceResult(before, after, changed, "Original alignment restored.", listTerritories());
    }

    // ---------- k-means step ----------

    private void clusterByLocation(int[] assign, double[] lat, double[] lng, int k) {
        int n = assign.length;
        for (int iteration = 0; iteration < 25; iteration++) {
            double[][] centres = centres(assign, lat, lng, k);
            int[] sizes = sizes(assign, k);
            boolean changed = false;
            for (int i = 0; i < n; i++) {
                int nearest = nearestCentre(i, lat, lng, centres);
                // Never empty a territory: every territory keeps at least one ZIP.
                if (nearest != assign[i] && sizes[assign[i]] > 1) {
                    sizes[assign[i]]--;
                    sizes[nearest]++;
                    assign[i] = nearest;
                    changed = true;
                }
            }
            if (!changed) {
                break;
            }
        }
    }

    private int nearestCentre(int zip, double[] lat, double[] lng, double[][] centres) {
        int best = 0;
        double bestDistance = Double.MAX_VALUE;
        for (int c = 0; c < centres.length; c++) {
            double distance = distanceKm(lat[zip], lng[zip], centres[c][0], centres[c][1]);
            if (distance < bestDistance) {
                bestDistance = distance;
                best = c;
            }
        }
        return best;
    }

    // ---------- Workload balancing step ----------

    /**
     * Tries several starting points (the original alignment, the k-means result and a few small random
     * changes of it) and improves each one with local search. The best result overwrites assign[].
     * Random changes use a fixed seed, so the same data always gives the same answer.
     */
    private void balanceWorkload(int[] assign, int[] original, int[] doctors, double[] lat, double[] lng, int k) {
        int n = assign.length;
        List<int[]> starts = new ArrayList<>();
        starts.add(assign.clone());
        starts.add(original.clone());
        Random random = new Random(7);
        for (int attempt = 0; attempt < 60; attempt++) {
            int[] start = assign.clone();
            int changes = 2 + random.nextInt(4);
            for (int c = 0; c < changes; c++) {
                start[random.nextInt(n)] = random.nextInt(k);
            }
            starts.add(start);
        }

        int[] best = null;
        double bestCost = Double.MAX_VALUE;
        for (int[] start : starts) {
            if (hasEmptyTerritory(start, k)) {
                continue;
            }
            improve(start, doctors, lat, lng, k);
            double cost = cost(start, doctors, lat, lng, k);
            if (cost < bestCost - 1e-9) {
                bestCost = cost;
                best = start;
            }
        }
        if (best != null) {
            System.arraycopy(best, 0, assign, 0, n);
        }
    }

    /** Local search: keep applying the single move or two-ZIP swap that lowers the cost the most. */
    private void improve(int[] assign, int[] doctors, double[] lat, double[] lng, int k) {
        int n = assign.length;
        for (int round = 0; round < 200; round++) {
            double currentCost = cost(assign, doctors, lat, lng, k);
            double bestCost = currentCost;
            int bestZip = -1;
            int bestTarget = -1;
            int bestSwapZip = -1;

            // Option A: move one ZIP to another territory.
            int[] sizes = sizes(assign, k);
            for (int i = 0; i < n; i++) {
                int from = assign[i];
                if (sizes[from] <= 1) {
                    continue;
                }
                for (int to = 0; to < k; to++) {
                    if (to == from) {
                        continue;
                    }
                    assign[i] = to;
                    double candidate = cost(assign, doctors, lat, lng, k);
                    assign[i] = from;
                    if (candidate < bestCost - 1e-9) {
                        bestCost = candidate;
                        bestZip = i;
                        bestTarget = to;
                        bestSwapZip = -1;
                    }
                }
            }

            // Option B: swap two ZIPs that sit in different territories.
            for (int i = 0; i < n; i++) {
                for (int j = i + 1; j < n; j++) {
                    if (assign[i] == assign[j]) {
                        continue;
                    }
                    swap(assign, i, j);
                    double candidate = cost(assign, doctors, lat, lng, k);
                    swap(assign, i, j);
                    if (candidate < bestCost - 1e-9) {
                        bestCost = candidate;
                        bestZip = i;
                        bestSwapZip = j;
                        bestTarget = -1;
                    }
                }
            }

            if (bestZip < 0) {
                break;   // nothing improves any more
            }
            if (bestSwapZip >= 0) {
                swap(assign, bestZip, bestSwapZip);
            } else {
                assign[bestZip] = bestTarget;
            }
        }
    }

    /**
     * Lower is better. The first part measures how far every territory is from the ideal (equal) workload,
     * squared so large gaps hurt most. Every kilometre between a ZIP and its territory centre adds a
     * small penalty so territories stay geographically compact.
     */
    private double cost(int[] assign, int[] doctors, double[] lat, double[] lng, int k) {
        double[][] centres = centres(assign, lat, lng, k);
        double distance = 0;
        for (int i = 0; i < assign.length; i++) {
            distance += distanceKm(lat[i], lng[i], centres[assign[i]][0], centres[assign[i]][1]);
        }
        int[] loads = loads(assign, doctors, k);
        double ideal = (double) java.util.Arrays.stream(loads).sum() / k;
        double squaredGap = 0;
        for (int load : loads) {
            squaredGap += (load - ideal) * (load - ideal);
        }
        return squaredGap / ideal + DISTANCE_WEIGHT * distance;
    }

    private void swap(int[] assign, int i, int j) {
        int temp = assign[i];
        assign[i] = assign[j];
        assign[j] = temp;
    }

    private boolean hasEmptyTerritory(int[] assign, int k) {
        for (int size : sizes(assign, k)) {
            if (size == 0) {
                return true;
            }
        }
        return false;
    }

    // ---------- Small helpers ----------

    private int[] loads(int[] assign, int[] doctors, int k) {
        int[] loads = new int[k];
        for (int i = 0; i < assign.length; i++) {
            loads[assign[i]] += doctors[i];
        }
        return loads;
    }

    private int[] sizes(int[] assign, int k) {
        int[] sizes = new int[k];
        for (int territory : assign) {
            sizes[territory]++;
        }
        return sizes;
    }

    private int spread(int[] loads) {
        int max = Integer.MIN_VALUE;
        int min = Integer.MAX_VALUE;
        for (int load : loads) {
            max = Math.max(max, load);
            min = Math.min(min, load);
        }
        return max - min;
    }

    /** Average latitude/longitude of the ZIPs in each territory. */
    private double[][] centres(int[] assign, double[] lat, double[] lng, int k) {
        double[][] centres = new double[k][2];
        int[] counts = new int[k];
        double allLat = 0;
        double allLng = 0;
        for (int i = 0; i < assign.length; i++) {
            centres[assign[i]][0] += lat[i];
            centres[assign[i]][1] += lng[i];
            counts[assign[i]]++;
            allLat += lat[i];
            allLng += lng[i];
        }
        for (int c = 0; c < k; c++) {
            if (counts[c] == 0) {
                centres[c][0] = allLat / assign.length;
                centres[c][1] = allLng / assign.length;
            } else {
                centres[c][0] /= counts[c];
                centres[c][1] /= counts[c];
            }
        }
        return centres;
    }

    /** Approximate distance in km between two nearby points (flat-earth formula is fine at city scale). */
    private double distanceKm(double lat1, double lng1, double lat2, double lng2) {
        double dLat = Math.toRadians(lat2 - lat1);
        double dLng = Math.toRadians(lng2 - lng1) * Math.cos(Math.toRadians((lat1 + lat2) / 2));
        return 6371.0 * Math.sqrt(dLat * dLat + dLng * dLng);
    }
}
