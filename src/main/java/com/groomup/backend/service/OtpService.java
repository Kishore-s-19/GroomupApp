package com.groomup.backend.service;

import com.groomup.backend.dto.SendOtpResponse;
import com.groomup.backend.dto.VerifyOtpResponse;
import com.groomup.backend.model.OtpChannel;
import com.groomup.backend.model.OtpVerification;
import com.groomup.backend.repository.OtpVerificationRepository;
import com.groomup.backend.repository.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.Duration;
import java.time.LocalDateTime;
import java.util.Base64;
import java.util.Optional;
import java.util.UUID;
import java.util.regex.Pattern;

import static org.springframework.http.HttpStatus.*;

@Service
public class OtpService {

    private static final Logger log = LoggerFactory.getLogger(OtpService.class);
    private static final SecureRandom SECURE_RANDOM = new SecureRandom();

    private static final int OTP_EXPIRY_MINUTES = 5;
    private static final int RESEND_COOLDOWN_SECONDS = 60;
    private static final int MAX_OTPS_PER_HOUR = 5;
    private static final int MAX_VERIFY_ATTEMPTS = 5;
    private static final int VERIFICATION_TOKEN_TTL_MINUTES = 10;

    private static final Pattern EMAIL_PATTERN = Pattern.compile("^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$");
    private static final Pattern PHONE_PATTERN = Pattern.compile("^(\\+?[1-9]\\d{6,14}|[6-9]\\d{9})$");

    private final OtpVerificationRepository otpRepository;
    private final UserRepository userRepository;
    private final OtpDeliveryService deliveryService;

    public OtpService(
            OtpVerificationRepository otpRepository,
            UserRepository userRepository,
            OtpDeliveryService deliveryService
    ) {
        this.otpRepository = otpRepository;
        this.userRepository = userRepository;
        this.deliveryService = deliveryService;
    }

    @Transactional
    public SendOtpResponse sendRegistrationOtp(String rawTarget, OtpChannel channel) {
        String target = normalizeAndValidateTarget(rawTarget, channel);

        if (channel == OtpChannel.EMAIL && userRepository.existsByEmail(target)) {
            throw new ResponseStatusException(CONFLICT, "Email already registered");
        }
        if (channel == OtpChannel.PHONE && userRepository.existsByPhone(target)) {
            throw new ResponseStatusException(CONFLICT, "Phone already registered");
        }

        LocalDateTime now = LocalDateTime.now();

        Optional<OtpVerification> latestOpt = otpRepository.findTopByTargetAndChannelOrderByCreatedAtDesc(target, channel);
        if (latestOpt.isPresent()) {
            OtpVerification latest = latestOpt.get();
            if (latest.getResendAvailableAt().isAfter(now)) {
                long waitSeconds = Math.max(1, Duration.between(now, latest.getResendAvailableAt()).getSeconds());
                throw new ResponseStatusException(
                        TOO_MANY_REQUESTS,
                        "Please wait " + waitSeconds + " seconds before requesting another OTP"
                );
            }
        }

        long hourlyCount = otpRepository.countByTargetAndChannelAndCreatedAtAfter(
                target, channel, now.minusHours(1)
        );
        if (hourlyCount >= MAX_OTPS_PER_HOUR) {
            throw new ResponseStatusException(
                    TOO_MANY_REQUESTS,
                    "Too many OTP requests. Please try again later."
            );
        }

        String otp = generateNumericOtp();
        String salt = generateSalt();
        String otpHash = hashOtp(otp, salt);

        OtpVerification record = new OtpVerification();
        record.setTarget(target);
        record.setChannel(channel);
        record.setOtpHash(otpHash);
        record.setSalt(salt);
        record.setExpiresAt(now.plusMinutes(OTP_EXPIRY_MINUTES));
        record.setResendAvailableAt(now.plusSeconds(RESEND_COOLDOWN_SECONDS));
        record.setAttemptCount(0);
        record.setVerified(false);
        record.setConsumed(false);
        otpRepository.save(record);

        deliveryService.deliverOtp(channel, target, otp, OTP_EXPIRY_MINUTES);

        return new SendOtpResponse(
                "Verification code sent successfully",
                channel,
                deliveryService.maskTarget(channel, target),
                OTP_EXPIRY_MINUTES * 60,
                RESEND_COOLDOWN_SECONDS
        );
    }

