package com.pawcare.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.pawcare.entity.KennelType;
import org.junit.jupiter.api.Test;

class PricingPolicyTest {

  @Test
  void totalPriceUsesPricePerNightOfKennelType() {
    assertThat(PricingPolicy.totalPrice(KennelType.SMALL, 2)).isEqualTo(400_000);
    assertThat(PricingPolicy.totalPrice(KennelType.LARGE, 3)).isEqualTo(750_000);
  }

  @Test
  void rescheduleIsFreeWithThreeOrMoreDaysNotice() {
    assertThat(PricingPolicy.rescheduleFee(400_000, 3)).isZero();
    assertThat(PricingPolicy.rescheduleFee(400_000, 5)).isZero();
  }

  @Test
  void rescheduleCostsFifteenPercentWithOneOrTwoDaysNotice() {
    assertThat(PricingPolicy.rescheduleFee(600_000, 2)).isEqualTo(90_000);
    assertThat(PricingPolicy.rescheduleFee(600_000, 1)).isEqualTo(90_000);
  }

  @Test
  void rescheduleCostsThirtyPercentOnCheckInDay() {
    assertThat(PricingPolicy.rescheduleFee(500_000, 0)).isEqualTo(150_000);
  }

  @Test
  void rescheduleFeeIsRoundedToNearestInteger() {
    // 15% cua 333.333 = 49.999,95 -> 50.000
    assertThat(PricingPolicy.rescheduleFee(333_333, 1)).isEqualTo(50_000);
  }

  @Test
  void passedCheckInDateCannotBeRescheduled() {
    assertThatThrownBy(() -> PricingPolicy.rescheduleFee(400_000, -1))
        .isInstanceOf(IllegalArgumentException.class);
  }

  @Test
  void paw10GivesTenPercentCappedAtOneHundredThousand() {
    assertThat(PricingPolicy.paw10Discount(600_000)).isEqualTo(60_000);
    assertThat(PricingPolicy.paw10Discount(1_250_000)).isEqualTo(100_000);
  }

  @Test
  void finalAmountAddsFeesAndSubtractsDiscount() {
    assertThat(PricingPolicy.finalAmount(600_000, 90_000, 60_000)).isEqualTo(630_000);
  }
}
