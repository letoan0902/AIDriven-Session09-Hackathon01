package com.pawcare.service;

import com.pawcare.entity.KennelType;

/** Luat tinh tien thuan (khong DB) de test don vi duoc. Tien la so nguyen VND, phan tram lam tron Math.round. */
public final class PricingPolicy {
  public static final int MAX_CAPACITY_PER_TYPE = 4;
  public static final int MAX_RESCHEDULES = 2;
  public static final int MIN_NIGHTS = 1;
  public static final int MAX_NIGHTS = 30;
  public static final String LOYALTY_CODE_PAW10 = "PAW10";
  public static final int PAW10_MIN_NIGHTS = 2;
  public static final int PAW10_MAX_DISCOUNT = 100_000;

  private PricingPolicy() {
  }

  public static int totalPrice(KennelType kennelType, int nights) {
    return kennelType.getPricePerNight() * nights;
  }

  /**
   * Phi doi lich theo so ngay bao truoc (TODAY -> ngay nhan chuong cu).
   * >= 3 ngay: 0; 1-2 ngay: 15%; 0 ngay: 30%. So am (da qua ngay nhan) khong duoc goi ham nay.
   */
  public static int rescheduleFee(int totalPrice, long noticeDays) {
    if (noticeDays < 0) {
      throw new IllegalArgumentException("noticeDays must be >= 0 (stay check-in date has passed)");
    }
    if (noticeDays >= 3) {
      return 0;
    }
    if (noticeDays >= 1) {
      return percentOf(totalPrice, 15);
    }
    return percentOf(totalPrice, 30);
  }

  /** PAW10: giam 10% totalPrice, toi da 100.000 VND. */
  public static int paw10Discount(int totalPrice) {
    return Math.min(percentOf(totalPrice, 10), PAW10_MAX_DISCOUNT);
  }

  public static int finalAmount(int totalPrice, int totalFee, int discount) {
    return totalPrice + totalFee - discount;
  }

  static int percentOf(int amount, int percent) {
    return (int) Math.round(amount * percent / 100.0);
  }
}
