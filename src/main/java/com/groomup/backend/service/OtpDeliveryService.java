package com.groomup.backend.service;

import com.groomup.backend.model.OtpChannel;
import jakarta.mail.internet.MimeMessage;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.net.URI;
import java.net.URLEncoder;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.Base64;

import static org.springframework.http.HttpStatus.SERVICE_UNAVAILABLE;

@Service
public class OtpDeliveryService {

    private static final Logger log = LoggerFactory.getLogger(OtpDeliveryService.class);

    private final HttpClient httpClient = HttpClient.newBuilder()
            .connectTimeout(Duration.ofSeconds(5))
            .build();

    private final JavaMailSender mailSender;

    public OtpDeliveryService(ObjectProvider<JavaMailSender> mailSenderProvider) {
        this.mailSender = mailSenderProvider.getIfAvailable();
    }

    @Value("${spring.mail.password:}")
    private String smtpPassword;

    @Value("${otp.email.api-url:}")
    private String emailApiUrl;

    @Value("${otp.email.api-key:}")
    private String emailApiKey;

    @Value("${otp.email.from:no-reply@groomup.in}")
    private String emailFrom;

    @Value("${twilio.account-sid:}")
    private String twilioAccountSid;

    @Value("${twilio.auth-token:}")
    private String twilioAuthToken;

    @Value("${twilio.from-number:}")
    private String twilioFromNumber;

    @Value("${app.environment:development}")
    private String appEnvironment;

    public void deliverOtp(OtpChannel channel, String target, String otp, int expiresMinutes) {
        if (channel == OtpChannel.EMAIL) {
            sendEmailOtp(target, otp, expiresMinutes);
        } else {
            sendSmsOtp(target, otp, expiresMinutes);
        }
    }

    private void sendEmailOtp(String email, String otp, int expiresMinutes) {
        if (mailSender != null && !isBlank(smtpPassword)) {
            try {
                MimeMessage message = mailSender.createMimeMessage();
                MimeMessageHelper helper = new MimeMessageHelper(message, "UTF-8");
                helper.setFrom(emailFrom);
                helper.setTo(email);
                helper.setSubject("Your Groomup Verification Code");
                helper.setText(
                        "<p>Your Groomup verification code is <strong>" + otp + "</strong>.</p>"
                                + "<p>It expires in " + expiresMinutes + " minutes. Do not share this code with anyone.</p>",
                        true
                );
                mailSender.send(message);
                log.info("SMTP Email OTP dispatched target={}", maskEmail(email));
                return;
            } catch (Exception ex) {
                log.error("SMTP Email OTP dispatch error target={}: {}", maskEmail(email), ex.getMessage());
                throw new ResponseStatusException(SERVICE_UNAVAILABLE, "Failed to send verification email");
            }
        }

        if (isBlank(emailApiUrl) || isBlank(emailApiKey)) {
            if ("production".equalsIgnoreCase(appEnvironment)) {
                log.error("Email OTP provider is not configured in production environment");
                throw new ResponseStatusException(SERVICE_UNAVAILABLE, "Email OTP service unavailable");
            }
            log.info("[DEV OTP][EMAIL] target={} code={} expiresIn={}m", maskEmail(email), otp, expiresMinutes);
            return;
        }

        String payload = String.format(
                "{\"from\":\"%s\",\"to\":[\"%s\"],\"subject\":\"Your Groomup Verification Code\",\"html\":\"<p>Your Groomup verification code is <strong>%s</strong>. It expires in %d minutes. Do not share this code with anyone.</p>\"}",
                escapeJson(emailFrom),
                escapeJson(email),
                escapeJson(otp),
                expiresMinutes
        );

        try {
            HttpRequest request = HttpRequest.newBuilder()
                    .uri(URI.create(emailApiUrl))
                    .timeout(Duration.ofSeconds(8))
                    .header("Authorization", "Bearer " + emailApiKey)
                    .header("Content-Type", "application/json")
                    .POST(HttpRequest.BodyPublishers.ofString(payload, StandardCharsets.UTF_8))
                    .build();

            HttpResponse<String> response = httpClient.send(request, HttpResponse.BodyHandlers.ofString());
            if (response.statusCode() < 200 || response.statusCode() >= 300) {
                log.error("Email OTP provider failed status={} body={}", response.statusCode(), response.body());
                throw new ResponseStatusException(SERVICE_UNAVAILABLE, "Failed to send verification email");
            }
            log.info("Email OTP dispatched target={}", maskEmail(email));
        } catch (ResponseStatusException ex) {
            throw ex;
        } catch (Exception ex) {
            log.error("Email OTP dispatch error target={}: {}", maskEmail(email), ex.getMessage());
            throw new ResponseStatusException(SERVICE_UNAVAILABLE, "Failed to send verification email");
        }
    }

