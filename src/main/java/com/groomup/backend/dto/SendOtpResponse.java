package com.groomup.backend.dto;

import com.groomup.backend.model.OtpChannel;

public class SendOtpResponse {
    private String message;
    private OtpChannel channel;
    private String maskedTarget;
    private int expiresInSeconds;
    private int resendAfterSeconds;

    public SendOtpResponse(String message, OtpChannel channel, String maskedTarget, int expiresInSeconds, int resendAfterSeconds) {
        this.message = message;
        this.channel = channel;
        this.maskedTarget = maskedTarget;
        this.expiresInSeconds = expiresInSeconds;
        this.resendAfterSeconds = resendAfterSeconds;
    }

    public String getMessage() { return message; }
    public OtpChannel getChannel() { return channel; }
    public String getMaskedTarget() { return maskedTarget; }
    public int getExpiresInSeconds() { return expiresInSeconds; }
    public int getResendAfterSeconds() { return resendAfterSeconds; }
}
