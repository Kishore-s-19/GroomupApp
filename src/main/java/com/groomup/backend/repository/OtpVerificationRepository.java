package com.groomup.backend.repository;

import com.groomup.backend.model.OtpChannel;
import com.groomup.backend.model.OtpVerification;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDateTime;
import java.util.Optional;

public interface OtpVerificationRepository extends JpaRepository<OtpVerification, Long> {
    Optional<OtpVerification> findTopByTargetAndChannelOrderByCreatedAtDesc(String target, OtpChannel channel);
    long countByTargetAndChannelAndCreatedAtAfter(String target, OtpChannel channel, LocalDateTime since);
    Optional<OtpVerification> findByVerificationToken(String verificationToken);
}
