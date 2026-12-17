package com.pawcare.dto;

import java.util.List;

/** Ket qua doi lich: don da cap nhat, phi cua lan vua doi va toan bo lich su doi cua don. */
public record RescheduleResponse(StayResponse stay, int fee, List<RescheduleLogResponse> history) {
}
