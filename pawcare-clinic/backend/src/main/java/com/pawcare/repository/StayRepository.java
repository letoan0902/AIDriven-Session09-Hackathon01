package com.pawcare.repository;

import com.pawcare.entity.KennelType;
import com.pawcare.entity.Stay;
import com.pawcare.entity.StayStatus;
import java.time.LocalDate;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface StayRepository extends JpaRepository<Stay, Long> {

  /** name da cat khoang trang va viet thuong; chuoi rong thi khop moi don (LOCATE('', x) = 1). */
  @Query("SELECT s FROM Stay s WHERE LOCATE(:name, LOWER(s.petName)) > 0 ORDER BY s.id ASC")
  List<Stay> searchByName(@Param("name") String name);

  @Query("SELECT s FROM Stay s WHERE LOCATE(:name, LOWER(s.petName)) > 0 AND s.status = :status ORDER BY s.id ASC")
  List<Stay> searchByNameAndStatus(@Param("name") String name, @Param("status") StayStatus status);

  /** Suc chua: so don cung ngay nhan chuong, cung loai chuong, cung trang thai. */
  long countByCheckInDateAndKennelTypeAndStatus(LocalDate checkInDate, KennelType kennelType, StayStatus status);

  List<Stay> findByCheckInDateAndStatusOrderByIdAsc(LocalDate checkInDate, StayStatus status);
}
