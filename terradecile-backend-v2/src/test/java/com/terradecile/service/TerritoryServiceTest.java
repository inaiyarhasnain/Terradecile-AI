package com.terradecile.service;

import com.terradecile.dto.Dtos.RosterAssignmentRequest;
import com.terradecile.dto.Dtos.RosterAssignmentView;
import com.terradecile.entity.SalesRep;
import com.terradecile.entity.Territory;
import com.terradecile.repository.SalesRepRepository;
import com.terradecile.repository.SalesTransactionRepository;
import com.terradecile.repository.TerritoryRepository;
import com.terradecile.repository.ZipMappingRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class TerritoryServiceTest {

    @Mock
    private TerritoryRepository territoryRepository;

    @Mock
    private SalesRepRepository salesRepRepository;

    @Mock
    private ZipMappingRepository zipMappingRepository;

    @Mock
    private SalesTransactionRepository salesTransactionRepository;

    @InjectMocks
    private TerritoryService territoryService;

    @Test
    void assignsRepresentativeToExistingTerritory() {
        Territory territory = new Territory("T-001", "Manhattan", "New York", 10);
        SalesRep representative = new SalesRep("REP-01", "Jordan Lee", "jordan@example.com",
                "T-OLD", "ACTIVE");
        when(territoryRepository.findByTerrNbr("T-001")).thenReturn(Optional.of(territory));
        when(salesRepRepository.findByRepId("REP-01")).thenReturn(Optional.of(representative));

        RosterAssignmentView result = territoryService.assignRepresentative(
                "REP-01", new RosterAssignmentRequest("T-001"));

        assertEquals("T-001", representative.getTerrNbr());
        assertEquals("Manhattan", result.territoryName());
        verify(salesRepRepository).save(representative);
    }

    @Test
    void rejectsUnknownTerritory() {
        when(territoryRepository.findByTerrNbr("T-404")).thenReturn(Optional.empty());

        IllegalArgumentException error = assertThrows(IllegalArgumentException.class,
                () -> territoryService.assignRepresentative(
                        "REP-01", new RosterAssignmentRequest("T-404")));

        assertEquals("Territory not found", error.getMessage());
    }

    @Test
    void rejectsTerritoryThatAlreadyHasARepresentative() {
        Territory territory = new Territory("T-001", "Manhattan", "New York", 10);
        SalesRep representative = new SalesRep("REP-01", "Jordan Lee", "jordan@example.com",
                "T-OLD", "ACTIVE");
        when(territoryRepository.findByTerrNbr("T-001")).thenReturn(Optional.of(territory));
        when(salesRepRepository.findByRepId("REP-01")).thenReturn(Optional.of(representative));
        when(salesRepRepository.existsByTerrNbrAndRepIdNot("T-001", "REP-01")).thenReturn(true);

        IllegalStateException error = assertThrows(IllegalStateException.class,
                () -> territoryService.assignRepresentative(
                        "REP-01", new RosterAssignmentRequest("T-001")));

        assertEquals("Territory already has a representative assigned", error.getMessage());
        verify(salesRepRepository, never()).save(representative);
    }
}
