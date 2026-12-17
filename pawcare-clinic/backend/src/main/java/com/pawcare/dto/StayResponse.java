package com.pawcare.dto;

import com.pawcare.entity.KennelType;
import com.pawcare.entity.Stay;
import com.pawcare.entity.StayStatus;
import java.time.LocalDate;

public record StayResponse(
    Long id,
    String petName,
    String ownerName,
    KennelType kennelType,
    LocalDate checkInDate,
    int nights,
    int totalPrice,
    StayStatus status,
    int rescheduleCount,
    int totalFee,
    int discount,
    Integer finalAmount,
    String loyaltyCode) {

  public static StayResponse from(Stay s) {
    return new StayResponse(s.getId(), s.getPetName(), s.getOwnerName(), s.getKennelType(), s.getCheckInDate(),
        s.getNights(), s.getTotalPrice(), s.getStatus(), s.getRescheduleCount(), s.getTotalFee(), s.getDiscount(),
        s.getFinalAmount(), s.getLoyaltyCode());
  }
}
