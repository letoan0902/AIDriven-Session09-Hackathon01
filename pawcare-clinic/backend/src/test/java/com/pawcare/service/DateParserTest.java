package com.pawcare.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.pawcare.exception.ApiException;
import java.time.LocalDate;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;

class DateParserTest {

  @Test
  void acceptsValidDateAndTrimsSpaces() {
    assertThat(DateParser.parseStrict(" 2026-12-25 ", "d")).isEqualTo(LocalDate.of(2026, 12, 25));
    assertThat(DateParser.parseStrict("2028-02-29", "d")).isEqualTo(LocalDate.of(2028, 2, 29));
  }

  @Test
  void rejectsDatesThatDoNotExist() {
    assertBadRequest("2026-02-31");
    assertBadRequest("2026-02-29"); // 2026 khong nhuan
    assertBadRequest("2026-13-01");
  }

  @Test
  void rejectsWrongFormatAndMissingValue() {
    assertBadRequest("2026-2-3");
    assertBadRequest("26-12-2026");
    assertBadRequest("2026/12/26");
    assertBadRequest("");
    assertBadRequest(null);
  }

  private static void assertBadRequest(String raw) {
    assertThatThrownBy(() -> DateParser.parseStrict(raw, "d"))
        .isInstanceOf(ApiException.class)
        .extracting(e -> ((ApiException) e).getStatus())
        .isEqualTo(HttpStatus.BAD_REQUEST);
  }
}
