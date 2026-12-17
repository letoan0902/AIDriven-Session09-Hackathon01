package com.pawcare.service;

import com.pawcare.exception.ApiException;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.time.format.DateTimeParseException;
import java.time.format.ResolverStyle;
import java.util.regex.Pattern;
import org.springframework.http.HttpStatus;

/** Doc ngay YYYY-MM-DD chat che: sai dang (2026-2-3) hoac ngay khong co that (2026-02-31) deu bi tu choi 400. */
public final class DateParser {
  private static final Pattern SHAPE = Pattern.compile("\\d{4}-\\d{2}-\\d{2}");
  private static final DateTimeFormatter STRICT =
      DateTimeFormatter.ofPattern("uuuu-MM-dd").withResolverStyle(ResolverStyle.STRICT);

  private DateParser() {
  }

  public static LocalDate parseStrict(String raw, String fieldName) {
    if (raw == null || raw.isBlank()) {
      throw new ApiException(HttpStatus.BAD_REQUEST, fieldName + " is required (format YYYY-MM-DD)");
    }
    String value = raw.trim();
    if (!SHAPE.matcher(value).matches()) {
      throw new ApiException(HttpStatus.BAD_REQUEST, fieldName + " must use format YYYY-MM-DD, got: " + value);
    }
    try {
      return LocalDate.parse(value, STRICT);
    } catch (DateTimeParseException e) {
      throw new ApiException(HttpStatus.BAD_REQUEST, fieldName + " is not a valid calendar date: " + value);
    }
  }
}
