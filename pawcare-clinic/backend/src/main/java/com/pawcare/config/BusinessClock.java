package com.pawcare.config;

import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.time.format.DateTimeParseException;
import java.time.format.ResolverStyle;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

/** Ngay TODAY cua he thong, doc tu pawcare.today (bien moi truong PAWCARE_TODAY). Khong dung LocalDate.now(). */
@Component
public class BusinessClock {
  private final LocalDate today;

  public BusinessClock(@Value("${pawcare.today:2026-12-20}") String configuredToday) {
    try {
      this.today = LocalDate.parse(configuredToday.trim(),
          DateTimeFormatter.ofPattern("uuuu-MM-dd").withResolverStyle(ResolverStyle.STRICT));
    } catch (DateTimeParseException e) {
      throw new IllegalStateException("PAWCARE_TODAY must be a valid YYYY-MM-DD date, got: " + configuredToday, e);
    }
  }

  public LocalDate today() {
    return today;
  }
}
