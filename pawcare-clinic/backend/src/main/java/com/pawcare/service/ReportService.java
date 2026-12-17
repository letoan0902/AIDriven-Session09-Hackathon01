package com.pawcare.service;

import com.pawcare.dto.DailyReportResponse;
import com.pawcare.dto.DailyReportResponse.KennelCapacity;
import com.pawcare.dto.DailyReportResponse.RevenueSummary;
import com.pawcare.entity.KennelType;
import com.pawcare.entity.Stay;
import com.pawcare.entity.StayStatus;
import com.pawcare.repository.StayRepository;
import java.time.LocalDate;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ReportService {
  private final StayRepository stayRepository;

  public ReportService(StayRepository stayRepository) {
    this.stayRepository = stayRepository;
  }

  @Transactional(readOnly = true)
  public DailyReportResponse dailyReport(String rawDate) {
    LocalDate date = DateParser.parseStrict(rawDate, "date");

    Map<String, KennelCapacity> capacity = new LinkedHashMap<>();
    for (KennelType type : KennelType.values()) {
      long used = stayRepository.countByCheckInDateAndKennelTypeAndStatus(date, type, StayStatus.BOOKED);
      int total = PricingPolicy.MAX_CAPACITY_PER_TYPE;
      capacity.put(type.name(), new KennelCapacity(used, Math.max(0, total - used), total));
    }

    List<Stay> completed = stayRepository.findByCheckInDateAndStatusOrderByIdAsc(date, StayStatus.COMPLETED);
    long gross = 0;
    long fees = 0;
    long discounts = 0;
    long net = 0;
    for (Stay s : completed) {
      gross += s.getTotalPrice();
      fees += s.getTotalFee();
      discounts += s.getDiscount();
      net += s.getFinalAmount() != null
          ? s.getFinalAmount()
          : PricingPolicy.finalAmount(s.getTotalPrice(), s.getTotalFee(), s.getDiscount());
    }
    return new DailyReportResponse(date, capacity,
        new RevenueSummary(completed.size(), gross, fees, discounts, net));
  }
}
