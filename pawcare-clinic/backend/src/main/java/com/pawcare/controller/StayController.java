package com.pawcare.controller;

import com.pawcare.dto.CompleteRequest;
import com.pawcare.dto.CreateStayRequest;
import com.pawcare.dto.RescheduleLogResponse;
import com.pawcare.dto.RescheduleRequest;
import com.pawcare.dto.RescheduleResponse;
import com.pawcare.dto.StayResponse;
import com.pawcare.service.StayService;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/stays")
public class StayController {
  private final StayService stayService;

  public StayController(StayService stayService) {
    this.stayService = stayService;
  }

  @GetMapping
  public List<StayResponse> list(@RequestParam(required = false) String petName,
      @RequestParam(required = false) String status) {
    return stayService.listStays(petName, status).stream().map(StayResponse::from).toList();
  }

  @GetMapping("/{id}")
  public StayResponse get(@PathVariable Long id) {
    return StayResponse.from(stayService.getStay(id));
  }

  @PostMapping
  public ResponseEntity<StayResponse> create(@RequestBody(required = false) CreateStayRequest request) {
    return ResponseEntity.status(HttpStatus.CREATED).body(StayResponse.from(stayService.createStay(request)));
  }

  @PostMapping("/{id}/cancel")
  public StayResponse cancel(@PathVariable Long id) {
    return StayResponse.from(stayService.cancelStay(id));
  }

  @PostMapping("/{id}/reschedule")
  public RescheduleResponse reschedule(@PathVariable Long id,
      @RequestBody(required = false) RescheduleRequest request) {
    return stayService.rescheduleStay(id, request);
  }

  @GetMapping("/{id}/reschedules")
  public List<RescheduleLogResponse> history(@PathVariable Long id) {
    return stayService.getRescheduleHistory(id);
  }

  @PostMapping("/{id}/complete")
  public StayResponse complete(@PathVariable Long id, @RequestBody(required = false) CompleteRequest request) {
    return StayResponse.from(stayService.completeStay(id, request));
  }
}
