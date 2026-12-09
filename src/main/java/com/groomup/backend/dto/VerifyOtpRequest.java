package com.groomup.backend.dto;

import com.groomup.backend.model.OtpChannel;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;

public class VerifyOtpRequest {

    @NotBlank(message = "Target email or phone is required")
    private String target;

    @NotNull(message = "Channel (EMAIL or PHONE) is required")
    private OtpChannel channel;

    @NotBlank(message = "OTP is required")
    @Pattern(regexp = "^[0-9]{6}$", message = "OTP must be 6 digits")
    private String otp;

    public VerifyOtpRequest() {}

    public String getTarget() { return target; }
    public void setTarget(String target) { this.target = target; }
    public OtpChannel getChannel() { return channel; }
    public void setChannel(OtpChannel channel) { this.channel = channel; }
    public String getOtp() { return otp; }
    public void setOtp(String otp) { this.otp = otp; }
}
