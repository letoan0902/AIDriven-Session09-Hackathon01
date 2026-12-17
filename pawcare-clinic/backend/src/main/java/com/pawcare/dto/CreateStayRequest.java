package com.pawcare.dto;

/** nights de kieu Object de tu kiem tra "so nguyen 1-30" (2.5, "abc", true deu bi 400). */
public record CreateStayRequest(String petName, String ownerName, String kennelType, String checkInDate, Object nights) {
}
