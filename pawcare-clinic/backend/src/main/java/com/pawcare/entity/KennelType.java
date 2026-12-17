package com.pawcare.entity;

/** Loai chuong va gia moi dem (VND). */
public enum KennelType {
  SMALL(200_000),
  LARGE(250_000);

  private final int pricePerNight;

  KennelType(int pricePerNight) {
    this.pricePerNight = pricePerNight;
  }

  public int getPricePerNight() {
    return pricePerNight;
  }
}
