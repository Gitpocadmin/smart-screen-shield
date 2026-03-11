package com.trustsense.models.dto;

import java.util.List;

public class FaceRegistrationRequest {
    private List<Double> descriptor;

    public List<Double> getDescriptor() { return descriptor; }
    public void setDescriptor(List<Double> descriptor) { this.descriptor = descriptor; }
}
