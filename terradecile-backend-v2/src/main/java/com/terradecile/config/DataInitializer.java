package com.terradecile.config;

import com.terradecile.config.SeedData.RepSeed;
import com.terradecile.config.SeedData.TerritorySeed;
import com.terradecile.config.SeedData.ZipSeed;
import com.terradecile.entity.Role;
import com.terradecile.entity.SalesRep;
import com.terradecile.entity.SalesTransaction;
import com.terradecile.entity.Territory;
import com.terradecile.entity.User;
import com.terradecile.entity.ZipMapping;
import com.terradecile.repository.SalesRepRepository;
import com.terradecile.repository.SalesTransactionRepository;
import com.terradecile.repository.TerritoryRepository;
import com.terradecile.repository.UserRepository;
import com.terradecile.repository.ZipMappingRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.temporal.TemporalAdjusters;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Random;

/** Fills the database with demo data on startup. Each table is only seeded when it is empty. */
@Component
public class DataInitializer implements CommandLineRunner {

    private static final int WEEKS = 6;
    /** Relative weekly volume. The last value is 1.0% above the one before it, giving a +1.0% trend. */
    private static final double[] WEEK_FACTORS = {1.00, 1.02, 1.03, 1.04, 1.05, 1.0605};
    private static final double[] DRUG_FACTORS = {1.35, 1.15, 0.85, 0.65};
    private static final double[] NRX_RATIOS = {0.34, 0.31, 0.30, 0.35};

    private final UserRepository userRepository;
    private final TerritoryRepository territoryRepository;
    private final SalesRepRepository salesRepRepository;
    private final ZipMappingRepository zipMappingRepository;
    private final SalesTransactionRepository salesTransactionRepository;
    private final PasswordEncoder passwordEncoder;

