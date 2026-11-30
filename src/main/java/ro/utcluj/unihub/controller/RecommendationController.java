package ro.utcluj.unihub.controller;

import java.util.List;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import ro.utcluj.unihub.dto.ApiDtos.RecommendationResponse;
import ro.utcluj.unihub.service.*;

@RestController
@RequestMapping("/api/recommendations")
public class RecommendationController {
    private final RecommendationService recommendations;
    private final CurrentUserService current;

    public RecommendationController(RecommendationService recommendations, CurrentUserService current) {
        this.recommendations = recommendations;
        this.current = current;
    }

    @GetMapping
    List<RecommendationResponse> list(Authentication auth) {
        return recommendations.forStudent(current.get(auth));
    }
}
