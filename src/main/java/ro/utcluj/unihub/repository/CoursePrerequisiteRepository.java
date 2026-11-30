package ro.utcluj.unihub.repository;

import java.util.*;
import org.springframework.data.jpa.repository.JpaRepository;
import ro.utcluj.unihub.model.CoursePrerequisite;

public interface CoursePrerequisiteRepository extends JpaRepository<CoursePrerequisite, Long> {
    List<CoursePrerequisite> findByCourseId(Long courseId);

    boolean existsByCourseIdAndPrerequisiteCourseId(Long courseId, Long prerequisiteId);

    Optional<CoursePrerequisite> findByCourseIdAndPrerequisiteCourseId(Long courseId, Long prerequisiteId);
}