    public DataInitializer(UserRepository userRepository, TerritoryRepository territoryRepository,
                           SalesRepRepository salesRepRepository, ZipMappingRepository zipMappingRepository,
                           SalesTransactionRepository salesTransactionRepository,
                           PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.territoryRepository = territoryRepository;
        this.salesRepRepository = salesRepRepository;
        this.zipMappingRepository = zipMappingRepository;
        this.salesTransactionRepository = salesTransactionRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    public void run(String... args) {
        seedUsers();
        seedTerritories();
        seedReps();
        seedZips();
        seedTransactions();
    }

    private void seedUsers() {
        if (userRepository.count() > 0) {
            return;
        }
        String hash = passwordEncoder.encode("password123");
        userRepository.save(new User("admin@terradecile.ai", hash, "Alex Morgan", Role.ADMIN));
        userRepository.save(new User("manager@terradecile.ai", hash, "Jordan Lee", Role.MANAGER));
        userRepository.save(new User("rahul.sharma@pharma.com", hash, "Rahul Sharma", Role.REP));
    }

    private void seedTerritories() {
        if (territoryRepository.count() > 0) {
            return;
        }
        for (TerritorySeed seed : SeedData.TERRITORIES) {
            int doctors = 0;
            for (ZipSeed zip : SeedData.ZIPS) {
                if (zip.originalTerrNbr().equals(seed.terrNbr())) {
                    doctors += zip.doctorCount();
                }
            }
            territoryRepository.save(new Territory(seed.terrNbr(), seed.terrName(), seed.regionName(), doctors));
        }
    }

    private void seedReps() {
        if (salesRepRepository.count() > 0) {
            return;
        }
        for (RepSeed seed : SeedData.REPS) {
            salesRepRepository.save(new SalesRep(seed.repId(), seed.name(), seed.email(), seed.terrNbr(), "ACTIVE"));
        }
    }

    private void seedZips() {
        if (zipMappingRepository.count() > 0) {
            return;
        }
        for (ZipSeed seed : SeedData.ZIPS) {
            zipMappingRepository.save(new ZipMapping(seed.zipCode(), seed.originalTerrNbr(),
                    seed.doctorCount(), seed.latitude(), seed.longitude()));
        }
    }

    /**
     * Creates 6 weeks x 12 ZIP codes x 4 drugs = 288 transactions.
     * Volumes are spread with fixed weights so the totals match the demo KPIs exactly
     * (297,821 TRx and 97,736 NRx) and the same data is produced on every fresh start.
     */
    private void seedTransactions() {
        if (salesTransactionRepository.count() > 0) {
            return;
        }

        List<ZipSeed> zips = SeedData.ZIPS;
        List<String> drugs = SeedData.DRUGS;
        int cellCount = zips.size() * drugs.size();

        // Which rep is credited for each ZIP: the rep of the territory the ZIP starts in.
        Map<String, String> repByTerritory = new HashMap<>();
        for (RepSeed rep : SeedData.REPS) {
            repByTerritory.put(rep.terrNbr(), rep.repId());
        }

        // A fixed weight for every (ZIP, drug) cell: bigger ZIPs and bigger drugs sell more.
        Random random = new Random(42);
        double[] cellWeights = new double[cellCount];
        for (int z = 0; z < zips.size(); z++) {
            for (int d = 0; d < drugs.size(); d++) {
                cellWeights[z * drugs.size() + d] = zips.get(z).doctorCount() * DRUG_FACTORS[d]
                        * (0.75 + random.nextDouble() * 0.5);
            }
        }

        int[] weekTotals = allocate(SeedData.TOTAL_TRX, WEEK_FACTORS);
        LocalDate lastMonday = LocalDate.now().with(TemporalAdjusters.previousOrSame(DayOfWeek.MONDAY));

        List<SalesTransaction> rows = new ArrayList<>();
        for (int w = 0; w < WEEKS; w++) {
            LocalDate saleDate = lastMonday.minusWeeks(WEEKS - 1 - w);
            int[] cellTrx = allocate(weekTotals[w], cellWeights);
            for (int z = 0; z < zips.size(); z++) {
                ZipSeed zip = zips.get(z);
                for (int d = 0; d < drugs.size(); d++) {
                    int trx = cellTrx[z * drugs.size() + d];
                    int nrx = (int) Math.round(trx * NRX_RATIOS[d]);
                    rows.add(new SalesTransaction(zip.zipCode(), drugs.get(d), nrx, trx - nrx, trx,
                            saleDate, repByTerritory.get(zip.originalTerrNbr())));
                }
            }
        }

        // Nudge individual rows by 1 until total NRx is exactly the target.
        int nrxTotal = rows.stream().mapToInt(SalesTransaction::getNrxUnits).sum();
        int difference = SeedData.TOTAL_NRX - nrxTotal;
        int index = 0;
        while (difference != 0) {
            SalesTransaction row = rows.get(index % rows.size());
            int step = difference > 0 ? 1 : -1;
            int newNrx = row.getNrxUnits() + step;
            if (newNrx >= 0 && newNrx <= row.getTrxUnits()) {
                row.setNrxUnits(newNrx);
                row.setContinueRxUnits(row.getTrxUnits() - newNrx);
                difference -= step;
            }
            index++;
        }

        salesTransactionRepository.saveAll(rows);
    }

    /** Splits a whole number across weights so the parts add up exactly (largest remainder method). */
    static int[] allocate(int total, double[] weights) {
        double weightSum = 0;
        for (double weight : weights) {
            weightSum += weight;
        }
        int[] parts = new int[weights.length];
        double[] remainders = new double[weights.length];
        int assigned = 0;
        for (int i = 0; i < weights.length; i++) {
            double exact = total * weights[i] / weightSum;
            parts[i] = (int) Math.floor(exact);
            remainders[i] = exact - parts[i];
            assigned += parts[i];
        }
        for (int left = total - assigned; left > 0; left--) {
            int best = 0;
            for (int i = 1; i < remainders.length; i++) {
                if (remainders[i] > remainders[best]) {
                    best = i;
                }
            }
            parts[best]++;
            remainders[best] = -1;
        }
        return parts;
    }
}
