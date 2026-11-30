package ro.utcluj.unihub.repository;

import java.time.Instant;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import ro.utcluj.unihub.model.Assignment;

public interface AssignmentRepository extends JpaRepository<Assignment, Long> {
    List<Assignment> findByCourseIdOrderByDeadlineAsc(Long courseId);

    long countByCourseId(Long courseId);

    List<Assignment> findByCourseIdInAndDeadlineAfterOrderByDeadlineAsc(List<Long> courseIds, Instant now);

    List<Assignment> findByDeadlineBetweenOrderByDeadlineAsc(Instant from, Instant to);
}
