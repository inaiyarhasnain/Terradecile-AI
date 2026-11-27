package com.terradecile.controller;

import com.terradecile.dto.Dtos.BalanceResult;
import com.terradecile.dto.Dtos.RepView;
import com.terradecile.dto.Dtos.RosterAssignmentRequest;
import com.terradecile.dto.Dtos.RosterAssignmentView;
import com.terradecile.dto.Dtos.TerritoryView;
import com.terradecile.dto.Dtos.ZipView;
import com.terradecile.service.AnalyticsService;
import com.terradecile.service.TerritoryService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

// Lets the React app (port 4200) call this API from the browser.
@RestController
@RequestMapping("/api")
public class TerritoryController {

    private final TerritoryService territoryService;
    private final AnalyticsService analyticsService;

    public TerritoryController(TerritoryService territoryService, AnalyticsService analyticsService) {
        this.territoryService = territoryService;
        this.analyticsService = analyticsService;
    }

    @GetMapping("/territories")
    public List<TerritoryView> territories() {
        return territoryService.listTerritories();
    }

    @GetMapping("/reps")
    public List<RepView> reps() {
        return analyticsService.repPerformance();
    }

    @GetMapping("/zips")
    public List<ZipView> zips() {
        return territoryService.listZips();
    }

    @GetMapping("/analytics/leaderboard")
    public List<RepView> leaderboard() {
        return analyticsService.repPerformance();
    }

    @PutMapping("/reps/{repId}/territory")
    public RosterAssignmentView assignRepresentative(@PathVariable String repId,
                                                     @RequestBody RosterAssignmentRequest request) {
        return territoryService.assignRepresentative(repId, request);
    }

    /** ADMIN and MANAGER only (enforced in SecurityConfig). */
    @PostMapping("/territories/auto-balance")
    public BalanceResult autoBalance() {
        return territoryService.autoBalance();
    }

    /** Restores the original unbalanced demo alignment so the balance can be shown again. */
    @PostMapping("/territories/reset")
    public BalanceResult reset() {
        return territoryService.resetAlignment();
    }
}
