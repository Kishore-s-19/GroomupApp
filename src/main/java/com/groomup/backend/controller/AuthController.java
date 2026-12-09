package com.groomup.backend.controller;

import com.groomup.backend.dto.AuthenticationRequest;
import com.groomup.backend.dto.AuthenticationResponse;
import com.groomup.backend.dto.RegisterRequest;
import com.groomup.backend.dto.SendOtpRequest;
import com.groomup.backend.dto.SendOtpResponse;
import com.groomup.backend.dto.VerifyOtpRequest;
import com.groomup.backend.dto.VerifyOtpResponse;
import com.groomup.backend.service.AuthenticationService;
import com.groomup.backend.service.OtpService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthenticationService authenticationService;
    private final OtpService otpService;

    public AuthController(AuthenticationService authenticationService, OtpService otpService) {
        this.authenticationService = authenticationService;
        this.otpService = otpService;
    }

    @PostMapping("/otp/send")
    public ResponseEntity<SendOtpResponse> sendRegistrationOtp(
            @RequestBody @Valid SendOtpRequest request
    ) {
        return ResponseEntity.ok(
                otpService.sendRegistrationOtp(request.getTarget(), request.getChannel())
        );
    }

    @PostMapping("/otp/verify")
    public ResponseEntity<VerifyOtpResponse> verifyRegistrationOtp(
            @RequestBody @Valid VerifyOtpRequest request
    ) {
        return ResponseEntity.ok(
                otpService.verifyOtp(request.getTarget(), request.getChannel(), request.getOtp())
        );
    }

    @PostMapping("/register")
    public ResponseEntity<AuthenticationResponse> register(
            @RequestBody @Valid RegisterRequest request
    ) {
        return ResponseEntity.status(201).body(authenticationService.register(request));
    }

    @PostMapping("/login")
    public ResponseEntity<AuthenticationResponse> login(
            @RequestBody AuthenticationRequest request
    ) {
        return ResponseEntity.ok(authenticationService.login(request));
    }

    @PostMapping("/logout")
    public ResponseEntity<Void> logout() {
        return ResponseEntity.ok().build();
    }
}
