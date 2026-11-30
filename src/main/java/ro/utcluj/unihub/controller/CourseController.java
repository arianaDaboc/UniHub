package ro.utcluj.unihub.controller;

import jakarta.validation.Valid;
import java.util.List;
import java.util.Map;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.http.*;
import org.springframework.http.MediaType;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import ro.utcluj.unihub.dto.ApiDtos.*;
import ro.utcluj.unihub.exception.BadRequestException;
import ro.utcluj.unihub.exception.ResourceNotFoundException;
import ro.utcluj.unihub.model.User;
import ro.utcluj.unihub.service.*;

@RestController
@RequestMapping("/api/courses")
public class CourseController {
    private final CourseService courses;
    private final AssignmentService assignments;
    private final CurrentUserService current;
    private final MaterialService materials;
    private final CourseResourceService resources;
    private final ReviewService reviews;
    private final ObjectProvider<EmailReminderService> emailReminders;

    public CourseController(
            CourseService courses,
            AssignmentService assignments,
            CurrentUserService current,
            MaterialService materials,
            CourseResourceService resources,
            ReviewService reviews,
            ObjectProvider<EmailReminderService> emailReminders) {
        this.courses = courses;
        this.assignments = assignments;
        this.current = current;
        this.materials = materials;
        this.resources = resources;
        this.reviews = reviews;
        this.emailReminders = emailReminders;
    }

    @GetMapping
    List<CourseResponse> all(
            @RequestParam(name = "search", required = false) String search,
            @RequestParam(name = "faculty", required = false) String faculty,
            @RequestParam(name = "department", required = false) String department,
            @RequestParam(name = "sort", defaultValue = "name") String sort,
            Authentication auth) {
        return courses.all(search, faculty, department, sort, current.get(auth));
    }

    @GetMapping("/{id}")
    CourseDetailResponse detail(@PathVariable("id") Long id, Authentication auth) {
        CourseResponse course = courses.all(null, null, null, "name", current.get(auth)).stream()
                .filter(c -> c.id().equals(id))
                .findFirst()
                .orElseThrow(() -> new ResourceNotFoundException("Course not found"));
        return new CourseDetailResponse(
                course,
                assignments.byCourse(id),
                materials.byCourse(id),
                resources.prerequisites(id),
                resources.schedule(id),
                reviews.byCourse(id),
                reviews.average(id),
                reviews.count(id));
    }

    @PostMapping
    ResponseEntity<CourseResponse> create(@Valid @RequestBody CourseRequest request, Authentication auth) {
        return ResponseEntity.status(201).body(courses.create(request, current.get(auth)));
    }

    @PostMapping("/{id}/enroll")
    ResponseEntity<EnrollmentResponse> enroll(@PathVariable("id") Long id, Authentication auth) {
        return ResponseEntity.status(201).body(courses.enroll(id, current.get(auth)));
    }

    @GetMapping("/{id}/students")
    List<EnrollmentResponse> students(@PathVariable("id") Long id, Authentication auth) {
        return courses.students(id, current.get(auth));
    }

    @GetMapping("/{id}/assignments")
    List<AssignmentResponse> assignments(@PathVariable("id") Long id) {
        return assignments.byCourse(id);
    }

    @PostMapping("/{id}/assignments")
    ResponseEntity<AssignmentResponse> assignment(
            @PathVariable("id") Long id, @Valid @RequestBody AssignmentRequest request, Authentication auth) {
        return ResponseEntity.status(201).body(assignments.create(id, request, current.get(auth)));
    }

    @PostMapping(value = "/{id}/materials", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    ResponseEntity<MaterialResponse> material(
            @PathVariable("id") Long id,
            @RequestParam("title") String title,
            @RequestPart("file") MultipartFile file,
            Authentication auth) {
        return ResponseEntity.status(201).body(materials.upload(id, title, file, current.get(auth)));
    }

    @GetMapping("/{id}/materials")
    List<MaterialResponse> materials(@PathVariable("id") Long id) {
        return materials.byCourse(id);
    }

    @PostMapping("/{id}/prerequisites/{requiredId}")
    ResponseEntity<PrerequisiteResponse> prerequisite(
            @PathVariable("id") Long id, @PathVariable("requiredId") Long requiredId, Authentication auth) {
        return ResponseEntity.status(201).body(resources.addPrerequisite(id, requiredId, current.get(auth)));
    }

    @DeleteMapping("/{id}/prerequisites/{requiredId}")
    ResponseEntity<Void> removePrerequisite(
            @PathVariable("id") Long id, @PathVariable("requiredId") Long requiredId, Authentication auth) {
        resources.removePrerequisite(id, requiredId, current.get(auth));
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/{id}/schedule")
    ResponseEntity<ScheduleResponse> schedule(
            @PathVariable("id") Long id, @Valid @RequestBody ScheduleRequest request, Authentication auth) {
        return ResponseEntity.status(201).body(resources.addSchedule(id, request, current.get(auth)));
    }

    @PostMapping("/{id}/reviews")
    ReviewResponse review(@PathVariable("id") Long id, @Valid @RequestBody ReviewRequest request, Authentication auth) {
        return reviews.save(id, request, current.get(auth));
    }

    @PostMapping("/{id}/email/test")
    ResponseEntity<Map<String, Integer>> testEmail(@PathVariable("id") Long id, Authentication auth) {
        User user = current.get(auth);
        var course = courses.find(id);
        courses.assertOwnerOrAdmin(course, user);
        var service = emailReminders.getIfAvailable();
        if (service == null) throw new BadRequestException("Email reminders are not enabled");
        int sent = service.sendCourseTest(course);
        if (sent == 0) throw new BadRequestException("No students are enrolled in this course");
        return ResponseEntity.ok(Map.of("sent", sent));
    }
}
