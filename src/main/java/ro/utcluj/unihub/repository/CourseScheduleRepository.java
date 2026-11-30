package ro.utcluj.unihub.repository;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import ro.utcluj.unihub.model.CourseSchedule;

public interface CourseScheduleRepository extends JpaRepository<CourseSchedule, Long> {
    List<CourseSchedule> findByCourseIdOrderByDayOfWeekAscStartTimeAsc(Long courseId);

    List<CourseSchedule> findByCourseIdIn(List<Long> courseIds);
}