    @Transactional(noRollbackFor = ResponseStatusException.class)
    public VerifyOtpResponse verifyOtp(String rawTarget, OtpChannel channel, String otp) {
        String target = normalizeAndValidateTarget(rawTarget, channel);
        LocalDateTime now = LocalDateTime.now();

        OtpVerification record = otpRepository.findTopByTargetAndChannelOrderByCreatedAtDesc(target, channel)
                .orElseThrow(() -> new ResponseStatusException(BAD_REQUEST, "No OTP found. Please request a new code."));

        if (Boolean.TRUE.equals(record.getConsumed())) {
            throw new ResponseStatusException(BAD_REQUEST, "OTP already used. Please request a new code.");
        }
        if (record.getExpiresAt().isBefore(now)) {
            throw new ResponseStatusException(BAD_REQUEST, "OTP has expired. Please request a new code.");
        }
        if (record.getAttemptCount() >= MAX_VERIFY_ATTEMPTS) {
            throw new ResponseStatusException(TOO_MANY_REQUESTS, "Maximum verification attempts exceeded. Request a new code.");
        }

        String candidateHash = hashOtp(otp.trim(), record.getSalt());
        boolean matches = MessageDigest.isEqual(
                candidateHash.getBytes(StandardCharsets.UTF_8),
                record.getOtpHash().getBytes(StandardCharsets.UTF_8)
        );

        if (!matches) {
            record.setAttemptCount(record.getAttemptCount() + 1);
            otpRepository.save(record);
            int remaining = Math.max(0, MAX_VERIFY_ATTEMPTS - record.getAttemptCount());
            throw new ResponseStatusException(
                    BAD_REQUEST,
                    remaining > 0
                            ? "Invalid verification code. " + remaining + " attempt(s) remaining."
                            : "Maximum verification attempts exceeded. Request a new code."
            );
        }

        String verificationToken = UUID.randomUUID() + "-" + generateSalt().substring(0, 12);
        record.setVerified(true);
        record.setVerificationToken(verificationToken);
        record.setTokenExpiresAt(now.plusMinutes(VERIFICATION_TOKEN_TTL_MINUTES));
        otpRepository.save(record);

        log.info("OTP verified successfully channel={} target={}", channel, deliveryService.maskTarget(channel, target));
        return new VerifyOtpResponse(true, verificationToken, VERIFICATION_TOKEN_TTL_MINUTES * 60);
    }

    @Transactional
    public void consumeVerificationToken(String verificationToken, String email, String phone) {
        if (verificationToken == null || verificationToken.isBlank()) {
            throw new ResponseStatusException(BAD_REQUEST, "OTP verification is required before registration");
        }

        OtpVerification record = otpRepository.findByVerificationToken(verificationToken.trim())
                .orElseThrow(() -> new ResponseStatusException(BAD_REQUEST, "Invalid verification token"));

        LocalDateTime now = LocalDateTime.now();
        if (!Boolean.TRUE.equals(record.getVerified()) || Boolean.TRUE.equals(record.getConsumed())) {
            throw new ResponseStatusException(BAD_REQUEST, "Verification token has already been used or is invalid");
        }
        if (record.getTokenExpiresAt() == null || record.getTokenExpiresAt().isBefore(now)) {
            throw new ResponseStatusException(BAD_REQUEST, "Verification token expired. Please verify your OTP again.");
        }

        String normalizedEmail = email == null ? "" : email.trim().toLowerCase();
        String normalizedPhone = phone == null ? "" : phone.trim().replaceAll("\\s+", "");
        boolean targetMatches =
                (record.getChannel() == OtpChannel.EMAIL && record.getTarget().equals(normalizedEmail)) ||
                (record.getChannel() == OtpChannel.PHONE && record.getTarget().equals(normalizedPhone));

        if (!targetMatches) {
            throw new ResponseStatusException(BAD_REQUEST, "Verification token does not match registration email or phone");
        }

        record.setConsumed(true);
        otpRepository.save(record);
    }

    private String normalizeAndValidateTarget(String rawTarget, OtpChannel channel) {
        if (rawTarget == null || rawTarget.isBlank()) {
            throw new ResponseStatusException(BAD_REQUEST, "Email or phone is required");
        }
        if (channel == OtpChannel.EMAIL) {
            String email = rawTarget.trim().toLowerCase();
            if (!EMAIL_PATTERN.matcher(email).matches()) {
                throw new ResponseStatusException(BAD_REQUEST, "Invalid email address");
            }
            return email;
        } else {
            String phone = rawTarget.trim().replaceAll("[\\s-]", "");
            if (!PHONE_PATTERN.matcher(phone).matches()) {
                throw new ResponseStatusException(BAD_REQUEST, "Invalid phone number");
            }
            return phone;
        }
    }

    private String generateNumericOtp() {
        int code = SECURE_RANDOM.nextInt(900000) + 100000;
        return String.valueOf(code);
    }

    private String generateSalt() {
        byte[] bytes = new byte[16];
        SECURE_RANDOM.nextBytes(bytes);
        return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
    }

    private String hashOtp(String otp, String salt) {
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            byte[] hashed = digest.digest((salt + ":" + otp).getBytes(StandardCharsets.UTF_8));
            return Base64.getEncoder().encodeToString(hashed);
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException("SHA-256 unavailable", e);
        }
    }
}
