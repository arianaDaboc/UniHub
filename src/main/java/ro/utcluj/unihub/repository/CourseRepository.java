package ro.utcluj.unihub.repository;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import ro.utcluj.unihub.model.Course;

public interface CourseRepository extends JpaRepository<Course, Long> {
    List<Course> findAllByOrderByNameAsc();

    List<Course> findByProfessorIdOrderByNameAsc(Long professorId);
}
