package ro.utcluj.unihub.controller;

import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import org.springframework.core.io.Resource;
import org.springframework.http.*;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import ro.utcluj.unihub.service.CurrentUserService;
import ro.utcluj.unihub.service.MaterialService;

@RestController
@RequestMapping("/api/materials")
public class MaterialController {
    private final MaterialService materials;
    private final CurrentUserService current;

    public MaterialController(MaterialService materials, CurrentUserService current) {
        this.materials = materials;
        this.current = current;
    }

    @GetMapping("/{id}/download")
    ResponseEntity<Resource> download(@PathVariable("id") Long id, Authentication auth) {
        var d = materials.download(id, current.get(auth));
        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(d.contentType()))
                .header(
                        HttpHeaders.CONTENT_DISPOSITION,
                        "attachment; filename*=UTF-8''" + URLEncoder.encode(d.filename(), StandardCharsets.UTF_8))
                .body(d.resource());
    }
}