    private void sendSmsOtp(String phone, String otp, int expiresMinutes) {
        if (isBlank(twilioAccountSid) || isBlank(twilioAuthToken) || isBlank(twilioFromNumber)) {
            if ("production".equalsIgnoreCase(appEnvironment)) {
                log.error("SMS OTP provider is not configured in production environment");
                throw new ResponseStatusException(SERVICE_UNAVAILABLE, "SMS OTP service unavailable");
            }
            log.info("[DEV OTP][PHONE] target={} code={} expiresIn={}m", maskPhone(phone), otp, expiresMinutes);
            return;
        }

        String e164Phone = phone.startsWith("+") ? phone : "+91" + phone;
        String body = String.format("Your Groomup verification code is %s. Valid for %d minutes.", otp, expiresMinutes);
        String form = "To=" + urlEncode(e164Phone)
                + "&From=" + urlEncode(twilioFromNumber)
                + "&Body=" + urlEncode(body);

        String auth = Base64.getEncoder().encodeToString((twilioAccountSid + ":" + twilioAuthToken).getBytes(StandardCharsets.UTF_8));
        String url = "https://api.twilio.com/2010-04-01/Accounts/" + twilioAccountSid + "/Messages.json";

        try {
            HttpRequest request = HttpRequest.newBuilder()
                    .uri(URI.create(url))
                    .timeout(Duration.ofSeconds(8))
                    .header("Authorization", "Basic " + auth)
                    .header("Content-Type", "application/x-www-form-urlencoded")
                    .POST(HttpRequest.BodyPublishers.ofString(form, StandardCharsets.UTF_8))
                    .build();

            HttpResponse<String> response = httpClient.send(request, HttpResponse.BodyHandlers.ofString());
            if (response.statusCode() < 200 || response.statusCode() >= 300) {
                log.error("SMS OTP provider failed status={} body={}", response.statusCode(), response.body());
                throw new ResponseStatusException(SERVICE_UNAVAILABLE, "Failed to send verification SMS");
            }
            log.info("SMS OTP dispatched target={}", maskPhone(phone));
        } catch (ResponseStatusException ex) {
            throw ex;
        } catch (Exception ex) {
            log.error("SMS OTP dispatch error target={}: {}", maskPhone(phone), ex.getMessage());
            throw new ResponseStatusException(SERVICE_UNAVAILABLE, "Failed to send verification SMS");
        }
    }

    public String maskTarget(OtpChannel channel, String target) {
        return channel == OtpChannel.EMAIL ? maskEmail(target) : maskPhone(target);
    }

    private String maskEmail(String email) {
        int at = email.indexOf('@');
        if (at <= 1) return "***";
        return email.charAt(0) + "***" + email.substring(at);
    }

    private String maskPhone(String phone) {
        if (phone.length() <= 4) return "****";
        return "*".repeat(phone.length() - 4) + phone.substring(phone.length() - 4);
    }

    private boolean isBlank(String s) {
        return s == null || s.isBlank();
    }

    private String urlEncode(String s) {
        return URLEncoder.encode(s, StandardCharsets.UTF_8);
    }

    private String escapeJson(String s) {
        return s.replace("\\", "\\\\").replace("\"", "\\\"");
    }
}
