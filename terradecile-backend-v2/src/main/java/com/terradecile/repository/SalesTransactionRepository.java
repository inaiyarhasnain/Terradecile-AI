package com.terradecile.repository;

import com.terradecile.entity.SalesTransaction;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.time.LocalDate;

public interface SalesTransactionRepository extends JpaRepository<SalesTransaction, Long> {

    boolean existsBySourceTransactionId(String sourceTransactionId);

    boolean existsByDrugName(String drugName);

    @Query("""
            select s.saleDate as saleDate, sum(s.trxUnits) as trxUnits, sum(s.nrxUnits) as nrxUnits
            from SalesTransaction s
            group by s.saleDate
            order by s.saleDate
            """)
    List<WeeklyTotal> findWeeklyTotals();

    @Query("""
            select s.drugName as drugName, s.saleDate as saleDate, sum(s.trxUnits) as trxUnits
            from SalesTransaction s
            group by s.drugName, s.saleDate
            order by s.drugName, s.saleDate
            """)
    List<WeeklyProductTotal> findWeeklyProductTotals();

    @Query("""
            select s.repId as repId, sum(s.nrxUnits) as nrxUnits,
                   sum(s.continueRxUnits) as continueRxUnits, sum(s.trxUnits) as trxUnits
            from SalesTransaction s
            group by s.repId
            """)
    List<RepTotal> findRepTotals();

    @Query("""
            select s.zipCode as zipCode, s.drugName as drugName, sum(s.trxUnits) as trxUnits
            from SalesTransaction s
            group by s.zipCode, s.drugName
            """)
    List<ZipProductTotal> findZipProductTotals();

    @Query("""
            select count(distinct s.drugName) as productCount,
                   coalesce(sum(s.trxUnits), 0L) as totalTrx,
                   count(distinct s.saleDate) as weekCount
            from SalesTransaction s
            """)
    OverviewTotal findOverviewTotals();

    interface WeeklyTotal {
        LocalDate getSaleDate();
        Long getTrxUnits();
        Long getNrxUnits();
    }

    interface WeeklyProductTotal {
        String getDrugName();
        LocalDate getSaleDate();
        Long getTrxUnits();
    }

    interface RepTotal {
        String getRepId();
        Long getNrxUnits();
        Long getContinueRxUnits();
        Long getTrxUnits();
    }

    interface ZipProductTotal {
        String getZipCode();
        String getDrugName();
        Long getTrxUnits();
    }

    interface OverviewTotal {
        Long getProductCount();
        Long getTotalTrx();
        Long getWeekCount();
    }
}
