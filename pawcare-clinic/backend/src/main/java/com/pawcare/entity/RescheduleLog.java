package com.pawcare.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.LocalDate;
import java.time.LocalDateTime;

/** Mot lan doi ngay nhan chuong thanh cong (Van de 2). */
@Entity
@Table(name = "reschedule_logs")
public class RescheduleLog {
  @Id
  @GeneratedValue(strategy = GenerationType.IDENTITY)
  private Long id;

  @Column(name = "stay_id", nullable = false)
  private Long stayId;

  @Column(name = "old_date", nullable = false)
  private LocalDate oldDate;

  @Column(name = "new_date", nullable = false)
  private LocalDate newDate;

  @Column(name = "notice_days", nullable = false)
  private int noticeDays;

  @Column(name = "fee", nullable = false)
  private int fee;

  /** Ngay thuc hien theo dong ho nghiep vu (TODAY). */
  @Column(name = "performed_on", nullable = false)
  private LocalDate performedOn;

  /** Thoi diem ghi dong (MySQL tu dien). */
  @Column(name = "created_at", insertable = false, updatable = false,
      columnDefinition = "DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP")
  private LocalDateTime createdAt;

  protected RescheduleLog() {
  }

  public RescheduleLog(Long stayId, LocalDate oldDate, LocalDate newDate, int noticeDays, int fee, LocalDate performedOn) {
    this.stayId = stayId;
    this.oldDate = oldDate;
    this.newDate = newDate;
    this.noticeDays = noticeDays;
    this.fee = fee;
    this.performedOn = performedOn;
  }

  public Long getId() { return id; }
  public Long getStayId() { return stayId; }
  public LocalDate getOldDate() { return oldDate; }
  public LocalDate getNewDate() { return newDate; }
  public int getNoticeDays() { return noticeDays; }
  public int getFee() { return fee; }
  public LocalDate getPerformedOn() { return performedOn; }
  public LocalDateTime getCreatedAt() { return createdAt; }
}
