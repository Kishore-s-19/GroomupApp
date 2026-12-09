package com.groomup.backend.dto;

import com.groomup.backend.model.OtpChannel;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

public class SendOtpRequest {

    @NotBlank(message = "Target email or phone is required")
    private String target;

    @NotNull(message = "Channel (EMAIL or PHONE) is required")
    private OtpChannel channel;

    public SendOtpRequest() {}

    public String getTarget() { return target; }
    public void setTarget(String target) { this.target = target; }
    public OtpChannel getChannel() { return channel; }
    public void setChannel(OtpChannel channel) { this.channel = channel; }
}
