package com.pawcare.dto;

import java.time.LocalDate;
import java.util.Map;

/**
 * Bao cao theo ngay: cong suat BOOKED theo tung loai chuong va doanh thu cua cac don COMPLETED
 * co ngay nhan chuong trung ngay bao cao.
 */
public record DailyReportResponse(LocalDate date, Map<String, KennelCapacity> capacity, RevenueSummary revenue) {

  public record KennelCapacity(long used, long available, int total) {
  }

  public record RevenueSummary(
      int completedCount,
      long grossRevenue,
      long totalRescheduleFee,
      long totalDiscount,
      long netRevenue) {
  }
}
