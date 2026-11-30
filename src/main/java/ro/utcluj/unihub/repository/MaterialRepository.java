package ro.utcluj.unihub.repository;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import ro.utcluj.unihub.model.Material;

public interface MaterialRepository extends JpaRepository<Material, Long> {
    List<Material> findByCourseIdOrderByUploadedAtDesc(Long courseId);
}
