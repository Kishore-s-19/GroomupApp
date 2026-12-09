package com.groomup.backend.dto;

public class VerifyOtpResponse {
    private boolean verified;
    private String verificationToken;
    private int tokenExpiresInSeconds;

    public VerifyOtpResponse(boolean verified, String verificationToken, int tokenExpiresInSeconds) {
        this.verified = verified;
        this.verificationToken = verificationToken;
        this.tokenExpiresInSeconds = tokenExpiresInSeconds;
    }

    public boolean isVerified() { return verified; }
    public String getVerificationToken() { return verificationToken; }
    public int getTokenExpiresInSeconds() { return tokenExpiresInSeconds; }
}
