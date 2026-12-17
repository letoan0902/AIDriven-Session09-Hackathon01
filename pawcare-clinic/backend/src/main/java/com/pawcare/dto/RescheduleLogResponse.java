package com.pawcare.dto;

import com.pawcare.entity.RescheduleLog;
import java.time.LocalDate;

public record RescheduleLogResponse(
    Long id,
    Long stayId,
    LocalDate oldDate,
    LocalDate newDate,
    int noticeDays,
    int fee,
    LocalDate performedOn) {

  public static RescheduleLogResponse from(RescheduleLog log) {
    return new RescheduleLogResponse(log.getId(), log.getStayId(), log.getOldDate(), log.getNewDate(),
        log.getNoticeDays(), log.getFee(), log.getPerformedOn());
  }
}
