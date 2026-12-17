package com.pawcare.service;

import com.pawcare.config.BusinessClock;
import com.pawcare.dto.CompleteRequest;
import com.pawcare.dto.CreateStayRequest;
import com.pawcare.dto.RescheduleLogResponse;
import com.pawcare.dto.RescheduleRequest;
import com.pawcare.dto.RescheduleResponse;
import com.pawcare.dto.StayResponse;
import com.pawcare.entity.KennelType;
import com.pawcare.entity.RescheduleLog;
import com.pawcare.entity.Stay;
import com.pawcare.entity.StayStatus;
import com.pawcare.exception.ApiException;
import com.pawcare.repository.RescheduleLogRepository;
import com.pawcare.repository.StayRepository;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.Locale;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class StayService {
  private static final int MAX_NAME_LENGTH = 100;

  private final StayRepository stayRepository;
  private final RescheduleLogRepository rescheduleLogRepository;
  private final BusinessClock clock;

  public StayService(StayRepository stayRepository, RescheduleLogRepository rescheduleLogRepository,
      BusinessClock clock) {
    this.stayRepository = stayRepository;
    this.rescheduleLogRepository = rescheduleLogRepository;
    this.clock = clock;
  }

  // ---------- Van de 1: danh sach, loc, tao, huy ----------

  @Transactional(readOnly = true)
  public List<Stay> listStays(String petName, String status) {
    String name = petName == null ? "" : petName.trim().toLowerCase(Locale.ROOT);
    StayStatus statusFilter = parseStatusFilter(status);
    return statusFilter == null
        ? stayRepository.searchByName(name)
        : stayRepository.searchByNameAndStatus(name, statusFilter);
  }

  @Transactional(readOnly = true)
  public Stay getStay(Long id) {
    return findStay(id);
  }

  @Transactional
  public Stay createStay(CreateStayRequest request) {
    if (request == null) {
      throw badRequest("Request body is required");
    }
    String petName = requireText(request.petName(), "petName");
    String ownerName = requireText(request.ownerName(), "ownerName");
    KennelType kennelType = parseKennelType(request.kennelType());
    LocalDate checkInDate = DateParser.parseStrict(request.checkInDate(), "checkInDate");
    LocalDate today = clock.today();
    if (checkInDate.isBefore(today)) {
      throw badRequest("checkInDate must not be before today (" + today + ")");
    }
    int nights = parseNights(request.nights());
    ensureCapacity(checkInDate, kennelType);

    Stay stay = new Stay();
    stay.setPetName(petName);
    stay.setOwnerName(ownerName);
    stay.setKennelType(kennelType);
    stay.setCheckInDate(checkInDate);
    stay.setNights(nights);
    stay.setTotalPrice(PricingPolicy.totalPrice(kennelType, nights));
    stay.setStatus(StayStatus.BOOKED);
    stay.setRescheduleCount(0);
    stay.setTotalFee(0);
    stay.setDiscount(0);
    stay.setFinalAmount(null);
    return stayRepository.save(stay);
  }

  @Transactional
  public Stay cancelStay(Long id) {
    Stay stay = findStay(id);
    requireBooked(stay, "cancelled");
    stay.setStatus(StayStatus.CANCELLED); // chi doi trang thai, khong xoa dong
    return stayRepository.save(stay);
  }

  // ---------- Van de 2: doi ngay nhan chuong ----------

  @Transactional
  public RescheduleResponse rescheduleStay(Long id, RescheduleRequest request) {
    Stay stay = findStay(id);
    requireBooked(stay, "rescheduled");

    LocalDate newDate = DateParser.parseStrict(request == null ? null : request.newDate(), "newDate");
    LocalDate today = clock.today();
    LocalDate oldDate = stay.getCheckInDate();
    if (newDate.equals(oldDate)) {
      throw badRequest("newDate must be different from the current checkInDate (" + oldDate + ")");
    }
    if (newDate.isBefore(today)) {
      throw badRequest("newDate must not be before today (" + today + ")");
    }
    if (stay.getRescheduleCount() >= PricingPolicy.MAX_RESCHEDULES) {
      throw conflict("Stay #" + stay.getId() + " has already been rescheduled "
          + PricingPolicy.MAX_RESCHEDULES + " times (limit reached)");
    }
    long noticeDays = ChronoUnit.DAYS.between(today, oldDate); // so ngay bao truoc: TODAY -> ngay nhan cu
    if (noticeDays < 0) {
      throw conflict("Check-in date " + oldDate + " has already passed; the stay can no longer be rescheduled");
    }
    ensureCapacity(newDate, stay.getKennelType()); // cung loai chuong voi don

    int fee = PricingPolicy.rescheduleFee(stay.getTotalPrice(), noticeDays);
    stay.setCheckInDate(newDate);
    stay.setRescheduleCount(stay.getRescheduleCount() + 1);
    stay.setTotalFee(stay.getTotalFee() + fee);
    stayRepository.save(stay);
    rescheduleLogRepository.save(new RescheduleLog(stay.getId(), oldDate, newDate, (int) noticeDays, fee, today));

    return new RescheduleResponse(StayResponse.from(stay), fee, historyOf(stay.getId()));
  }

  @Transactional(readOnly = true)
  public List<RescheduleLogResponse> getRescheduleHistory(Long id) {
    findStay(id);
    return historyOf(id);
  }

  // ---------- Van de 3: hoan tat don ----------

  @Transactional
  public Stay completeStay(Long id, CompleteRequest request) {
    Stay stay = findStay(id);
    requireBooked(stay, "completed");

    String code = request == null || request.loyaltyCode() == null ? "" : request.loyaltyCode().trim();
    int discount = 0;
    if (!code.isEmpty()) {
      if (!PricingPolicy.LOYALTY_CODE_PAW10.equals(code)) {
        throw badRequest("Invalid loyaltyCode '" + code + "'");
      }
      if (stay.getNights() < PricingPolicy.PAW10_MIN_NIGHTS) {
        throw badRequest("PAW10 requires a stay of at least " + PricingPolicy.PAW10_MIN_NIGHTS
            + " nights (stay #" + stay.getId() + " has " + stay.getNights() + ")");
      }
      discount = PricingPolicy.paw10Discount(stay.getTotalPrice());
      stay.setLoyaltyCode(code);
    }
    stay.setDiscount(discount);
    stay.setFinalAmount(PricingPolicy.finalAmount(stay.getTotalPrice(), stay.getTotalFee(), discount));
    stay.setStatus(StayStatus.COMPLETED);
    return stayRepository.save(stay);
  }

  // ---------- helpers ----------

  private Stay findStay(Long id) {
    return stayRepository.findById(id)
        .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Stay #" + id + " not found"));
  }

  private void requireBooked(Stay stay, String action) {
    if (stay.getStatus() != StayStatus.BOOKED) {
      throw conflict("Only BOOKED stays can be " + action + " (stay #" + stay.getId()
          + " is " + stay.getStatus() + ")");
    }
  }

  private void ensureCapacity(LocalDate date, KennelType kennelType) {
    long used = stayRepository.countByCheckInDateAndKennelTypeAndStatus(date, kennelType, StayStatus.BOOKED);
    if (used >= PricingPolicy.MAX_CAPACITY_PER_TYPE) {
      throw conflict("No " + kennelType + " kennel available on " + date + " ("
          + used + "/" + PricingPolicy.MAX_CAPACITY_PER_TYPE + " BOOKED)");
    }
  }

  private List<RescheduleLogResponse> historyOf(Long stayId) {
    return rescheduleLogRepository.findByStayIdOrderByIdAsc(stayId).stream()
        .map(RescheduleLogResponse::from)
        .toList();
  }

  private static StayStatus parseStatusFilter(String raw) {
    if (raw == null || raw.isBlank()) {
      return null;
    }
    String value = raw.trim();
    try {
      return StayStatus.valueOf(value);
    } catch (IllegalArgumentException e) {
      throw badRequest("Invalid status '" + value + "'. Allowed values: BOOKED, CANCELLED, COMPLETED");
    }
  }

  private static KennelType parseKennelType(String raw) {
    if (raw == null || raw.isBlank()) {
      throw badRequest("kennelType is required (SMALL or LARGE)");
    }
    String value = raw.trim();
    try {
      return KennelType.valueOf(value);
    } catch (IllegalArgumentException e) {
      throw badRequest("Invalid kennelType '" + value + "'. Allowed values: SMALL, LARGE");
    }
  }

  private static String requireText(String raw, String fieldName) {
    if (raw == null || raw.isBlank()) {
      throw badRequest(fieldName + " is required");
    }
    String value = raw.trim();
    if (value.length() > MAX_NAME_LENGTH) {
      throw badRequest(fieldName + " must be at most " + MAX_NAME_LENGTH + " characters");
    }
    return value;
  }

  /** So dem phai la so nguyen trong [1, 30]; nhan so JSON nguyen hoac chuoi chi gom chu so. */
  private static int parseNights(Object raw) {
    if (raw == null) {
      throw badRequest("nights is required (integer from 1 to 30)");
    }
    BigDecimal value;
    if (raw instanceof Number number) {
      value = new BigDecimal(number.toString());
    } else if (raw instanceof String text && text.trim().matches("-?\\d+")) {
      value = new BigDecimal(text.trim());
    } else {
      throw badRequest("nights must be an integer from 1 to 30, got: " + raw);
    }
    if (value.stripTrailingZeros().scale() > 0) {
      throw badRequest("nights must be an integer from 1 to 30, got: " + raw);
    }
    if (value.compareTo(BigDecimal.valueOf(PricingPolicy.MIN_NIGHTS)) < 0
        || value.compareTo(BigDecimal.valueOf(PricingPolicy.MAX_NIGHTS)) > 0) {
      throw badRequest("nights must be between " + PricingPolicy.MIN_NIGHTS + " and "
          + PricingPolicy.MAX_NIGHTS + ", got: " + raw);
    }
    return value.intValueExact();
  }

  private static ApiException badRequest(String message) {
    return new ApiException(HttpStatus.BAD_REQUEST, message);
  }

  private static ApiException conflict(String message) {
    return new ApiException(HttpStatus.CONFLICT, message);
  }
}
