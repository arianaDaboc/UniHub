package ro.utcluj.unihub.repository;

import java.util.*;
import org.springframework.data.jpa.repository.JpaRepository;
import ro.utcluj.unihub.model.AssignmentCompletion;

public interface AssignmentCompletionRepository extends JpaRepository<AssignmentCompletion, Long> {
    boolean existsByStudentIdAndAssignmentId(Long studentId, Long assignmentId);

    Optional<AssignmentCompletion> findByStudentIdAndAssignmentId(Long studentId, Long assignmentId);

    long countByStudentIdAndAssignmentCourseId(Long studentId, Long courseId);

    List<AssignmentCompletion> findByStudentId(Long studentId);
}
